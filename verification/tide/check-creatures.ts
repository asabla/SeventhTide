import assert from "node:assert/strict";
import {
  creaturePressure,
  gripTool,
  wakeTool,
  underRaft,
  secondWake,
  encounterRequirements,
  counterRulesVersion,
  manualCounter,
  courseCreature,
  start,
  moves,
  play,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";

export function checkCreatures(call: BendCall) {
  let checked = 0;
  const scenarios = [
    ["course-wreck", "IronMaw"],
    ["course-refuge", "LanternMimic"],
    ["course-open", "DrownedChoir"],
  ] as const;
  for (const [course, model] of scenarios) {
    const creature = courseCreature(course);
    assert.ok(creature);
    for (const closing of [false, true])
      for (const guard of [0, 1, 2, 3])
        for (const stock of [0, 1, 2]) {
          const expected = call(
            "creature_pressure",
            tag(model),
            closing,
            guard,
            stock,
          );
          record(expected);
          assert.deepEqual(
            creaturePressure(creature.id, closing, guard, stock),
            {
              hull: expected.hull,
              ration: expected.ration,
              cold: expected.cold,
            },
          );
          checked++;
        }
    const cards = [
      ["hook", "Hook"],
      ["lantern", "Lantern"],
      ["bell", "Bell"],
      ["patch", "Other"],
    ] as const;
    for (const [card, counter] of cards)
      for (const water of [false, true]) {
        const opening = start(11, 28);
        const salvage = opening.salvage[0];
        assert.ok(salvage);
        const board: Voyage = [salvage.id, course, "swim-0"].reduce<Voyage>(
          play,
          opening,
        );
        const later: Voyage = {
          ...board,
          tide: 2,
          creatureFollowing: true,
          creatureClosing: true,
        };
        const seat = water ? 0 : 1;
        assert.ok(later.deck);
        later.deck.hands[seat] = [card, "line"];
        const choice = moves(later).find((m) => m.id === card + "-" + seat);
        assert.ok(choice);
        const after = play(later, choice.id);
        assert.equal(
          Boolean(after.plays.at(-1)?.luredCreature),
          call("creature_counter", tag(model), tag(counter), water),
        );
        checked++;
      }
  }
  const counterTools = [
    ["line", "LineTool"],
    ["anchor", "AnchorTool"],
    ["hook", "HookTool"],
    ["block", "BlockTool"],
    ["bell", "BellTool"],
    ["iron", "IronTool"],
    ["patch", "OtherTool"],
  ] as const;
  for (const version of [counterRulesVersion - 1, counterRulesVersion])
    for (const [card, tool] of counterTools)
      for (const water of [true, false]) {
        const grip = call("grip_tool", version, tag(tool), water);
        const wake = call("wake_tool", version, tag(tool), water);
        assert.equal(gripTool(version, card, water), grip);
        assert.equal(wakeTool(version, card, water), wake);
        for (const title of [
          "Something under the raft",
          "The second wake",
        ] as const) {
          const initial = start(96, version);
          const salvage = initial.salvage[0];
          assert.ok(salvage);
          const startState = [salvage.id, "course-wreck", "swim-0"].reduce(
            play,
            initial,
          );
          startState.crew.forEach((p) => (p.food = 2));
          const event = startState.events[0];
          assert.ok(event && startState.deck);
          startState.events[0] = [
            title,
            event[1],
            event[2],
            event[3],
            event[4],
          ];
          const seat = water ? 0 : 1;
          startState.deck.hands[seat] = [card];
          const publicBefore = encounterRequirements(startState);
          const first = play(startState, card + "-" + seat);
          if (title === "Something under the raft") {
            const actual = underRaft(first);
            assert.ok(actual);
            assert.equal(water ? actual.line : actual.hook, grip);
          } else assert.equal(secondWake(first) === "drawn-off", wake);
          // Neither the public prerequisite nor the alternate's name exposes the held hand.
          const empty = structuredClone(startState);
          assert.ok(empty.deck);
          empty.deck.hands[seat] = [];
          assert.deepEqual(encounterRequirements(empty), publicBefore);
          checked++;
        }
      }
  for (const version of [counterRulesVersion - 1, counterRulesVersion])
    for (const [action, model] of [
      ["sound", "RigByHand"],
      ["lash", "LashAndKnock"],
      ["float", "OtherManual"],
    ] as const)
      for (const water of [true, false]) {
        assert.equal(
          manualCounter(version, action, water),
          call("manual_counter", version, tag(model), water),
        );
        checked++;
      }
  for (const version of [counterRulesVersion - 1, counterRulesVersion]) {
    const initial = start(96, version);
    const salvage = initial.salvage[0];
    assert.ok(salvage);
    const base = [salvage.id, "course-wreck", "swim-0"].reduce(play, initial);
    const event = base.events[0];
    assert.ok(event && base.deck);
    base.events[0] = [
      "Something under the raft",
      event[1],
      event[2],
      event[3],
      event[4],
    ];
    base.deck.hands[0] = ["patch"];
    base.deck.hands[1] = ["hook"];
    const current = version === counterRulesVersion;
    assert.equal(
      moves(base).some((m) => m.id === "sound-0"),
      current,
    );
    const rig = play(base, current ? "sound-0" : "float-0");
    assert.equal(underRaft(rig)?.line, current);
    if (current) {
      assert.equal(rig.guard, base.guard + 1);
      assert.equal(rig.crew[0]?.cold, (base.crew[0]?.cold ?? 0) + 1);
    }
    const ready = ["hook-1", "lash-2"].reduce(play, rig);
    assert.equal(
      moves(ready).some((m) => m.id === "pry"),
      current,
    );
    if (current) assert.equal(play(ready, "pry").creatureFollowing, false);
    base.events[0] = [
      "The second wake",
      event[1],
      event[2],
      event[3],
      event[4],
    ];
    const echo = play(base, "lash-1");
    assert.equal(secondWake(echo) === "drawn-off", current);
    assert.equal(echo.crew[1]?.cold, (base.crew[1]?.cold ?? 0) + 2);
    assert.equal(echo.hull, Math.min(5, base.hull + 1));
    checked += 2;
  }
  console.log(
    `${checked} creature decisions agree with Bend on pressure and counter positions.`,
  );
}
