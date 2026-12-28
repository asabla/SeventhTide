import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Box3 } from "three";

await test("the exported launch retains the separate moving parts of the rig", async () => {
  const data = await readFile(
    new URL("../web/assets/launch.glb", import.meta.url),
  );
  const { scene } = await new GLTFLoader().parseAsync(
    new Uint8Array(data).buffer,
    "",
  );
  const planks = Array.from(
    { length: 11 },
    (_, i) => "Plank" + String(i).padStart(2, "0"),
  );
  for (const name of ["Lantern", "Needle", ...planks]) {
    const part = scene.getObjectByName(name);
    assert.ok(part, name);
    assert.ok(!new Box3().setFromObject(part).isEmpty(), name);
  }
});
