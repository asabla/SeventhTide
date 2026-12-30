import { peerMode } from "../../room.ts";
import { challengeInfo } from "@seventh-tide/rules";
import type { Controller } from "./controller.ts";
import { prop } from "../raft/pieces.ts";
import { text, gold, ivory, teal } from "./ink.ts";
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
    cache: JSON.stringify([title, charter?.name, v.crew.length]),
    paint(g) {
      text(g, title, 0, 60, 619, 96, gold, "title", "left");
      text(
        g,
        charter?.name ??
          (v.crew.length === 4
            ? "All four must survive. Keep 2 spare brace for warmth."
            : "Bring all three sailors through the final crossing."),
        6,
        126,
        609,
        30,
        ivory,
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
        teal,
        "small",
        "left",
      );
    },
  });
}

export function harbourTools(c: Controller) {
  const { v, t, s } = c;
  t.button("solo", "Solo voyage", 204, 259, 316, () => s.solo(), true, 92);
  t.button(
    "friends",
    "Play with friends",
    550,
    259,
    332,
    () => c.open("friends"),
    false,
    86,
  );
  if (v.resume)
    t.button(
      "resume",
      "Return to crew",
      205,
      375,
      318,
      () => s.resume(),
      false,
      86,
    );
  prop(c, "practice", "Practice", "mast-practice.webp", 120, 706);
  prop(c, "contracts", "Contracts", "mast-invites.webp", 281, 706);
  prop(c, "history", "Journal", "mast-entries.webp", 442, 706);
  prop(c, "skills", "Crew skills", "mast-rules.webp", 603, 706);
}

export function inviteFriends(c: Controller) {
  const count = peerMode ? 3 : 2;
  c.t.label("title", "How many friends?", 720, 213, 800, 58, gold);
  c.t.label(
    "detail",
    "Send each friend their own invite after choosing the crew size.",
    720,
    300,
    1000,
    31,
    ivory,
  );
  for (let i = 0; i < count; i++) {
    c.t.button(
      "inviteCount" + i,
      "Invite " + (i + 1) + (i === 0 ? " friend" : " friends"),
      across(i, count, 360),
      443,
      330,
      () => void c.s.host(i + 2),
      true,
      94,
    );
  }
}
