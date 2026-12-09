import assert from "node:assert/strict";
import {
  currentTerminalReplays,
  currentCharterReplays,
} from "../../tests/fixtures/outcomes-v34.ts";
import {
  lastWatch,
  play,
  previewRoutes,
  start,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";

/** Check the independently implemented terminal classification against actual
 * accepted histories, including every available alternative final settlement. */
export function checkTerminal(call: BendCall) {
  let checks = 0;
  for (const [key, fixture] of Object.entries({
    ...currentTerminalReplays,
    ...currentCharterReplays,
  })) {
    const before = fixture.history
      .slice(0, -1)
      .reduce(play, start(fixture.seed, fixture.rulesVersion));
    assert.equal(before.phase, "event", key);
    for (const route of previewRoutes(before)) {
      const after = play(before, route.id);
      const [a, b, c] = after.crew.map((s) => s.cold);
      const actual = call(
        "resolve_pair",
        { $: "Effects", damage: 0, extra_cold: 0, exposure: 0, rations: 0 },
        after.hull,
        a,
        b,
        c,
        after.tideResult?.tide === lastWatch(after),
      );
      record(actual);
      assert.deepEqual(
        actual.outcome,
        tag(
          after.phase === "lost"
            ? "VoyageLost"
            : after.phase === "won"
              ? "VoyageRescued"
              : "VoyageAdrift",
        ),
        key + " " + route.id,
      );
      checks++;
    }
  }
  console.log(
    `Verified ${checks} reachable terminal fixture settlements against Bend.`,
  );
}
