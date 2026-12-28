import { playCue } from "../../sound.ts";
import { panAt } from "../audio-plan.ts";
import { engravedCard } from "./engraving.ts";
import {
  moveRecipient,
  changeText,
  equipmentKey,
  toolKey,
  type Card,
} from "../model.ts";
import { handReading, tagEffect } from "../hand-reading.ts";
import { handSky, handFooter, printTool, cord } from "./rigging.ts";
import {
  handPlaces,
  crewActionPlaces,
  insidePlayArea,
  PLAY_X,
  HAND_LIFT,
  TIDE_ROW,
  TABLEAU_WIDTH,
  TABLEAU_HEIGHT,
} from "../layout.ts";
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
  redInk,
  greenInk,
  ink,
} from "./ink.ts";
import type { Controller } from "./controller.ts";

export function chosen(c: Controller) {
  return c.v.hand.concat(c.v.tools).find((a) => a.key === c.selected);
}
function choose(c: Controller, card: Card, dragged = false) {
  if (!card.moves.length) return;
  if (card.moves.length > 1 || card.refit) c.open("choices");
  else if (card.moves[0]) {
    // Buttons already click, and a recipient or refit opens with a page turn.
    if (dragged) playCue("drop", 0, panAt(PLAY_X));
    c.act(card.moves[0].id);
  }
}

// Keep the held tool on its own cord while its two costs are compared.
function refit(c: Controller, card: Card) {
  const { t, v } = c;
  const draw = card.moves.find((m) => !m.retain);
  if (!draw || !card.refit) return;
  const reading = handReading(v, card);
  t.add({
    id: "refit",
    x: 350,
    y: 106,
    w: 600,
    h: 212,
    paint(g) {
      text(
        g,
        reading.mark.toUpperCase(),
        0,
        44,
        586,
        28,
        redInk,
        "small",
        "left",
      );
      text(
        g,
        card.moves.length > 1 ? "Keep the tool?" : "Use this tool",
        0,
        95,
        580,
        66,
        ink,
        "title",
        "left",
      );
      wrap(g, reading.detail, 0, 150, 586, 28, ink, 2, "left", "small");
      if (reading.caution)
        text(g, reading.caution, 0, 193, 586, 25, redInk, "small", "left");
    },
  });
  t.back = () => c.close();
  t.button("putBack", "Go back", 165, 257, 220, t.back, false, 84);
  const id = "hand" + card.key;
  t.add({
    id,
    x: 962,
    y: 543,
    w: 235,
    h: 365,
    angle: -0.04,
    depth: true,
    paint: (g) => printTool(g, v, card, 235, 365, false),
  });
  cord(t, id, 962);
  card.moves.forEach((move, i) => {
    const after = move.retain ? card.refit?.rationAfter : card.rationAfter;
    t.add({
      id: move.id,
      x: 1244,
      y: 452 + i * 181,
      w: 278,
      h: 161,
      action: () => c.act(move.id),
      paint(g) {
        frame(g, 278, 161, false, true);
        wrap(
          g,
          move.retain ? "Keep for 1 extra ration" : "Draw replacement",
          139,
          58,
          214,
          34,
          ink,
          2,
          "center",
          "title",
        );
        text(
          g,
          after === undefined
            ? "Use tool"
            : after + (after === 1 ? " ration left" : " rations left"),
          139,
          122,
          246,
          28,
          redInk,
          "small",
        );
      },
    });
  });
  const reason = card.refit.reason;
  if (reason)
    t.add({
      id: "refitReason",
      x: 1244,
      y: 635,
      w: 280,
      h: 164,
      paint(g) {
        frame(g, 280, 164);
        text(g, "Cannot keep tool", 140, 43, 246, 28, danger);
        wrap(g, reason, 140, 104, 246, 26, ivory, 3, "center", "small");
      },
    });
}
export function choices(c: Controller) {
  const { t, v } = c;
  const card = chosen(c);
  if (!card) return;
  if (card.refit) return refit(c, card);
  t.label("titlePick", "Choose a sailor", 720, 156, 890, 43);
  card.moves.forEach((move, i) => {
    const x = across(i, card.moves.length, 312);
    const target = moveRecipient(move.id, v.crew);
    const cold = v.actionPreviews[move.id]?.find(
      (d) => d.resource === "cold" && d.sailor === target?.seat,
    );
    const detail = target
      ? target.cold +
        " cold → " +
        (target.cold + (cold?.amount ?? 0)) +
        " cold" +
        (cold?.amount ? "" : " · No warmth gained")
      : move.detail;
    const lines =
      v.actionPreviews[move.id]?.filter((delta) => delta !== cold) ?? [];
    t.add({
      id: move.id,
      x,
      y: 387,
      w: 286,
      h: 362,
      depth: true,
      action: () => c.act(move.id),
      paint: (g) => {
        engravedCard(
          g,
          286,
          362,
          target?.name ?? move.name,
          target ? target.id + ".webp" : card.art,
          180,
          false,
          target ? 0 : 0.5,
        );
        wrap(
          g,
          detail,
          143,
          225,
          230,
          29,
          target && !cold?.amount ? redInk : ink,
          2,
          "center",
          "small",
        );
        lines
          .slice(0, 3)
          .forEach((line, j) =>
            text(
              g,
              changeText(v, line),
              143,
              276 + 25 * j,
              230,
              26,
              (line.resource === "cold" ? line.amount > 0 : line.amount < 0)
                ? redInk
                : greenInk,
              "small",
            ),
          );
      },
    });
  });
}

