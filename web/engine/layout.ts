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
export function handLayout(count: number) {
  const width = Math.min(270, 790 / Math.max(1, count));
  const y = 448;
  const h = 426;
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

// Assist prompts use the same centered sheet in every active voyage phase.
export function assistLayout(count: number) {
  const columns = Math.max(1, Math.min(3, count));
  const rows = Math.ceil(count / columns);
  const w = Math.min(990, Math.max(650, count * 250 + 50));
  const h = 145 + rows * 69;
  const x = (TABLE_WIDTH - w) / 2;
  const y = (TABLE_HEIGHT - h) / 2;
  const cw = (w - 52) / columns;
  return {
    sheet: { x, y, w, h },
    controls: Array.from({ length: count }, (_, i) => ({
      x: x + 26 + (i % columns) * cw + 5,
      y: y + 125 + Math.floor(i / columns) * 69,
      w: cw - 10,
      h: 59,
    })),
  };
}

// Notes stay at the same reading size; long books gain pages instead of
// shrinking all the text to fit the sheet.
export function bookPages<T>(
  notes: readonly T[],
  height: (note: T) => number,
  limit: number,
) {
  const pages: T[][] = [[]];
  let used = 0;
  for (const note of notes) {
    const size = height(note);
    if (used + size > limit && pages.at(-1)?.length) {
      pages.push([]);
      used = 0;
    }
    pages.at(-1)?.push(note);
    used += size;
  }
  return pages;
}
