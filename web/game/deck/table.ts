import { dragGrip, dragPosition } from "../layout.ts";
import type { Stage } from "../world/stage.ts";
import type { Face } from "../world/surface.ts";
import { playCue } from "../../sound.ts";
import { printTag, tagOutline } from "./tag.ts";
import { cordTurn, dealPose } from "../deal.ts";
import { plaque } from "./engraving.ts";
import { picture, print, text, gold, ivory, type Brush } from "./ink.ts";

interface Point {
  x: number;
  y: number;
}
interface Piece extends Point {
  id: string;
  w: number;
  h: number;
  angle?: number;
  depth?: boolean;
  deal?: number;
  playingCard?: boolean;
  cache?: string;
  loop?: boolean;
  animate?: (face: Face, time: number) => void;
  action?: () => void;
  paint: (g: Brush) => void;
  drag?: { select: () => void; drop: (p: Point) => void };
}
interface Body {
  piece: Piece;
  face: Face;
  vx: number;
  vy: number;
  missing: Set<string>;
  dirty: boolean;
  outlined: boolean;
  arrival: number | undefined;
  tug?: number;
  restingAngle: number;
  back: boolean;
}
function cardBack(g: Brush, p: Piece) {
  if (p.playingCard)
    return picture(g, "abyss-back.webp", 0, 0, p.w, p.h, 10, 0.5, true);
  printTag(g, p.w, p.h, p.h * 0.36, false, true);
  g.save();
  g.translate(p.w / 2, p.h / 2);
  const r = Math.min(p.w, p.h) * 0.23;
  g.fillStyle = "#bb3121";
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ivory;
  g.lineWidth = 3;
  for (let i = -3; i <= 3; i++) {
    g.beginPath();
    g.moveTo(i * 12 - 6, -r * 0.52);
    g.lineTo(i * 12 + 5, r * 0.52);
    g.stroke();
  }
  g.restore();
}

export function across(i: number, n: number, spacing: number, center = 720) {
  return center + (i - (n - 1) / 2) * spacing;
}
export function spring(
  position: number,
  velocity: number,
  target: number,
  dt: number,
) {
  const displacement = position - target,
    omega = 28;
  const impulse = velocity + omega * displacement;
  const decay = Math.exp(-omega * dt);
  return [
    target + (displacement + impulse * dt) * decay,
    (velocity - omega * impulse * dt) * decay,
  ] as const;
}

export function contains(f: Face, p: Point) {
  const dx = p.x - f.x,
    dy = p.y - f.y,
    c = Math.cos(f.angle),
    s = Math.sin(f.angle);
  return (
    Math.abs(c * dx + s * dy) < (Math.cos(f.tilt) * f.w) / 2 &&
    Math.abs(c * dy - s * dx) < f.h / 2
  );
}

