import { handReading, tagEffect } from "../hand-reading.ts";
import {
  handPlaces,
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
  wrap,
  text,
  ink,
  redInk,
  ivory,
  gold,
  danger,
  type Brush,
} from "../deck/ink.ts";
import { sailors } from "./crew.ts";
import {
  edge,
  prop,
  orderButton,
  cancel,
  cardFrame,
  image,
  ring,
  line,
  shade,
} from "./pieces.ts";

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
) {
  cardFrame(g, w, h, name);
  image(g, art, w * 0.108, h * 0.17, w * 0.784, h * 0.343, 4);
  wrap(
    g,
    effect,
    w / 2,
    h * (hint ? 0.61 : 0.633),
    w * 0.78,
    effect.length > 37 ? 22 : 26,
    ink,
    effect.length > 42 ? 3 : 2,
    "center",
    "small",
  );
  wrap(
    g,
    cost,
    w / 2,
    h * (hint ? 0.74 : 0.798),
    w * 0.734,
    24,
    redInk,
    2,
    "center",
    "small",
  );
  if (hint) text(g, hint, w / 2, h * 0.845, w * 0.72, 21, ink, "small");
  edge(g, w, h, active);
}

function refit(c: Controller, card: Card) {
  const { t, v } = c;
  const r = handReading(v, card);
  const fatal = r.fatal;
  line(c, "price", fatal ? r.mark : card.name, 220, r.detail, fatal, 798);
  if (r.caution) line(c, "risk", r.caution, 299, "", true, 861);
  const y = 508;
  const [place] = handPlaces(1);
  if (!place) return;
  t.add({
    id: "hand" + card.key,
    ...place,
    y: 586,
    depth: true,
    playingCard: true,
    paint: (g) =>
      tool(
        g,
        place.w,
        place.h,
        card.name,
        card.art,
        tagEffect(v, card),
        card.cost,
        true,
        card.pairHint,
      ),
  });
  card.moves.forEach((move) => {
    const after = move.retain ? card.refit?.rationAfter : card.rationAfter;
    orderButton(
      c,
      move.id,
      move.retain ? "Keep · 1 extra ration" : "Draw replacement",
      move.retain ? 1004 : 436,
      y,
      () => c.act(move.id),
      305,
      false,
      after === undefined
        ? "Use tool"
        : after + (after === 1 ? " ration left" : " rations left"),
    );
  });
  const reason = card.refit?.reason;
  if (reason)
    t.add({
      id: "refitReason",
      x: 1004,
      y,
      w: 335,
      h: 105,
      paint(g) {
        shade(g, 335, 105);
        text(g, "Cannot keep tool", 167, 23, 288, 26, danger);
        wrap(g, reason, 167, 68, 295, 24, ivory, 2, "center", "small");
      },
    });
  cancel(c, 1004, 649, () => c.close());
}

function playArea(c: Controller, card?: Card) {
  const { v, t } = c;
  const r = handReading(v, card);
  const fatal = r.fatal;
  const idle = !card && v.moves.length;
  const title = idle ? "Play a card" : r.order || r.title;
  const caption = card
    ? r.detail
    : v.sighting?.state === "gripping"
      ? r.context || r.detail
      : r.detail;
  const heading = fatal ? r.mark : r.caution;
  t.add({
    id: "choice",
    x: 720,
    y: 214,
    w: 680,
    h: 100,
    paint(g) {
      shade(g, 680, 100);
      if (heading) text(g, heading, 340, 21, 597, 28, danger, "small");
      wrap(
        g,
        caption,
        340,
        heading ? 66 : 50,
        594,
        27,
        ivory,
        2,
        "center",
        "small",
      );
    },
  });
  if (!card) {
    t.add({
      id: "inlay",
      x: PLAY_X,
      y: TIDE_ROW,
      w: 346,
      h: 162,
      cache: title,
      paint(g) {
        g.globalAlpha = 0.88;
        image(g, "mast-chart.webp", 100, 8, 146, 146, 73);
        ring(g, 173, 81, 72);
        g.globalAlpha = 1;
        g.translate(0, 51);
        shade(g, 346, 60);
        text(g, title, 173, 30, 310, 36, gold);
      },
      animate(f, time) {
        f.opacity *= 0.94 + 0.06 * Math.sin(time * 0.004);
      },
    });
  } else {
    if (r.order)
      orderButton(
        c,
        "play",
        !v.hand.includes(card) ? card.name : r.order,
        PLAY_X,
        TIDE_ROW,
        () => choose(c, card),
        TABLEAU_WIDTH,
        fatal && !card.refit,
      );
    cancel(c, 953, TIDE_ROW);
  }
}

export function plays(c: Controller) {
  const { v, t } = c;
  const selected = chosen(c);
  sailors(c);
  if (c.panel === "choices" && selected?.refit) return refit(c, selected);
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
  prop(c, "orders", "Crew actions", "lash-the-timbers.webp", 1165, 621, true);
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
      action: () => c.select(active ? "" : card.key),
      drag: {
        select: () => c.select(card.key),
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
        ),
    });
  });
  t.back = () => c.select("");
}
