import type { Face } from "./surface.ts";

export async function createStage(root: HTMLElement) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("webgl2", { antialias: true, alpha: false });
  const surface = ctx
    ? (await import("./hardware.ts")).hardwareSurface(canvas, ctx)
    : (await import("./painted.ts")).paintedSurface(canvas);
  canvas.tabIndex = 0;
  root.appendChild(canvas);
  let scale = 1;
  function resize() {
    const { clientWidth: w, clientHeight: h } = root;
    if (!w || !h) return;
    scale = Math.min(w / 1440, h / 810);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    surface.resize(w, h, Math.min(window.devicePixelRatio, 2, 2048 / w), scale);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(root);
  resize();
  let time = performance.now(),
    frame = 0;
  function run(tick: (dt: number) => { faces: Face[]; reduced: boolean }) {
    function animate(now: number) {
      const dt = Math.max(0, Math.min(0.06, (now - time) / 1000));
      time = now;
      const { faces } = tick(dt);
      surface.draw(faces);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
  }
  function pointer(e: PointerEvent) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - bounds.left - bounds.width / 2) / scale + 720,
      y: (e.clientY - bounds.top - bounds.height / 2) / scale + 405,
    };
  }
  function dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    surface.dispose();
    canvas.remove();
  }
  return { canvas, pointer, run, dispose };
}
export type Stage = Awaited<ReturnType<typeof createStage>>;
