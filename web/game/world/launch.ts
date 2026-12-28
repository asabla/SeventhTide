import {
  AdditiveBlending,
  CanvasTexture,
  CircleGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  PointLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import hullUrl from "../../assets/launch.glb?url";
import { finishLaunch } from "./materials.ts";
import { atlantic } from "./atlantic.ts";
import { approachWeather, weatherProfile } from "../weather-plan.ts";
import type { GameView } from "../model.ts";

import { compass, halo } from "./paint.ts";
function bezel() {
  const map = new CanvasTexture(compass());
  map.colorSpace = SRGBColorSpace;
  const dial = new Mesh(
    new CircleGeometry(0.517, 64),
    new MeshBasicMaterial({ map }),
  );
  dial.position.set(5.31, 2.1, 0.37);
  return dial;
}

function lanternGlow() {
  const map = new CanvasTexture(halo());
  map.colorSpace = SRGBColorSpace;
  const glow = new Sprite(
    new SpriteMaterial({ map, blending: AdditiveBlending, depthWrite: false }),
  );
  glow.scale.set(3.2, 3.2, 1);
  glow.position.set(0, -0.7, 0.45);
  return glow;
}

export async function buildWorld() {
  const { scene: raft } = await new GLTFLoader().loadAsync(hullUrl);
  finishLaunch(raft);
  const sea = atlantic();
  const world = new Group();
  const moon = new DirectionalLight(0xb1deff, 2);
  moon.position.set(4, 6, 6);
  const sky = new HemisphereLight(0xd0eaff, 0x795648, 1.32);
  function part(name: string) {
    const piece = raft.getObjectByName(name);
    if (!piece) throw new Error("Missing " + name);
    return piece;
  }
  const lamp = part("Lantern");
  const needle = part("Needle");
  const planks = [0, 10, 1, 9, 2].map((n) =>
    part("Plank" + String(n).padStart(2, "0")),
  );
  const flame = new PointLight(0xff9b39, 5, 7, 1.5);
  flame.position.set(0.13, -0.7, 0.37);
  const glow = lanternGlow();
  lamp.add(flame, glow);
  raft.add(bezel());
  world.add(sea.sea, raft, sky, moon);
  let t = 0,
    w = weatherProfile(undefined),
    target = w,
    damage = 0,
    bearing = 0;
  return {
    world,
    dispose: () => sea.dispose(),
    sync(v: GameView) {
      target = weatherProfile(v);
      damage = v.mode === "setup" ? 0 : 5 - v.hull;
      bearing = ((v.tide - 1) * Math.PI) / 4;
    },
    tick(dt: number, reduced: boolean) {
      if (!reduced) t += dt;
      w = approachWeather(w, target, reduced ? 10 : dt);
      const movement = reduced ? 0 : 0.24 + w.surge;
      const swing = Math.sin(t * 1.9) * movement;
      const flicker =
        1 + movement * (Math.sin(t * 8) * 0.081 + Math.sin(t * 21) * 0.05);
      flame.intensity = flicker * (2 + w.lantern * 8);
      glow.material.opacity = flicker * (0.52 + w.lantern * 0.56);
      moon.intensity = 2.1 + w.dawn * 1.5 - w.shadow;
      raft.rotation.z = swing * 0.007;
      raft.position.y = 0.033 * movement * Math.sin(t * 1.37);
      lamp.rotation.z = 0.12 * swing;
      needle.rotation.z +=
        (-bearing + swing * 0.072 - needle.rotation.z) *
        (reduced ? 1 : 1 - Math.exp(-dt * 5));
      planks.forEach((p, i) => {
        const gap = i < damage ? (i % 2 === 0 ? -1 : 1) : 0;
        p.rotation.z +=
          (gap * 0.048 - p.rotation.z) * (reduced ? 1 : 1 - Math.exp(-5 * dt));
        p.position.x = gap * 0.2;
      });
      sea.update(t, w);
    },
  };
}
