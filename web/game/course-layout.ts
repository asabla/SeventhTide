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

// Route cards and locked requirements occupy separate ranks on the raft.
export function routePlace(i: number, count: number, active = false) {
  const step = Math.min(342, 1290 / count);
  const off = i - (count - 1) / 2;
  return {
    x: 720 + off * step,
    y: 450 + (active ? -11 : Math.abs(off) * 5),
    w: step - 27,
    h: 348,
    angle: active ? 0 : off * 0.029,
  };
}

export function requirementPlace(i: number, count: number) {
  const w = Math.min(690, 1350 / count);
  return { x: 720 + (i - (count - 1) / 2) * w, y: 720, w, h: 113 };
}
