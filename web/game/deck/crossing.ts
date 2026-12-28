import { coldLimit } from "@seventh-tide/rules";
import { decisionPlaces, lockedCoursePlaces } from "../layout.ts";
import {
  confirmFatalCourse,
  lockedRequirementDetail,
  courseAction,
  coursePrompt,
  draftCourse,
} from "../course-decision.ts";
import { endingPlan } from "../ending-plan.ts";
import { routeArt, routeDanger } from "../model.ts";
import { decisionOrder, decisionRail, horizon, ship } from "./watch.ts";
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
  const current = order(c);

  const locked = v.requirements.filter((r) => r.route && r.state === "locked");
  const selected = current?.route;
  const { title, detail, instruction } = coursePrompt(v, selected);
  horizon(c, {
    title,
    detail,
    links: current
      ? [["breakdown", "Course details", () => c.open("breakdown")]]
      : [],
  });
  t.back = () => c.select("");
  if (locked.length < 2) ship(c);
  else
    t.label(
      "live",
      "Hull " + v.hull + " / 5     ·     Brace " + v.brace,
      1195,
      363,
      320,
      25,
      ivory,
      true,
    );
  lockedCoursePlaces(locked.length).forEach(({ x, y, w, h }, i) => {
    const r = locked[i];
    if (!r) return;
    const compact = locked.length >= 2;
    t.add({
      id: "locked" + r.id,
      x,
      y,
      w,
      h,
      paint: (g) => {
        text(
          g,
          "LOCKED · " + r.name,
          w / 2,
          compact ? 16 : 21,
          w - 15,
          24,
          gold,
          "small",
        );
        wrap(
          g,
          lockedRequirementDetail(r, v.sighting).replaceAll("\n", " · "),
          w / 2,
          h / 2 + 14,
          w - 13,
          compact ? 20 : 23,
          ivory,
          compact ? 3 : 4,
        );
      },
    });
  });
  const swimmer = v.crew.find((p) => p.seat === v.swimmer);
  if (!locked.length)
    decisionRail(
      c,
      (swimmer?.name ?? "Swimmer") + " in the water",
      "After the course, 5 cold or 0 hull ends the voyage.",
      gold,
    );
  decisionPlaces(v.routes.length).forEach(({ x, y, w, h, angle }, i) => {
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
    t.add({
      id: route.id,
      x,
      y: active ? y - 18 : y,
      w,
      h,
      angle: active ? 0 : angle,
      depth: true,
      action: () => c.select(active ? "" : route.id),
      paint: (g) => {
        frame(g, w, h, active);
        const stacked = w < 260 && route.name.length > 19;
        const bottom = stacked ? 109 : 135;
        picture(
          g,
          routeArt(route.id, v.title, v.plays, v.swimmer, v.rulesVersion),
          10,
          10,
          w - 20,
          bottom - 10,
          5,
        );
        if (flags.length) {
          g.fillStyle = "#07171be0";
          g.fillRect(10, bottom - 37, w - 20, 37);
          text(
            g,
            "Flag · " + flags.map((p) => p.name).join(" + "),
            w / 2,
            bottom - 19,
            w - 29,
            23,
            teal,
            "small",
          );
        }
        if (stacked)
          wrap(
            g,
            route.name,
            w / 2,
            144,
            w - 24,
            25,
            ivory,
            2,
            "center",
            "title",
          );
        else text(g, route.name, w / 2, 160, w - 30, 29);
        const mid = supply ? w * 0.36 : w / 2;
        const span = Math.min(w * 0.32, 88);
        picture(g, "marker-hull.webp", mid - span / 2 - 24, 181, 34, 34);
        text(
          g,
          v.hull + " → " + f.hull,
          mid + 16,
          199,
          span,
          26,
          f.hull ? gold : danger,
          "small",
        );
        if (supply) {
          picture(g, "marker-ration.webp", w * 0.65 - 9, 181, 34, 34);
          text(g, supply, w * 0.83, 199, w * 0.21, 26, gold, "small");
        }
        const pad = w * (w < 260 ? 0.085 : 0.12);
        v.crew.forEach((p, j) => {
          const cold = f.cold[p.seat] ?? p.cold;
          const color =
            cold >= coldLimit ? danger : p === swimmer ? teal : ivory;
          const line = 236 + 30 * j;
          text(g, p.name, pad, line, w * 0.3, 25, color, "small", "left");
          if (p === swimmer)
            picture(g, "marker-water.webp", w * 0.39, line - 12, 24, 24);
          text(
            g,
            p.cold + " → " + cold + " cold",
            w - pad,
            line,
            w * 0.38,
            24,
            color,
            "small",
            "right",
          );
        });
        g.fillStyle = "#ceab7377";
        g.fillRect(pad, 316, w - pad * 2, 1.5);
        text(g, outcome, w / 2, 341, w - 28, 24, risk ? danger : teal);
      },
    });
  });
  if (current)
    decisionOrder(
      c,
      current.kind === "raise" ? instruction : current.label,
      () => {
        if (current.kind === "review") c.open("fatal");
        else if (current.kind === "commit") c.act(current.route.id);
        else void s.recommend(current.route.id, v.order);
      },
    );
  else t.label("routePrompt", instruction, 1195, 706, 310, 30);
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
          p.cold >= coldLimit ? danger : teal,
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
