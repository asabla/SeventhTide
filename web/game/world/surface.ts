import type { GameView } from "../model.ts";
export interface Face {
  version: number;
  image: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
  tilt: number;
  angle: number;
  lift: number;
  opacity: number;
  depth: boolean;
}
export interface Surface {
  sync(v: GameView): void;
  resize(w: number, h: number, ratio: number, scale: number): void;
  draw(faces: Face[], dt: number, reduced: boolean): void;
  dispose(): void;
}
export function brush(canvas: HTMLCanvasElement, alpha = true) {
  const context = canvas.getContext("2d", { alpha });
  if (!context)
    throw new Error("Cannot draw the voyage. Use the accessible ledger.");
  return context;
}
