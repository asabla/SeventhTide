// Fixed waterline. The widest alternative stays clear of the watch tools
// even while it springs toward the pointer.
export function ordersAtSea(count: number, locked = false) {
  const step = locked
    ? Math.min(133, 340 / Math.max(count, 1))
    : Math.min(142, 475 / Math.max(count, 1));
  return Array.from({ length: count }, (_, i) => ({
    x: locked ? 364 : 1098,
    y: (locked ? 515 : 551) + (i - (count - 1) / 2) * step,
    w: locked ? 620 : 590,
    h: step - 11,
  }));
}
