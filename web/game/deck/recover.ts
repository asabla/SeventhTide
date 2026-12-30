import { paper, script, stroke, dark } from "../waterline/ink.ts";
import { image } from "../raft/pieces.ts";
import { isRig, rigs } from "@seventh-tide/rules";
import { decisionPlaces } from "../layout.ts";
import {
  recoveryFaces,
  recoveryOrder,
  recoveryReading,
  type RecoveryReading,
  type RecoveryOrder,
} from "../recovery-reading.ts";
import { ink, text, wrap, ivory, redInk, danger } from "./ink.ts";
import { confirmOutfit, equipment } from "./outfit.ts";
import { across } from "./table.ts";
import { horizon, waitingSailor } from "./watch.ts";
import type { Controller } from "./controller.ts";

export function fittings(c: Controller) {
  const { v, t } = c;
  const r = recoveryReading(v);
  if (!r?.active || !r.found) return;
  t.label("title", "Fit the raft", 720, 72, 820, 52);
  t.label(
    "cost",
    "Use " + r.found.name + " and 1 held ration. Keep your equipment.",
    720,
    136,
    923,
    30,
    ivory,
    true,
  );
  v.rigMoves.forEach((move, i) => {
    const id = move.id.slice(4);
    if (!isRig(id)) return;
    t.add({
      id: move.id,
      x: across(i, v.rigMoves.length, 380),
      y: 405,
      w: 352,
      h: 432,
      angle: (i - (v.rigMoves.length - 1) / 2) * 0.025,
      depth: true,
      action: () => {
        c.panel = undefined;
        c.select(move.id);
      },
      paint(g) {
        paper(g, 352, 432, c.selected === move.id);

        image(g, move.id + ".webp", 22, 24, 308, 190);
        script(g, move.name, 176, 253, 304, 42, ink);
        g.fillStyle = redInk;
        g.fillRect(44, 287, 264, 3);
        wrap(g, rigs[id].detail, 176, 351, 306, 27, ink, 4, "center", "small");
      },
    });
  });
}

function choices(
  c: Controller,
  r: RecoveryReading,
  order: RecoveryOrder | undefined,
) {
  const { t } = c;
  const faces = recoveryFaces(r, order);
  // A spectator can see the public find only. Keep the two held copies
  // separate even when the rules give the player just one matching move.
  const places = decisionPlaces(faces.length);
  const last = places.at(-1);
  if (!last) return;
  const shift = 1382 - last.x - last.w / 2;
  places.forEach(({ x, w, angle }, i) => {
    const face = faces[i];
    if (!face) return;
    const { card, label, active, move } = face;
    const find = card === r.found;
    const center = x + shift - (r.found && faces.length > 1 && find ? 27 : 0);
    t.add({
      id: "location" + i,
      x: center,
      y: 341,
      w: w - 20,
      h: 52,
      paint(g) {
        stroke(g, w - 20, 52, active ? "#9e3020" : dark);
        text(g, label, (w - 20) / 2, 25, w - 42, 26, ivory, "small");
      },
    });
    t.add({
      id: find ? "find" : "held" + i,
      deal: i,
      x: center,
      y: active ? 571 : 590,
      w,
      h: 358,
      angle: active ? 0 : angle,
      depth: true,
      ...(move ? { action: () => c.select(active ? "" : move.id) } : {}),
      paint: (g) => equipment(g, card, w, 358, active),
    });
  });
}

function after(c: Controller, order: RecoveryOrder) {
  c.t.add({
    id: "retained",
    x: 229,
    y: 535,
    w: 356,
    h: 302,
    angle: -0.018,
    paint(g) {
      paper(g, 356, 302);
      script(g, "After this choice", 178, 45, 314, 39, ink);
      order.after.forEach((name, i) => {
        text(
          g,
          name,
          31,
          104 + i * 46,
          293,
          30,
          order.before.includes(name) ? ink : redInk,
          "small",
          "left",
        );
      });
      if (order.after.length < order.before.length)
        text(g, "Second slot lost", 31, 150, 293, 28, redInk, "small", "left");
      g.fillStyle = ink;
      g.fillRect(30, 194, 294, 2);
      text(g, "Rations", 30, 242, 141, 29, ink, "small", "left");
      text(
        g,
        order.cost
          ? order.rationBefore + " → " + order.rationAfter
          : String(order.rationAfter),
        325,
        242,
        136,
        31,
        order.cost ? redInk : ink,
        "small",
        "right",
      );
    },
  });
}

export function recover(c: Controller) {
  const { v, t } = c;
  const r = recoveryReading(v);
  if (!r) return;
  const current = v.moves.find((m) => m.id === c.selected);
  const order = recoveryOrder(v, current);
  const leave = v.moves.find((m) => m.id === "keep-hand");
  const swap = r.hand.some((card) => card.moves.length);
  const prompt = !r.active
    ? r.cut
      ? "The swimmer must give up one equipment slot for the rest of the voyage."
      : r.owner.name + " is choosing equipment."
    : r.cut
      ? "Choose a tool to lose. One slot will remain for the rest of the voyage."
      : swap
        ? "Select a held card to replace it with " + r.found?.name + "."
        : "You already have this equipment.";
  horizon(c, {
    title: order?.cost ? order.name : (r.found?.name ?? v.title),
    kicker:
      r.owner.name +
      " in the water" +
      (r.active
        ? " · " +
          r.owner.ration +
          (r.owner.ration === 1 ? " ration" : " rations")
        : ""),
    detail: order?.consequence ?? v.practice?.hint ?? prompt,
    critical: r.cut,
  });
  t.back = () => c.select("");
  if (!r.active && !r.found) {
    waitingSailor(c, r.owner, "Choosing a tool to cut loose");
    return;
  }
  choices(c, r, order);
  if (current && order) {
    after(c, order);
    confirmOutfit(c, order.name, () => c.act(current.id));
    return;
  }
  if (!r.active || r.cut) return;
  // Leave and Fit are previews. Keep both away from the order on the sky
  // so an accidental second tap can never spend or discard the find.
  if (leave)
    t.button(
      "leave",
      "Leave the find",
      229,
      470,
      352,
      () => c.select(leave.id),
      false,
      88,
    );
  if (v.rigMoves.length)
    t.button(
      "fit",
      "Fit a rig · 1 ration",
      229,
      583,
      352,
      () => c.open("fittings"),
      false,
      88,
    );
  if (v.rigMoves.length || r.fittingReason) {
    t.add({
      id: "price",
      x: 229,
      y: v.rigMoves.length ? 688 : 595,
      w: 350,
      h: 103,
      paint(g) {
        stroke(g, 350, 103, dark);
        if (v.rigMoves.length) {
          wrap(
            g,
            "Use the find and keep your tools.",
            175,
            51,
            301,
            26,
            ivory,
            2,
            "center",
            "small",
          );
        } else {
          text(g, "Cannot fit a rig", 175, 23, 310, 25, danger, "small");
          wrap(
            g,
            r.fittingReason ?? "",
            175,
            64,
            313,
            24,
            ivory,
            2,
            "center",
            "small",
          );
        }
      },
    });
  }
}
