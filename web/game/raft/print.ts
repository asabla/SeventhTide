import { script } from "../waterline/ink.ts";
import { DECISION_BOTTOM } from "../course-layout.ts";
import { font, text, gold, ivory, danger } from "../deck/ink.ts";
import { shade } from "./pieces.ts";
import type { Controller } from "../deck/controller.ts";

export function heading(
  c: Controller,
  title: string,
  detail: string,
  critical = false,
) {
  c.t.add({
    id: "watchHeading",
    x: 720,
    y: DECISION_BOTTOM - 76,
    w: 1010,
    h: 152,
    paint(g) {
      shade(g, 1010, 152);
      const assist = c.v.assistSeats.length || c.v.helmAway;
      script(
        g,
        title,
        assist ? 412 : 322,
        38,
        assist ? 284 : 450,
        49,
        critical ? danger : gold,
      );
      // Split long readings near their middle so a tool name or a cost
      // does not end up alone on the second line.
      g.font = font(28, "body");
      const width = g.measureText(detail).width;
      if (width <= 1060) text(g, detail, 505, 105, 874, 28, ivory, "body");
      else {
        let split = 0;
        let score = width;
        for (const match of detail.matchAll(/\s+/g)) {
          const left = detail.slice(0, match.index);
          const bias = left.endsWith(".") || left.endsWith("·") ? 100 : 0;
          const error = Math.abs(g.measureText(left).width - width / 2) - bias;
          if (error < score) {
            score = error;
            split = match.index;
          }
        }
        text(
          g,
          detail.slice(0, split).replace(/\s*·$/, ""),
          505,
          91,
          874,
          26,
          ivory,
          "body",
        );
        text(
          g,
          detail.slice(split).replace(/^\s*·?\s*/, ""),
          505,
          122,
          874,
          26,
          ivory,
          "body",
        );
      }
    },
  });
}
