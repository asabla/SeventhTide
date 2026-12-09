import assert from "node:assert/strict";
import { rulesVersion } from "@seventh-tide/rules";
import { replayFingerprint } from "./replay-fingerprint.ts";
import { profiles, sail, type Policy } from "./sail.ts";

const source = process.argv[2];
assert.ok(
  source && /^[0-9a-f]{7,40}$/.test(source),
  "Supply the source commit hash of the current rules.",
);
const policies: readonly Policy[] = ["cautious", "mixed", "random"];

const fixtures = policies.map((policy, index) => {
  const profile = profiles[index];
  assert.ok(profile);
  const seed = Math.imul(index + rulesVersion * 11, 2654435761) >>> 0;
  const { history } = sail(seed, profile, policy, { version: rulesVersion });
  return {
    version: rulesVersion,
    seed,
    source,
    history,
    digest: replayFingerprint(seed, rulesVersion, history),
  };
});

// Output new cases only. Never rewrite or regenerate historical expectations.
console.log(JSON.stringify(fixtures, null, 2));
