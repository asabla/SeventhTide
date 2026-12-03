import assert from "node:assert/strict";
import test from "node:test";
import { commandKeys, selectedDrop } from "../web/engine/commands.ts";

await test("command identity survives unrelated changes to the table", () => {
  const before = commandKeys();
  const card = before("card", "Boathook");
  const tray = before("tray", "place-card");
  const after = commandKeys();
  after("sailor", "Volunteer");
  after("mast", "signal-flag");
  assert.equal(after("card", "Boathook"), card);
  assert.equal(after("tray", "place-card"), tray);
  assert.notEqual(after("card", "Boathook"), card);
});

await test("a drop only commits the card actually selected in the current hand", () => {
  const view = {
    mode: "cards",
    faces: [
      {
        control: {
          key: "card:Sounding line",
          selected: false,
          disabled: false,
        },
      },
      { control: { key: "card:Boathook", selected: true, disabled: false } },
    ],
    tray: { key: "tray:place-card", disabled: false },
  };
  assert.equal(selectedDrop(view, "card:Boathook"), "tray:place-card");
  assert.equal(selectedDrop(view, "card:Sounding line"), undefined);
  assert.equal(selectedDrop(view, "card:Wreck bell"), undefined);
  assert.equal(
    selectedDrop({ ...view, faces: [] }, "card:Boathook"),
    undefined,
  );
  assert.equal(
    selectedDrop({ ...view, mode: "event" }, "card:Boathook"),
    undefined,
  );
  assert.equal(
    selectedDrop(
      { ...view, tray: { ...view.tray, disabled: true } },
      "card:Boathook",
    ),
    undefined,
  );
  const selected = view.faces[1];
  assert.ok(selected);
  selected.control.disabled = true;
  assert.equal(selectedDrop(view, "card:Boathook"), undefined);
});
