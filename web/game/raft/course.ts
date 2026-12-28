import { routePlace, requirementPlace } from "../course-layout.ts";
import { coursePrompt, lockedRequirementDetail } from "../course-decision.ts";
import { order } from "../deck/crossing.ts";
import type { Controller } from "../deck/controller.ts";
import { text, wrap, gold, ivory } from "../deck/ink.ts";
import { courseCard } from "./course-card.ts";
import { sharedShelter } from "./course-reading.ts";
import { routeDanger } from "../model.ts";
import { cancel, line, orderButton, prop, shade } from "./pieces.ts";

export function crossing(c: Controller) {
  const { v, t, s } = c;
  const current = order(c);
  const selected = current?.route;
  const { title, detail, instruction } = coursePrompt(v, selected);
  const locked = v.requirements.filter((r) => r.route && r.state === "locked");
  const holder = v.crew[v.courseSeat]?.name ?? "Crew";
  const water = v.swimmer === null ? undefined : v.crew[v.swimmer]?.name;
  const owner = v.me === v.courseSeat ? holder + " (you)" : holder;
  const prompt = selected
    ? owner + " · " + title
    : v.me === v.courseSeat
      ? "Choose a course · " + owner
      : title;
  const context =
    !selected && water
      ? [water + " in the water", v.sighting?.tackle && v.sighting.name]
          .filter(Boolean)
          .join(" · ")
      : "";
  // Long forecasts and drills keep the full two lines. In that case the
  // shelter reading stays with each card.
  const shared =
    !v.practice && detail.length < 82 ? sharedShelter(v.routes) : "";
  line(
    c,
    "decision",
    prompt,
    204,
    shared
      ? [detail, [context, shared].filter(Boolean).join(" · ")]
      : [context, detail].filter(Boolean).join(" · "),
    selected
      ? !!routeDanger(v, selected)
      : v.routes.every((r) => r.forecast.outcome === "lost"),
    951,
  );
  t.back = () => c.select("");
  const count = v.routes.length;
  v.routes.forEach((route, i) => {
    const active = selected === route;
    const place = routePlace(i, count, active);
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
      724,
      () => {
        if (current.kind === "review") c.open("fatal");
        else if (current.kind === "commit") c.act(current.route.id);
        else void s.recommend(current.route.id, v.order);
      },
      447,
      current.kind === "review",
    );
    cancel(c, 1033, 724);
    prop(c, "breakdown", "Details", "mast-chart.webp", 377, 722);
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
