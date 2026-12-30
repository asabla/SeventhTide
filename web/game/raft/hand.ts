import { script, stroke, paper, dark } from "../waterline/ink.ts";
import { rescueLine } from "../deck/scenery.ts";
import { target } from "../waterline/spray.ts";

import { objective } from "../table-reading.ts";
import { handReading, rigOrders, tagEffect } from "../hand-reading.ts";
import {
  handPlaces,
  refitPlaces,
  HAND_LIFT,
  insidePlayArea,
  PLAY_X,
  TIDE_ROW,
  TABLEAU_WIDTH,
} from "../layout.ts";
import { type Card, equipmentKey, toolKey, changeText } from "../model.ts";
import { chosen, choose } from "../deck/play.ts";
import type { Controller } from "../deck/controller.ts";
import {
  ink,
  illustration,
  wrap,
  text,
  ivory,
  gold,
  danger,
  type Brush,
} from "../deck/ink.ts";
import { sailors } from "./crew.ts";
import { overprint, orderButton, shade } from "./pieces.ts";

function tool(
  g: Brush,
  w: number,
  h: number,
  name: string,
  art: string,
  effect: string,
  cost: string,
  active = false,
  hint = "",
  warning = false,
) {
  paper(g, w, h, active);
  const tile = art.startsWith("net-")
    ? 0
    : art.startsWith("line-")
      ? 1
      : undefined;
  const atlas = tile === undefined ? undefined : illustration("prints.webp");
  const bottom = h * (hint ? 0.49 : 0.56);
  if (atlas && tile !== undefined) {
    const d = bottom - h * 0.14;
    g.drawImage(atlas, tile * 512, 0, 512, 512, (w - d) / 2, h * 0.14, d, d);
  } else overprint(g, art, 14, h * 0.17, w - 28, bottom - h * 0.17, 0.58, 0.35);
  script(g, name, w / 2, h * 0.09, w - 34, 36, ink);
  wrap(
    g,
    effect,
    w / 2,
    bottom + h * 0.109,
    w - 28,
    25,
    ink,
    2,
    "center",
    "small",
  );
  if (hint) text(g, hint, w / 2, h * 0.742, w - 27, 22, "#104944", "small");
  g.translate(10, h * 0.784);
  stroke(g, w - 20, h * 0.19, warning ? "#a4321d" : "#104540");
  script(g, cost, w / 2 - 10, h * 0.094, w - 52, 27);
}

