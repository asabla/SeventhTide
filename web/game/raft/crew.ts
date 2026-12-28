import { decisionPlace } from "../course-layout.ts";
import { heading, seaGlass, vermilion, rule } from "./print.ts";
import { finales } from "@seventh-tide/rules";
import { crossingPayment } from "../../finale-reading.ts";
import { botPlanLabel } from "../crew-planning.ts";
import { crewPlayStatus } from "../crew-handoff.ts";
import { boardingForecast } from "../survival-view.ts";
import type { Controller } from "../deck/controller.ts";
import { ivory, text, gold, danger, teal, type Brush } from "../deck/ink.ts";
import type { Player } from "../model.ts";
import {
  cancel,
  edge,
  image,
  line,
  orderButton,
  portrait,
  prop,
  stretch,
} from "./pieces.ts";

function supplies(g: Brush, p: Player, w: number, y: number) {
  const mid = w / 2;
  image(g, "marker-cold.webp", mid - 77, y - 17, 34);
  text(
    g,
    p.cold + "/5",
    mid - 22,
    y,
    43,
    26,
    p.cold >= 4 ? danger : ivory,
    "small",
  );
  image(g, "marker-ration.webp", mid + 11, y - 17, 34);
  text(g, String(p.ration), mid + 60, y, 25, 26, ivory, "small");
}

// The rope moulding in the portrait frame divides the painted face from
// its readings. The lower edge of the portrait carries the sailor's name.
function crewFace(
  g: Brush,
  p: Player,
  w: number,
  h: number,
  caption: string,
  water = false,
) {
  g.save();
  g.beginPath();
  g.roundRect(0, 0, w, h, w * 0.069);
  g.clip();
  stretch(g, "watch-crew.webp", w, h);
  const x = w * 0.046,
    top = h * 0.029,
    bottom = h * 0.524;
  g.beginPath();
  g.roundRect(x, top, w - 2 * x, bottom - top, [w * 0.069, w * 0.069, 0, 0]);
  g.clip();
  portrait(g, p, x, top, w - 2 * x, bottom - top);
  const shadow = g.createLinearGradient(0, bottom - 66, 0, bottom);
  shadow.addColorStop(0, "#03101100");
  shadow.addColorStop(0.64, "#031011d9");
  shadow.addColorStop(1, "#031011fa");
  g.fillStyle = shadow;
  g.fillRect(0, bottom - 66, w, 66);
  text(
    g,
    caption,
    w / 2,
    bottom - 22,
    w * 0.84,
    w > 220 ? 33 : 28,
    water ? "#9feaff" : gold,
  );
  g.restore();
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
        : v.sighting?.state === "gripping"
          ? v.forecast.replace(
              "The timbers creak beneath the swell.",
              v.sighting.name + " grips the raft.",
            )
          : v.forecast);
  heading(
    c,
    owner ? "Choose a swimmer" : v.crew[v.helm]?.name + " chooses the swimmer",
    detail,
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
    const place = decisionPlace(i, v.crew.length, active);
    const { w, h } = place;
    t.add({
      id: "crew" + p.seat,
      ...place,
      depth: true,
      ...(allowed ? { action: () => c.select(active ? "" : id) } : {}),
      paint(g) {
        crewFace(g, p, w, h, p.name + " · " + status);
        supplies(g, p, w, h * 0.59);
        rule(g, w / 2, h * 0.65, w * 0.74);
        text(
          g,
          "Swim   " + p.cold + " → " + f.projected + " cold",
          w / 2,
          h * 0.708,
          w * 0.78,
          28,
          f.warmth ? vermilion : ivory,
          "title",
        );
        text(
          g,
          f.warmth
            ? "Need " + f.warmth + " warmth"
            : f.margin + " cold to spare",
          w / 2,
          h * 0.79,
          w * 0.77,
          25,
          f.warmth ? vermilion : ivory,
          "title",
        );
        text(
          g,
          v.channelScouts.includes(p.seat) ? "Mark channel" : plan,
          w / 2,
          h * 0.875,
          w * 0.805,
          24,
          seaGlass,
          "small",
        );
        edge(g, w, h, active);
      },
    });
  });
  prop(c, "skills", "Skills", "mast-practice.webp", 149, 671);
  prop(c, "equipment", "Equipment", "abyss-back.webp", 1291, 671);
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
        crewFace(
          g,
          p,
          w,
          h,
          p.name + " · " + (water ? "Water" : "Raft"),
          water,
        );
        supplies(g, p, w, 172);
        text(
          g,
          crewPlayStatus(v, p.seat),
          w / 2,
          plan ? 204 : 221,
          w - 29,
          25,
          teal,
          "small",
        );
        if (plan) text(g, plan, w / 2, 232, w - 29, 24, ivory, "small");
      },
    });
  }
}
