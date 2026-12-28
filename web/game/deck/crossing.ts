import { coldLimit } from "@seventh-tide/rules";
import { ordersAtSea } from "../course-layout.ts";
import {
  confirmFatalCourse,
  lockedRequirementDetail,
  courseAction,
  coursePrompt,
  draftCourse,
} from "../course-decision.ts";
import { endingPlan } from "../ending-plan.ts";
import { routeDanger } from "../model.ts";
import { orderOnSky, horizon, slip } from "./watch.ts";

import {
  picture,
  text,
  frame,
  wrap,
  ink,
  redInk,
  ivory,
  gold,
  danger,
} from "./ink.ts";
import type { Controller } from "./controller.ts";

export function order(c: Controller) {
  return courseAction(c.v, draftCourse(c.v, c.selected));
}
export function crossing(c: Controller) {
  const { v, t, s } = c;
  const current = order(c);

  const locked = v.requirements.filter((r) => r.route && r.state === "locked");
  const selected = current?.route;
  const { title, detail, instruction } = coursePrompt(v, selected);
  horizon(c, {
    title,
    detail,
    critical: selected
      ? !!routeDanger(v, selected)
      : v.routes.every((r) => r.forecast.outcome === "lost"),
    kicker: (v.crew[v.courseSeat]?.name ?? "The helm") + " chooses",
    links: current
      ? [["breakdown", "Course details", () => c.open("breakdown")]]
      : [],
  });
  t.back = () => c.select("");
  const swimmer = v.crew.find((p) => p.seat === v.swimmer);
  ordersAtSea(locked.length, true).forEach(({ x, y, w, h }, i) => {
    const r = locked[i];
    if (!r) return;

    t.add({
      id: "locked" + r.id,
      x,
      y,
      w,
      h,
      paint(g) {
        frame(g, w, h);
        text(
          g,
          "Locked  /  " + r.name,
          23,
          24,
          w - 40,
          25,
          gold,
          "title",
          "left",
        );
        wrap(
          g,
          lockedRequirementDetail(r, v.sighting).replaceAll("\n", " · "),
          23,
          h / 2 + 17,
          w - 46,
          23,
          ivory,
          2,
          "left",
          "small",
        );
      },
    });
  });
  ordersAtSea(v.routes.length).forEach(({ x, y, w, h }, i) => {
    const route = v.routes[i];
    if (!route) return;
    const active = selected === route;
    const f = route.forecast;
    const risk = routeDanger(v, route);
    const flags = v.crew.filter((p) => v.recommendations[p.seat] === route.id);
    const supply = [
      f.ration ? "+" + f.ration : "",
      f.rationSpent ? "−" + f.rationSpent : "",
      f.pursuitRation ? "−" + f.pursuitRation : "",
    ]
      .filter(Boolean)
      .join(" ");
    const outcome =
      risk ||
      (f.outcome === "recover"
        ? route.id === "cut-gear"
          ? "Lose a hand slot"
          : "Equipment decision"
        : f.outcome === "won"
          ? "Rescue"
          : f.finalePrepared
            ? "Crossing prepared"
            : route.breakdown.channelMarked
              ? "Mark safe channel"
              : "All three survive");
    const change = f.hull - v.hull;
    const hull =
      "Hull " +
      f.hull +
      (change ? " (" + (change > 0 ? "+" : "") + change + ")" : "");
    const cold = v.crew.map((p) => p.name + " " + f.cold[p.seat]).join("   ");
    const price = [
      hull,
      supply ? supply + " ration" : "",
      f.braceUsed ? f.braceUsed + " brace spent" : "",
    ]
      .filter(Boolean)
      .join("  ·  ");
    const marker = flags.length
      ? "Flag · " + flags.map((p) => p.name).join(" + ")
      : "";
    const dense = h < 110;
    t.add({
      id: route.id,
      cache: JSON.stringify([
        route.name,
        active,
        marker,
        price,
        cold,
        outcome,
        !!risk,
      ]),
      x: active ? x - 15 : x,
      y,
      w,
      h,
      action: () => c.select(active ? "" : route.id),
      paint(g) {
        slip(g, w, h, active);
        const middle = h / 2;
        text(
          g,
          route.name,
          23,
          h * 0.22,
          marker ? 336 : w - 75,
          dense ? 27 : 34,
          ink,
          "title",
          "left",
        );
        if (marker)
          text(g, marker, w - 44, h * 0.22, 173, 22, redInk, "small", "right");
        text(
          g,
          price,
          23,
          middle + 2,
          w - 76,
          dense ? 21 : 25,
          ink,
          "small",
          "left",
        );
        text(
          g,
          "Cold   " + cold,
          23,
          h * 0.78,
          282,
          dense ? 20 : 25,
          ink,
          "small",
          "left",
        );
        text(
          g,
          outcome,
          w - 49,
          h * 0.78,
          232,
          dense ? 21 : 25,
          risk ? redInk : ink,
          "small",
          "right",
        );
      },
    });
  });
  if (current)
    orderOnSky(
      c,
      current.kind === "raise" ? instruction : current.label,
      () => {
        if (current.kind === "review") c.open("fatal");
        else if (current.kind === "commit") c.act(current.route.id);
        else void s.recommend(current.route.id, v.order);
      },
    );
  else
    t.add({
      id: "routePrompt",
      x: 345,
      y: 249,
      w: 600,
      h: 70,
      paint(g) {
        text(
          g,
          instruction +
            "   /   " +
            (swimmer?.name ?? "Swimmer") +
            " in the water",
          5,
          35,
          578,
          29,
          redInk,
          "small",
          "left",
        );
      },
    });
}
export function fatal(c: Controller) {
  const a = order(c);
  if (a?.kind !== "review") return;
  const { t, v } = c;
  t.label("fatal", "The voyage will end", 720, 246, 912, 48, danger);
  t.label(
    "reason",
    a.route.name + " · " + routeDanger(v, a.route),
    720,
    331,
    999,
    33,
  );
  t.label(
    "alternatives",
    a.inevitable
      ? "No remaining course can save all three."
      : "Another course can save all three.",
    720,
    397,
    990,
    27,
    gold,
  );
  t.button("review", "Reconsider", 535, 516, 314, () => c.close(), true);
  t.button("accept", "Accept this loss", 905, 516, 314, () => {
    const route = confirmFatalCourse(
      c.v,
      draftCourse(c.v, c.selected),
      a.route.id,
      a.inevitable,
    );
    if (route) c.act(route.id);
  });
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
        picture(g, p.id + "-badge.webp", 11, 10, 110, 110);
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
          91,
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
