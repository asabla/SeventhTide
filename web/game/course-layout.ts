import { BOARD_CENTER, WATCH_FOOTER_Y, WATCH_STEP } from "./layout.ts";

// Leave the right half of the horizon clear for the cutter or the lost cap.
export function ordersAtSea(count: number) {
  const step = Math.min(203, 680 / count);
  return Array.from({ length: count }, (_, i) => ({
    x: 382 + (i - (count - 1) / 2) * step,
    y: 486 + Math.abs(i - (count - 1) / 2) * 9,
    w: step - 11,
    h: 249,
    angle: (i - (count - 1) / 2) * 0.064,
  }));
}

// Leave room for two lines below the decision. A raised card also
// moves up 13 units and grows 3.5% under the pointer.
export const DECISION_BOTTOM = 200;

export function decisionPlace(i: number, count: number, active = false) {
  const step = Math.min(WATCH_STEP, 1312 / count);
  const off = i - (count - 1) / 2;
  return {
    x: BOARD_CENTER + off * step,
    y: 432 + (active ? -6 : Math.abs(off) * (count <= 3 ? 8 : 4)),
    w: Math.min(286, step - 42),
    h: count > 4 ? 380 : 396,
    angle: active ? 0 : off * (count <= 3 ? 0.066 : 0.025),
  };
}

export function requirementPlace(i: number, count: number) {
  const w = Math.min(690, 1350 / count);
  return {
    x: BOARD_CENTER + (i - (count - 1) / 2) * w,
    y: WATCH_FOOTER_Y,
    w,
    h: 113,
  };
}