function refit(c: Controller, card: Card) {
  const { replace, keep, width } = refitPlaces;
  for (const move of card.moves) {
    const after = move.retain ? card.refit?.rationAfter : card.rationAfter;
    orderButton(
      c,
      move.id,
      move.retain ? "Play & keep" : "Play & draw",
      move.retain ? keep : replace,
      706,
      () => c.act(move.id),
      width,
      false,
      (move.retain ? "Pay 1 ration · " : "") +
        (after === undefined
          ? "Use tool"
          : after + (after === 1 ? " ration left" : " rations left")),
    );
  }
  const reason = card.refit?.reason;
  if (reason)
    c.t.add({
      id: "refitReason",
      x: keep,
      y: 706,
      w: width,
      h: 115,
      paint(g) {
        stroke(g, width, 115, dark);
        text(g, "Cannot keep tool", width / 2, 30, width - 47, 26, danger);
        wrap(
          g,
          reason,
          width / 2,
          74,
          width - 46,
          23,
          ivory,
          2,
          "center",
          "small",
        );
      },
    });
}
function playArea(c: Controller, card?: Card) {
  const { v, t } = c;
  const r = handReading(v, card);
  const fatal = r.fatal;
  const idle = !card && v.moves.length;
  const title = idle
    ? v.hand.length
      ? "Tap or drag a card"
      : "Choose a crew action"
    : r.order || r.title;
  const grip = idle && !v.practice ? v.sighting?.tackle : undefined;
  const caption =
    grip && v.sighting ? v.sighting.name + " · " + objective(v) : r.detail;
  const bell =
    idle &&
    !v.practice &&
    v.sighting?.id === "mimic" &&
    v.sighting.ward &&
    v.clue.includes("→");
  const jobs = grip ? rigOrders(v) : bell ? [v.clue] : [];
  const heading = fatal ? r.mark : r.caution;

  const extra = jobs.length ? jobs : !card && r.context ? [r.context] : [];
  const channel =
    v.swimmer !== v.me &&
    card?.moves.some((m) => m.card === "line") &&
    !v.channelMarked &&
    v.requirements.some((requirement) => requirement.id === "mark-channel")
      ? "Only the swimmer can mark the channel."
      : "";
  const lines = [heading, caption, channel, ...extra]
    .filter(Boolean)
    .flatMap((line) => {
      if (line.length < 57) return [line];
      const i = line.lastIndexOf(" ", line.length / 2 + 6);
      return i > 0 ? [line.slice(0, i), line.slice(i + 1)] : [line];
    });
  const h = 94 + lines.length * 35;
  const waiting = !v.moves.length;
  t.add({
    id: "choice",
    x: waiting ? 858 : 1061,
    y: waiting ? 255 : 630 - h / 2,
    w: 692,
    h,
    paint(g) {
      stroke(g, 692, h, dark + "ed");
      script(g, card?.name ?? (idle ? r.title : title), 346, 39, 631, 42);
      lines.forEach((s, i) =>
        text(
          g,
          s,
          346,
          90 + 35 * i,
          629,
          29,
          heading && i === 0 ? danger : ivory,
          "small",
        ),
      );
    },
  });
  if (!card) {
    if (idle) {
      t.button(
        "orders",
        "Crew actions",
        1197,
        708,
        340,
        () => c.open("orders"),
        true,
        101,
      );
      if (v.hand.length)
        t.add({
          id: "tap",
          x: 857,
          y: 708,
          w: 322,
          h: 95,
          paint(g) {
            shade(g, 322, 95);
            text(g, title, 161, 46, 297, 31, gold);
          },
        });
    }
    return;
  }
  if (card.refit && card.moves.length) refit(c, card);
  else if (r.order)
    orderButton(
      c,
      "play",
      v.hand.includes(card) ? r.order : card.name,
      1070,
      708,
      () => choose(c, card),
      367,
      fatal,
    );
  if (card.moves.length && v.hand.includes(card))
    t.add({
      id: "drop",
      x: PLAY_X,
      y: TIDE_ROW,
      w: TABLEAU_WIDTH,
      h: 92,
      paint(g) {
        stroke(g, TABLEAU_WIDTH, 92, dark);
        script(
          g,
          card.refit || card.moves.length > 1
            ? "Drop to review"
            : "Drop to play",
          TABLEAU_WIDTH / 2,
          46,
          TABLEAU_WIDTH - 46,
          34,
        );
      },
      animate(f) {
        f.opacity = t.dragging ? 1 : 0;
      },
    });
  const lower = () => {
    c.select("");
  };
  t.button(
    "clear",
    v.hand.includes(card) ? "Lower card" : "Cancel",
    1313,
    172,
    226,
    lower,
    false,
    88,
  );
  t.back = lower;
  if (
    v.swimmer !== v.me &&
    rescueLine(v) &&
    card.moves.some((m) => m.card === "line")
  )
    target(t);
}
export function plays(c: Controller) {
  const { v, t } = c;
  const selected = chosen(c);
  sailors(c);

  playArea(c, selected);
  if (!v.moves.length) {
    handPlaces(v.plays.length).forEach(({ x, y, w, h, angle }, i) => {
      const play = v.plays[i];
      if (!play) return;
      t.add({
        id: "played" + play.actor,
        x,
        y,
        w,
        h,
        angle,
        depth: true,
        playingCard: true,
        deal: i,
        paint: (g) =>
          tool(
            g,
            w,
            h,
            play.name,
            play.card
              ? equipmentKey(play.card, v.swimmer === play.actor)
              : toolKey(play.id),
            play.changes.map((d) => changeText(v, d)).join(" · ") || "Played",
            v.crew[play.actor]?.name ?? "Crew",
          ),
      });
    });
    return;
  }

  handPlaces(v.hand.length).forEach(({ x, y, w, h, angle }, i) => {
    const card = v.hand[i];
    if (!card) return;
    const active = selected === card;
    t.add({
      id: "hand" + card.key,
      deal: i,
      playingCard: true,
      x,
      y: active ? y - HAND_LIFT : y,
      w,
      h,
      angle: active ? 0 : angle,
      depth: true,
      action: () => {
        c.select(active ? "" : card.key);
      },
      drag: {
        select: () => {
          c.select(card.key);
        },
        drop: (p) => {
          if (insidePlayArea(p.x, p.y) && card.moves.length)
            choose(c, card, true);
          else c.rejectDrop();
        },
      },
      paint: (g) =>
        tool(
          g,
          w,
          h,
          card.name,
          card.art,
          tagEffect(v, card),
          card.restriction || card.cost || card.flavor,
          active,
          card.pairHint,
          Boolean(card.restriction || (card.cost && card.cost !== "Card only")),
        ),
    });
  });
}
