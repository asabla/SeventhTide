import { image, ring, stretch } from "../raft/pieces.ts";
import { playCue } from "../../sound.ts";
import { ink, ivory, redInk, text, type Brush } from "./ink.ts";
import type { Table } from "./table.ts";

export const port = 404,
  starboard = 1036,
  column = 496;

function shape(g: Brush, d: string, tint = ink) {
  g.fillStyle = tint;
  const path = new Path2D(d);
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- Canvas fill takes a Path2D.
  g.fill(path);
}
export function vignette(g: Brush, x: number, middle: number, width: number) {
  const d = width * 0.48;
  image(g, "mast-chart.webp", x - d / 2, middle - d / 2, d, d, d / 2);
  ring(g, x, middle, d / 2);
}

type Heading = readonly [section: string, title: string];

export function spread(
  t: Table,
  left: Heading,
  right: Heading,
  content?: (g: Brush) => void,
) {
  t.add({
    id: "binding",
    x: 720,
    y: 350,
    w: 1400,
    h: 700,
    cache: "binding",
    paint(g) {
      g.beginPath();
      g.roundRect(16, 8, 1368, 680, 26);
      g.clip();
      stretch(g, "voyage-book.webp", 1400, 700);
    },
  });
  t.add({
    id: "type",
    x: 720,
    y: 350,
    w: 1200,
    h: 600,
    paint(g) {
      g.translate(-120, -50);
      [left, right].forEach(([section, title], side) => {
        const x = (side ? starboard : port) - column / 2;
        text(
          g,
          section.toUpperCase(),
          x,
          85,
          column - 48,
          24,
          redInk,
          "small",
          "left",
        );
        text(g, title, x, 131, column, 48, ink, "title", "left");
        shape(g, `M${x} 163l${column} 2 -1 3 -${column} -1Z`);
      });
      content?.(g);
    },
  });
}

// Keep number, label and direction mark in a single hit target.
export function entry(
  t: Table,
  id: string,
  x: number,
  y: number,
  h: number,
  mark: string,
  label: string,
  action: () => void,
  description = "",
  active = false,
) {
  t.add({
    id,
    x,
    y,
    w: column,
    h,
    action: () => {
      playCue("click");
      action();
    },
    paint(g) {
      if (active) shape(g, `M1 3L492 1L496 ${h - 5}L4 ${h - 2}Z`, ink);
      const body = active ? ivory : ink;
      const accent = active ? ivory : redInk;
      text(g, mark, 29, h / 2, 47, 30, accent, "small");
      text(
        g,
        label,
        67,
        description ? h * 0.33 : h / 2,
        column - 111,
        36,
        body,
        "title",
        "left",
      );
      if (description)
        text(
          g,
          description,
          67,
          h * 0.68,
          column - 110,
          26,
          accent,
          "small",
          "left",
        );
      g.save();
      g.translate(column - 29, h / 2);
      shape(
        g,
        active
          ? "M-14 1L-9 -5L-2 2L11 -14L18 -9L-1 13Z"
          : "M-10 -14L9 0L-10 14L-5 0Z",
        active ? ivory : redInk,
      );
      g.restore();
      shape(g, `M0 ${h - 4}l${column} 1 -11 1 -480 1Z`, ink);
    },
  });
}

function paragraphs(g: Brush, notes: readonly string[], size: number) {
  g.font = "700 " + size + 'px "Barlow Condensed"';
  return notes.map((note) => {
    const lines: string[] = [];
    let part = "";
    for (const word of note.split(/\s+/)) {
      const next = part ? part + " " + word : word;
      if (part && g.measureText(next).width > column - 12) {
        lines.push(part);
        part = word;
      } else part = next;
    }
    lines.push(part);
    return lines;
  });
}

// Measure the full page before laying ink. The crossing rules can span more
// than five lines, which the older fixed-height paragraphs compressed.
export function letterpress(
  g: Brush,
  leaves: { notes: readonly string[] }[],
  height: number,
) {
  const gutter = 18;
  for (let size = 30; size >= 15; size--) {
    const line = size * 1.1;
    const pages = leaves.map((p) => paragraphs(g, p.notes, size));
    const fits = pages.every(
      (blocks) =>
        blocks.reduce((sum, b) => sum + b.length * line, 0) +
          gutter * (blocks.length - 1) <=
        height,
    );
    if (!fits && size > 15) continue;
    pages.forEach((blocks, i) => {
      const x = (i ? starboard : port) - column / 2;
      let y = 193;
      for (const block of blocks) {
        for (const row of block) {
          text(g, row, x, y + line / 2, column - 8, size, ink, "small", "left");
          y += line;
        }
        y += gutter;
      }
    });
    return;
  }
}
