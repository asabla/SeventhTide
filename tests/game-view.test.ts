import assert from "node:assert/strict";
import test from "node:test";
import { start, rulesVersion, type Voyage } from "@seventh-tide/rules";
import { botMove, playWithBots, seatMoves } from "@seventh-tide/rules/crew";
import {
  projectGame,
  routeDanger,
  routeLines,
  equipmentCard,
} from "../web/game/model.ts";
import { voyageCues } from "../web/game/audio-plan.ts";
import { newPublicPlay, resourceImpact } from "../web/game/motion-plan.ts";
import {
  handPlaces,
  routePlaces,
  playSeatX,
  insidePlayArea,
  WIDTH,
  HEIGHT,
} from "../web/game/layout.ts";

function view(state: Voyage) {
  return projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
}
function sorted(ids: string[]) {
  return [...new Set(ids)].toSorted();
}

await test("the canvas view exposes every legal move at every phase without using HTML", () => {
  const modes = new Set<string>();
  for (const version of [1, 2, 6, 11, 18, rulesVersion])
    for (let seed = 0; seed < 24; seed++) {
      let state = start(seed * 7123 + 123, version);
      let steps = 0;
      while (state.phase !== "won" && state.phase !== "lost") {
        const projection = view(state);
        modes.add(projection.mode);
        const choices = seatMoves(state, 0, 1);
        assert.deepEqual(projection.moves, choices);
        if (state.phase === "cards")
          assert.deepEqual(
            sorted(
              [...projection.hand, ...projection.tools].flatMap((c) =>
                c.moves.map((m) => m.id),
              ),
            ),
            sorted(choices.map((m) => m.id)),
          );
        if (state.phase === "salvage")
          assert.deepEqual(
            sorted(
              projection.decisions.flatMap((c) => c.moves.map((m) => m.id)),
            ),
            sorted(choices.map((m) => m.id)),
          );
        if (state.phase === "recover")
          assert.deepEqual(
            sorted([
              ...projection.decisions.flatMap((c) => c.moves.map((m) => m.id)),
              ...choices.filter((m) => m.id === "keep-hand").map((m) => m.id),
            ]),
            sorted(choices.map((m) => m.id)),
          );
        if (state.phase === "event") {
          assert.deepEqual(
            sorted(projection.routes.map((r) => r.id)),
            sorted(choices.map((m) => m.id)),
          );
          for (const route of projection.routes) {
            assert.ok(routeLines(projection, route).length);
            assert.equal(
              Boolean(routeDanger(projection, route)),
              route.forecast.outcome === "lost",
            );
          }
        }
        assert.equal(
          new Set(projection.hand.map((c) => c.key)).size,
          projection.hand.length,
        );
        const move =
          state.phase === "cards" || state.phase === "recover"
            ? (botMove(state, 0) ?? choices[0])
            : state.phase === "event"
              ? (choices.find(
                  (m) =>
                    projection.routes.find((r) => r.id === m.id)?.forecast
                      .outcome === "recover",
                ) ??
                choices.find(
                  (m) =>
                    projection.routes.find((r) => r.id === m.id)?.forecast
                      .outcome !== "lost",
                ) ??
                choices[0])
              : state.phase === "board" && seed % 3 === 0
                ? (choices.find((m) => m.id === "swim-0") ?? choices[0])
                : choices[steps % choices.length];
        assert.ok(move);
        state = playWithBots(state, move.id, 1).state;
        assert.ok(++steps <= 38);
      }
      assert.equal(view(state).mode, state.phase);
    }
  for (const mode of ["salvage", "board", "cards", "event", "recover"])
    assert.ok(modes.has(mode), mode);
});
await test("an equipment face retains dynamic effects, costs, and target variants", () => {
  const held = {
    id: "bell" as const,
    name: "Wreck bell",
    raft: "Ring the bell. Gain 2 brace. Take 1 cold.",
    water: "Lower the bell. Gain 1 brace.",
  };
  const move = {
    id: "bell-0",
    name: held.name,
    detail: "Ring the bell. Gain 2 brace. Take 1 cold. Draw the wake away.",
    card: held.id,
    actor: 0,
  };
  const card = equipmentCard(held, false, [move]);
  assert.equal(card.flavor, "Ring the bell.");
  assert.equal(card.effect, "Gain 2 brace. Draw the wake away.");
  assert.equal(card.cost, "Take 1 cold.");
  assert.deepEqual(card.moves, [move]);
});
await test("the center play slot belongs to the viewing sailor and layouts remain inside the scene", () => {
  for (let local = 0; local < 3; local++) {
    assert.equal(playSeatX(local, local), 940);
    assert.equal(
      new Set([0, 1, 2].map((seat) => playSeatX(local, seat))).size,
      3,
    );
  }
  for (const place of [...handPlaces(2), ...routePlaces(3)]) {
    assert.ok(place.x - place.w / 2 > 310);
    assert.ok(place.x + place.w / 2 < WIDTH);
    assert.ok(place.y - place.h / 2 > 0);
    assert.ok(place.y + place.h / 2 < HEIGHT);
  }
  assert.ok(insidePlayArea(940, 446));
  assert.ok(!insidePlayArea(790, 798));
  assert.ok(!insidePlayArea(1070, 446));
  assert.ok(!insidePlayArea(940, 610));
  assert.ok(!insidePlayArea(625, 446));
  assert.ok(!insidePlayArea(1255, 446));
});
await test("the fanned hand leaves space for the action rail and bottom edge", () => {
  for (const count of [1, 2]) {
    for (const place of handPlaces(count)) {
      const angle = Math.abs((place.angle * Math.PI) / 180);
      const dx = (place.w * Math.cos(angle) + place.h * Math.sin(angle)) / 2;
      const dy = (place.h * Math.cos(angle) + place.w * Math.sin(angle)) / 2;
      assert.ok(place.x - dx > 310);
      assert.ok(place.x + dx < 1264);
      assert.ok(place.y + dy < HEIGHT);
    }
  }
  for (const count of [2, 3]) {
    for (const place of routePlaces(count)) {
      assert.ok(place.y - place.h / 2 > 320);
      assert.ok(place.y + place.h / 2 < 693);
    }
  }
});
await test("salvage and equipment previews keep role details separate", () => {
  const state = start(123, rulesVersion);
  for (const card of view(state).decisions) {
    assert.ok(card.positions?.name);
    assert.ok(card.positions?.raft);
    assert.ok(card.positions?.water);
    assert.deepEqual(card.effect, card.moves[0]?.detail);
  }
  const held = {
    id: "bell" as const,
    name: "Wreck bell",
    raft: "Raft effect.",
    water: "Water effect.",
  };
  assert.deepEqual(equipmentCard(held, false, [], true).positions, {
    name: held.name,
    raft: held.raft,
    water: held.water,
  });
});

