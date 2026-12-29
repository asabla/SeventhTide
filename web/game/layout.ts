export const WIDTH = 1440;
export const HEIGHT = 810;
export const BOARD_CENTER = WIDTH / 2;
export const PLAY_X = BOARD_CENTER;
export const TIDE_ROW = 318;
export const TABLEAU_HEIGHT = 92;
export const TABLEAU_WIDTH = 304;
export const HAND_LIFT = 35;
export const HAND_EDGE = HEIGHT;
export const DROP_MARGIN = 10;
export function landscapePresentation(requested: string | null) {
  return requested === "ledger" ? "ledger" : "game";
}

const HAND_ROW = 602;
export const WATCH_STEP = 348;

// Pair two visitors to port and keep the order compass free in the centre.
export function fourSeatPlace(index: number) {
  return {
    x: [134, 332, 1180][index] ?? 1180,
    y: 291,
    w: 179,
    h: 249,
    angle: 0,
  };
}
export function sailorPlace(
  position: "local" | "left" | "right",
  compact: boolean,
) {
  if (position === "local")
    return {
      x: compact ? 155 : 260,
      y: HAND_ROW,
      w: compact ? 180 : 201,
      h: compact ? 250 : 279,
      angle: -0.07,
    };
  const side = position === "left" ? -1 : 1;
  return {
    x: BOARD_CENTER + side * 460,
    y: 291,
    w: 201,
    h: 279,
    angle: side * 0.09,
  };
}

// Leave equal clearances from the selected tool to the two payment plates.
export function refitPlaces() {
  const card = { x: BOARD_CENTER, y: 552, w: 216, h: 300 };
  const width = 296;
  const offset = (card.w + width) / 2 + 28;
  return { card, width, replace: card.x - offset, keep: card.x + offset };
}

// Both lower corners must clear the next card at rest. The third slot
// is used by public plays while waiting for the crew.
export function handPlaces(count: number) {
  const crowded = count > 2;
  return Array.from({ length: count }, (_, i) => {
    const offset = i - (count - 1) / 2;
    return {
      x: BOARD_CENTER + offset * (crowded ? 252 : 284),
      y: HAND_ROW,
      w: crowded ? 210 : 232,
      h: crowded ? 300 : 322,
      angle: offset * (crowded ? 0.068 : 0.16),
    };
  });
}
// Keep the illustrated horizon and the order at the right clear, including
// the lift when a pointer or keyboard selection brings a face forward.
export function decisionPlaces(count: number) {
  const step = Math.min(count === 2 ? 365 : 308, 950 / Math.max(1, count));
  return Array.from({ length: count }, (_, i) => {
    const offset = i - (count - 1) / 2;
    return {
      x: 535 + offset * step,
      y: count > 3 ? 552 : 549 + Math.abs(offset) * 8,
      w: step - (count > 3 ? 15 : 30),
      h: 372,
      angle: count > 3 ? 0 : offset * 0.045,
    };
  });
}
export function insidePlayArea(x: number, y: number) {
  return (
    Math.abs(x - PLAY_X) <= TABLEAU_WIDTH / 2 + DROP_MARGIN &&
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
    Math.abs(pointer.x - PLAY_X) / (TABLEAU_WIDTH / 2 + DROP_MARGIN),
    Math.abs(pointer.y - TIDE_ROW) / (TABLEAU_HEIGHT / 2 + DROP_MARGIN),
  );
  const snap = Math.max(0, 1 - distance) ** 2;
  const heldX = pointer.x + grip.x;
  const heldY = pointer.y + grip.y;
  return {
    x: heldX + (PLAY_X - heldX) * snap,
    y: heldY + (TIDE_ROW - heldY) * snap,
    over,
    snap,
  };
}

// All three footer states share the same baseline. Reserve a margin
// below the two-line receipt even on a 16:9 screen.
export const WATCH_FOOTER_Y = HEIGHT - 88;
export const WATCH_RESULT_X = BOARD_CENTER;

// Previous plays use a wider row so they read separately from the courses.
// Keep the local play centred and retain the same order as the audio cues.
export function playReceiptPlace(local: number, actor: number) {
  const firstRemote = local === 0 ? 1 : 0;
  const lane = actor === local ? 0 : actor === firstRemote ? -1 : 1;
  return {
    x: BOARD_CENTER + lane * 394,
    y: WATCH_FOOTER_Y,
    w: 368,
    h: 112,
  };
}

export function crewActionPlaces(count: number) {
  const step = Math.min(115, 550 / Math.max(1, count));
  return Array.from({ length: count }, (_, i) => ({
    x: BOARD_CENTER,
    y: 380 + (i - (count - 1) / 2) * step,
    w: 768,
    h: step - 8,
  }));
}
