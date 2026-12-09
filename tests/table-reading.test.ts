import assert from "node:assert/strict";
import test from "node:test";
import { play, start, type Voyage } from "@seventh-tide/rules";
import { projectGame } from "../web/game/model.ts";
import { tableTools, tableWatch } from "../web/game/table-reading.ts";
import { currentTerminalReplays } from "./fixtures/outcomes-v34.ts";
import { watchDangerReading } from "../web/watch-reading.ts";

const view = (state: Voyage) =>
  projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });

await test("the compact table retains a current or conditional forecast and danger for every legal replay", () => {
  let warnings = 0;
  let projected = 0;
  const phases = new Set<string>();
  for (const fixture of Object.values(currentTerminalReplays)) {
    let state = start(fixture.seed, fixture.rulesVersion);
    for (const id of [...fixture.history, undefined]) {
      const v = view(state);
      phases.add(v.mode);
      const tools = tableTools(v, false);
      assert.ok(tools.some((t) => t.panel === "rules"));
      assert.ok(tools.some((t) => t.panel === "audio"));
      assert.ok(tools.some((t) => t.panel === "entries"));
      if (v.course) assert.ok(tools.some((t) => t.panel === "chart"));
      for (const candidate of [undefined, ...v.hand, ...v.tools]) {
        const table = tableWatch(v, candidate);
        if (!v.watch) continue;
        assert.ok(table);
        assert.equal(table.readings.length, 3);
        assert.deepEqual(
          table.warning,
          watchDangerReading(
            table.watch,
            table.projected,
            Object.values(v.watchActions),
          ),
        );
        if (table.warning) warnings++;
        if (table.projected) projected++;
      }
      if (id) state = play(state, id);
    }
  }
  assert.ok(warnings > 0);
  assert.ok(projected > 0);
  for (const phase of [
    "salvage",
    "chart",
    "board",
    "cards",
    "event",
    "recover",
    "won",
    "lost",
  ])
    assert.ok(phases.has(phase));
});
