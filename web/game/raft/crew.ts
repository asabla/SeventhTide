import { finales } from "@seventh-tide/rules";
import { crossingPayment } from "../../finale-reading.ts";
import { botPlanLabel } from "../crew-planning.ts";
import { crewPlayStatus } from "../crew-handoff.ts";
import { boardingForecast } from "../survival-view.ts";
import type { Controller } from "../deck/controller.ts";
import { ivory, text, ink, redInk, teal, type Brush } from "../deck/ink.ts";
import type { Player } from "../model.ts";
import {
  cancel,
  edge,
  cardFrame,
  image,
  line,
  orderButton,
  portrait,
  prop,
  stretch,
} from "./pieces.ts";

function supplies(g: Brush, p: Player, w: number, y: number) {
  const mid = w / 2;
  image(g, "marker-ink-cold.webp", mid - 77, y - 17, 34);
  text(
    g,
    p.cold + "/5",
    mid - 22,
    y,
    43,
    26,
    p.cold >= 4 ? redInk : ink,
    "small",
  );
  image(g, "marker-ink-ration.webp", mid + 11, y - 17, 34);
  text(g, String(p.ration), mid + 60, y, 25, 26, ink, "small");
}

export function boarding(c: Controller) {
  const { v, t, s } = c;
  const cost =
    v.tide === 8 && v.finalePrepared && v.course
      ? finales[v.course].cost
      : undefined;
  const swimmer = v.crew.find(
    (p) =>
      c.selected === "swim-" + p.seat &&
      v.moves.some((m) => m.id === c.selected),
  );
  const owner = v.me === v.helm;
  const offer = v.offerSeats.includes(v.me);
  const detail =
    v.practice?.hint ??
    (cost
      ? crossingPayment(cost) + " to shed " + cost.relief + " cold."
      : v.clue.includes("→")
        ? v.clue
        : v.forecast);
  line(
    c,
    "decision",
    owner ? "Choose a swimmer" : v.crew[v.helm]?.name + " chooses the swimmer",
    205,
    detail,
    false,
    990,
  );
  t.back = () => c.select("");
  v.crew.forEach((p, i) => {
    const id = "swim-" + p.seat;
    const allowed = v.moves.some((m) => m.id === id);
    const active = p === swimmer;
    const f = boardingForecast(v, p.cold);
    const plan =
      p.signal || (p.botRoles ? botPlanLabel(p.botRoles.water, v.crew) : p.job);
    const status = v.volunteers.includes(p.seat)
      ? p.seat === v.me
        ? "You offered"
        : "Offered"
      : owner && !allowed
        ? p.seat === v.me
          ? "You · no offer"
          : "No offer"
        : p.role;
    const w = 267,
      h = 376;
    t.add({
      id: "crew" + p.seat,
      x: 720 + (i - 1) * 309,
      y: 470 + Math.abs(i - 1) * 11 - (active ? 15 : 0),
      angle: active ? 0 : (i - 1) * 0.063,
      w,
      h,
      depth: true,
      ...(allowed ? { action: () => c.select(active ? "" : id) } : {}),
      paint(g) {
        cardFrame(g, w, h, p.name + " · " + status);
        portrait(g, p, w * 0.107, h * 0.17, w * 0.786, h * 0.344);
        supplies(g, p, w, 217);
        text(
          g,
          "Swim   " + p.cold + " → " + f.projected + " cold",
          w / 2,
          255,
          w * 0.78,
          28,
          f.warmth ? redInk : ink,
          "small",
        );
        text(
          g,
          f.warmth
            ? "Need " + f.warmth + " warmth"
            : f.margin + " cold to spare",
          w / 2,
          287,
          w * 0.77,
          25,
          f.warmth ? redInk : ink,
          "small",
        );
        text(
          g,
          v.channelScouts.includes(p.seat) ? "Mark channel" : plan,
          w / 2,
          314,
          w * 0.62,
          24,
          ink,
          "small",
        );
        edge(g, w, h, active);
      },
    });
  });
  prop(c, "skills", "Skills", "mast-practice.webp", 149, 671);
  prop(c, "equipment", "Equipment", "marker-card.webp", 1291, 671);
  if (swimmer) {
    orderButton(
      c,
      "send",
      "Send " + swimmer.name + " into the water",
      720,
      731,
      () => c.act("swim-" + swimmer.seat),
      457,
    );
    cancel(c, 1034, 728);
  } else if (offer)
    orderButton(
      c,
      "offer",
      v.volunteers.includes(v.me) ? "Withdraw offer" : "Volunteer",
      720,
      731,
      () => void s.volunteer(v.me, v.order),
    );
  else
    line(
      c,
      "exposure",
      "Swimmer +" +
        boardingForecast(v, 0).exposure +
        " cold at settlement. Five is fatal.",
      734,
    );
}

export function sailors(c: Controller) {
  const { v, t } = c;
  const crew = v.crew.filter((p) => p.seat !== v.me);
  const comparing = c.panel === "choices";
  for (const p of v.crew) {
    const local = p.seat === v.me;
    const side = crew.indexOf(p) === 0 ? -1 : 1;
    const w = 201,
      h = 279;
    const plan =
      v.plays.find((play) => play.actor === p.seat)?.name ?? p.signal;
    const water = v.swimmer === p.seat;
    t.add({
      id: "crew" + p.seat,
      x: local ? (comparing ? 169 : 277) : 720 + side * 452,
      y: local ? 623 : 298,
      w,
      h,
      depth: true,
      angle: local ? -0.07 : side * 0.09,
      paint(g) {
        stretch(g, "abyss-face.webp", w, h);
        portrait(g, p, 12, 12, w - 24, 112);
        g.fillStyle = "#04151de3";
        g.fillRect(12, 123, w - 24, 42);
        text(
          g,
          p.name + " · " + (water ? "Water" : "Raft"),
          w / 2,
          145,
          w - 34,
          28,
          water ? teal : ivory,
        );
        supplies(g, p, w, 186);
        text(
          g,
          crewPlayStatus(v, p.seat),
          w / 2,
          plan ? 217 : 232,
          w - 29,
          25,
          ink,
          "small",
        );
        if (plan) text(g, plan, w / 2, 244, w - 34, 24, ink, "small");
      },
    });
  }
}
