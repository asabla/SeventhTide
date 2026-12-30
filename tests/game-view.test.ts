import { handReading, rigOrders, tagEffect } from "../web/game/hand-reading.ts";
import {
  DECISION_BOTTOM,
  decisionPlace,
  requirementPlace,
} from "../web/game/course-layout.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  start,
  play as commitMove,
  previewActions,
  rulesVersion,
  type Voyage,
} from "@seventh-tide/rules";
import { botMove, playWithBots, seatMoves } from "@seventh-tide/rules/crew";
import {
  projectGame,
  routeDanger,
  routeLines,
  equipmentCard,
  salvageReadings,
} from "../web/game/model.ts";
import { objective } from "../web/game/table-reading.ts";
import { playPreview } from "../web/game/play-preview.ts";
import {
  buoyClueCue,
  panAt,
  selectionCue,
  voyageCues,
} from "../web/game/audio-plan.ts";
import {
  newPublicPlay,
  publicArrivals,
  publicPlayTiming,
} from "../web/game/motion-plan.ts";
import {
  handPlaces,
  sailorPlace,
  refitPlaces,
  decisionPlaces,
  playReceiptPlace,
  insidePlayArea,
  dragGrip,
  dragPosition,
  TIDE_ROW,
  PLAY_X,
  HAND_LIFT,
  HAND_EDGE,
  TABLEAU_WIDTH,
  TABLEAU_HEIGHT,
  DROP_MARGIN,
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
              ...projection.rigMoves.map((m) => m.id),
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
        assert.ok(++steps <= 43);
      }
      assert.equal(view(state).mode, state.phase);
    }
  for (const mode of ["salvage", "board", "cards", "event", "recover"])
    assert.ok(modes.has(mode), mode);
});
await test("salvage readings match immediate public outcomes for every opening supply", () => {
  for (const version of [1, 2, 10, 11, rulesVersion]) {
    const offered = new Set<string>();
    for (let seed = 0; seed < 24; seed++) {
      const state = start(seed * 7123 + 123, version);
      const decision = view(state);
      for (const card of decision.decisions) {
        offered.add(card.key);
        const next = commitMove(state, card.key);
        assert.deepEqual(card.salvageReadings, [
          {
            resource: "hull",
            label: "Hull",
            before: state.hull,
            after: next.hull,
          },
          {
            resource: "cold",
            label: "Cold each",
            before: state.crew[0]?.cold,
            after: next.crew[0]?.cold,
          },
          {
            resource: "ration",
            label: "Rations each",
            before: state.crew[0]?.food,
            after: next.crew[0]?.food,
          },
        ]);
        for (let seat = 0; seat < state.crew.length; seat++) {
          assert.equal(next.crew[seat]?.cold, card.salvageReadings?.[1]?.after);
          assert.equal(next.crew[seat]?.food, card.salvageReadings?.[2]?.after);
        }
        assert.equal(Boolean(card.positions), version >= 2);
      }
      assert.deepEqual(previewActions(state, []), {});
      assert.equal(salvageReadings(state, undefined), undefined);
      assert.equal(
        salvageReadings(state, [{ resource: "cold", sailor: 1, amount: 1 }]),
        undefined,
      );
    }
    assert.deepEqual([...offered].toSorted(), ["canvas", "locker", "spar"]);
  }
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
await test("the middle receipt belongs to the viewing sailor and layouts remain inside the scene", () => {
  for (let me = 0; me < 4; me++) {
    const receipts = [0, 1, 2, 3]
      .map((actor) => playReceiptPlace(me, actor, 4))
      .toSorted((a, b) => a.x - b.x);
    for (const [i, r] of receipts.entries()) {
      assert.ok(r.x - r.w / 2 >= 0 && r.x + r.w / 2 <= WIDTH);
      if (i) assert.ok(r.x - (receipts[i - 1]?.x ?? Infinity) > r.w);
    }
  }
  for (let local = 0; local < 3; local++) {
    const seats = [0, 1, 2].map((seat) => playReceiptPlace(local, seat).x);
    assert.equal(seats[local], seats.toSorted((a, b) => a - b)[1]);
    assert.equal(new Set(seats).size, 3);
  }
  for (const place of [...handPlaces(2), ...decisionPlaces(3)]) {
    assert.ok(place.x - place.w / 2 > 65);
    assert.ok(place.x + place.w / 2 < WIDTH);
    assert.ok(place.y - place.h / 2 > 0);
    assert.ok(place.y + place.h / 2 < HEIGHT);
  }
  assert.ok(insidePlayArea(PLAY_X, TIDE_ROW));
  assert.ok(!insidePlayArea(790, 798));
  assert.ok(!insidePlayArea(1070, 446));
  assert.ok(!insidePlayArea(940, 610));
  assert.ok(!insidePlayArea(541, TIDE_ROW));
  assert.ok(!insidePlayArea(1035, TIDE_ROW));
});
await test("the fanned hand clears the portraits, play area and lower edge on lift", () => {
  for (const count of [1, 2, 3]) {
    const last = sailorPlace(3, 4);
    let right = 0;
    for (const place of handPlaces(count)) {
      const angle = Math.abs(place.angle);
      const dx = (place.w * Math.cos(angle) + place.h * Math.sin(angle)) / 2;
      const dy = (place.h * Math.cos(angle) + place.w * Math.sin(angle)) / 2;
      const halfWidth = Math.max(dx, (place.w * 1.035) / 2);
      assert.ok(place.x - halfWidth >= right + 20);
      right = place.x + halfWidth;
      assert.ok(right < WIDTH - (count === 3 ? 300 : 420));
      assert.ok(place.y + dy <= HAND_EDGE - 36);
      const lifted = place.y - (place.h * 1.035) / 2 - HAND_LIFT - 13;
      assert.ok(lifted > last.y + last.h / 2);
      assert.ok(lifted > TIDE_ROW + TABLEAU_HEIGHT / 2 + 20);
      assert.ok(!insidePlayArea(place.x, place.y - dy - HAND_LIFT));
    }
  }
});

await test("both payment options clear the lifted hand and each other", () => {
  const { replace, keep, width } = refitPlaces;
  const half = (width * 1.035) / 2;
  const last = handPlaces(2)[1];
  assert.ok(last);
  assert.ok(last.x + last.w * 0.52 + 20 < replace - half);
  assert.ok(replace + half < keep - half);
  assert.ok(keep + half < WIDTH);
});

await test("the salvage and recovery choices stay clear of each other", () => {
  for (const count of [1, 2, 3, 4, 5]) {
    let edge = 40;
    for (const { x, y, w, h, angle } of decisionPlaces(count)) {
      const dx =
        Math.max(
          w * 1.035,
          w * Math.cos(angle) + h * Math.abs(Math.sin(angle)),
        ) / 2;
      const dy =
        Math.max(
          h * 1.035,
          h * Math.cos(angle) + w * Math.abs(Math.sin(angle)),
        ) / 2;
      assert.ok(x - dx > edge);
      edge = x + dx;
      assert.ok(edge < 1025);
      assert.ok(y - dy - 24 > 320);
      assert.ok(y + dy < HEIGHT);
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

await test("motion feedback reveals only new public plays", () => {
  const first = start(0);
  const board = playWithBots(
    playWithBots(first, "spar", 1).state,
    "course-open",
    1,
  ).state;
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
});

await test("the three plays settle below all legal course cards", () => {
  for (const local of [0, 1, 2]) {
    let right = 0;
    for (const { x, y, w, h } of [0, 1, 2]
      .map((a) => playReceiptPlace(local, a))
      .toSorted((a, b) => a.x - b.x)) {
      assert.ok(x - w / 2 >= right + 24);
      right = x + w / 2;
      assert.ok(right <= WIDTH - 24);
      assert.ok(y + h / 2 <= HEIGHT - 32);
      for (let count = 1; count <= 5; count++)
        for (let i = 0; i < count; i++) {
          const plate = decisionPlace(i, count);
          assert.ok(
            plate.y + plate.h / 2 + (plate.w * Math.abs(plate.angle)) / 2 <
              y - h / 2 - 7 - 10,
          );
        }
    }
  }
});
await test("the fanned hand plays one cue per lift, switch or return", () => {
  const hand = view(
    "spar course-refuge swim-0"
      .split(" ")
      .reduce(commitMove, start(1401181143, 32)),
  );
  const [first, second] = hand.hand;
  assert.ok(first && second);
  const lift = selectionCue(hand, "", first.key);
  const swap = selectionCue(hand, first.key, second.key);
  const back = selectionCue(hand, second.key, "");
  assert.equal(panAt(PLAY_X), 0);
  assert.equal(lift?.cue, "tag-lift");
  assert.equal(swap?.cue, "tag-lift");
  assert.equal(back?.cue, "tag-return");
  assert.ok(
    lift?.pan &&
      swap?.pan &&
      lift.pan < 0 &&
      swap.pan === panAt(handPlaces(2)[1]?.x) &&
      lift.pan < swap.pan &&
      swap.pan < 1,
  );
  assert.equal(swap?.pan, back?.pan);
  assert.equal(selectionCue(hand, first.key, first.key), undefined);
  assert.equal(selectionCue(hand, "", ""), undefined);
  assert.equal(selectionCue(hand, first.key, "lash-0")?.cue, "lift");
});

await test("new seat-specific foley distinguishes cards and actions and includes confirmed net-zero exchanges", () => {
  const state = start(0);
  const cards = view(
    playWithBots(
      playWithBots(playWithBots(state, "spar", 1).state, "course-open", 1)
        .state,
      "swim-2",
      1,
    ).state,
  );
  const next = {
    ...cards,
    plays: [
      {
        actor: 1,
        id: "lash-1",
        name: "Lash",
        changes: [{ sailor: null, resource: "hull", amount: 1 }],
        markedChannel: false,
      },
      {
        actor: 2,
        id: "hook-2",
        name: "Hook",
        card: "hook",
        changes: [
          { sailor: null, resource: "hull", amount: -1 },
          { sailor: 2, resource: "cold", amount: -1 },
        ],
        markedChannel: false,
      },
    ],
  } satisfies typeof cards;
  const arrivalBatch = publicArrivals(cards, next);
  assert.equal(arrivalBatch.length, 2);
  assert.deepEqual(publicArrivals(next, next), []);
  const partial = { ...cards, plays: next.plays.slice(0, 1) };
  assert.deepEqual(
    publicArrivals(partial, next).map((a) => a.timing),
    [publicPlayTiming(0, false, true)],
  );
  const localFirst = { ...next, me: 1 };
  assert.deepEqual(
    publicArrivals({ ...cards, me: 1 }, localFirst).map((a) => a.timing),
    [publicPlayTiming(0, true, false), publicPlayTiming(0, false, true)],
  );
  const event = { ...next, mode: "event" as const, requirements: [] };
  const planned = voyageCues(cards, event);
  const left = playReceiptPlace(event.me, 1);
  const right = playReceiptPlace(event.me, 2);
  assert.deepEqual(
    planned.slice(0, 2).map(({ cue, pan }) => ({ cue, pan })),
    [
      { cue: "medallion", pan: panAt(left.x) },
      { cue: "flip", pan: panAt(right.x) },
    ],
  );
  assert.equal(
    planned.find((p) => p.cue === "repair")?.delay,
    publicPlayTiming(0, false, false).impact / 1000,
  );
  assert.equal(
    planned.find((p) => p.cue === "hull-hit")?.delay,
    publicPlayTiming(1, false, true).impact / 1000,
  );
  assert.equal(
    planned.find((p) => p.cue === "warmth")?.delay,
    (publicPlayTiming(1, false, true).impact + 65) / 1000,
  );
  assert.equal(planned.find((p) => p.cue === "repair")?.pan, panAt(left.x));
  assert.equal(planned.find((p) => p.cue === "warmth")?.pan, panAt(right.x));
  const waiting = voyageCues(cards, { ...next, moves: [] });
  assert.deepEqual(
    waiting.slice(0, 2).map((p) => p.pan),
    handPlaces(2).map((slot) => panAt(slot.x)),
  );
  const hidden = voyageCues(cards, {
    ...event,
    requirements: [
      {
        id: "pry",
        route: true,
        state: "locked",
        name: "Pry",
        detail: "",
        timing: "",
      },
    ],
  });
  assert.equal(hidden.find((p) => p.cue === "repair")?.pan, 0);
  assert.deepEqual(voyageCues(next, next), []);
});

await test("the audible buoy clue plays once when the card phase begins and not on a repeated route snapshot", () => {
  const before = view(start(912));
  const clue = "Bell rings → Two chain knocks";
  const cards = {
    ...before,
    mode: "cards" as const,
    title: "The bell buoy",
    clue,
  };
  assert.equal(objective(cards), clue);
  assert.equal(buoyClueCue(clue), "buoy-echo");
  assert.equal(buoyClueCue("Two chain knocks → Bell rings"), "buoy-chain");
  assert.equal(buoyClueCue("Safe channel marked"), undefined);
  assert.ok(voyageCues(before, cards).some((cue) => cue.cue === "buoy-echo"));
  assert.ok(
    !voyageCues(cards, { ...cards, mode: "event" }).some(
      (cue) => cue.cue === "buoy-echo",
    ),
  );
});

await test("card grip keeps a bounded offset until the pointer reaches the visible play corners", () => {
  const grip = dragGrip({ x: 800, y: 810 }, { x: 990, y: 995 });
  assert.deepEqual(grip, { x: -90, y: -100 });
  assert.ok(
    !insidePlayArea(PLAY_X, TIDE_ROW - TABLEAU_HEIGHT / 2 - DROP_MARGIN - 1),
  );
  assert.ok(
    !insidePlayArea(PLAY_X, TIDE_ROW + TABLEAU_HEIGHT / 2 + DROP_MARGIN + 1),
  );
  const outer = {
    x: PLAY_X + TABLEAU_WIDTH / 2 + DROP_MARGIN + 1,
    y: TIDE_ROW,
  };
  assert.deepEqual(dragPosition(outer, grip), {
    x: outer.x - 90,
    y: outer.y - 100,
    over: false,
    snap: 0,
  });
  const edge = { x: outer.x - 1, y: TIDE_ROW };
  assert.deepEqual(dragPosition(edge, grip), {
    x: edge.x + grip.x,
    y: edge.y + grip.y,
    over: true,
    snap: 0,
  });
  const half = dragPosition(
    { x: PLAY_X + (TABLEAU_WIDTH / 2 + DROP_MARGIN) / 2, y: TIDE_ROW },
    grip,
  );
  assert.equal(half.snap, 0.25);
  assert.deepEqual(dragPosition({ x: PLAY_X, y: TIDE_ROW }, grip), {
    x: PLAY_X,
    y: TIDE_ROW,
    over: true,
    snap: 1,
  });
});

await test("selected card forecasts show only immediate authorized changes and leave live values intact", () => {
  let checked = 0,
    choices = 0;
  for (let seed = 0; seed < 24; seed++) {
    let state = start(seed * 7123 + 123);
    for (let i = 0; i < 3; i++) {
      const move = seatMoves(state, 0, 1)[0];
      assert.ok(move);
      state = playWithBots(state, move.id, 1).state;
    }
    assert.equal(state.phase, "cards");
    const current = view(state);
    for (const card of [...current.hand, ...current.tools]) {
      const preview = playPreview(current, card);
      if (!card.moves.length) {
        assert.equal(preview, undefined);
        continue;
      }
      assert.equal(playPreview({ ...current, busy: true }, card), undefined);
      assert.equal(playPreview({ ...current, moves: [] }, card), undefined);
      if (card.moves.length > 1) {
        assert.equal(preview?.kind, "choice");
        choices++;
        continue;
      }
      const move = card.moves[0];
      assert.ok(move && preview?.kind === "readings");
      const next = commitMove(state, move.id);
      assert.deepEqual(
        preview.readings.map((r) => r.change),
        current.actionPreviews[move.id],
      );
      for (const r of preview.readings) {
        const sailor = r.change.sailor;
        const after =
          r.change.resource === "hull"
            ? next.hull
            : r.change.resource === "brace"
              ? next.guard
              : sailor === null
                ? undefined
                : r.change.resource === "cold"
                  ? next.crew[sailor]?.cold
                  : next.crew[sailor]?.food;
        assert.equal(r.after, after);
        assert.equal(r.after - r.before, r.change.amount);
      }
      assert.deepEqual(view(state), current);
      checked++;
    }
  }
  assert.ok(checked > 60 && choices > 0);
});

await test("route illustrations, raised cards and locked notices have distinct places", () => {
  for (let count = 1; count <= 5; count++) {
    let edge = 0;
    for (let i = 0; i < count; i++) {
      const p = decisionPlace(i, count);
      const extent = Math.max(p.w * 1.035, p.w + Math.abs(p.angle) * p.h) / 2;
      assert.ok(p.x - extent >= edge + 24);
      edge = p.x + extent;
      assert.ok(edge < WIDTH);
      const active = decisionPlace(i, count, true);
      // Include the 3.5% focus enlargement and the hover lift.
      assert.ok(active.y - (active.h * 1.035) / 2 - 13 > DECISION_BOTTOM + 8);
      for (let locked = 1; locked <= 3; locked++)
        for (let j = 0; j < locked; j++) {
          const n = requirementPlace(j, locked);
          assert.ok(n.x - n.w / 2 >= 0 && n.x + n.w / 2 <= WIDTH);
          assert.ok(n.y + n.h / 2 < HEIGHT);
          assert.ok(
            n.y - n.h / 2 >= p.y + p.h / 2 + (Math.abs(p.angle) * p.w) / 2 + 16,
          );
        }
    }
  }
});
await test("landscape stage maps card drag and route placements to the same visible table", async () => {
  const { landscapePresentation } = await import("../web/game/layout.ts");
  assert.equal(WIDTH / HEIGHT, 16 / 9);
  assert.equal(landscapePresentation(null), "game");
  assert.equal(landscapePresentation("game"), "game");
  assert.equal(landscapePresentation("ledger"), "ledger");
  assert.ok(insidePlayArea(PLAY_X, TIDE_ROW));
  for (const place of [...handPlaces(2), ...decisionPlaces(3)]) {
    assert.ok(place.y + place.h / 2 < HEIGHT);
    assert.ok(place.y - place.h / 2 > 82);
  }
});

await test("food and targeted equipment identify the exact recipient, including zero benefit", async () => {
  const { moveRecipient } = await import("../web/game/model.ts");
  const crew = view(start(123, rulesVersion)).crew;
  for (const [seat, sailor] of crew.entries()) {
    for (const action of ["feed", "wrap", "sling"]) {
      assert.equal(moveRecipient(action + "-2-" + seat, crew), sailor);
    }
  }
  const four = view(start(123, 35, ["mara", "ivo", "nell", "ada"])).crew;
  assert.equal(moveRecipient("feed-0-3", four)?.name, "Ada");
  assert.equal(moveRecipient("wrap-3-1", four)?.name, "Ivo");
  for (const id of ["line-0-keep", "hook-1", "feed-1-3", "swim-1", ""]) {
    assert.equal(moveRecipient(id, crew), undefined);
  }
});

await test("the horizon keeps the channel clue and reacts to each public rig", () => {
  const v = view(start(123));
  const sighting = {
    id: "maw",
    state: "gripping",
    name: "The Iron Maw",
    marker: "warning",
    counter: "Boathook",
    detail: "Grips the raft",
    adverse: true,
  } as const;
  const cue = (line: boolean, hook: boolean) =>
    objective({ ...v, sighting: { ...sighting, tackle: { line, hook } } });
  assert.match(cue(false, false), /both tools/);
  assert.match(cue(true, false), /raft tackle/);
  assert.match(cue(false, true), /water line/);
  assert.match(cue(true, true), /Both tools are set/);
  const forecast = "The swimmer can mark the channel with Sounding line.";
  assert.equal(
    objective({
      ...v,
      title: "The glass sea",
      forecast,
      sighting: { ...sighting, state: "following" },
    }),
    forecast,
  );
});
await test("the Iron Maw tags separate the swimmer's relief from the actor's watch risk and the optional retention cost", () => {
  const history =
    "spar course-wreck swim-0 lantern-0 bell-1 mitts-2 hull swim-2 feed-0-0 hook-1 patch-2 keep-gear swim-0 line-0 wrap-1-0 lull-2 chain swim-1 cask-0 belt-1 craftnell-2 haul-locker rig-screen swim-0 anchor-0 feed-1-2 lash-2 dive swim-1";
  const state = history
    .split(" ")
    .reduce((s, id) => commitMove(s, id), start(43, 34));
  const current = view(state);
  const line = current.hand.find((c) => c.key.startsWith("line:"));
  assert.ok(line);
  const initial = handReading(current);
  assert.match(initial.detail, /Ivo has 3 cold/);
  const jobs = rigOrders(current);
  assert.equal(jobs.length, 2);
  assert.match(jobs[0] ?? "", /Ivo in water · Sounding line/);
  assert.match(jobs[1] ?? "", /On raft · Boathook/);
  const one = commitMove(state, "line-0");
  assert.deepEqual(rigOrders(view(one)), jobs);
  assert.deepEqual(rigOrders(view(commitMove(one, "line-1"))), [jobs[1]]);
  assert.deepEqual(
    rigOrders(view(commitMove(commitMove(one, "line-1"), "block-2"))),
    [],
  );
  assert.match(initial.caution, /No safe course yet/);
  assert.equal(tagEffect(current, line), "Ivo sheds 1 cold.");
  const selected = handReading(current, line);
  assert.match(selected.mark, /Mara 4 → 5 cold \/ fatal at watch end/);
  assert.match(selected.detail, /Ivo drops to 2 cold/);
  assert.match(selected.caution, /No safe course yet/);
  assert.equal(selected.order, "Keep or replace");
  assert.equal(
    handReading(current, {
      ...line,
      moves: line.moves.filter((m) => !m.retain),
    }).order,
    "Review replacement",
  );
  assert.doesNotMatch(selected.detail, /ration/);
  assert.equal(
    handReading(current, { ...line, moves: [], restriction: "Not available" })
      .order,
    "",
  );
  assert.equal(handReading(current).mark, initial.mark);
});
