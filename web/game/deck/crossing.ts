import { routePlaces, lockedCoursePlaces } from "../layout.ts";
import {
  confirmFatalCourse,
  lockedRequirementDetail,
  courseAction,
  coursePrompt,
  draftCourse,
} from "../course-decision.ts";
import { endingPlan } from "../ending-plan.ts";
import { routeArt, routeDanger, routeLines } from "../model.ts";
import { across } from "./table.ts";
import {
  picture,
  text,
  frame,
  wrap,
  ivory,
  gold,
  danger,
  teal,
} from "./ink.ts";
import type { Controller } from "./controller.ts";

export function order(c: Controller) {
  return courseAction(c.v, draftCourse(c.v, c.selected));
}
export function crossing(c: Controller) {
  const { v, t, s } = c;
  const current = order(c),
    owner = v.crew[v.courseSeat];
  const n = v.routes.length;
  const locked = v.requirements.filter((r) => r.route && r.state === "locked");
  lockedCoursePlaces(locked.length).forEach(({ x, y, w, h }, i) => {
    const r = locked[i];
    if (!r) return;
    t.add({
      id: "locked" + r.id,
      x,
      y,
      w,
      h,
      action: () => c.open("notes"),
      paint: (g) => {
        frame(g, w, h);
        text(g, "LOCKED", w / 2, 19, w - 28, 18, danger, "small");
        text(g, r.name, w / 2, 44, w - 22, 22, gold);
        wrap(
          g,
          lockedRequirementDetail(r, v.sighting).replaceAll("\n", " · "),
          w / 2,
          h / 2 + 24,
          w - 23,
          18,
          ivory,
          h < 135 ? 2 : 4,
        );
      },
    });
  });
  t.label(
    "routePrompt",
    coursePrompt(v, owner?.name ?? "helm", current ? "selected" : "choose"),
    720,
    174,
    800,
    31,
    gold,
  );
  routePlaces(n, locked.length).forEach(({ x, y, w, h }, i) => {
    const route = v.routes[i];
    if (!route) return;
    const active = c.selected === route.id;
    const forecast = route.forecast;
    const risk = routeDanger(v, route);
    const flags = v.crew.filter((p) => v.recommendations[p.seat] === route.id);
    t.add({
      id: route.id,
      x,
      y: active ? y - 15 : y,
      w,
      h,
      depth: true,
      action: () => c.select(route.id),
      paint: (g) => {
        frame(g, w, 366, active);
        picture(
          g,
          routeArt(route.id, v.title, v.plays, v.swimmer, v.rulesVersion),
          9,
          9,
          w - 18,
          104,
          4,
        );
        text(g, route.name, w / 2, 138, w - 29, 28);
        text(
          g,
          "Hull   " + v.hull + " → " + forecast.hull + " / 5",
          w / 2,
          179,
          w - 32,
          24,
          forecast.hull ? gold : danger,
        );
        v.crew.forEach((p) => {
          const next = forecast.cold[p.seat] ?? p.cold;
          text(
            g,
            (v.swimmer === p.seat ? "≈ " : "") +
              p.name +
              "    " +
              p.cold +
              " → " +
              next +
              " cold",
            w / 2,
            211 + p.seat * 26,
            w - 32,
            22,
            next >= 5 ? danger : ivory,
            "small",
          );
        });
        text(
          g,
          "+" +
            forecast.ration +
            (forecast.ration === 1 ? " ration" : " rations") +
            (forecast.rationSpent ? "  ·  spend " + forecast.rationSpent : ""),
          w / 2,
          293,
          w - 30,
          21,
          gold,
          "small",
        );
        text(
          g,
          risk ||
            (forecast.outcome === "recover"
              ? "Equipment decision"
              : "All three survive"),
          w / 2,
          331,
          w - 31,
          22,
          risk ? danger : teal,
        );
        if (flags.length) {
          g.fillStyle = "#112728";
          g.fillRect(10, 78, w - 20, 34);
          text(
            g,
            "Flag · " + flags.map((p) => p.name).join(" + "),
            w / 2,
            95,
            w - 30,
            20,
            teal,
          );
        }
      },
    });
  });
  const detail = current
    ? current.route.detail +
      "  ·  " +
      routeLines(v, current.route).slice(3).join("  ·  ")
    : v.plays.map((p) => v.crew[p.actor]?.name + " · " + p.name).join("      ");
  t.add({
    id: "details",
    x: 720,
    y: 641,
    w: 980,
    h: 74,
    paint: (g) => wrap(g, detail, 490, 37, 966, 22, ivory, 3),
  });
  if (current)
    t.button(
      "course",
      current.label,
      720,
      741,
      354,
      () => {
        if (current.kind === "review") c.open("fatal");
        else if (current.kind === "commit") c.act(current.route.id);
        else void s.recommend(current.route.id, v.order);
      },
      true,
      76,
    );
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
  t.label("end", end.title, 720, 62, 870, 60, end.color);
  t.add({
    id: "ending",
    animate: (face, time) => {
      if (!time || start === undefined) return;
      const progress = Math.min(1, (time - start) / end.duration);
      face.opacity *= progress;
      face.y += end.lift * (1 - progress) ** 2;
    },
    x: 720,
    y: 330,
    w: 890,
    h: 412,
    depth: true,
    paint: (g) => {
      frame(g, 890, 412);
      picture(g, end.art, 9, 9, 872, 394, 6);
      const shadow = g.createLinearGradient(0, 202, 0, 407);
      shadow.addColorStop(0, "#02090800");
      shadow.addColorStop(1, "#020908");
      g.fillStyle = shadow;
      g.fillRect(9, 203, 872, 200);
      text(
        g,
        v.practice && v.mode === "won"
          ? (v.practice.lesson ?? end.subtitle)
          : end.subtitle,
        445,
        354,
        826,
        25,
      );
      text(
        g,
        (v.practice
          ? "Drill · " + (v.result?.choice ?? "Final watch")
          : v.forecast) +
          " · " +
          v.hull +
          " hull" +
          (v.report?.challengeStatus
            ? " · Contract " + v.report.challengeStatus
            : ""),
        445,
        384,
        810,
        21,
        gold,
        "small",
      );
    },
  });
  v.crew.forEach((p, i) => {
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
      x: across(i, 3, 300),
      y: 586,
      w: 279,
      h: 92,
      paint: (g) => {
        picture(g, p.id + "-badge.webp", 3, 3, 86, 86, 43);
        text(g, p.name, 174, 29, 157, 31);
        text(
          g,
          p.cold +
            " cold · " +
            p.ration +
            (p.ration === 1 ? " ration" : " rations"),
          174,
          65,
          158,
          22,
          p.cold >= 5 ? danger : teal,
          "small",
        );
      },
    });
  });
  if (v.practice) {
    t.button("retry", "Try again", 537, 719, 313, () => s.retryPractice());
    t.button("done", "Harbour", 903, 719, 313, () => s.endPractice(), true);
    return;
  }
  t.button("return", "Harbour", 720, 719, 272, () => s.restart());
  if (v.rematchPending)
    t.button(
      "join",
      "Join next voyage",
      384,
      719,
      304,
      () => void s.rematch(),
      true,
    );
  else if (!v.online || v.rematch) {
    (["retry", "fresh"] as const).forEach((mode, i) =>
      t.button(
        mode,
        i ? "Fresh deal" : "Same deal",
        384 + i * 672,
        719,
        304,
        () => (v.online ? void s.rematch(mode) : s.retryDeal(mode)),
        true,
      ),
    );
  }
}
