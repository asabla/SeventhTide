export const WIDTH = 1600;
export const HEIGHT = 1000;
export const BOARD_LEFT = 310;
export const BOARD_RIGHT = 1570;
export const BOARD_CENTER = 940;
export const TIDE_ROW = 446;
export const HAND_ROW = 805;
export const HAND_WIDTH = 270;
export const HAND_HEIGHT = 330;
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
      506,
      Math.min(363, 960 / Math.max(1, count) - 22),
      358,
      22,
    );
  return spread(
    count,
    BOARD_CENTER,
    506,
    Math.min(363, 1150 / Math.max(1, count) - 28),
    358,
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

// Keep every crew action above the bottom edge, including the extra manual
// rigging order. Bounds are in the same table coordinates as the hand.
export function crewActionRows(count: number) {
  const step = Math.min(
    count > 3 ? 72 : 86,
    Math.floor(300 / Math.max(1, count)),
  );
  return Array.from({ length: count }, (_, i) => ({
    y: 685 + i * step,
    h: step - 5,
  }));
}