export class Table {
  clock = 0;
  private bodies = new Map<string, Body>();
  private visible: Body[] = [];
  private controls: Body[] = [];
  private hot = "";
  private focus = "";
  private scope = "";
  private returnFocus = "";
  private grip:
    | {
        body: Body;
        start: Point;
        offset: Point;
        point: Point;
        moving: boolean;
        id: number;
      }
    | undefined;
  private events = new AbortController();
  back = () => {};
  constructor(stage: Stage, toggleSound: () => void) {
    const { canvas, pointer } = stage;
    const opts = { signal: this.events.signal };
    const hit = (p: Point) =>
      this.controls.findLast((b) => !b.back && contains(b.face, p));
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0 || this.grip) return;
        const p = pointer(e),
          body = hit(p);
        this.focus = "";
        if (!body) return;
        canvas.setPointerCapture(e.pointerId);
        this.grip = {
          body,
          start: p,
          offset: dragGrip(body.face, p),
          point: p,
          moving: false,
          id: e.pointerId,
        };
      },
      opts,
    );
    canvas.addEventListener(
      "pointermove",
      (e) => {
        const p = pointer(e),
          b = hit(p),
          grip = this.grip;
        if (grip && e.pointerId !== grip.id) return;
        this.hot = e.pointerType === "touch" ? "" : (b?.piece.id ?? "");
        canvas.style.cursor = b ? "pointer" : "default";
        if (!grip?.body.piece.drag) return;
        grip.point = p;
        if (
          !grip.moving &&
          Math.hypot(p.x - grip.start.x, p.y - grip.start.y) > 10
        ) {
          grip.moving = true;
          grip.body.piece.drag.select();
        }
      },
      opts,
    );
    canvas.addEventListener(
      "pointerup",
      (e) => {
        const p = pointer(e),
          grip = this.grip;
        if (!grip || e.pointerId !== grip.id) return;
        this.grip = undefined;
        if (!this.controls.includes(grip.body)) return;
        if (grip.moving) grip.body.piece.drag?.drop(p);
        else if (hit(p) === grip.body) grip.body.piece.action?.();
      },
      opts,
    );
    canvas.addEventListener(
      "lostpointercapture",
      () => {
        this.grip = undefined;
      },
      opts,
    );
    canvas.addEventListener(
      "pointerleave",
      () => {
        this.hot = "";
      },
      opts,
    );
    for (const name of ["resize", "blur", "orientationchange"])
      window.addEventListener(
        name,
        () => {
          this.cancelGrip();
          this.hot = "";
        },
        opts,
      );
    canvas.addEventListener("pointercancel", () => this.cancelGrip(), opts);
    window.addEventListener(
      "keydown",
      (e) => {
        if (document.querySelector<HTMLElement>("#orientation")?.offsetHeight)
          return;
        if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        if (e.key.toLowerCase() === "m" && !e.isComposing) {
          e.preventDefault();
          toggleSound();
          return;
        }
        if (e.key === "Escape") {
          this.grip = undefined;
          this.back();
          return;
        }
        const index = this.controls.findIndex((b) => b.piece.id === this.focus);
        if (["Enter", " "].includes(e.key)) {
          this.controls[index]?.piece.action?.();
          e.preventDefault();
          return;
        }
        if (e.key !== "Tab" && !e.key.startsWith("Arrow")) return;
        e.preventDefault();
        const direction =
          e.shiftKey || ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1;
        const n = this.controls.length;
        this.focus =
          this.controls[
            index < 0
              ? direction > 0
                ? 0
                : n - 1
              : (index + n + direction) % n
          ]?.piece.id ?? "";
        this.hot = "";
      },
      opts,
    );
    window.addEventListener(
      "art-ready",
      (e) => {
        if (!(e instanceof CustomEvent) || typeof e.detail !== "string") return;
        for (const b of this.bodies.values())
          if (b.missing.has(e.detail)) b.dirty = true;
      },
      opts,
    );
  }
  dispose() {
    this.events.abort();
    this.bodies.clear();
  }
  pose(id: string): Readonly<Face> | undefined {
    return this.bodies.get(this.scope + id)?.face;
  }
  cancelGrip() {
    this.grip = undefined;
  }
  begin() {
    this.scope = "";
    this.visible = [];
    this.controls = [];
    this.back = () => {};
  }
  modal() {
    if (!this.scope && this.focus && !this.focus.startsWith("panel:"))
      this.returnFocus = this.focus;
    this.scope = "panel:";
    this.controls = [];
  }
  end() {
    const ids = new Set(this.visible.map((b) => b.piece.id));
    for (const id of this.bodies.keys())
      if (!ids.has(id)) this.bodies.delete(id);
    if (!this.scope && this.returnFocus) {
      this.focus = this.returnFocus;
      this.returnFocus = "";
    }
    if (!this.controls.some((b) => b.piece.id === this.focus)) this.focus = "";
    if (!this.controls.some((b) => b.piece.id === this.hot)) this.hot = "";
    if (this.grip && !this.controls.includes(this.grip.body))
      this.grip = undefined;
  }
  add(p: Piece) {
    p.id = this.scope + p.id;
    let body = this.bodies.get(p.id);
    if (!body) {
      const { sheet, missing } = print(
        p.w,
        p.h,
        p.deal === undefined ? p.paint : (g) => cardBack(g, p),
      );
      const restingAngle = p.angle ?? 0;
      body = {
        piece: p,
        face: {
          version: 0,
          image: sheet,
          x: p.x,
          y:
            p.y +
            (p.playingCard
              ? 90
              : p.deal !== undefined
                ? -34
                : p.depth
                  ? 42
                  : 0),
          angle: restingAngle,
          w: p.w,
          h: p.h,
          depth: p.depth ?? false,
          tilt: p.depth ? 0.55 : 0,
          lift: 0,
          opacity: 0,
        },
        restingAngle,
        vx: 0,
        vy: 0,
        missing,
        dirty: false,
        outlined: false,
        arrival: p.deal === undefined ? undefined : this.clock + p.deal * 54,
        back: p.deal !== undefined,
      };
      this.bodies.set(p.id, body);
    } else {
      body.dirty ||=
        p.cache === undefined ||
        body.piece.cache !== p.cache ||
        p.w !== body.piece.w ||
        p.h !== body.piece.h;
      if (p.w !== body.piece.w || p.h !== body.piece.h) {
        body.face.image = document.createElement("canvas");
      }
      if (p.drag && body.piece.drag && body.piece.y !== p.y)
        body.tug = this.clock;
      body.face.depth = p.depth ?? false;
      body.piece = p;
    }
    this.visible.push(body);
    if (p.action) this.controls.push(body);
  }
  label(
    id: string,
    str: string,
    x: number,
    y: number,
    w: number,
    size = 24,
    color = ivory,
    small = false,
  ) {
    const h = size * 1.6;
    this.add({
      id,
      x,
      y,
      w,
      h,
      cache: JSON.stringify([str, size, color, small]),
      paint: (g) =>
        text(
          g,
          str,
          w / 2,
          h / 2,
          w - 6,
          size,
          color,
          small ? "small" : "title",
        ),
    });
  }
  button(
    id: string,
    label: string,
    x: number,
    y: number,
    w: number,
    action: () => void,
    active = false,
    h = 68,
  ) {
    this.add({
      id,
      x,
      y,
      w,
      h,
      cache: JSON.stringify([label, active]),
      action: () => {
        playCue("click");
        action();
      },
      paint: (g) => {
        plaque(g, w, h, active);
        text(
          g,
          label,
          w / 2,
          h / 2,
          w - 30,
          h >= 76 ? 32 : 27,
          active ? ivory : gold,
          "small",
        );
      },
    });
  }
  tick(dt: number, reduced: boolean) {
    this.clock += dt * 1000;
    const faces: Face[] = [];
    let top: Face | undefined;
    for (const b of this.visible) {
      const p = b.piece,
        f = b.face;
      const dragging =
        this.grip?.body === b && this.grip.moving ? this.grip : undefined;
      const hover =
        !this.grip?.moving &&
        this.controls.includes(b) &&
        (this.hot || this.focus) === p.id;
      const outlined = this.focus === p.id && this.controls.includes(b);
      const age = b.arrival === undefined ? undefined : this.clock - b.arrival;
      const pose = dealPose(age, reduced || outlined || Boolean(dragging));
      if (!pose.back && !pose.tilt) b.arrival = undefined;
      if (b.dirty || b.back !== pose.back || b.outlined !== outlined) {
        b.back = pose.back;
        b.outlined = outlined;
        const { missing } = print(
          p.w,
          p.h,
          (g) => {
            if (b.back) {
              cardBack(g, p);
              return;
            }
            p.paint(g);
            if (!outlined) return;
            g.globalAlpha = 1;
            if (p.deal !== undefined && !p.playingCard) {
              g.lineJoin = "round";
              tagOutline(g, p.w, p.h, 7, Math.min(p.w / 221, p.h / 348));
            } else {
              g.beginPath();
              g.roundRect(5, 5, p.w - 10, p.h - 10, 7);
            }
            g.lineWidth = 9;
            g.strokeStyle = "#071416";
            g.stroke();
            g.lineWidth = 4;
            g.strokeStyle = "#fff4af";
            g.stroke();
          },
          f.image,
        );
        b.missing = missing;
        f.version++;
        b.dirty = false;
      }
      if (age !== undefined && age < 0 && pose.back) continue;
      const response = reduced ? 1 : 1 - Math.exp(-22 * dt);
      const lift = dragging ? 42 : hover ? (p.deal === undefined ? 11 : 29) : 0;
      const held = dragging
        ? dragPosition(dragging.point, dragging.offset)
        : undefined;
      const targetX = held?.x ?? p.x;
      const targetY =
        held?.y ??
        p.y - (hover && !reduced ? (p.deal === undefined ? 6 : 13) : 0);
      if (reduced || dragging) {
        f.x = targetX;
        f.y = targetY;
        b.vx = b.vy = 0;
      } else {
        [f.x, b.vx] = spring(f.x, b.vx, targetX, dt);
        [f.y, b.vy] = spring(f.y, b.vy, targetY, dt);
      }
      const lean =
        held && !reduced
          ? Math.max(-0.09, Math.min(0.09, (held.x - p.x) / 2400)) *
            (1 - held.snap)
          : 0;
      const rest = hover || held ? lean : (p.angle ?? 0);
      b.restingAngle += (rest - b.restingAngle) * response;
      f.angle = b.restingAngle;
      if (b.tug !== undefined && !held)
        f.angle += cordTurn(this.clock - b.tug, p.angle ?? 1, reduced);
      f.tilt +=
        ((!reduced && (dragging || (hover && p.deal !== undefined))
          ? 0.15
          : 0) -
          f.tilt) *
        response;
      f.lift += (lift - f.lift) * response;
      if (b.arrival !== undefined) {
        f.tilt = pose.tilt;
        f.lift = pose.lift;
      }
      f.opacity = Math.min(1, f.opacity + (reduced ? 1 : dt * 12));
      const size = 1 + (hover ? 0.035 : 0);
      f.w += (p.w * size - f.w) * response;
      f.h += (p.h * size - f.h) * response;
      if (p.animate) {
        const copy = { ...f };
        p.animate(copy, reduced ? 0 : this.clock);
        // Keep looping textures resident between pulses.
        if (copy.opacity > 0.002 || (p.loop && !reduced)) faces.push(copy);
      } else if (hover || dragging) top = f;
      else faces.push(f);
    }
    if (top) faces.push(top);
    return { faces, reduced };
  }
}
