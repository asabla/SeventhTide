import { createHash } from "node:crypto";
import { moves, play, start, type Voyage } from "@seventh-tide/rules";

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .toSorted(([a], [b]) => a.localeCompare(b, "en"))
      .map(([key, item]) => [key, canonical(item)]),
  );
}

/** Versioned gameplay contract: every accepted state, settled resource and
 * legal move identity. Presentation-only prose and receipts are checked by
 * their separate tests so a wording correction need not change an archive. */
export function replaySnapshot(s: Voyage) {
  const {
    log: _log,
    watchHistory: _history,
    watchReceipt: _receipt,
    tideResult,
    salvage: _salvage,
    events: _events,
    ...state
  } = s;
  const result = tideResult
    ? Object.fromEntries(
        Object.entries(tideResult).filter(([key]) => key !== "choice"),
      )
    : null;
  return canonical({
    state,
    result,
    legal: moves(s).map((move) => [move.id, move.actor ?? null]),
  });
}

export function replayFingerprint(
  seed: number,
  version: number,
  history: readonly string[],
) {
  let state = start(seed, version);
  const trace = [replaySnapshot(state)];
  for (const id of history) {
    state = play(state, id);
    trace.push(replaySnapshot(state));
  }
  return createHash("sha256").update(JSON.stringify(trace)).digest("hex");
}
