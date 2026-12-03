import assert from "node:assert/strict";
import test from "node:test";
import {
  TABLE_WIDTH,
  TABLE_HEIGHT,
  handLayout,
  assistLayout,
  bookPages,
  modalRows,
  routeLayout,
  spread,
} from "../web/engine/layout.ts";

await test("the hand fits between ledger and tool rail, with a separate tray", () => {
  for (const count of [1, 2]) {
    const cards = handLayout(count);
    assert.equal(cards.length, count);
    for (const card of cards) {
      assert.ok(card.x >= 365 && card.x + card.w <= 1270);
      assert.ok(card.y >= 421);
      assert.ok(card.y + card.h <= TABLE_HEIGHT);
    }
    if (cards[1] && cards[0]) assert.ok(cards[1].x > cards[0].x + cards[0].w);
  }
  assert.deepEqual(handLayout(0), []);
});
await test("all route layouts remain on the table and keep locker art separate", () => {
  for (const count of [1, 2, 3]) {
    for (const locker of [false, true]) {
      const routes = routeLayout(count, locker);
      assert.equal(routes.length, count);
      for (const route of routes) {
        assert.ok(route.x >= 365 && route.x + route.w <= TABLE_WIDTH);
        assert.ok(route.y + route.h <= 680);
        if (locker && count <= 2) assert.ok(route.x >= 623);
      }
    }
  }
  assert.deepEqual(routeLayout(0, false), []);
  assert.deepEqual(spread(2, 800, 200, 30), [585, 815]);
});
await test("every roster is reachable through a bounded page", () => {
  for (const total of [0, 4, 6, 8, 12]) {
    const seen: number[] = [];
    const { pages } = modalRows(total, 0);
    for (let page = 0; page < pages; page++) {
      const { start, end } = modalRows(total, page);
      for (let i = start; i < end; i++) seen.push(i);
    }
    assert.deepEqual(
      seen,
      Array.from({ length: total }, (_, i) => i),
    );
    assert.equal(modalRows(total, 100).current, pages - 1);
    assert.equal(modalRows(total, -1).current, 0);
  }
});

await test("every pending helm and bot-cover choice fits on the prompt sheet", () => {
  for (const count of [1, 2, 3, 4, 5]) {
    const { sheet, controls } = assistLayout(count);
    assert.equal(controls.length, count);
    assert.ok(sheet.x >= 0 && sheet.x + sheet.w <= TABLE_WIDTH);
    assert.ok(sheet.y >= 78 && sheet.y + sheet.h <= TABLE_HEIGHT);
    for (const box of controls) {
      assert.ok(box.x > sheet.x && box.x + box.w < sheet.x + sheet.w);
      assert.ok(box.y > sheet.y + 110 && box.y + box.h < sheet.y + sheet.h);
      assert.ok(box.h >= 44);
    }
  }
});

await test("voyage book pagination retains every note in order at its reading size", () => {
  const notes = [42, 86, 29, 65, 39, 62, 90, 31];
  const pages = bookPages(notes, (height) => height, 180);
  assert.deepEqual(pages.flat(), notes);
  assert.equal(pages.length, 3);
  for (const page of pages)
    assert.ok(page.reduce((used, height) => used + height, 0) <= 180);
  assert.deepEqual(
    bookPages([], () => 0, 180),
    [[]],
  );
});
