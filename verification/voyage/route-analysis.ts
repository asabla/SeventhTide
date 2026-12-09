import type { Voyage } from "@seventh-tide/rules";

const values = (s: Voyage) => [
  s.hull,
  ...s.crew.flatMap((p) => [-p.cold, p.food]),
];
function sameContinuation(a: Voyage, b: Voyage) {
  return (
    a.phase === b.phase &&
    a.finalePrepared === b.finalePrepared &&
    a.channelMarked === b.channelMarked &&
    a.creatureFollowing === b.creatureFollowing &&
    a.creatureClosing === b.creatureClosing &&
    (a.phase !== "won" ||
      (a.tideResult?.route.kind === "finale") ===
        (b.tideResult?.route.kind === "finale")) &&
    (a.phase !== "recover" ||
      a.tideResult?.route.kind === b.tideResult?.route.kind)
  );
}
export function conditionDominates(a: Voyage, b: Voyage) {
  if (!sameContinuation(a, b)) return false;
  const x = values(a),
    y = values(b);
  return (
    x.every((v, i) => v >= (y[i] ?? Infinity)) &&
    x.some((v, i) => v > (y[i] ?? Infinity))
  );
}
export function conditionEquivalent(a: Voyage, b: Voyage) {
  if (!sameContinuation(a, b)) return false;
  const x = values(a),
    y = values(b);
  return x.every((v, i) => v === y[i]);
}
