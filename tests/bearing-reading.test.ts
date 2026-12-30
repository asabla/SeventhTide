import assert from "node:assert/strict";
import test from "node:test";
import {
  challengeInfo,
  challenges,
  courseCreature,
  courses,
  finales,
  play,
  start,
} from "@seventh-tide/rules";
import { seatMoves } from "@seventh-tide/rules/crew";
import { projectGame } from "../web/game/model.ts";
import {
  bearingReadings,
  bearingNotes,
  bearingCharterWarning,
} from "../web/game/bearing-reading.ts";
import {
  draftDecision,
  confirmDecision,
  retainDecision,
} from "../web/game/decision-order.ts";

await test("the chart prints the public creature counter and versioned final payments for all three bearings", () => {
  for (const version of [24, 27, 28, 29, 30, 31]) {
    const readings = bearingReadings(version);
    assert.deepEqual(
      readings.map((r) => r.id),
      courses.map((c) => c.id),
    );
    for (const reading of readings) {
      const creature = courseCreature(reading.id);
      assert.ok(creature);
      assert.equal(reading.creature, version >= 28 ? creature : undefined);
      if (version >= 28) {
        assert.ok(reading.counter.includes(String(creature.brace)));
        assert.ok(reading.counter.includes(creature.counterName));
      }
      const finale = finales[reading.id];
      assert.equal(
        reading.preparation,
        version >= 30 ? finale.condition : undefined,
      );
      assert.equal(Boolean(reading.payment), version >= 30);
      if (version >= 30)
        assert.ok(reading.relief?.includes(String(finale.cost.relief)));
    }
    if (version >= 30)
      assert.deepEqual(
        readings.map((r) => r.payment),
        ["Lose 1 hull", "Spend 1 held swimmer ration", "Spend 2 brace"],
      );
  }
});

await test("every bearing is a tentative legal helm order, including a charter mismatch", () => {
  const initial = play(start(0, 31), "spar");
  const v = projectGame({
    state: initial,
    online: false,
    setup: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
  for (const challenge of challenges) {
    const withCharter = { ...v, challengeId: challenge.id };
    for (const bearing of courses) {
      const draft = draftDecision(withCharter, bearing.id);
      assert.ok(draft);
      assert.equal(
        Boolean(bearingCharterWarning(withCharter, bearing.id)),
        challengeInfo(challenge.id)?.course !== bearing.id,
      );
      assert.equal(confirmDecision(withCharter, draft)?.id, bearing.id);
      const board = play(initial, bearing.id);
      assert.equal(board.course, bearing.id);
      assert.equal(
        retainDecision({ ...withCharter, order: board }, draft),
        undefined,
      );
      for (const helm of [0, 1, 2]) {
        for (const seat of [0, 1, 2]) {
          const seatView = {
            ...withCharter,
            moves: seatMoves(initial, seat, 3, [], helm),
          };
          assert.equal(
            confirmDecision(seatView, draftDecision(seatView, bearing.id))?.id,
            helm === seat ? bearing.id : undefined,
          );
        }
      }
    }
    assert.equal(bearingCharterWarning(withCharter, undefined), undefined);
  }
  assert.equal(bearingCharterWarning(v, "course-open"), undefined);
});

await test("bearing notes open on the preview and distinguish pursuit from the optional crossing", () => {
  for (const { id, name } of courses) {
    const [page, ...others] = bearingNotes(34, id);
    assert.equal(page?.title, name);
    assert.equal(new Set(others.map((p) => p.title)).size, 2);
    const creature = courseCreature(id);
    assert.ok(creature && page.notes[2]?.includes(creature.threat));
    assert.match(page.notes[3] ?? "", /Optional crossing/);
  }
  const old = bearingNotes(24, "", "course-open");
  assert.deepEqual(
    old.map((p) => p.notes.length),
    [3, 3, 3],
  );
  assert.equal(old[2]?.title, "Our course · The open Atlantic");
});
