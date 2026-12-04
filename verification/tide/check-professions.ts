import assert from "node:assert/strict";
import {
  characterIds,
  professionId,
  moves,
  play,
  start,
  isCrewRoster,
  type Voyage,
} from "../../packages/rules/voyage.ts";
import { record, tag, type BendCall } from "./reference.ts";

export function checkProfessions(call: BendCall) {
  const jobs = [
    "Boatswain",
    "Shipwright",
    "Lookout",
    "Rigger",
    "Diver",
    "Steward",
    "Cook",
    "Sailmaker",
    "Linesman",
    "Cooper",
    "Oarsman",
    "CargoMaster",
  ];
  let checked = 0;
  for (const [index, character] of characterIds.entries()) {
    const job = jobs[index];
    assert.ok(job);
    const roster = [
      character,
      ...characterIds.filter((id) => id !== character).slice(0, 2),
    ];
    assert.ok(isCrewRoster(roster));
    const original = start(11, 27, roster);
    const salvage = original.salvage[0];
    assert.ok(salvage);
    for (const water of [false, true]) {
      const cards: Voyage = [
        salvage.id,
        "course-refuge",
        water ? "swim-0" : "swim-1",
      ].reduce<Voyage>(play, original);
      for (const used of [0, 1, 2])
        for (const pending of [false, true])
          for (const hull of [1, 2, 3, 5])
            for (const guard of [0, 1, 2])
              for (const ration of [0, 1]) {
                const state: Voyage = {
                  ...cards,
                  hull,
                  guard,
                  crew: cards.crew.map((s) => ({
                    ...s,
                    cold: 2,
                    food: ration,
                  })),
                  professionUsed: [used, 0, 0],
                  acted: pending ? [] : [0],
                };
                const allowed = call(
                  "profession_available",
                  true,
                  pending,
                  used,
                  tag(job),
                  water,
                  hull,
                  guard,
                  ration,
                );
                const id = professionId(character, 0);
                const choice = moves(state).find((m) => m.id === id);
                assert.equal(
                  Boolean(choice),
                  allowed,
                  JSON.stringify({
                    character,
                    water,
                    used,
                    pending,
                    hull,
                    guard,
                    ration,
                  }),
                );
                if (choice) {
                  const effect = call("profession_effect", tag(job));
                  record(effect);
                  const next = play(state, id);
                  assert.equal(
                    next.hull,
                    call(
                      "signature_resource",
                      call("signature_repair", hull, effect.repair),
                      0,
                      effect.hull_cost,
                    ),
                  );
                  assert.equal(
                    next.guard,
                    call(
                      "signature_resource",
                      guard,
                      effect.brace,
                      effect.brace_cost,
                    ),
                  );
                  for (const [seat, sailor] of next.crew.entries()) {
                    const cost: unknown = seat === 0 ? effect.cold : 0;
                    const individual: unknown =
                      seat === 0
                        ? effect.self_warmth
                        : seat === state.swimmer
                          ? effect.swimmer_warmth
                          : 0;
                    const cold = call(
                      "signature_cold",
                      2,
                      cost,
                      seat === state.swimmer,
                      effect.raft_warmth,
                    );
                    assert.equal(
                      sailor.cold,
                      call("signature_resource", cold, 0, individual),
                    );
                    assert.equal(
                      sailor.food,
                      seat === 0
                        ? call(
                            "signature_resource",
                            ration,
                            effect.ration,
                            effect.ration_cost,
                          )
                        : ration,
                    );
                  }
                  assert.deepEqual(next.professionUsed, [used + 1, 0, 0]);
                  assert.deepEqual(next.acted, [0]);
                  assert.deepEqual(next.signaturesUsed, []);
                  assert.deepEqual(next.deck, state.deck);
                  assert.ok(!moves(next).some((move) => move.id === id));
                }
                checked++;
              }
    }
  }
  console.log(
    `${checked} profession decisions agree with Bend on charges, position, resources and progress.`,
  );
}
