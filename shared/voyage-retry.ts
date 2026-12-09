export const retryModes = ["retry", "fresh"] as const;
export type RetryMode = (typeof retryModes)[number];
export function isRetryMode(value: unknown): value is RetryMode {
  return value === "retry" || value === "fresh";
}
export function retryModeName(mode: RetryMode) {
  return mode === "retry" ? "Same deal" : "Fresh deal";
}

export function retryJoinDetail(mode: RetryMode) {
  return mode === "retry"
    ? "Same opening, rules and sailors. Charter unchanged."
    : "New shuffle, current rules and no charter.";
}
