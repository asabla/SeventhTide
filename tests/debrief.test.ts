import assert from "node:assert/strict";
import test from "node:test";
import { play, start, coldLimit, previewRoutes } from "@seventh-tide/rules";
import { terminalReplays } from "./fixtures/terminal-masks.ts";
import { settlementReplays } from "./fixtures/settlement.ts";
import { debrief, sailorEnding, watchSections } from "../web/game/debrief.ts";
import {
  reportVoyage,
  reportTitle,
  parseJournal,
  journalSections,
} from "../web/game/journal.ts";
import { projectGame } from "../web/game/model.ts";

await test("all sixteen threshold masks and rescue margins retain the exact verdict", () => {
  for (const [key, f] of Object.entries(terminalReplays)) {
    const state = f.history.reduce(play, start(f.seed, f.rulesVersion));
    const won = state.phase === "won";
    const report = reportVoyage(state);
    assert.ok(report);
    assert.equal(report.event, state.tideResult?.event);
    const view = projectGame({
      state,
      setup: false,
      online: false,
      resume: false,
      busy: false,
      error: "",
      notice: "",
    });
    assert.equal(view.title, report.event);
    if (key.startsWith("mask-")) {
      const mask = state.crew
        .map(({ cold }) => Number(cold >= coldLimit))
        .join("");
      assert.equal(
        key,
        `mask-hull-${state.hull === 0 ? "zero" : "positive"}-${mask}`,
      );
      assert.equal(
        report.outcome,
        state.hull === 0
          ? mask === "000"
            ? "hull"
            : "both"
          : mask === "000"
            ? "rescued"
            : "cold",
      );
    } else
      assert.equal(
        reportTitle(report),
        key === "ending-narrow" ? "A narrow rescue" : "All hands ashore",
      );
    for (const sailor of state.crew) {
      const end = sailorEnding(won, sailor.cold);
      assert.equal(end.status, won ? "Ashore" : "Not rescued");
      assert.equal(
        end.condition,
        sailor.cold >= coldLimit ? "Fatal cold" : "Below cold limit",
      );
    }
    const account = debrief(
      state.watchHistory ?? [],
      state.crew,
      state.hull,
      won,
    );
    assert.ok(account);
    assert.equal(
      account.thresholds.length,
      Number(state.hull === 0) +
        state.crew.filter(({ cold }) => cold >= coldLimit).length,
    );
  }
});

await test("debrief records only the public committed plays and exact surviving courses before settlement", () => {
  let alternative = false,
    inevitable = false;
  for (const f of Object.values(settlementReplays)) {
    let s = start(f.seed, f.rulesVersion);
    for (const move of f.history) {
      const originalHistory = JSON.stringify(s.watchHistory);
      const next = play(s, move);
      assert.equal(JSON.stringify(s.watchHistory), originalHistory);
      if (s.phase === "event") {
        const record = next.watchHistory?.at(-1);
        assert.ok(record);
        assert.deepEqual(record.plays, s.plays);
        assert.deepEqual(
          record.survivingCourses,
          previewRoutes(s)
            .filter(({ forecast }) => forecast.outcome !== "lost")
            .map(({ name }) => name),
        );
        if (next.phase === "lost") {
          const d = debrief(
            next.watchHistory ?? [],
            next.crew,
            next.hull,
            false,
          );
          assert.ok(d);
          if (record.survivingCourses.length) {
            alternative = true;
            assert.match(d.alternative, /surviving course was available/);
          } else {
            inevitable = true;
            assert.match(d.alternative, /No legal course/);
          }
        }
      }
      if (s.phase === "recover") {
        assert.deepEqual(next.watchHistory?.at(-1)?.receipt, next.watchReceipt);
        assert.deepEqual(next.watchHistory?.at(-1)?.result, next.tideResult);
      }
      s = next;
    }
    assert.equal(
      watchSections(s.watchHistory ?? [], s.crew).length,
      s.tideResult?.tide,
    );
  }
  assert.ok(alternative && inevitable);
});

await test("journal groups each watch and preserves findings and archived logs without private hands", () => {
  const f = settlementReplays["ending-rescue"];
  const state = f.history.reduce(play, start(f.seed, f.rulesVersion));
  const report = reportVoyage(state);
  assert.ok(report);
  const entry = {
    ...report,
    id: "solo:debrief",
    mode: "solo" as const,
    time: 42,
  };
  const parsed = parseJournal(
    JSON.stringify([{ ...entry, hands: ["private"], token: "secret" }]),
  );
  assert.deepEqual(parsed, [entry]);
  const sections = journalSections(entry);
  assert.ok(
    sections.some(({ notes }) => notes.some((note) => note.includes("Fitted"))),
  );
  assert.equal(
    sections.filter(
      ({ title }) => title.startsWith("Tide ") && !title.endsWith(" · Log"),
    ).length,
    8,
  );
  const { watches: _watches, findings: _findings, ...legacy } = entry;
  assert.equal(
    journalSections(legacy).filter(
      ({ title }) => title.startsWith("Tide ") && !title.endsWith(" · Log"),
    ).length,
    8,
  );
});
