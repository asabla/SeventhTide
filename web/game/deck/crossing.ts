import { courseCard } from "../raft/course-card.ts";
import { orderButton } from "../raft/pieces.ts";
import { coldLimit } from "@seventh-tide/rules";
import { decisionPlace, ordersAtSea } from "../course-layout.ts";
import {
  confirmFatalCourse,
  courseAction,
  draftCourse,
} from "../course-decision.ts";
import { endingPlan } from "../ending-plan.ts";
import { routeDanger } from "../model.ts";
import { slip } from "./watch.ts";

import { picture, text, wrap, ink, redInk, gold, danger } from "./ink.ts";
import type { Controller } from "./controller.ts";

export function order(c: Controller) {
  return courseAction(c.v, draftCourse(c.v, c.selected));
}
export function fatal(c: Controller) {
  const a = order(c);
  if (a?.kind !== "review") return;
  const { t, v } = c;
  const { w, h } = decisionPlace(0, 1);
  t.add({
    id: "lastCourse",
    x: 388,
    y: 396,
    w,
    h,
    depth: true,
    angle: -0.065,
    paint: (g) => courseCard(g, v, a.route, w, h, false, false),
  });
  const owner = v.crew[v.courseSeat]?.name ?? "Helm";
  t.label("fatal", owner + " · The voyage will end", 892, 252, 573, 46, danger);
  t.label("reason", routeDanger(v, a.route), 892, 330, 556, 36);
  t.label(
    "alternatives",
    a.inevitable
      ? "No remaining course can save everyone."
      : "Another course can save everyone.",
    892,
    391,
    553,
    30,
    gold,
  );
  orderButton(c, "review", "Reconsider", 737, 516, () => c.close(), 277);
  orderButton(
    c,
    "accept",
    "Accept this loss",
    1048,
    516,
    () => {
      const route = confirmFatalCourse(
        c.v,
        draftCourse(c.v, c.selected),
        a.route.id,
        a.inevitable,
      );
      if (route) c.act(route.id);
    },
    277,
    true,
  );
}
export function ending(c: Controller) {
  const { t, v, s } = c;
  const end = endingPlan(
    v.mode === "won",
    v.hull,
    v.crew.map((p) => p.cold),
  );
  const start = c.director.endingAt;
  const summary = [
    v.practice ? "Drill · " + (v.result?.choice ?? "Final watch") : v.forecast,
    v.hull + " hull",
    v.report?.challengeStatus ? "Contract " + v.report.challengeStatus : "",
  ]
    .filter(Boolean)
    .join("  /  ")
    .toUpperCase();
  t.add({
    id: "ending",
    animate: (face, time) => {
      if (!time || start === undefined) return;
      const progress = Math.min(1, (time - start) / end.duration);
      face.opacity *= progress;
      face.y += end.lift * (1 - progress) ** 2;
    },
    x: 351,
    y: 109,
    w: 613,
    h: 218,
    paint(g) {
      text(g, summary, 5, 39, 605, 27, redInk, "small", "left");
      text(g, end.title, 2, 94, 608, 66, ink, "title", "left");
      wrap(
        g,
        v.practice && v.mode === "won"
          ? (v.practice.lesson ?? end.subtitle)
          : end.subtitle,
        5,
        163,
        590,
        28,
        ink,
        3,
        "left",
        "small",
      );
    },
  });
  ordersAtSea(v.crew.length).forEach(({ x, y, w, h }, i) => {
    const p = v.crew[i];
    if (!p) return;
    const fatalCold = p.cold >= coldLimit;
    t.add({
      id: "rescued" + i,
      animate: (face, time) => {
        if (!time || start === undefined) return;
        const progress = Math.min(
          1,
          Math.max(
            0,
            (time - start - end.duration * 0.55 - end.stagger * i) / 330,
          ),
        );
        face.opacity *= progress;
        face.y += (1 - progress) ** 2 * 24;
      },
      x,
      y,
      w,
      h,
      paint(g) {
        slip(g, w, h, false, false);
        picture(g, p.id + "-badge.webp", 11, 10, h - 20, h - 20);
        text(g, p.name, 139, 42, 197, 42, ink, "title", "left");
        text(
          g,
          fatalCold
            ? "FATAL COLD"
            : v.mode === "won"
              ? "RESCUED"
              : p.job.toUpperCase(),
          w - 28,
          42,
          208,
          26,
          fatalCold ? redInk : ink,
          "small",
          "right",
        );
        text(
          g,
          p.cold +
            " cold  /  " +
            p.ration +
            (p.ration === 1 ? " ration" : " rations"),
          139,
          h * 0.7,
          w - 190,
          30,
          fatalCold ? redInk : ink,
          "small",
          "left",
        );
      },
    });
  });
  if (v.practice) {
    t.button("retry", "Try again", 209, 712, 313, () => s.retryPractice());
    t.button("done", "Harbour", 549, 712, 313, () => s.endPractice(), true);
    return;
  }
  t.button("return", "Harbour", 638, 726, 209, () => s.restart(), false, 86);
  if (v.rematchPending)
    t.button(
      "join",
      "Join next voyage",
      245,
      726,
      304,
      () => void s.rematch(),
      true,
    );
  else if (!v.online || v.rematch) {
    (["retry", "fresh"] as const).forEach((mode, i) =>
      t.button(
        mode,
        i ? "Fresh deal" : "Same deal",
        160 + i * 244,
        726,
        226,
        () => (v.online ? void s.rematch(mode) : s.retryDeal(mode)),
        !i,
        86,
      ),
    );
  }
}
