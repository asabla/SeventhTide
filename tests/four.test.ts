import test from "node:test";
import assert from "node:assert/strict";
import {
  withFourth,
  defaultRoster,
  start,
  play,
  baseExposure,
  raftRecovery,
  rulesVersion,
  fourSailorVersion,
} from "@seventh-tide/rules";
import { seatMoves } from "@seventh-tide/rules/crew";
import { createRoom, reduceRoom } from "../shared/room-engine.ts";
import { projectSeat, replay } from "../shared/authority.ts";
import { isSnapshot } from "../web/snapshot.ts";
import { sail } from "../verification/voyage/sail.ts";
import { reportVoyage, parseJournal } from "../web/game/journal.ts";

const roster = withFourth(defaultRoster);
await test("four players each own a hand, an independent turn, a swimmer assignment and a share of the outcome", () => {
  assert.throws(() => start(0, rulesVersion, roster));
  const version = fourSailorVersion;
  const state = start(0, version, roster);
  assert.deepEqual(
    [1, 4, 6, 8].map((tide) => baseExposure({ ...state, tide })),
    [2, 3, 4, 4],
  );
  assert.equal(raftRecovery({ ...state, tide: 4, guard: 2 }, 1), -1);
  assert.equal(raftRecovery({ ...state, tide: 4, guard: 3 }, 1), 1);
  const board = ["spar", "course-wreck"].reduce(play, state);
  assert.equal(board.deck?.hands.length, 4);
  assert.equal(board.professionUsed?.length, 4);
  for (let swimmer = 0; swimmer < 4; swimmer++) {
    let s = play(board, "swim-" + swimmer);
    for (const i of [3, 0, 2, 1]) {
      const move = seatMoves(s, i, 4)[0];
      assert.ok(move);
      s = play(s, move.id);
      if (s.phase === "cards") assert.equal(seatMoves(s, i, 4).length, 0);
    }
    assert.equal(s.phase, "event");
    assert.equal(s.swimmer, swimmer);
  }
});
await test("a full peer replay keeps all four views valid, private and journaled", () => {
  for (const index of [0, 4]) {
    const seed = Math.imul(index, 2654435761) >>> 0;
    const { history, state } = sail(
      seed,
      { name: "four friends", players: 4, absent: undefined, helm: 0 },
      "cautious",
      { version: fourSailorVersion, roster },
    );
    let room = {
      ...createRoom("p-test", 4, roster, seed),
      joined_mask: 15,
      crew_launched: true,
    };
    for (const moveId of history) {
      const s = replay(room);
      const owner = [0, 1, 2, 3].find((i) =>
        seatMoves(s, i, 4).some((m) => m.id === moveId),
      );
      assert.notEqual(owner, undefined);
      const view = projectSeat({ ...room, seat: owner ?? 0 }, s);
      assert.ok(isSnapshot(JSON.parse(JSON.stringify(view))), moveId);
      assert.ok(view.hands.every((hand, i) => i === owner || !hand.length));
      room = reduceRoom(room, owner ?? 0, {
        moveId,
        expectedRevision: room.revision,
        expectedOfferRevision: room.offer_revision,
      });
    }
    assert.deepEqual(replay(room), state);
    const report = reportVoyage(state);
    assert.ok(report);
    assert.equal(
      parseJournal(
        JSON.stringify([{ ...report, id: "a", time: 1, mode: "crew" }]),
      )[0]?.cold.length,
      4,
    );
  }
});
