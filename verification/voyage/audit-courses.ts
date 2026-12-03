import assert from "node:assert/strict";
import { courses, lastWatch, rulesVersion, start } from "@seventh-tide/rules";
import { profiles, sail, voyageEnding } from "./sail.ts";

const [countArg = "128", firstArg = "0"] = process.argv.slice(2);
const count = Number(countArg),
  first = Number(firstArg);
assert.ok(
  Number.isSafeInteger(count) &&
    count > 0 &&
    Number.isSafeInteger(first) &&
    first >= 0 &&
    first + count <= 0x100000000,
);
const results = profiles.map((profile) => {
  const counts = courses.map((course) => ({
    course: course.id,
    rescue: 0,
    cold: 0,
    hull: 0,
    hullAndCold: 0,
    reachedCrossing: 0,
    marked: 0,
    winsExclusive: 0,
  }));
  for (let index = first; index < first + count; index++) {
    const seed = Math.imul(index, 2654435761) >>> 0;
    for (const opening of start(seed).salvage) {
      const wins: typeof counts = [];
      for (const result of counts) {
        const { state, history } = sail(seed, profile, "cautious", {
          opening: opening.id,
          course: result.course,
        });
        assert.equal(state.course, result.course);
        assert.equal(
          history.filter((id) => id.startsWith("course-")).length,
          1,
        );
        result[voyageEnding(state)]++;
        result.reachedCrossing += Number(state.tide === lastWatch(state));
        result.marked += Number(state.channelMarked);
        if (state.phase === "won") wins.push(result);
      }
      if (wins.length === 1 && wins[0]) wins[0].winsExclusive++;
    }
  }
  return { profile: profile.name, perCourse: count * 2, courses: counts };
});
console.log(
  JSON.stringify({ version: rulesVersion, first, count, results }, null, 2),
);
