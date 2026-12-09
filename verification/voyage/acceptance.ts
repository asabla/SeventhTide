import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { play, start } from "@seventh-tide/rules";
import type { SavedRun } from "../../web/saved-run.ts";
import {
  currentCharterReplays,
  currentTerminalReplays,
} from "../../tests/fixtures/outcomes-v34.ts";

const fixtures = {
  ...currentTerminalReplays,
  ...currentCharterReplays,
};
const [name, checkpoint] = process.argv.slice(2);
if (name === undefined || name === "--list") {
  for (const [key, { history, expected }] of Object.entries(fixtures))
    console.log(key, history.length, expected.phase);
} else {
  const fixture = Object.entries(fixtures).find(([key]) => key === name)?.[1];
  if (!fixture) throw new Error("Unknown acceptance fixture. Run --list.");
  let s = start(fixture.seed, fixture.rulesVersion);
  if (checkpoint === undefined) {
    console.log("Move   Watch   Phase     Next recorded order");
    for (const [i, id] of fixture.history.entries()) {
      console.log(
        String(i).padEnd(7),
        String(s.tide).padEnd(7),
        s.phase.padEnd(9),
        id,
      );
      s = play(s, id);
    }
    console.log(fixture.history.length, s.tide, s.phase);
  } else {
    const at = Number(checkpoint);
    if (!Number.isInteger(at) || at < 0 || at > fixture.history.length)
      throw new Error("Checkpoint must be a move count within this history.");
    const history = fixture.history.slice(0, at);
    s = history.reduce(play, s);
    const run: SavedRun = {
      seed: fixture.seed,
      rulesVersion: fixture.rulesVersion,
      history,
      begun: true,
      runId: randomUUID(),
      ...("challengeId" in fixture ? { challengeId: fixture.challengeId } : {}),
    };
    const dist = resolve("web/dist");
    if (!existsSync(resolve(dist, "index.html")))
      throw new Error("Build the game first with npm run build.");
    const folder = resolve(dist, "acceptance");
    mkdirSync(folder, { recursive: true });
    const file = resolve(folder, "index.html");
    // The page is a local development artifact, created after the build.
    // Require a deliberate click; a reviewer may already have a saved voyage.
    const save = JSON.stringify(JSON.stringify(run)).replaceAll("<", "\\u003c");
    writeFileSync(
      file,
      `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Local acceptance fixture</title></head>
<body>
<h1>Local acceptance fixture</h1>
<p>${name} · ${at} moves · Watch ${s.tide} · ${s.phase}</p>
<p>This replaces the solo save in this browser. Use a separate local test profile.</p>
<button id="load" type="button">Load fixture and open game</button>
<a href="../">Return without changing the save</a>
<script>
document.getElementById("load").addEventListener("click", () => {
  localStorage.setItem("seventh-tide-v1", ${save});
  location.replace("../");
});
</script>
</body></html>`,
    );
    console.log("Open /acceptance/ on the local game server.");
    console.log("Fixture", name, "at", at, ":", s.phase, "watch", s.tide);
  }
}
