import seaUrl from "./assets/first-water.jpg";
import lanternsUrl from "./assets/answering-light.jpg";
import reefUrl from "./assets/answering-light-reef.webp";
import pursuitUrl from "./assets/creature-at-landfall.webp";
import seaPursuitUrl from "./assets/pursuit-at-sea.webp";
import wakeUrl from "./assets/second-wake.webp";
import buoyUrl from "./assets/bell-buoy.webp";
import gripUrl from "./assets/under-raft.webp";
import lockerUrl from "./assets/drifting-locker.webp";
import undertowUrl from "./assets/undertow.webp";

const framing = {
  buoy: [0.6, 0.51],
  grip: [0.61, 0.52],
  locker: [0.64, 0.53],
  undertow: [0.62, 0.53],
  wake: [0.62, 0.54],
  reef: [0.57, 0.39],
  pursuit: [0.57, 0.55],
  "sea-pursuit": [0.7, 0.53],
  approach: [0.5, 0.43],
  "wreck-field": [0.5, 0.64],
} as const;

// The image below the canvas is also the first paint while the engine loads.
export function mountSea(frame: HTMLElement, parent: HTMLElement) {
  const images = {
    "wreck-field": seaUrl,
    approach: lanternsUrl,
    reef: reefUrl,
    pursuit: pursuitUrl,
    "sea-pursuit": seaPursuitUrl,
    wake: wakeUrl,
    buoy: buoyUrl,
    grip: gripUrl,
    locker: lockerUrl,
    undertow: undertowUrl,
  };
  const backdrop = new Image();
  const canvas = document.createElement("canvas");
  const brush = canvas.getContext("2d");
  parent.appendChild(canvas);
  let current = "";
  backdrop.addEventListener("load", paint);
  const lights = parent.querySelector<HTMLElement>("#lantern-glows");
  const motion = parent.querySelector<HTMLElement>("#wake-motion");
  const pursuitMotion = parent.querySelector<HTMLElement>("#pursuit-motion");
  function paint() {
    if (!brush) return;
    const width = parent.clientWidth;
    const height = parent.clientHeight;
    if (!width || !height) return;
    const { landing, wake, buoy, landfall } = frame.dataset;
    const texture = frame.hasAttribute("data-undertow")
      ? "undertow"
      : frame.hasAttribute("data-locker")
        ? "locker"
        : frame.hasAttribute("data-grip")
          ? "grip"
          : buoy
            ? "buoy"
            : wake
              ? "wake"
              : landing === "reef"
                ? frame.hasAttribute("data-reef-pursuit")
                  ? "pursuit"
                  : "reef"
                : landing === "approach"
                  ? "approach"
                  : frame.hasAttribute("data-open-sea-pursuit")
                    ? "sea-pursuit"
                    : "wreck-field";
    const [x, y] = framing[texture];
    if (lights) lights.hidden = !landing;
    if (motion) motion.hidden = !wake || landfall === "lost";
    if (pursuitMotion) pursuitMotion.hidden = !frame.dataset.seaPursuit;
    if (current !== texture) {
      current = texture;
      backdrop.src = images[texture];
    }
    if (!backdrop.complete || !backdrop.naturalWidth) return;
    const scale = Math.max(
      width / backdrop.naturalWidth,
      height / backdrop.naturalHeight,
    );
    const w = backdrop.naturalWidth * scale,
      h = backdrop.naturalHeight * scale;
    const left = (width - w) * x,
      top = (height - h) * y;
    canvas.width = width;
    canvas.height = height;
    brush.drawImage(backdrop, left, top, w, h);
    for (const overlay of [lights, motion, pursuitMotion]) {
      if (!overlay || overlay.hidden) continue;
      overlay.style.left = left + "px";
      overlay.style.top = top + "px";
      overlay.style.width = w + "px";
      overlay.style.height = h + "px";
    }
  }
  const observer = new ResizeObserver(paint);
  observer.observe(parent);
  if (import.meta.hot)
    import.meta.hot.dispose(() => {
      observer.disconnect();
      backdrop.removeEventListener("load", paint);
      canvas.remove();
    });
  return paint;
}
