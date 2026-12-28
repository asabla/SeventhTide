export const WIDTH = 1440;
export const HEIGHT = 810;
export const BOARD_CENTER = WIDTH / 2;
export const TIDE_ROW = 353;
export const TABLEAU_HEIGHT = 211;
export const TABLEAU_WIDTH = 306;
export const DROP_MARGIN = 10;
export const RAIL = {
  hull: { x: 67, y: 116 },
  brace: { x: 190, y: 116 },
};
export function landscapePresentation(requested: string | null) {
  return requested === "ledger" ? "ledger" : "game";
}

export function handPlaces(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const offset = i - (count - 1) / 2;
    return {
      x: BOARD_CENTER + offset * 245,
      y: 663,
      w: 224,
      h: 264,
      angle: offset * 0.13,
    };
  });
}
export function routePlaces(count: number, locked = 0) {
  const available = locked ? 960 : 1210;
  const step = Math.min(320, available / Math.max(1, count));
  const center = locked ? 705 : 720;
  return Array.from({ length: count }, (_, i) => ({
    x: center + (i - (count - 1) / 2) * step,
    y: 410,
    w: step - 16,
    h: 366,
  }));
}
export function lockedCoursePlaces(count: number) {
  const step = Math.min(178, 378 / Math.max(1, count));
  return Array.from({ length: count }, (_, i) => ({
    x: 1310,
    y: 410 + (i - (count - 1) / 2) * step,
    w: 218,
    h: step - 10,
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

export function playSeatX(local: number, seat: number) {
  if (seat === local) return BOARD_CENTER;
  const first = local === 0 ? 1 : 0;
  return BOARD_CENTER + (seat === first ? -315 : 315);
}

// Keep the first four orders in fixed pairs, and give extra rigging orders
// the third row. A new legal order never covers a card or another control.
export function crewActionPlaces(count: number) {
  const rows = Math.max(2, Math.ceil(count / 2));
  const step = Math.min(111, 298 / rows);
  return Array.from({ length: count }, (_, i) => {
    const left = i < 2 || (i >= 4 && i % 2 === 0);
    return {
      left,
      x: left ? 326 : 1114,
      y: 650 + ((i < 4 ? i % 2 : Math.floor(i / 2)) - (rows - 1) / 2) * step,
      w: 257,
      h: Math.min(102, step - 7),
    };
  });
}
