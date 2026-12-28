import {
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import hullUrl from "../../assets/launch.glb?url";
import oakUrl from "../../assets/tarred-oak.webp";
import { atlantic } from "./atlantic.ts";
import { deckPose } from "./deck-pose.ts";

export async function buildWorld() {
  const [{ scene: raft }, wood] = await Promise.all([
    new GLTFLoader().loadAsync(hullUrl),
    new TextureLoader().loadAsync(oakUrl),
  ]);
  wood.flipY = false;
  wood.colorSpace = SRGBColorSpace;
  raft.traverse((obj) => {
    if (
      !(obj instanceof Mesh) ||
      !(obj.material instanceof MeshStandardMaterial)
    )
      return;
    const material = obj.material;
    if (material.name !== "Timber") return;
    material.color.set(0xffffff);
    material.map = material.bumpMap = wood;
    material.bumpScale = 0.025;
    material.roughness = 0.78;
  });
  const sea = atlantic();
  const pose = deckPose();
  const world = new Group();
  const moon = new DirectionalLight(0x9bc7de, 1);
  moon.position.set(1, 7, 2);
  const sky = new HemisphereLight(0xcfdfea, 0x997256, 1.65);
  const fire = new PointLight(0xffa45f, 4, 8);
  world.add(sea.sea, raft, sky, moon, fire);
  return {
    world,
    dispose: () => sea.dispose(),
    sync: pose.sync.bind(pose),
    resize: pose.resize.bind(pose),
    tick(dt: number, reduced: boolean) {
      const { width, height, time, weather, y, roll, light } = pose.tick(
        dt,
        reduced,
      );
      raft.position.y = -y / 90;
      raft.rotation.z = -roll;
      raft.scale.set(width / (16.4 * 90), height / (5.68 * 90), 1);
      fire.position.set(-width / 215, 0, 1.35);
      fire.intensity = 4 + light * 17;
      moon.intensity = 1.5 + weather.dawn;
      sea.update(time, weather);
    },
  };
}
