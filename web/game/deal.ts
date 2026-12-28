const settled = { back: false, tilt: 0, lift: 0 };
const duration = 310;

/** A new face turns over once. Redraws and changes of renderer reuse its clock. */
export function dealPose(age: number | undefined, reduced: boolean) {
  if (age === undefined || reduced || age >= duration) return settled;
  const t = Math.max(0, age) / duration;
  const phase = t * t * (3 - 2 * t);
  return {
    back: phase < 0.5,
    tilt: Math.PI * Math.min(phase, 1 - phase),
    lift: 46 * Math.sin(Math.PI * phase),
  };
}

export function salvagePlaces(count: number) {
  return Array.from({ length: count }, (_, index) => {
    const offset = index - (count - 1) / 2;
    return {
      x: 650 + offset * 356,
      y: 530,
      w: 316,
      h: 422,
      angle: offset * 0.126,
    };
  });
}
