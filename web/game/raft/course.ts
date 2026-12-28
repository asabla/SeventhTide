import { BOARD_CENTER, WATCH_STEP, WATCH_FOOTER_Y } from "../layout.ts";
import { heading } from "./print.ts";
import { decisionPlace, requirementPlace } from "../course-layout.ts";
import {
  coursePrompt,
  lockedRequirementDetail,
  noSurvivingCourse,
} from "../course-decision.ts";
import { order } from "../deck/crossing.ts";
import type { Controller } from "../deck/controller.ts";
import { text, wrap, gold, ivory } from "../deck/ink.ts";
import { courseCard } from "./course-card.ts";
import { sharedShelter } from "./course-reading.ts";
import { routeDanger } from "../model.ts";
import { cancel, orderButton, prop, shade } from "./pieces.ts";

export function crossing(c: Controller) {
  const { v, t, s } = c;
  const current = order(c);
  const selected = current?.route;
  const { title, detail, instruction } = coursePrompt(v, selected);
  const locked = v.requirements.filter((r) => r.route && r.state === "locked");
  const holder = v.crew[v.courseSeat]?.name ?? "Crew";
  const water = v.swimmer === null ? undefined : v.crew[v.swimmer]?.name;
  const owner = v.me === v.courseSeat ? holder + " (you)" : holder;
  const chooser = v.me === v.courseSeat || selected ? owner : "";
  const swimmer = !selected && water ? water + " in water" : "";
  const crew =
    swimmer && chooser && v.swimmer === v.courseSeat
      ? [chooser + " in water"]
      : [chooser, swimmer];
  const shared = !v.practice ? sharedShelter(v.routes) : "";
  const ready = v.sighting?.tackle?.line && v.sighting.tackle.hook;
  const danger = selected
    ? !!routeDanger(v, selected)
    : noSurvivingCourse(v.routes);
  const message =
    !selected &&
    ready &&
    !danger &&
    !v.practice &&
    v.routes.some((r) => r.id === "pry") &&
    v.sighting?.state === "gripping"
      ? "Both tools set"
      : detail;
  heading(
    c,
    title,
    [...crew, message, shared].filter(Boolean).join("  ·  "),
    danger,
  );
  t.back = () => c.select("");
  const count = v.routes.length;
  v.routes.forEach((route, i) => {
    const active = selected === route;
    const place = decisionPlace(i, count, active);
    const { w, h } = place;
    t.add({
      id: route.id,
      ...place,
      depth: true,
      action: () => c.select(active ? "" : route.id),
      playingCard: true,
      deal: i,
      paint: (g) => courseCard(g, v, route, w, h, active, Boolean(shared)),
    });
  });
  if (current) {
    orderButton(
      c,
      "decisionOrder",
      current.kind === "raise" ? instruction : current.label,
      720,
      WATCH_FOOTER_Y,
      () => {
        if (current.kind === "review") c.open("fatal");
        else if (current.kind === "commit") c.act(current.route.id);
        else void s.recommend(current.route.id, v.order);
      },
      447,
      current.kind === "review",
    );
    cancel(c, BOARD_CENTER + WATCH_STEP, WATCH_FOOTER_Y);
    prop(
      c,
      "breakdown",
      "Details",
      "mast-chart.webp",
      BOARD_CENTER - WATCH_STEP,
      WATCH_FOOTER_Y,
    );
  } else
    locked.forEach((r, i) => {
      const place = requirementPlace(i, locked.length);
      const span = place.w;
      t.add({
        id: "locked" + r.id,
        ...place,
        paint(g) {
          shade(g, span, 113);
          text(g, "Locked · " + r.name, span / 2, 26, span * 0.85, 27, gold);
          wrap(
            g,
            lockedRequirementDetail(r, v.sighting).replaceAll("\n", " · "),
            span / 2,
            73,
            span * 0.81,
            24,
            ivory,
            2,
            "center",
            "small",
          );
        },
      });
    });
}
