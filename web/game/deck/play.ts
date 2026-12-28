import { objective } from "../table-reading.ts";
import {
  moveRecipient,
  changeText,
  equipmentKey,
  toolKey,
  type Card,
} from "../model.ts";
import { playPreview } from "../play-preview.ts";
import { horizon, company, condition } from "./watch.ts";
import { playCue } from "../../sound.ts";
import { equipment, printedEffect } from "./outfit.ts";
import {
  handPlaces,
  crewActionPlaces,
  insidePlayArea,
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
  ink,
} from "./ink.ts";
import type { Controller } from "./controller.ts";

export function chosen(c: Controller) {
  return c.v.hand.concat(c.v.tools).find((a) => a.key === c.selected);
}
function choose(c: Controller, card: Card) {
  if (!card.moves.length) return;
  if (card.moves.length > 1 || card.refit) c.open("choices");
  else if (card.moves[0]) c.act(card.moves[0].id);
}

export function choices(c: Controller) {
  const { t, v } = c;
  const card = chosen(c);
  if (!card) return;
  t.label(
    "titlePick",
    card.refit
      ? card.moves.length > 1
        ? "Keep the tool?"
        : "Use this tool"
      : "Choose a sailor",
    720,
    156,
    890,
    43,
  );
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
      : move.retain
        ? (card.moves.find((option) => !option.retain)?.detail ?? move.detail)
        : move.detail;
    const after = move.retain ? card.refit?.rationAfter : card.rationAfter;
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
        frame(g, 286, 362, !target);
        if (target) {
          picture(g, target.id + "-badge.webp", 83, 20, 120, 120, 60);
          g.strokeStyle = gold;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(143, 80, 60, 0, Math.PI * 2);
          g.stroke();
        } else picture(g, card.art, 10, 10, 266, 126, 6);
        text(
          g,
          target?.name ??
            (move.retain ? "Keep · 1 extra ration" : "Draw replacement"),
          143,
          168,
          250,
          27,
        );
        wrap(
          g,
          detail,
          143,
          224,
          242,
          23,
          target && !cold?.amount ? danger : ivory,
          3,
        );
        lines
          .slice(0, 3)
          .forEach((line, j) =>
            text(
              g,
              changeText(v, line),
              143,
              278 + 23 * j,
              248,
              21,
              (line.resource === "cold" ? line.amount > 0 : line.amount < 0)
                ? danger
                : teal,
              "small",
            ),
          );
        if (after !== undefined)
          text(
            g,
            after + (after === 1 ? " ration left" : " rations left"),
            143,
            342,
            248,
            19,
            gold,
            "small",
          );
      },
    });
  });
  if (card.refit?.reason)
    t.label(
      "refit",
      "To keep it · " + card.refit.reason,
      720,
      607,
      980,
      26,
      gold,
    );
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

function playTarget(c: Controller, card: Card) {
  const { v, t } = c;
  const preview = playPreview(v, card);
  const w = TABLEAU_WIDTH,
    h = TABLEAU_HEIGHT;
  const readings = preview?.kind === "readings" ? preview.readings : [];
  const details = readings.map(
    (r) => r.label + " " + r.before + " → " + r.after,
  );
  const cost = readings.some((r) => !r.favorable);
  t.add({
    id: "play",
    x: 720,
    y: TIDE_ROW,
    w,
    h,
    depth: true,
    ...(card.moves.length ? { action: () => choose(c, card) } : {}),
    paint: (g) => {
      frame(g, w, h);
      text(g, card.name, w / 2, 33, w - 42, 31, gold);
      wrap(g, printedEffect(card), w / 2, 80, w - 50, 22, ivory, 3);
      text(
        g,
        details.join(" · ") || card.cost || card.pairHint || "",
        w / 2,
        128,
        w - 44,
        24,
        cost ? danger : details.length ? teal : ivory,
        "small",
      );
      text(
        g,
        card.restriction ??
          (preview?.kind === "choice" ? preview.prompt + "  ›" : "Play now  ›"),
        w / 2,
        170,
        w - 38,
        27,
        card.moves.length ? gold : danger,
      );
    },
  });

  t.add({
    id: "putBack",
    x: 720,
    y: 44,
    w: 245,
    h: 68,
    action: () => c.select(""),
    paint: (g) => text(g, "Cancel", 122, 34, 226, 25, ivory),
  });
}

function waiting(c: Controller) {
  const { t, v } = c;
  t.label("waiting", "Waiting for the crew", 720, 397, 480, 32, gold);
  v.plays.forEach((play, i) => {
    const x = across(i, v.plays.length, 246);
    t.add({
      id: "played" + play.actor,
      x,
      y: 581,
      w: 226,
      h: 282,
      angle: i ? 0.045 : -0.045,
      depth: Boolean(play.card),
      paint: (g) => {
        if (play.card) {
          frame(g, 226, 282, false, true);
          picture(
            g,
            equipmentKey(play.card, v.swimmer === play.actor),
            12,
            55,
            202,
            119,
            4,
          );
        } else picture(g, toolKey(play.id), 55, 56, 116, 116, 58);
        text(g, play.name, 113, 31, 194, 25, play.card ? ink : gold);
        wrap(
          g,
          play.changes.map((d) => changeText(v, d)).join(" · ") || "Played",
          113,
          222,
          193,
          21,
          play.card ? ink : ivory,
          3,
        );
      },
    });
  });
}

export function plays(c: Controller) {
  const { v, t } = c;
  const selected = chosen(c);
  horizon(c, {
    title: v.sighting?.state === "gripping" ? v.sighting.name : v.title,
    detail: objective(v),
    compact: Boolean(selected),
  });
  company(c);
  condition(c, selected);
  if (!v.moves.length) return waiting(c);
  if (selected && c.panel !== "choices") playTarget(c, selected);
  handPlaces(v.hand.length).forEach(({ x, y, w, h, angle }, i) => {
    const card = v.hand[i];
    if (!card) return;
    const select = () => c.select(card.key),
      active = selected === card;

    t.add({
      id: "hand" + card.key,
      x,
      y: active ? y - 21 : y,
      w,
      h,
      depth: true,
      angle,
      action: () => c.select(active ? "" : card.key),
      drag: {
        select,
        drop: (p) => {
          if (insidePlayArea(p.x, p.y) && card.moves.length) choose(c, card);
          else {
            playCue("reject");
            c.select("");
          }
        },
      },
      paint: (g) => equipment(g, card, w, h, active),
    });
  });

  t.back = () => c.select("");
}
