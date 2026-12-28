import { gripToolNames } from "@seventh-tide/rules";
import { objective } from "../table-reading.ts";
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
      move.retain ? "Keep · Pay 1 more ration" : "Draw replacement",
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

// Leave the wood visible through a compass cut into the play surface.
// The open band through the rose carries the instruction.
function inlay(g: Brush) {
  g.save();
  g.translate(173, 81);
  g.shadowColor = "#090402";
  g.shadowOffsetY = -2;
  g.shadowBlur = 2;
  g.strokeStyle = "#dda357aa";
  g.fillStyle = "#f6ca7dbb";
  for (const sign of [-1, 1]) {
    g.save();
    g.scale(1, sign);
    for (const r of [59, 66]) {
      g.lineWidth = r === 59 ? 2.5 : 1.25;
      g.beginPath();
      g.arc(0, 0, r, 0.44, Math.PI - 0.44);
      g.stroke();
    }
    for (let i = -8; i <= 8; i++) {
      g.save();
      g.rotate((i * Math.PI) / 24);
      if (i % 6 === 0) {
        const tip = i === 0 ? 79 : 68;
        g.beginPath();
        g.moveTo(-8, 29);
        g.lineTo(0, tip);
        g.lineTo(8, 29);
        g.stroke();
        g.lineTo(0, 29);
        g.lineTo(0, tip);
        g.fill();
      } else g.fillRect(-1, 61, 2, i % 2 ? 4 : 9);
      g.restore();
    }
    g.restore();
  }
  g.restore();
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
  const water = v.me === v.swimmer;
  const tools = gripToolNames(v.rulesVersion);
  const rig =
    grip && !(grip.line && grip.hook)
      ? grip.hook || (water && !grip.line)
        ? "Water · " + tools.water
        : "Raft · " + tools.raft
      : "";
  const heading = fatal ? r.mark : r.caution;
  t.add({
    id: "choice",
    x: 720,
    y: 214,
    w: 680,
    h: 139,
    paint(g) {
      shade(g, 680, 139);
      if (heading)
        text(g, heading, 340, rig ? 31 : 41, 597, 28, danger, "small");
      if (rig) text(g, rig, 340, heading ? 97 : 88, 585, 25, gold, "small");
      wrap(
        g,
        caption,
        340,
        rig ? (heading ? 65 : 54) : heading ? 86 : 70,
        594,
        27,
        ivory,
        rig ? 1 : 2,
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
        inlay(g);
        g.translate(0, 51);
        shade(g, 346, 60);
        text(g, title, 173, 30, 320, 35, gold);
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
