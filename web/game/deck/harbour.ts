import { script, cream, dark, mint, stroke } from "../waterline/ink.ts";
import { ink } from "./ink.ts";
import { peerMode } from "../../room.ts";
import { challengeInfo } from "@seventh-tide/rules";
import type { Controller } from "./controller.ts";
import { text, gold, ivory } from "./ink.ts";
import { across } from "./table.ts";

export function port({ v, t }: Controller) {
  const charter = challengeInfo(v.challengeId),
    lobby = v.mode === "lobby";
  t.add({
    id: "portTitle",
    x: 365,
    y: 180,
    w: 694,
    h: 348,
    paint(g) {
      g.save();
      g.translate(340, 100);
      g.rotate(-0.07);
      g.shadowColor = "#040f16";
      g.shadowBlur = 9;
      script(g, lobby ? "All hands" : "Seventh Tide", 0, 7, 645, 129);
      g.fillStyle = "#ff632e";
      g.beginPath();
      g.moveTo(-256, 83);
      g.quadraticCurveTo(-52, 49, 236, 67);
      g.quadraticCurveTo(-102, 65, -256, 83);
      g.fill();
      g.restore();
      text(
        g,
        charter?.name ??
          "Bring all " +
            (v.crew.length === 4 ? "four" : "three") +
            " sailors through the crossing.",
        45,
        225,
        618,
        34,
        cream,
        "small",
        "left",
      );
      text(
        g,
        "At watch’s end, 0 hull or 5 cold ends the voyage.",
        45,
        270,
        612,
        29,
        mint,
        "small",
        "left",
      );
    },
  });
}

export function harbourTools(c: Controller) {
  const { t, s, v } = c;
  const entries = [
    ...(v.resume
      ? [{ id: "resume", title: "Return to crew", act: () => s.resume() }]
      : []),
    { id: "solo", title: "Solo voyage", act: () => s.solo() },
    { id: "friends", title: "With friends", act: () => c.open("friends") },
  ];
  entries.forEach(({ id, title, act }, i) =>
    t.add({
      id,
      x: 294,
      y: 380 + i * 104,
      w: 462,
      h: 97,
      angle: -0.05,
      action: act,
      paint(g) {
        stroke(g, 462, 97, i ? dark : cream);
        script(g, title, 235, 48, 376, 54, i ? cream : ink);
      },
    }),
  );
  for (const [i, [id, name]] of (
    [
      ["practice", "Practice"],
      ["contracts", "Contracts"],
      ["history", "Journal"],
      ["skills", "Crew skills"],
    ] as const
  ).entries()) {
    t.add({
      id,
      x: 115 + i * 172,
      y: 738,
      w: 172,
      h: 87,
      action: () => c.open(id),
      paint(g) {
        stroke(g, 172, 87, dark);
        text(g, name, 86, 44, 138, 29, cream, "small");
      },
    });
  }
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
