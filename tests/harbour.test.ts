import assert from "node:assert/strict";
import test from "node:test";
import { characterIds, rulesVersion } from "@seventh-tide/rules";
import { rescueObjective, specialties } from "../web/game/harbour.ts";

await test("harbour teaches the rescue conditions for the actual rules version", () => {
  assert.match(
    rescueObjective(rulesVersion).destination,
    /breakers, then crossing/,
  );
  assert.match(
    rescueObjective(rulesVersion).failure,
    /end of each watch: 0 hull or any sailor at 5\+ cold/,
  );
  assert.match(
    rescueObjective(rulesVersion).action,
    /Signature: 1 use · Profession: 2 uses/,
  );
  assert.doesNotMatch(rescueObjective(1).destination, /crossing/);
  assert.doesNotMatch(rescueObjective(26).action, /Profession/);
});

await test("every sailor shows a truthful specialty without suggesting an unavailable profession", () => {
  for (const id of characterIds)
    assert.ok(specialties(id, rulesVersion).length);
  assert.deepEqual(specialties("mara", rulesVersion), ["Brace", "Warmth"]);
  assert.deepEqual(specialties("ivo", rulesVersion), ["Repair"]);
  assert.deepEqual(specialties("nell", rulesVersion), ["Brace", "Warmth"]);
  assert.deepEqual(specialties("nell", 23), ["Warmth"]);
  assert.deepEqual(specialties("ruth", rulesVersion), ["Warmth", "Supplies"]);
});
