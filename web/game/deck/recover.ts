import { isRig, rigs } from "@seventh-tide/rules";
import { decisionPlaces } from "../layout.ts";
import {
  recoveryFaces,
  recoveryOrder,
  recoveryReading,
  type RecoveryReading,
  type RecoveryOrder,
} from "../recovery-reading.ts";
import {
  frame,
  gold,
  picture,
  text,
  wrap,
  ivory,
  teal,
  danger,
} from "./ink.ts";
import { equipment } from "./outfit.ts";
import { across } from "./table.ts";
import {
  decisionOrder,
  decisionRail,
  horizon,
  ship,
  waitingSailor,
} from "./watch.ts";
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
    28,
    gold,
  );
  v.rigMoves.forEach((move, i) => {
    const id = move.id.slice(4);
    if (!isRig(id)) return;
    t.add({
      id: move.id,
      x: across(i, v.rigMoves.length, 366),
      y: 405,
      w: 334,
      h: 416,
      depth: true,
      action: () => {
        c.panel = undefined;
        c.select(move.id);
      },
      paint: (g) => {
        frame(g, 334, 416, c.selected === move.id);
        picture(g, move.id + ".webp", 11, 11, 312, 216, 5);
        text(g, move.name, 167, 264, 298, 34, gold);
        wrap(g, rigs[id].detail, 167, 344, 285, 26, ivory, 4);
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
  decisionPlaces(faces.length).forEach(({ x, w, angle }, i) => {
    const face = faces[i];
    if (!face) return;
    const { card, label, active, move } = face;
    const find = card === r.found;
    const center = x + (r.found && faces.length > 1 ? (find ? -17 : 15) : 0);
    t.label(
      "location" + i,
      label,
      center,
      351,
      w,
      24,
      find ? teal : active ? danger : gold,
      true,
    );
    t.add({
      id: find ? "find" : "held" + i,
      deal: i,
      x: center,
      y: active ? 558 : 579,
      w,
      h: 352,
      angle: active ? 0 : angle,
      depth: true,
      ...(move ? { action: () => c.select(active ? "" : move.id) } : {}),
      paint: (g) => equipment(g, card, w, 352, active),
    });
  });
}

function after(c: Controller, order: RecoveryOrder) {
  c.t.add({
    id: "retained",
    x: 1195,
    y: 503,
    w: 334,
    h: 302,
    paint: (g) => {
      text(g, "After this choice", 167, 35, 318, 32, gold);
      order.after.forEach((name, i) => {
        const y = 95 + i * 55;
        picture(g, "marker-card.webp", 15, y - 20, 40, 40);
        text(
          g,
          name,
          68,
          y,
          251,
          26,
          order.before.includes(name) ? ivory : teal,
          "title",
          "left",
        );
      });
      if (order.after.length < order.before.length)
        text(g, "Second slot lost", 167, 151, 304, 26, danger, "small");
      g.fillStyle = "#ceab7377";
      g.fillRect(22, 192, 290, 1.5);
      picture(g, "marker-ration.webp", 15, 214, 44, 44);
      text(g, "Rations", 68, 236, 133, 26, ivory, "title", "left");
      text(
        g,
        order.cost
          ? order.rationBefore + " → " + order.rationAfter
          : String(order.rationAfter),
        310,
        236,
        111,
        29,
        order.cost ? gold : ivory,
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
      ? "Choose a tool to lose. You will have one slot for the rest of the voyage."
      : swap
        ? "Select a held card to replace it with " + r.found?.name + "."
        : "You already have this equipment.";
  horizon(c, {
    title: order?.cost ? order.name : (r.found?.name ?? v.title),
    detail: order?.consequence ?? v.practice?.hint ?? prompt,
    links: order
      ? [["cancel", r.cut ? "Reselect" : "Cancel", () => c.select("")]]
      : [],
  });
  t.back = () => c.select("");
  if (!r.active && !r.found) {
    waitingSailor(c, r.owner, "Choosing a tool to cut loose");
    ship(c);
    return;
  }
  choices(c, r, order);
  if (current && order) {
    after(c, order);
    decisionOrder(c, order.name, () => c.act(current.id));
    return;
  }
  if (!r.active || r.cut) {
    ship(c);
    if (r.active)
      decisionRail(c, "Choose a tool", "No replacement draw.", danger);
    return;
  }
  t.add({
    id: "owner",
    x: 1195,
    y: 434,
    w: 322,
    h: 139,
    paint: (g) => {
      picture(g, r.owner.id + "-badge.webp", 12, 18, 98, 98, 49);
      text(g, r.owner.name, 131, 43, 173, 33, ivory, "title", "left");
      picture(g, "marker-ration.webp", 127, 66, 38, 38);
      text(
        g,
        r.owner.ration + (r.owner.ration === 1 ? " ration" : " rations"),
        172,
        85,
        134,
        25,
        gold,
        "small",
        "left",
      );
    },
  });
  // A second tap on Leave must not land on the confirmation below.
  if (leave)
    t.button(
      "leave",
      "Leave the find",
      1195,
      551,
      304,
      () => c.select(leave.id),
      false,
      86,
    );
  if (v.rigMoves.length) {
    t.button(
      "fit",
      "Fit a rig",
      1195,
      714,
      304,
      () => c.open("fittings"),
      false,
      86,
    );
    t.label(
      "price",
      "Use the find and 1 ration",
      1195,
      641,
      322,
      24,
      gold,
      true,
    );
  } else if (r.fittingReason)
    decisionRail(c, "Cannot fit a rig", r.fittingReason, gold, 682);
}