export function orders(c: Controller) {
  const { v, t } = c;
  t.label("title", "Crew actions", 720, 62, 590, 44);
  crewActionPlaces(v.tools.length).forEach(({ x, y, w, h }, i) => {
    const card = v.tools[i];
    if (!card) return;
    const legal = card.moves.length > 0;
    t.add({
      id: "tool" + i,
      x,
      y,
      w,
      h,
      ...(legal
        ? {
            action: () => {
              if (card.moves.length > 1) {
                c.selected = card.key;
                c.open("choices");
              } else {
                c.panel = undefined;
                c.select(card.key);
              }
            },
          }
        : {}),
      paint: (g) => {
        const mid = h / 2;
        if (legal) frame(g, w, h);
        else g.globalAlpha = 0.78;
        const d = h - 24;
        picture(g, card.art, 21, 12, d, d, d / 2);
        g.beginPath();
        g.arc(21 + d / 2, mid, d / 2, 0, 7);
        g.strokeStyle = legal ? gold : "#897962";
        g.lineWidth = 2;
        g.stroke();
        text(
          g,
          card.name,
          128,
          mid - 20,
          330,
          28,
          legal ? gold : ivory,
          "title",
          "left",
        );
        text(g, card.effect, 128, mid + 16, 599, 23, ivory, "body", "left");
        text(
          g,
          card.restriction ?? "Choose  ›",
          w - 29,
          mid - 20,
          257,
          22,
          legal ? teal : danger,
          "small",
          "right",
        );
      },
    });
  });
}

function playTarget(c: Controller, card: Card, order: string) {
  const { t } = c;
  if (order)
    t.button(
      "play",
      order,
      PLAY_X,
      TIDE_ROW,
      TABLEAU_WIDTH,
      () => choose(c, card),
      true,
      TABLEAU_HEIGHT,
    );
  t.add({
    id: "putBack",
    x: 556,
    y: TIDE_ROW,
    w: 194,
    h: TABLEAU_HEIGHT,
    action: () => c.select(""),
    paint(g) {
      text(g, "Cancel", 97, 42, 170, 34, ink, "small");
      g.fillStyle = ink;
      g.fillRect(20, 66, 154, 3);
    },
  });
}

function waiting(c: Controller) {
  const { t, v } = c;
  handPlaces(v.plays.length).forEach(({ x, y, w, h, angle }, i) => {
    const play = v.plays[i];
    if (!play) return;
    const id = "played" + play.actor;
    t.add({
      id,
      x,
      y,
      w,
      h,
      angle,
      depth: Boolean(play.card),
      paint: (g) => {
        if (play.card) {
          engravedCard(
            g,
            w,
            h,
            play.name,
            equipmentKey(play.card, v.swimmer === play.actor),
            121,
            false,
          );
        } else {
          g.fillStyle = ink;
          g.beginPath();
          g.roundRect(2, 2, w - 4, h - 4, 9);
          g.fill();
          picture(g, toolKey(play.id), (w - 130) / 2, 66, 130, 130, 65);
          text(g, play.name, w / 2, 32, w - 20, 27, ivory);
        }
        const color = play.card ? ink : ivory;
        text(
          g,
          v.crew[play.actor]?.name ?? "Crew",
          w / 2,
          243,
          w - 24,
          26,
          color,
          "small",
        );
        wrap(
          g,
          play.changes.map((d) => changeText(v, d)).join(" · ") || "Played",
          w / 2,
          290,
          w - 28,
          22,
          color,
          3,
          "center",
          "small",
        );
      },
    });
    if (play.card) cord(t, id, x);
  });
}

export function plays(c: Controller) {
  const { v, t } = c;
  const selected = chosen(c);
  if (c.panel === "choices" && selected?.refit) return refit(c, selected);
  const order = handSky(c, selected);
  if (!v.moves.length) {
    waiting(c);
    handFooter(c);
    return;
  }
  if (selected && c.panel !== "choices") playTarget(c, selected, order);
  handPlaces(v.hand.length).forEach(({ x, y, w, h, angle }, i) => {
    const card = v.hand[i];
    if (!card) return;
    const select = () => c.select(card.key),
      active = selected === card;

    const id = "hand" + card.key;
    t.add({
      id,
      deal: i,
      cache: JSON.stringify([
        card.name,
        card.art,
        active,
        tagEffect(v, card),
        card.restriction,
        card.cost,
        card.flavor,
        card.pairHint,
      ]),
      x,
      y: active ? y - HAND_LIFT : y,
      w,
      h,
      depth: true,
      angle,
      action: () => c.select(active ? "" : card.key),
      drag: {
        select,
        drop: (p) => {
          if (insidePlayArea(p.x, p.y) && card.moves.length)
            choose(c, card, true);
          else c.rejectDrop();
        },
      },
      paint: (g) => printTool(g, v, card, w, h, active),
    });
    cord(t, id, x);
  });

  handFooter(c);
  t.back = () => c.select("");
}
