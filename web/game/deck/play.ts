import { engravedCard, plaque } from "./engraving.ts";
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
  redInk,
  greenInk,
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

function refit(c: Controller, card: Card) {
  const { t, v } = c;
  const draw = card.moves.find((m) => !m.retain);
  if (!draw || !card.refit) return;
  const x = 919;
  t.add({
    id: "refitTool",
    x: 475,
    y: 394,
    w: 324,
    h: 430,
    depth: true,
    angle: -0.058,
    paint: (g) => equipment(g, card, 324, 430, false),
  });
  t.label(
    "titlePick",
    card.moves.length > 1 ? "Keep the tool?" : "Use this tool",
    x,
    197,
    465,
    46,
  );
  // Both orders play the same tool. Only the keep order spends the extra ration.
  const changes = v.actionPreviews[draw.id] ?? [];
  t.add({
    id: "effect",
    x,
    y: 272,
    w: 478,
    h: 96,
    paint: (g) =>
      wrap(
        g,
        changes.map((d) => changeText(v, d)).join(" · ") || draw.detail,
        239,
        48,
        468,
        29,
        ivory,
        3,
        "center",
        "small",
      ),
  });
  card.moves.forEach((move, i) => {
    const y = 365 + i * 150;
    const after = move.retain ? card.refit?.rationAfter : card.rationAfter;
    t.button(
      move.id,
      move.retain ? "Keep for 1 extra ration" : "Draw replacement",
      x,
      y,
      420,
      () => c.act(move.id),
      true,
      94,
    );
    if (after !== undefined)
      t.label(
        "remaining" + i,
        after + (after === 1 ? " ration left" : " rations left"),
        x,
        y + 65,
        398,
        27,
        gold,
        true,
      );
  });
  const reason = card.refit.reason;
  if (reason)
    t.add({
      id: "refit",
      x,
      y: 522,
      w: 440,
      h: 100,
      paint: (g) =>
        wrap(g, "To keep it · " + reason, 220, 50, 424, 27, gold, 3),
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
    ...(card.moves.length ? { action: () => choose(c, card) } : {}),
    paint: (g) => {
      const reading = details.join(" · ") || card.pairHint || card.cost;
      g.save();
      g.scale(1, h / w);
      const shade = g.createRadialGradient(
        w / 2,
        w / 2,
        0,
        w / 2,
        w / 2,
        w / 2,
      );
      shade.addColorStop(0, "#020b10fc");
      shade.addColorStop(0.64, "#031215dc");
      shade.addColorStop(1, "#03121500");
      g.fillStyle = shade;
      g.fillRect(0, 0, w, w);
      g.restore();
      text(g, card.name, w / 2, 32, w - 42, 33, gold);
      wrap(
        g,
        reading || printedEffect(card),
        w / 2,
        83,
        w - 68,
        26,
        cost ? danger : details.length ? teal : ivory,
        2,
        "center",
        "small",
      );
      g.save();
      g.translate(30, 119);
      plaque(g, w - 60, 82, Boolean(card.moves.length));
      text(
        g,
        card.restriction ??
          (preview?.kind === "choice" ? preview.prompt : "Play now"),
        w / 2 - 30,
        40,
        w - 152,
        30,
        card.moves.length ? ivory : danger,
      );
      g.restore();
    },
  });

  t.button("putBack", "Cancel", 720, 44, 221, () => c.select(""), false, 68);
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
          engravedCard(
            g,
            226,
            282,
            play.name,
            equipmentKey(play.card, v.swimmer === play.actor),
            112,
            false,
          );
        } else {
          picture(g, toolKey(play.id), 55, 56, 116, 116, 58);
          text(g, play.name, 113, 31, 194, 25, gold);
        }
        wrap(
          g,
          play.changes.map((d) => changeText(v, d)).join(" · ") || "Played",
          113,
          214,
          180,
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
      deal: i,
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
