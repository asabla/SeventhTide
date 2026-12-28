import { challengeInfo } from "@seventh-tide/rules";
import type { Controller } from "./controller.ts";
import { text, ink, redInk } from "./ink.ts";
import { across } from "./table.ts";

export function port({ v, t }: Controller) {
  const charter = challengeInfo(v.challengeId);
  const lobby = v.mode === "lobby";
  const title = lobby ? "Muster the crew" : "Seventh Tide";
  t.add({
    id: "portTitle",
    x: 357,
    y: 102,
    w: 626,
    h: 204,
    cache: JSON.stringify([title, charter?.name]),
    paint(g) {
      text(g, title, 0, 60, 619, 101, ink, "title", "left");
      text(
        g,
        charter?.name ?? "Bring all three sailors through the final crossing.",
        6,
        126,
        609,
        30,
        redInk,
        "small",
        "left",
      );
      text(
        g,
        "At watch’s end, 0 hull or 5 cold ends the voyage.",
        6,
        165,
        610,
        27,
        ink,
        "small",
        "left",
      );
    },
  });
}

export function harbourTools(c: Controller) {
  const { v, t, s } = c;
  t.button("solo", "Solo voyage", 203, 251, 316, () => s.solo(), true, 92);
  t.button(
    "practice",
    "Practice",
    496,
    251,
    217,
    () => c.open("practice"),
    false,
    86,
  );
  t.button(
    "one",
    "Invite one friend",
    204,
    626,
    320,
    () => void s.host(2),
    false,
    88,
  );
  t.button(
    "two",
    "Invite two friends",
    541,
    626,
    321,
    () => void s.host(3),
    false,
    88,
  );
  const items: [string, () => void][] = [
    ["Contracts", () => c.open("contracts")],
    ["Journal", () => c.open("history")],
    ["Crew skills", () => c.open("skills")],
  ];
  if (v.resume) items.push(["Return to crew", () => s.resume()]);
  const step = 668 / items.length;
  items.forEach(([label, action], i) =>
    t.button(
      "tool" + i,
      label,
      across(i, items.length, step, 373),
      748,
      step - 7,
      action,
      false,
      78,
    ),
  );
}
