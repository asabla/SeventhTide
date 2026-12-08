import assert from "node:assert/strict";
import test from "node:test";
import { play, start } from "@seventh-tide/rules";
import { sail, profiles } from "../verification/voyage/sail.ts";
import { projectGame } from "../web/game/model.ts";
import {
  availableCourse,
  courseAction,
  draftCourse,
  retainCourse,
} from "../web/game/course-decision.ts";
import {
  newTideResult,
  settlementChanges,
  settlementTiming,
  RESOURCE_FLOW_MS,
} from "../web/game/motion-plan.ts";
import { voyageCues } from "../web/game/audio-plan.ts";

function view(state: ReturnType<typeof start>) {
  return projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
}
let s = start(0);
const path = sail(0, profiles[0], "cautious").history;
for (const id of path) {
  if (s.phase === "event" && s.tide === 8) break;
  s = play(s, id);
}
const crossing = view(s);

await test("a course draft is local, reversible and limited to the current owner and watch", () => {
  const safe = crossing.routes.find((r) => r.forecast.outcome === "won");
  assert.ok(safe);
  const draft = draftCourse(crossing, safe.id);
  assert.ok(draft);
  assert.equal(courseAction(crossing, draft)?.kind, "commit");
  assert.equal(draftCourse({ ...crossing, busy: true }, safe.id), undefined);
  assert.equal(
    courseAction({ ...crossing, busy: true }, draft)?.disabled,
    true,
  );
  assert.equal(
    retainCourse(
      { ...crossing, recommendations: [null, safe.id, null] },
      draft,
    ),
    draft,
  );
  assert.equal(retainCourse({ ...crossing, tide: 9 }, draft), undefined);
  assert.equal(retainCourse({ ...crossing, courseSeat: 1 }, draft), undefined);
  assert.equal(retainCourse({ ...crossing, moves: [] }, draft), undefined);
  assert.equal(retainCourse({ ...crossing, mode: "won" }, draft), undefined);
  assert.equal(availableCourse(crossing, "unknown"), undefined);
  const fatal = crossing.routes.find((r) => r.forecast.outcome === "lost");
  assert.ok(fatal);
  assert.equal(
    courseAction(crossing, draftCourse(crossing, fatal.id))?.kind,
    "review",
  );
});

await test("guest flags never commit a course, and a confirmed flag can be lowered", () => {
  const guest = {
    ...crossing,
    me: 1,
    courseSeat: 0,
    moves: [],
    recommendations: [null, null, null],
  };
  const route = guest.routes[0];
  assert.ok(route);
  const draft = draftCourse(guest, route.id);
  assert.ok(draft);
  assert.equal(courseAction(guest, draft)?.kind, "raise");
  const raised = { ...guest, recommendations: [null, route.id, null] };
  assert.equal(courseAction(raised, draft)?.kind, "lower");
  assert.equal(retainCourse({ ...raised, courseSeat: 1 }, draft), undefined);
});

await test("the confirmed settlement sound reaches the rail at the same time as its glint", () => {
  const safe = crossing.routes.find((r) => r.forecast.outcome === "won");
  assert.ok(safe);
  const after = view(play(s, safe.id));
  assert.ok(newTideResult(crossing, after));
  const changes = settlementChanges(crossing, after);
  const cues = voyageCues(crossing, after);
  assert.ok(cues.some((c) => c.cue === "rope" && c.delay === 0));
  changes.forEach((change, index) => {
    const cue =
      change.resource === "hull"
        ? change.amount > 0
          ? "repair"
          : "hull-hit"
        : change.resource === "brace"
          ? change.amount > 0
            ? "brace"
            : "rope"
          : change.resource === "cold"
            ? change.amount > 0
              ? "cold"
              : "warmth"
            : change.amount > 0
              ? "ration-gain"
              : "ration-spent";
    const timing = settlementTiming(index);
    assert.equal(timing.impact - timing.flow, RESOURCE_FLOW_MS);
    assert.ok(
      cues.some((c) => c.cue === cue && c.delay === timing.impact / 1000),
    );
  });
  assert.deepEqual(voyageCues(after, after), []);
});
