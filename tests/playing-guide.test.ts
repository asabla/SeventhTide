import { test } from "node:test";
import assert from "node:assert/strict";
import { start, rulesVersion } from "@seventh-tide/rules";
import {
  manualPage,
  manualRulesVersion,
  manualVersion,
  playingGuide,
} from "../web/playing-guide.ts";

const textFor = (version: number) =>
  playingGuide({ rulesVersion: version })
    .flatMap(({ left, right }) => [...left.notes, ...right.notes])
    .join("\n");

void test("field manual describes the actual archived version, including original implicit versions", () => {
  for (let version = 1; version <= rulesVersion; version++) {
    assert.equal(manualRulesVersion(start(0, version)), version);
    assert.match(
      manualVersion(version),
      version === rulesVersion ? /Rules v/ : /Archive/,
    );
    const pages = playingGuide({ rulesVersion: version });
    assert.equal(new Set(pages.map((p) => p.id)).size, pages.length);
    for (const page of pages)
      for (const leaf of [page.left, page.right])
        assert.ok(leaf.notes.length <= 2);
    for (const mode of [
      "salvage",
      "chart",
      "board",
      "cards",
      "event",
      "recover",
      "won",
      "lost",
    ])
      assert.ok(pages[manualPage({ rulesVersion: version, mode, tide: 1 })]);
  }
  assert.match(textFor(1), /seven watches, one per tide/);
  assert.doesNotMatch(
    textFor(1),
    /mark the channel|join the shared deck|Set bearing/,
  );
  assert.match(textFor(22), /seven watches, one per tide/);
  assert.match(textFor(23), /3 from tide V, 3 on the crossing/);
  assert.match(textFor(31), /3 from tide IV, 4 on the crossing/);
  assert.doesNotMatch(textFor(27), /The Iron Maw/);
  assert.match(textFor(28), /The Iron Maw/);
  assert.doesNotMatch(textFor(28), /Copper ribs/);
  assert.match(textFor(29), /Copper ribs/);
  assert.doesNotMatch(textFor(29), /tow cable/);
  assert.match(textFor(30), /tow cable/);
});

void test("field manual distinguishes orders, phase context and charter success", () => {
  const v = { rulesVersion, challengeId: "ironbound" as const };
  const table = playingGuide(v);
  const ledger = playingGuide(v, "ledger");
  assert.equal(
    table[manualPage({ ...v, mode: "salvage", tide: 1 })]?.id,
    "departure",
  );
  assert.equal(
    table[manualPage({ ...v, mode: "event", tide: 4 })]?.id,
    "orders",
  );
  assert.equal(
    table[manualPage({ ...v, mode: "recover", tide: 4 })]?.id,
    "finds",
  );
  assert.equal(
    table[manualPage({ ...v, mode: "board", tide: 8 })]?.id,
    "crossing",
  );
  assert.match(
    table.find((p) => p.id === "departure")?.left.notes[0] ?? "",
    /then Take/,
  );
  assert.match(
    ledger.find((p) => p.id === "departure")?.left.notes[0] ?? "",
    /Activate a supply/,
  );
  assert.deepEqual(
    table.find((p) => p.id === "orders"),
    ledger.find((p) => p.id === "orders"),
  );
  assert.match(
    table.at(-1)?.right.notes[1] ?? "",
    /at least 4 hull.*rescue still counts/,
  );
  assert.match(
    textFor(rulesVersion),
    /critical cold during card play is not yet fatal/i,
  );
});
