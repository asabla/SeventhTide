// The same cut stock backs a tag, a course and a portrait. Inset the sides
// within the silhouette of the face. The only visible paper edge is the one
// exposed by the turn. Measurements are relative to the centre, y down.
export const contour = [
  [-0.275, -0.48],
  [0.275, -0.48],
  [0.487, -0.31],
  [0.482, 0.477],
  [-0.485, 0.48],
  [-0.48, -0.31],
] as const;
export const thickness = 3;
export const edgeInk = "#9d8b67";

// Project the same side of the extruded tag as the orthographic camera.
// At ninety degrees the printed face has no width but the stock still does.
export function edgeProfile(w: number, h: number, tilt: number) {
  const width = w * Math.cos(tilt);
  const lip = thickness * Math.sin(tilt);
  return contour.map(
    ([x, y]) => [x * width + (x > 0 ? lip : 0), y * h] as const,
  );
}
