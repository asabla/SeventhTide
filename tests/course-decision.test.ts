import assert from "node:assert/strict";
import test from "node:test";
import { play, start } from "@seventh-tide/rules";
import { projectGame } from "../web/game/model.ts";
import {
  availableCourse,
  courseAction,
  coursePrompt,
  lockedRequirementDetail,
  confirmFatalCourse,
  noSurvivingCourse,
  draftCourse,
  retainCourse,
} from "../web/game/course-decision.ts";
import {
  newTideResult,
  settlementImpacts,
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
// A legal v32 crossing with a warm swimmer but a cold raft crew. Pin the
// history so balance changes do not accidentally replace the fatal choice.
const s = [
  "spar course-refuge",
  "swim-0 patch-0 hook-1 block-2 hull",
  "swim-1 hatch-0 float-1 lash-2 dive",
  "swim-0 line-0 feed-1-0 lull-2 haul-locker rig-basket",
  "swim-2 hook-0 comb-1 belt-2 dive",
  "swim-0 rig-0 feed-1-0 feed-2-0 dive",
  "swim-1 glass-0 feed-1-0 feed-2-1 dive",
  "swim-0 craftmara-0 cask-1 line-2 dive",
  "swim-2 mitts-0 bell-1 wrap-2",
]
  .join(" ")
  .split(" ")
  .reduce(play, start(1401181143, 32));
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
  assert.equal(retainCourse({ ...crossing, helm: 1 }, draft), undefined);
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

await test("watch impacts follow the summary when shown and center for an ending", () => {
  const event = "spar course-refuge swim-0 patch-0 hook-1 block-2"
    .split(" ")
    .reduce(play, start(1401181143, 32));
  const before = view(event);
  const board = view(play(event, "hull"));
  assert.equal(board.mode, "board");
  const sounds = voyageCues(before, board);
  assert.ok((sounds.find((p) => p.cue === "rope")?.pan ?? 0) < 0);
  assert.ok((sounds.find((p) => p.cue === "cold")?.pan ?? 0) < 0);

  const safe = crossing.routes.find((r) => r.forecast.outcome === "won");
  assert.ok(safe);
  const after = view(play(s, safe.id));
  assert.ok(newTideResult(crossing, after));
  const changes = settlementImpacts(crossing, after);
  const cues = voyageCues(crossing, after);
  assert.ok(cues.some((c) => c.cue === "rope" && c.delay === 0 && c.pan === 0));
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

await test("inevitable loss has its own order, and the current authority must confirm it", () => {
  const terminal = [
    "spar",
    "course-wreck",
    "swim-0",
    "comb-2",
    "hook-1",
    "net-0",
  ].reduce(play, start(1013904226, 31));
  const fatal = view(terminal);
  assert.ok(noSurvivingCourse(fatal.routes));
  assert.ok(!noSurvivingCourse(crossing.routes));
  assert.ok(!noSurvivingCourse([]));
  const route = fatal.routes[0];
  assert.ok(route);
  const draft = draftCourse(fatal, route.id);
  const action = courseAction(fatal, draft);
  assert.equal(action?.kind, "review");
  assert.equal(action?.inevitable, true);
  assert.equal(action?.label, "Review final order");
  assert.equal(confirmFatalCourse(fatal, draft, route.id, true), route);
  assert.equal(confirmFatalCourse(fatal, draft, route.id, false), undefined);
  assert.equal(
    confirmFatalCourse({ ...fatal, busy: true }, draft, route.id, true),
    undefined,
  );
  assert.equal(
    confirmFatalCourse({ ...fatal, courseSeat: 1 }, draft, route.id, true),
    undefined,
  );
  assert.equal(
    confirmFatalCourse({ ...fatal, helm: 1 }, draft, route.id, true),
    undefined,
  );
  assert.equal(
    confirmFatalCourse({ ...fatal, moves: [] }, draft, route.id, true),
    undefined,
  );
  assert.equal(terminal.phase, "event");
  assert.equal(play(terminal, route.id).phase, "lost");
  const guest = { ...fatal, me: 1, moves: [] };
  assert.equal(
    courseAction(guest, draftCourse(guest, route.id))?.kind,
    "raise",
  );
});

await test("the final crossing allows choosing either inevitable consequence, without removing legal courses", () => {
  const history =
    "spar course-wreck swim-0 patch-0 bell-1 lantern-2 hull swim-2 wrap-0-0 comb-1 hook-2 dive swim-0 mitts-0 feed-1-2 line-2-keep dive swim-1 feed-0-1 feed-1-0 craftnell-2 haul-locker rig-basket swim-0 rig-0 block-1 lull-2 dive swim-2 hatch-0 patch-1 float-2 dive swim-0 craftmara-0 cask-1 feed-2-0 dive swim-1 feed-0-1 float-1 lash-2".split(
      " ",
    );
  const state = history.reduce(play, start(2654435761, 31));
  const final = view(state);
  assert.equal(final.tide, 8);
  assert.equal(final.mode, "event");
  assert.ok(noSurvivingCourse(final.routes));
  assert.equal(final.routes.length, 2);
  for (const route of final.routes) {
    assert.ok(
      confirmFatalCourse(final, draftCourse(final, route.id), route.id, true),
    );
    assert.equal(play(state, route.id).phase, "lost");
  }
  const hull = final.routes.find(({ id }) => id === "hull");
  const dive = final.routes.find(({ id }) => id === "dive");
  assert.equal(hull?.forecast.hull, 0);
  assert.ok((dive?.forecast.hull ?? 0) > 0);
});

await test("the horizon keeps ownership, actual cost and inevitable loss in the course decision", () => {
  const fatal = {
    ...crossing,
    routes: crossing.routes.filter((r) => r.forecast.outcome === "lost"),
  };
  const lost = fatal.routes[0];
  assert.ok(lost);
  assert.equal(coursePrompt(crossing).title, "Choose a course");
  assert.match(coursePrompt(fatal).detail, /No course saves all three/);
  const guest = { ...fatal, me: 1 };
  assert.equal(coursePrompt(guest).title, "Recommend to Mara");
  assert.equal(coursePrompt(guest, lost).instruction, "Flag for Mara");
  assert.match(
    coursePrompt(guest, lost).detail,
    /No course saves all three.*lost/i,
  );
  assert.equal(
    coursePrompt({ ...crossing, me: 1, courseSeat: 1 }).instruction,
    "You hold the line",
  );
  const safe = crossing.routes.find((r) => r.forecast.outcome === "won");
  assert.ok(safe);
  const prompt = coursePrompt(crossing, safe);
  assert.equal(prompt.title, safe.name);
  assert.ok(
    prompt.detail.includes("reaches " + safe.forecast.cold[2] + " cold"),
  );
  assert.doesNotMatch(prompt.detail, /No course/);
});

await test("locked grip plaque shows public role status and leaves tool details to watch notes", () => {
  const grip = view(
    "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2"
      .split(" ")
      .reduce(play, start(0, 34)),
  );
  const requirement = grip.requirements.find(({ id }) => id === "pry");
  assert.ok(requirement);
  assert.ok(grip.sighting?.tackle);
  assert.equal(requirement.state, "locked");
  assert.match(requirement.detail, /Sounding line/);
  assert.equal(
    lockedRequirementDetail(requirement, grip.sighting),
    "Water rig · missed\nRaft rig · missed\nTools in Watch notes",
  );
  assert.equal(
    lockedRequirementDetail(requirement, {
      ...grip.sighting,
      tackle: { line: true, hook: false },
    }),
    "Water rig · set\nRaft rig · missed\nTools in Watch notes",
  );
  assert.equal(
    lockedRequirementDetail(requirement, undefined),
    requirement.detail,
  );
});
