import assert from "node:assert/strict";
import test from "node:test";
import { start } from "@seventh-tide/rules";
import { exitPlan } from "../web/game/exit-plan.ts";
import { practiceGuide } from "../web/game/practice.ts";

await test("the same exit is available before boarding, during a watch and during recovery", () => {
  for (const mode of [
    "salvage",
    "chart",
    "board",
    "cards",
    "event",
    "recover",
  ] as const) {
    const solo = exitPlan({ mode, online: false }, false);
    assert.equal(solo?.label, "Exit voyage");
    assert.equal(solo.confirm, "End voyage");
    assert.match(solo.detail, /lose/);
  }
  for (const mode of ["setup", "join", "won", "lost"] as const)
    assert.equal(exitPlan({ mode, online: false }, false), undefined);
});

await test("leaving a crew and pausing as its host are different orders", () => {
  for (const mode of ["lobby", "board", "event"] as const) {
    const room = { mode, online: true };
    assert.equal(exitPlan(room, false)?.label, "Leave crew");
    assert.equal(exitPlan(room, false)?.confirm, "Leave crew");
    assert.equal(exitPlan(room, true)?.confirm, "Pause and leave");
  }
});

await test("practice has a separate exit until the watch review", () => {
  const practice = practiceGuide(start(1));
  assert.equal(
    exitPlan({ mode: "salvage", online: false, practice }, false)?.confirm,
    "Exit practice",
  );
  assert.equal(
    exitPlan(
      {
        mode: "board",
        online: false,
        practice: { ...practice, complete: true },
      },
      false,
    ),
    undefined,
  );
});
