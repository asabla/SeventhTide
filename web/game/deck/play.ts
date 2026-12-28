import {
  moveRecipient,
  changeText,
  equipmentKey,
  toolKey,
  type Card,
} from "../model.ts";
import { playPreview } from "../play-preview.ts";
import { tableWatch } from "../table-reading.ts";
import { crewPlayStatus } from "../crew-handoff.ts";
import { playCue } from "../../sound.ts";
import { equipment } from "./outfit.ts";
import {
  playSeatX,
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
      v.actionPreviews[move.id]?.map((delta) => changeText(v, delta)) ?? [];
    t.add({
      id: move.id,
      x,
      y: 387,
      w: 286,
      h: 362,
      depth: true,
      action: () => c.act(move.id),
      paint: (g) => {
        frame(g, 286, 362, true);
        picture(
          g,
          target ? target.id + ".webp" : card.art,
          10,
          10,
          266,
          126,
          6,
        );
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
            text(g, line, 143, 278 + 23 * j, 248, 20, teal, "small"),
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

export function plays(c: Controller) {
  const { v, t } = c;
  const selected = chosen(c);
  const watch = tableWatch(v, selected);
  const preview = playPreview(v, selected);
  const open = v.moves.length > 0;
  v.crew.forEach((p) => {
    const local = p.seat === v.me;
    const x = playSeatX(v.me, p.seat);
    const play = v.plays.find((a) => a.actor === p.seat);
    const role =
      (local ? "You · " : "") + (v.swimmer === p.seat ? "Water" : "Raft");
    t.add({
      id: "owner" + p.seat,
      x: x + (720 - x) * 0.084,
      y: 202,
      w: 301,
      h: 78,
      paint: (g) => {
        const color = p.cold >= 4 ? danger : teal;
        picture(g, p.id + "-badge.webp", 5, 6, 66, 66, 33);
        g.beginPath();
        g.arc(38, 39, 33, 0, Math.PI * 2);
        g.strokeStyle = p.cold >= 4 ? danger : gold;
        g.lineWidth = 2;
        g.stroke();
        text(g, p.name + " · " + role, 181, 23, 215, 25);
        picture(g, "marker-cold.webp", 75, 39, 31, 31);
        text(g, p.cold + " / 5", 134, 55, 59, 23, color, "small");
        picture(g, "marker-ration.webp", 175, 39, 31, 31);
        text(
          g,
          p.ration + " ration" + (p.ration === 1 ? "" : "s"),
          245,
          55,
          80,
          21,
          teal,
          "small",
        );
      },
    });
    if (local && open) {
      t.add({
        id: "play",
        x,
        y: TIDE_ROW,
        w: TABLEAU_WIDTH,
        h: TABLEAU_HEIGHT,
        ...(selected?.moves.length
          ? { action: () => choose(c, selected) }
          : {}),
        paint: (g) => {
          g.fillStyle = "#04191bba";
          g.beginPath();
          g.roundRect(2, 2, 302, 207, 14);
          g.fill();
          g.strokeStyle = selected ? gold : "#b79974";
          g.lineWidth = selected ? 3 : 2;
          g.setLineDash(selected ? [] : [7, 8]);
          g.stroke();
          text(g, selected?.name ?? "Make your play", 153, 35, 279, 28, gold);
          if (selected) wrap(g, selected.effect, 153, 79, 277, 19, ivory, 3);
          const details =
            preview?.kind === "readings"
              ? preview.readings.map(
                  (r) => r.label + " " + r.before + " → " + r.after,
                )
              : [];
          if (details.length)
            wrap(g, details.join(" · "), 153, 134, 268, 20, teal);
          if (!selected)
            wrap(
              g,
              "Drag a card here or select a crew action.",
              153,
              110,
              221,
              24,
              ivory,
              3,
            );
          else
            text(
              g,
              selected.restriction ??
                (preview?.kind === "choice" ? preview.prompt : "Play now"),
              153,
              184,
              268,
              24,
              selected.moves.length ? gold : danger,
            );
        },
      });
    } else {
      const action = play && !play.card;
      t.add({
        id: "played" + p.seat,
        x,
        y: 352,
        w: 216,
        h: 215,
        angle: local ? 0 : x < 720 ? -0.047 : 0.047,
        depth: !action,
        paint: (g) => {
          if (!play) {
            picture(g, "abyss-back.webp", 0, 0, 216, 215, 7);
            g.fillStyle = "#081818eb";
            g.fillRect(4, 148, 208, 60);
            text(
              g,
              crewPlayStatus(v, p.seat),
              108,
              164,
              203,
              19,
              gold,
              "small",
            );
            text(g, p.signal, 108, 190, 203, 18, teal, "small");
            return;
          }
          if (!play.card) {
            picture(g, toolKey(play.id), 55, 0, 106, 106, 53);
            g.strokeStyle = gold;
            g.lineWidth = 4;
            g.beginPath();
            g.arc(108, 53, 52, 0, 7);
            g.stroke();
          } else {
            frame(g, 216, 215, false, true);
            picture(
              g,
              equipmentKey(play.card, v.swimmer === play.actor),
              10,
              10,
              196,
              98,
              4,
            );
          }
          text(g, play.name, 108, 131, 191, 22, action ? gold : ink);
          wrap(
            g,
            play.changes.map((d) => changeText(v, d)).join(" · ") || "Played",
            108,
            171,
            192,
            17,
            action ? ivory : ink,
            3,
          );
        },
      });
    }
  });
  const warning = watch?.warning;
  t.label(
    "pressure",
    warning
      ? [warning.title, warning.detail, warning.alternative]
          .filter(Boolean)
          .join(" · ")
      : (watch?.readings.map((a) => a.text).join("    ·    ") ?? v.clue),
    720,
    488,
    1000,
    22,
    warning ? danger : ivory,
    true,
  );
  if (!open) {
    t.label("waiting", "Waiting for the crew", 720, 632, 724, 36, gold);
    return;
  }
  handPlaces(v.hand.length).forEach(({ x, y, w, h, angle }, i) => {
    const card = v.hand[i];
    if (!card) return;
    const select = () => c.select(card.key),
      active = selected === card;

    t.add({
      id: "hand" + card.key,
      x,
      y: active ? y - 26 : y,
      w,
      h,
      depth: true,
      angle,
      action: select,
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
  crewActionPlaces(v.tools.length).forEach(({ left, x, y, w, h }, i) => {
    const card = v.tools[i];
    if (!card) return;
    const active = selected === card;

    t.add({
      id: "tool" + i,
      x,
      y,
      w,
      h,
      action: () => c.select(card.key),
      paint: (g) => {
        g.scale(1, h / 102);
        const a = left ? 48 : 209,
          b = left ? 167 : 90;
        g.fillStyle = active ? "#562c16ec" : "#091819ed";
        g.beginPath();
        g.roundRect(5, 10, 247, 82, 39);
        g.fill();
        picture(g, card.art, a - 43, 8, 86, 86, 43);
        g.lineWidth = 4;
        g.strokeStyle = active
          ? "#ffe799"
          : card.moves.length
            ? gold
            : "#84776a";
        g.beginPath();
        g.arc(a, 51, 43, 0, 7);
        g.stroke();
        text(g, card.name, b, 38, 132, 22, card.moves.length ? ivory : gold);
        text(
          g,
          card.restriction ?? (active ? "Select play area" : "Inspect"),
          b,
          65,
          136,
          18,
          card.moves.length ? teal : danger,
          "small",
        );
      },
    });
  });
  t.back = () => c.select("");
}
