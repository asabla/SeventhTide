export const WIDTH = 1600;
/** Authored landscape stage; decision objects retain their original proportions. */
export const HEIGHT = 900;
export const DESIGN_HEIGHT = 1000;
export const TABLE_SHIFT = DESIGN_HEIGHT - HEIGHT;
export const tableY = (y: number) => y - TABLE_SHIFT;
export const decisionY = (y: number) => y + TABLE_SHIFT;
export const RAIL = {
  hull: { x: 159, y: 185, bounds: [47, 124, 224, 121] as const },
  brace: { x: 223, y: 283, bounds: [47, 255, 222, 61] as const },
  crewY: (seat: number) => 372 + seat * 140,
};
export function landscapePresentation(requested: string | null) {
  return requested === "ledger" ? "ledger" : "game";
}

export const BOARD_LEFT = 310;
export const BOARD_RIGHT = 1570;
export const BOARD_CENTER = 940;
export const TIDE_ROW = 446;
export const HAND_ROW = 805;
export const HAND_WIDTH = 280;
export const HAND_HEIGHT = 340;
export const TABLEAU_HEIGHT = 229;
export const TABLEAU_WIDTH = 191;
export const DROP_MARGIN = 18;
export const PLAY_CENTERS = [550, 940, 1330] as const;
export interface Place {
  x: number;
  y: number;
  w: number;
  h: number;
  angle: number;
}

// All placements use world coordinates, not HTML layout. The slight fan is
// bounded so a hand of two never obscures either card’s effect or cost.
export function handPlaces(count: number): Place[] {
  const w = Math.min(HAND_WIDTH, 590 / Math.max(1, count));
  const gap = count > 2 ? 8 : 28;
  return Array.from({ length: count }, (_, i) => {
    const offset = i - (count - 1) / 2;
    return {
      x: BOARD_CENTER + offset * (w + gap),
      y: HAND_ROW + Math.abs(offset) * 12,
      w,
      h: HAND_HEIGHT,
      angle: offset * 9,
    };
  });
}
export function spread(
  count: number,
  center: number,
  y: number,
  w: number,
  h: number,
  gap: number,
): Place[] {
  return Array.from({ length: count }, (_, i) => ({
    x: center + (i - (count - 1) / 2) * (w + gap),
    y,
    w,
    h,
    angle: 0,
  }));
}
export function routePlaces(count: number, locked = 0): Place[] {
  if (locked)
    return spread(
      count,
      817,
      512,
      Math.min(450, 960 / Math.max(1, count) - 22),
      372,
      22,
    );
  return spread(
    count,
    BOARD_CENTER,
    512,
    Math.min(480, 1150 / Math.max(1, count) - 28),
    372,
    30,
  );
}
export function lockedCoursePlaces(count: number): Place[] {
  const h = Math.min(158, 330 / Math.max(1, count) - 9);
  return Array.from({ length: count }, (_, i) => ({
    x: 1431,
    y: 352 + h / 2 + i * (h + 9),
    w: 230,
    h,
    angle: 0,
  }));
}
export function insidePlayArea(x: number, y: number) {
  return (
    Math.abs(x - BOARD_CENTER) <= TABLEAU_WIDTH / 2 + DROP_MARGIN &&
    Math.abs(y - TIDE_ROW) <= TABLEAU_HEIGHT / 2 + DROP_MARGIN
  );
}
export function dragGrip(
  card: { x: number; y: number },
  pointer: { x: number; y: number },
) {
  return {
    x: Math.max(-90, Math.min(90, card.x - pointer.x)),
    y: Math.max(-100, Math.min(100, card.y - pointer.y)),
  };
}

export function dragPosition(
  pointer: { x: number; y: number },
  grip: { x: number; y: number },
) {
  const over = insidePlayArea(pointer.x, pointer.y);
  // The acceptance boundary does not pull the card abruptly out of the
  // player's grip. The magnet gains strength towards the engraved center.
  const distance = Math.max(
    Math.abs(pointer.x - BOARD_CENTER) / (TABLEAU_WIDTH / 2 + DROP_MARGIN),
    Math.abs(pointer.y - TIDE_ROW) / (TABLEAU_HEIGHT / 2 + DROP_MARGIN),
  );
  const snap = Math.max(0, 1 - distance) ** 2;
  const heldX = pointer.x + grip.x;
  const heldY = pointer.y + grip.y;
  return {
    x: heldX + (BOARD_CENTER - heldX) * snap,
    y: heldY + (TIDE_ROW - heldY) * snap,
    over,
    snap,
  };
}

export function pageCount(count: number, limit: number) {
  return Math.max(1, Math.ceil(count / limit));
}

// Local play always owns the center of the public tableau, regardless of seat.
export function playSeatX(local: number, seat: number) {
  if (seat === local) return BOARD_CENTER;
  const others = [0, 1, 2].filter((candidate) => candidate !== local);
  return seat === others[0] ? 625 : 1255;
}

// Crew actions use a separate, spacious medallion tray. Keep the extra
// rigging order and profession choices inside the same physical surface.
export function crewActionPlaces(count: number) {
  const step = Math.min(204, 482 / Math.max(1, Math.ceil(count / 2)));
  return Array.from({ length: count }, (_, i) => ({
    x: 302 + (i % 2) * 505,
    y: 330 + Math.floor(i / 2) * step,
    w: 486,
    h: step - 16,
  }));
}
