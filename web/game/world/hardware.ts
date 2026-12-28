import { contactShadow, shadowPose } from "./shadow.ts";
import {
  BufferGeometry,
  Material,
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Texture,
  WebGLRenderer,
  Sprite,
} from "three";
import { buildWorld } from "./launch.ts";
import type { Face, Surface } from "./surface.ts";

function piece(image: HTMLCanvasElement, mask: CanvasTexture) {
  const map = new CanvasTexture(image);
  let version = -1;
  map.colorSpace = SRGBColorSpace;
  const face = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  const edges = new Mesh(
    new BoxGeometry(0.976, 0.976, 0.034),
    new MeshBasicMaterial({
      color: 0x8c653d,
      transparent: true,
      depthWrite: false,
    }),
  );
  const shadow = new Mesh(
    new PlaneGeometry(1, 1),
    new MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      color: 0x020202,
      map: mask,
    }),
  );
  const group = new Group();
  edges.position.z = -0.018;
  group.add(edges, face);
  const layer = new Group();
  layer.add(shadow, group);
  return {
    layer,
    update(f: Face, index: number) {
      if (version !== f.version) {
        map.needsUpdate = true;
        version = f.version;
      }
      const x = (f.x - 720) / 90,
        y = (405 - f.y) / 90;
      group.position.set(x, y, 3 + f.lift / 90);
      group.rotation.set(0, -f.tilt, -f.angle, "ZYX");
      group.scale.set(f.w / 90, f.h / 90, 1);
      group.renderOrder = index * 3 + 1;
      edges.renderOrder = 1;
      face.renderOrder = 2;
      layer.renderOrder = index * 3 + 1;
      shadow.renderOrder = 0;
      shadow.visible = edges.visible = f.depth;
      if (f.depth) {
        const shade = shadowPose(f);
        shadow.position.set(x + shade.x / 90, y - shade.y / 90, 2);
        shadow.rotation.z = -f.angle;
        shadow.scale.set(shade.w / 90, shade.h / 90, 1);
        shadow.material.opacity = shade.opacity;
      }
      edges.material.opacity = face.material.opacity = f.opacity;
    },
    dispose() {
      layer.removeFromParent();
      for (const mesh of [edges, shadow, face]) {
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
      map.dispose();
    },
  };
}

export async function hardwareSurface(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
): Promise<Surface> {
  const renderer = new WebGLRenderer({ canvas, context });
  const camera = new OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 80);
  camera.position.z = 30;
  const scene = new Scene();
  const world = await buildWorld();
  scene.add(world.world);
  const mask = new CanvasTexture(contactShadow());
  const pieces = new Map<HTMLCanvasElement, ReturnType<typeof piece>>();
  return {
    sync: world.sync.bind(world),
    resize(w, h, ratio, scale) {
      world.resize(w / scale, h / scale);
      camera.right = w / (scale * 180);
      camera.left = -camera.right;
      camera.top = h / (scale * 180);
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
    },
    draw(faces, dt, reduced) {
      world.tick(dt, reduced);
      const active = new Set(faces.map((f) => f.image));
      for (const [image, node] of pieces)
        if (!active.has(image)) {
          node.dispose();
          pieces.delete(image);
        }
      faces.forEach((f, i) => {
        let node = pieces.get(f.image);
        if (!node) {
          node = piece(f.image, mask);
          pieces.set(f.image, node);
          scene.add(node.layer);
        }
        node.update(f, i);
      });
      renderer.render(scene, camera);
    },
    dispose() {
      mask.dispose();
      world.dispose();
      for (const node of pieces.values()) node.dispose();
      scene.traverse((o) => {
        if (o instanceof Mesh || o instanceof Sprite) {
          if (o instanceof Mesh && o.geometry instanceof BufferGeometry)
            o.geometry.dispose();
          for (const m of [o.material].flat()) {
            if (!(m instanceof Material)) continue;
            if ("map" in m && m.map instanceof Texture) m.map.dispose();
            m.dispose();
          }
        }
      });
      renderer.dispose();
    },
  };
}
