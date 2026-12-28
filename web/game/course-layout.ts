// Fixed waterline. The widest alternative stays clear of the watch tools
// even while it springs toward the pointer.
export function ordersAtSea(count: number) {
  const step = Math.min(142, 475 / Math.max(count, 1));
  return Array.from({ length: count }, (_, i) => ({
    x: 1098,
    y: 551 + (i - (count - 1) / 2) * step,
    w: 590,
    h: step - 11,
  }));
}

// Leave room for two lines below the decision. A raised card also
// moves up 13 units and grows 3.5% under the pointer.
export const DECISION_BOTTOM = 200;

export function decisionPlace(i: number, count: number, active = false) {
  const step = Math.min(328, 1260 / count);
  const off = i - (count - 1) / 2;
  return {
    x: 720 + off * step,
    y: 436 + (active ? -9 : Math.abs(off) * (count <= 3 ? 12 : 6)),
    w: Math.min(286, step - 32),
    h: count > 4 ? 380 : 408,
    angle: active ? 0 : off * (count <= 3 ? 0.078 : 0.034),
  };
}

export function requirementPlace(i: number, count: number) {
  const w = Math.min(690, 1350 / count);
  return { x: 720 + (i - (count - 1) / 2) * w, y: 720, w, h: 113 };
}
