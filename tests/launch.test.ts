import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
  BufferAttribute,
  Box3,
  Mesh,
  MeshStandardMaterial,
  BufferGeometry,
} from "three";

await test("each deck board has full-width relief and maps its strip of the oak painting", async () => {
  const data = await readFile(
    new URL("../web/assets/launch.glb", import.meta.url),
  );
  const { scene } = await new GLTFLoader().parseAsync(
    new Uint8Array(data).buffer,
    "",
  );
  let edge = 0;
  for (const name of ["Strake0", "Strake1", "Strake2"]) {
    const part = scene.getObjectByName(name);
    assert.ok(part instanceof Mesh, name);
    assert.ok(part.material instanceof MeshStandardMaterial);
    assert.equal(part.material.name, "Timber");
    const { min, max } = new Box3().setFromObject(part);
    assert.ok(max.x - min.x > 16.3 && max.z - min.z > 0.06, name);
    const geometry: unknown = part.geometry;
    assert.ok(geometry instanceof BufferGeometry);
    const uv: unknown = geometry.getAttribute("uv");
    assert.ok(uv instanceof BufferAttribute);
    let left = 1,
      right = 0,
      top = 1,
      bottom = 0;
    for (let i = 0; i < uv.count; i++) {
      left = Math.min(left, uv.getX(i));
      right = Math.max(right, uv.getX(i));
      top = Math.min(top, uv.getY(i));
      bottom = Math.max(bottom, uv.getY(i));
    }
    assert.ok(Math.abs(left) < 1e-6);
    assert.ok(Math.abs(right - 1) < 1e-6);
    assert.ok(Math.abs(top - edge) < 0.005);
    assert.ok(bottom > top);
    edge = bottom;
  }
  assert.ok(Math.abs(edge - 1) < 1e-6);
});
