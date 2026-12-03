// Fixed world coordinates allow the exact same controls to be used in a
// browser or a native webview. Phaser scales the entire world, not the rules.
export const TABLE_WIDTH = 1600;
export const TABLE_HEIGHT = 1000;
export type Box = { x: number; y: number; w: number; h: number };

export function spread(
  count: number,
  center: number,
  width: number,
  gap: number,
) {
  const total = Math.max(0, count * width + (count - 1) * gap);
  return Array.from(
    { length: count },
    (_, i) => center - total / 2 + i * (width + gap),
  );
}
export function handLayout(count: number, assist: boolean) {
  const width = Math.min(270, 790 / Math.max(1, count));
  const y = assist ? 539 : 448;
  const h = assist ? 380 : 426;
  return spread(count, 935, width, 28).map((x) => ({ x, y, w: width, h }));
}
export function routeLayout(count: number, locker: boolean) {
  const width = Math.min(locker ? 270 : 320, 1080 / Math.max(1, count) - 25);
  return spread(count, 965 + (locker && count <= 2 ? 110 : 0), width, 25).map(
    (x) => ({
      x,
      y: 349,
      w: width,
      h: 320,
    }),
  );
}
export function modalRows(count: number, page: number, pageSize = 6) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  const current = Math.min(pages - 1, Math.max(0, page));
  return {
    pages,
    current,
    start: current * pageSize,
    end: Math.min(count, (current + 1) * pageSize),
  };
}
