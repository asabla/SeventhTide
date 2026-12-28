import { routePlace, requirementPlace } from "../course-layout.ts";
import { coursePrompt, lockedRequirementDetail } from "../course-decision.ts";
import { order } from "../deck/crossing.ts";
import type { Controller } from "../deck/controller.ts";
import { text, wrap, ink, gold, ivory, redInk, greenInk } from "../deck/ink.ts";
import { routeArt, routeDanger } from "../model.ts";
import {
  cancel,
  edge,
  image,
  line,
  orderButton,
  prop,
  shade,
  stretch,
} from "./pieces.ts";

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
  line(
    c,
    "decision",
    prompt,
    204,
    !selected && water
      ? [water + " in the water", v.sighting?.tackle && v.sighting.name, detail]
          .filter(Boolean)
          .join(" · ")
      : detail,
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
    const price = [
      v.hull === f.hull
        ? "Hull holds at " + f.hull
        : "Hull " + v.hull + " → " + f.hull,
      supply ? supply + " ration" : "",
      f.braceUsed ? f.braceUsed + " brace spent" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    const cold = v.crew.map((p) => p.name + " " + f.cold[p.seat]).join("   ");
    const art =
      route.id === "dive"
        ? "float-on-the-line.webp"
        : route.id === "pry"
          ? "boathook-raft.jpg"
          : route.id === "cut"
            ? "iron-water.webp"
            : routeArt(route.id, v.title, v.plays, v.swimmer, v.rulesVersion);
    t.add({
      id: route.id,
      ...place,
      depth: true,
      action: () => c.select(active ? "" : route.id),
      paint(g) {
        stretch(g, "abyss-face.webp", w, h);
        image(g, art, 14, 13, w - 28, 133, 4);
        if (f.raftCold) {
          g.fillStyle = "#04151ddb";
          g.fillRect(14, 101, w - 28, 45);
          text(
            g,
            f.raftCold < 0
              ? (f.leeShelter ? "Shelter" : "Spare brace") +
                  " · Raft sheds 1 cold"
              : "Exposed · Raft gains 1 cold",
            w / 2,
            125,
            w - 42,
            24,
            ivory,
            "small",
          );
        }
        if (flags.length) {
          g.fillStyle = "#101319e8";
          const flagY = f.raftCold ? 14 : 101;
          g.fillRect(14, flagY, w - 28, 45);
          text(
            g,
            "Flag · " + flags.map((p) => p.name).join(" + "),
            w / 2,
            flagY + 23,
            w - 42,
            24,
            gold,
            "small",
          );
        }
        text(g, route.name, w / 2, 174, w - 40, 33, ink);
        text(g, price, w / 2, 217, w - 43, 27, ink, "small");
        text(g, "Cold   " + cold, w / 2, 254, w - 40, 25, ink, "small");
        wrap(
          g,
          outcome,
          w / 2,
          302,
          w - 45,
          27,
          risk ? redInk : greenInk,
          2,
          "center",
          "small",
        );
        edge(g, w, h, active);
      },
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
