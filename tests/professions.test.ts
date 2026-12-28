import assert from "node:assert/strict";
import test from "node:test";
import {
  characterIds,
  professionId,
  professions,
  start,
  play,
  moves,
  previewActions,
  type CrewRoster,
} from "@seventh-tide/rules";
import { seatMoves } from "@seventh-tide/rules/crew";
import { projectGame } from "../web/game/model.ts";

const cards = (roster: CrewRoster, swimmer: number, version = 27) => {
  const opening = start(11, version, roster);
  const salvage = opening.salvage[0];
  assert.ok(salvage);
  return [salvage.id, "course-refuge", "swim-" + swimmer].reduce(play, opening);
};

await test("each profession has a distinct trade, position and two uses separate from its signature", () => {
  for (const id of characterIds) {
    const peers = characterIds.filter((other) => other !== id);
    const [first, second] = peers;
    assert.ok(first && second);
    const roster: CrewRoster = [id, first, second];
    const trade = professions[id];
    const state = cards(roster, trade.position === "water" ? 0 : 1);
    state.hull = 3;
    state.guard = 2;
    state.crew.forEach((s) => {
      s.food = 2;
      s.cold = 2;
    });
    const action = professionId(id, 0);
    assert.ok(seatMoves(state, 0, 3).some((m) => m.id === action));
    assert.ok(!seatMoves(state, 1, 3).some((m) => m.id === action));
    const next = play(state, action);
    assert.deepEqual(next.professionUsed, [1, 0, 0]);
    assert.deepEqual(next.signaturesUsed, []);
    assert.deepEqual(next.acted, [0]);
    assert.deepEqual(next.deck, state.deck);
    assert.deepEqual(
      previewActions(state, moves(state))[action],
      next.plays[0]?.changes,
    );
    assert.throws(() => play(next, action), /unavailable/);
    const later = { ...state, professionUsed: [1, 0, 0] };
    assert.deepEqual(play(later, action).professionUsed, [2, 0, 0]);
    assert.ok(
      !moves({ ...state, professionUsed: [2, 0, 0] }).some(
        (m) => m.id === action,
      ),
    );
    const wrong = { ...state, swimmer: state.swimmer === 0 ? 1 : 0 };
    assert.ok(!moves(wrong).some((m) => m.id === action));
  }
});

await test("profession costs cannot be paid by absent stock or the final timber", () => {
  const ivo = cards(["ivo", "mara", "nell"], 1);
  ivo.hull = 3;
  ivo.guard = 0;
  assert.ok(!moves(ivo).some((m) => m.id === "craftivo-0"));
  ivo.guard = 1;
  const repair = play(ivo, "craftivo-0");
  assert.equal(repair.hull, 4);
  assert.equal(repair.guard, 0);
  const farah = cards(["farah", "mara", "nell"], 0);
  farah.hull = 1;
  assert.ok(!moves(farah).some((m) => m.id === "craftfarah-0"));
  assert.ok(moves({ ...farah, hull: 2 }).some((m) => m.id === "craftfarah-0"));
  const tomas = cards(["tomas", "mara", "nell"], 0);
  const sailor = tomas.crew[0];
  assert.ok(sailor);
  sailor.food = 0;
  assert.ok(!moves(tomas).some((m) => m.id === "crafttomas-0"));
});

await test("old voyages do not acquire profession charges or new moves", () => {
  const state = cards(["ivo", "mara", "nell"], 1, 26);
  assert.equal(state.professionUsed, undefined);
  assert.ok(!moves(state).some((m) => m.id.startsWith("craft")));
  const view = projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
  assert.equal(view.crew[0]?.professionLeft, null);
});

await test("The table exposes the current profession charges and actual action", () => {
  const state = cards(["nell", "mara", "ivo"], 1);
  const view = projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
  assert.equal(view.crew[0]?.professionLeft, 2);
  assert.equal(
    view.tools.find((t) => t.moves[0]?.id === "craftnell-0")?.art,
    "nell-badge.webp",
  );
  const after = play(state, "craftnell-0");
  const next = projectGame({
    state: after,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
  assert.equal(next.crew[0]?.professionLeft, 1);
  assert.ok(!next.tools.some((t) => t.moves[0]?.id === "craftnell-0"));
});
