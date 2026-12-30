import { paper, script, dark, stroke } from "../waterline/ink.ts";
import { ink, redInk, greenInk } from "../deck/ink.ts";
import { mimicWarning } from "../mimic-reading.ts";
import {
  BOARD_CENTER,
  WATCH_STEP,
  WATCH_FOOTER_Y,
  sailorPlace,
} from "../layout.ts";
import { decisionPlace } from "../course-layout.ts";
import { heading } from "./print.ts";
import { finales } from "@seventh-tide/rules";
import { crossingPayment } from "../../finale-reading.ts";
import { botPlanLabel } from "../crew-planning.ts";
import { crewPlayStatus } from "../crew-handoff.ts";
import { boardingForecast } from "../survival-view.ts";
import type { Controller } from "../deck/controller.ts";
import { ivory, text, danger, teal } from "../deck/ink.ts";

import { cancel, image, line, orderButton, portrait, prop } from "./pieces.ts";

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
  const warning = v.practice ? "" : mimicWarning(v, swimmer);
  const keepClue = cost || v.clue.includes("→");
  heading(
    c,
    owner ? "Choose a swimmer" : v.crew[v.helm]?.name + " chooses the swimmer",
    warning && keepClue ? warning + " · " + detail : warning || detail,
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
        paper(g, w, h, active);
        portrait(g, p, 13, 13, w - 26, 176);
        g.fillStyle = dark + "e8";
        g.fillRect(13, 141, w - 26, 49);
        script(g, p.name + " · " + status, w / 2, 165, w - 39, 33);
        text(
          g,
          p.cold +
            "/5 cold   ·   " +
            p.ration +
            (p.ration === 1 ? " ration" : " rations"),
          w / 2,
          219,
          w - 32,
          28,
          ink,
          "small",
        );
        g.fillStyle = "#65382055";
        g.fillRect(21, 242, w - 42, 2);
        text(
          g,
          "Swim   " + p.cold + " → " + f.projected + " cold",
          w / 2,
          272,
          w - 30,
          31,
          f.warmth ? redInk : ink,
          "small",
        );
        text(
          g,
          f.warmth
            ? "Need " + f.warmth + " warmth"
            : f.margin + " cold to spare",
          w / 2,
          309,
          w - 31,
          27,
          f.warmth ? redInk : ink,
          "small",
        );
        script(
          g,
          v.channelScouts.includes(p.seat) ? "Mark channel" : plan,
          w / 2,
          354,
          w - 40,
          29,
          greenInk,
        );
      },
    });
  });
  prop(c, "skills", "Skills", "mast-practice.webp", 149, WATCH_FOOTER_Y - 10);
  prop(
    c,
    "equipment",
    "Equipment",
    "abyss-back.webp",
    1291,
    WATCH_FOOTER_Y - 10,
  );
  if (swimmer) {
    orderButton(
      c,
      "send",
      "Send " + swimmer.name + " into the water",
      720,
      WATCH_FOOTER_Y,
      () => c.act("swim-" + swimmer.seat),
      457,
    );
    cancel(c, BOARD_CENTER + WATCH_STEP, WATCH_FOOTER_Y);
  } else if (offer)
    orderButton(
      c,
      "offer",
      v.volunteers.includes(v.me) ? "Withdraw offer" : "Volunteer",
      720,
      WATCH_FOOTER_Y,
      () => void s.volunteer(v.me, v.order),
    );
  else
    line(
      c,
      "exposure",
      "Swimmer +" +
        boardingForecast(v, 0).exposure +
        " cold at settlement. Five is fatal.",
      WATCH_FOOTER_Y,
    );
}

export function sailors(c: Controller) {
  const { v, t } = c;
  const crew = v.crew.toSorted(
    (a, b) => Number(b.seat === v.me) - Number(a.seat === v.me),
  );

  crew.forEach((p, i) => {
    const place = sailorPlace(i, crew.length),
      step = place.h;
    const plan =
      v.plays.find((play) => play.actor === p.seat)?.name ??
      p.signal.replace(/^Plan · /, "");
    const status = crewPlayStatus(v, p.seat);
    const water = v.swimmer === p.seat;
    t.add({
      id: "status" + p.seat,
      ...place,
      paint(g) {
        stroke(g, 385, step, dark + "ed");
        const d = step - 16;
        image(g, p.id + "-badge.webp", 19, 8, d, d, d / 2);
        const x = 30 + d;
        text(
          g,
          p.name + " · " + (water ? "Water" : "Raft") + " · " + status,
          x,
          step * 0.29,
          340 - d,
          26,
          water ? teal : ivory,
          "small",
          "left",
        );
        text(
          g,
          p.cold +
            " cold · " +
            p.ration +
            (p.ration === 1 ? " ration" : " rations"),
          x,
          step * 0.69,
          plan ? 121 : 182,
          25,
          p.cold >= 4 ? danger : ivory,
          "small",
          "left",
        );
        if (plan)
          text(
            g,
            plan,
            x + 129,
            step * 0.69,
            208 - d,
            24,
            teal,
            "small",
            "left",
          );
      },
    });
  });
}
