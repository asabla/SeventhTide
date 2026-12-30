import { paper, script } from "../waterline/ink.ts";
import { playCue } from "../../sound.ts";
import { panAt } from "../audio-plan.ts";
import { image, ring } from "../raft/pieces.ts";
import { moveRecipient, changeText, type Card } from "../model.ts";
import { crewActionPlaces, PLAY_X } from "../layout.ts";
import { across } from "./table.ts";
import {
  text,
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
export function choose(c: Controller, card: Card, dragged = false) {
  if (!card.moves.length) return;
  // Dropping a reusable tool leaves both payment choices on the table.
  if (card.refit) {
    if (dragged) playCue("drop", 0, panAt(PLAY_X));
    return;
  }
  if (card.moves.length > 1) c.open("choices");
  else if (card.moves[0]) {
    // Buttons already click, and a recipient opens with a page turn.
    if (dragged) playCue("drop", 0, panAt(PLAY_X));
    c.act(card.moves[0].id);
  }
}

export function choices(c: Controller) {
  const { t, v } = c;
  const card = chosen(c);
  if (!card) return;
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
        paper(g, 286, 362);
        image(
          g,
          target ? target.id + ".webp" : card.art,
          14,
          13,
          258,
          135,
          5,
          0.15,
        );
        script(g, target?.name ?? move.name, 143, 173, 229, 37, ink);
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
        if (!legal) g.globalAlpha = 0.72;
        const d = h - 24;
        image(g, card.art, 21, 12, d, d, d / 2);
        ring(g, 21 + d / 2, mid, d / 2);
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
        text(g, card.effect, 128, mid + 16, 599, 26, ivory, "small", "left");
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
