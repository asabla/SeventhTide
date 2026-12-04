import assert from "node:assert/strict";
import {
  creaturePressure,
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
  console.log(
    `${checked} creature decisions agree with Bend on pressure and counter positions.`,
  );
}
