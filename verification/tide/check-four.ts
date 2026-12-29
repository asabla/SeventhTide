import assert from "node:assert/strict";
import {
  baseExposure,
  raftRecovery,
  start,
  play,
  fourSailorVersion,
  withFourth,
  defaultRoster,
  lastWatch,
} from "../../packages/rules/voyage.ts";
import { sail } from "../voyage/sail.ts";
import { tag, record, type BendCall } from "./reference.ts";

export function checkFour(encounter: BendCall, progress: BendCall) {
  const roster = withFourth(defaultRoster);
  const version = fourSailorVersion;
  for (let tide = 1; tide <= 8; tide++) {
    assert.equal(
      encounter("full_exposure", tide),
      baseExposure({ rulesVersion: version, tide }),
    );
    for (let guard = 0; guard <= 6; guard++)
      for (let blocked = 0; blocked <= guard; blocked++) {
        const recovery = raftRecovery(
          { rulesVersion: version, tide, guard },
          blocked,
        );
        assert.deepEqual(
          encounter("four_weather", tide, guard, blocked),
          tag(
            recovery === 1
              ? "Sheltered"
              : recovery === -1
                ? "Exposed"
                : "Holding",
          ),
        );
      }
  }
  let checks = 0;
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
    const seed = Math.imul(i, 2654435761) >>> 0;
    let state = start(seed, version, roster);
    const { history } = sail(
      seed,
      { name: "four friends", players: 4, helm: 0, absent: undefined },
      "cautious",
      { version, roster },
    );
    for (const id of history) {
      const after = play(state, id);
      if (state.phase === "board" || state.phase === "cards") {
        const stage =
          state.phase === "board"
            ? "FullBoarding"
            : ["FourPlays", "ThreePlays", "TwoPlays", "OnePlay"][
                state.acted.length
              ];
        assert.ok(stage);
        const next = progress("advance", tag(stage), 0, tag("VoyageAdrift"));
        record(next);
        const expected =
          after.phase === "event"
            ? "Resolution"
            : ["FourPlays", "ThreePlays", "TwoPlays", "OnePlay"][
                after.acted.length
              ];
        assert.ok(expected);
        assert.deepEqual(next.stage, tag(expected));
      }
      if (state.phase === "event") {
        const outcome = encounter(
          "four_finish",
          after.hull,
          ...after.crew.map((p) => p.cold),
          state.tide === lastWatch(state),
        );
        assert.deepEqual(
          outcome,
          tag(
            after.phase === "won"
              ? "VoyageRescued"
              : after.phase === "lost"
                ? "VoyageLost"
                : "VoyageAdrift",
          ),
        );
        checks++;
      }
      state = after;
    }
  }
  console.log(
    "Verified " +
      checks +
      " four-sailor settlements and their action sequences.",
  );
}