await test("sound reacts once to a confirmed public change, not polling or reload", () => {
  const initial = view(start(912));
  assert.deepEqual(voyageCues(undefined, initial), []);
  assert.deepEqual(voyageCues({ ...initial, mode: "join" }, initial), []);
  assert.deepEqual(voyageCues(initial, { ...initial, busy: true }), []);
  const boarded = {
    ...initial,
    mode: "cards" as const,
    hull: initial.hull - 1,
    crew: initial.crew.map((s, i) =>
      i === 1 ? { ...s, cold: s.cold + 1 } : s,
    ),
  };
  assert.deepEqual(
    voyageCues(initial, boarded).map((p) => p.cue),
    ["hull-hit", "cold", "splash"],
  );
  assert.deepEqual(voyageCues(boarded, { ...boarded }), []);
  const lost = { ...boarded, mode: "lost" as const, hull: 0 };
  assert.ok(voyageCues(boarded, lost).some((p) => p.cue === "defeat"));
  assert.deepEqual(voyageCues(lost, lost), []);
});

await test("motion feedback reveals only new public plays and uses confirmed resource destinations", () => {
  const first = start(0);
  const board = playWithBots(first, "spar", 1).state;
  const cards = playWithBots(board, "swim-2", 1).state;
  const action = botMove(cards, 0);
  assert.ok(action);
  const next = playWithBots(cards, action.id, 1).state;
  const prior = view(cards);
  const current = view(next);
  assert.ok(current.plays.length > 0);
  for (const play of current.plays) {
    assert.equal(newPublicPlay(prior, current, play), true);
    assert.equal(newPublicPlay(current, current, play), false);
    assert.equal(newPublicPlay(undefined, current, play), false);
    assert.equal(
      newPublicPlay({ ...prior, tide: prior.tide - 1 }, current, play),
      false,
    );
    assert.equal(
      newPublicPlay({ ...prior, mode: "join" }, current, play),
      false,
    );
  }
  assert.deepEqual(
    resourceImpact({ sailor: null, resource: "hull", amount: -1 }),
    { destination: { x: 159, y: 239 }, favorable: false },
  );
  assert.deepEqual(
    resourceImpact({ sailor: 2, resource: "cold", amount: -2 }),
    { destination: { x: 100, y: 833 }, favorable: true },
  );
  assert.equal(
    resourceImpact({ sailor: 1, resource: "ration", amount: 0 }),
    undefined,
  );
  assert.equal(
    resourceImpact({ sailor: null, resource: "brace", amount: 2 })?.favorable,
    true,
  );
});
