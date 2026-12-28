import { playCue } from "../../sound.ts";
import { ink, ivory, redInk, text, type Brush } from "./ink.ts";
import type { Table } from "./table.ts";

export const port = 404,
  starboard = 1036,
  column = 496;
const vermilion = "#bb3121";
function shape(g: Brush, d: string, tint = ink) {
  g.fillStyle = tint;
  const path = new Path2D(d);
  // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- Canvas fill takes a Path2D.
  g.fill(path);
}
function stitch(g: Brush, d: string, weight: number, colour = ink) {
  g.strokeStyle = colour;
  g.lineWidth = weight;
  g.stroke(new Path2D(d));
}

// Cut the two folds from the same block. Keep stitches inside the crease.
function binding(g: Brush) {
  shape(
    g,
    "M83 47L680 37L725 50L837 31L1356 47L1365 659L816 663L716 679L617 664L78 659Z",
    vermilion,
  );
  for (const flip of [1, -1]) {
    g.save();
    g.translate(720, 0);
    g.scale(flip, 1);
    shape(g, "M1 51Q143 9 629 44L628 644L530 647Q98 625 1 663Z", ink);
    for (let i = 3; i >= 0; i--) {
      g.save();
      g.translate(i * 3, i * 6);
      shape(
        g,
        "M3 53Q110 18 612 41L616 192L612 381L615 621Q142 605 2 640Z",
        i ? "#b8ab8b" : ivory,
      );
      stitch(g, "M3 53Q110 18 612 41L616 192L612 381L615 621Q142 605 2 640", 2);
      g.restore();
    }
    shape(g, "M1 51L32 44L15 236L11 424L31 632L2 642Z", "#0b222724");
    for (let i = 0; i < 6; i++) {
      const x = i * 3;
      shape(g, `M${x} 49l2 -1 -4 142ZM${x} 637l2 -2 -5 -161Z`, "#0b222779");
    }
    for (let i = 0; i < 1900; i++) {
      g.fillStyle = i % 4 ? "#281d1413" : "#fffff390";
      g.fillRect(
        22 + ((i * 917 + 71 * i * i) % 586),
        58 + ((i * 43 + 41 * i * i) % 552),
        i % 4 ? 1 : 3.3,
        1.3,
      );
    }
    g.restore();
  }
  for (const y of [114, 249, 404, 541]) {
    stitch(g, `M703 ${y}l34 19M703 ${y + 19}l34 -19`, 5);
    stitch(g, `M705 ${y + 1}l29 16`, 1, ivory);
  }
  shape(g, "M1248 37L1280 38L1281 112L1263 97L1248 114Z", vermilion);
}

export function vignette(g: Brush, x: number, middle: number, width: number) {
  g.save();
  g.translate(x - width / 2, middle - width * 0.24);
  g.scale(width / 450, width / 450);
  g.fillStyle = vermilion;
  g.beginPath();
  g.arc(240, 101, 83, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 7; i++) {
    shape(
      g,
      `M150 ${64 + i * 11}l${100 - i * 9} 4 -98 -1Z M330 ${71 + i * 10}l${-81 + i * 7} -1 78 -2Z`,
      ivory,
    );
  }
  shape(g, "M98 140L202 145L327 128L311 162L205 170L129 161Z");
  shape(g, "M131 146L253 149L156 155ZM271 143L315 136L304 144Z", ivory);
  stitch(g, "M221 148L208 9M91 125L187 146", 5);
  stitch(g, "M123 140L210 31L333 129M159 144L214 67", 2.4);
  shape(g, "M216 35Q263 98 307 113L225 131ZM206 48L203 126L141 131Z");
  shape(g, "M201 62L171 126L150 129Z", ivory);
  for (let i = 0; i < 12; i++)
    shape(
      g,
      `M${228 + i * 6} ${126 - i}l-9 ${-68 + i * 5} 12 ${67 - i * 5}Z`,
      ivory,
    );
  shape(g, "M208 8L188 3L163 14L126 8L170 23L191 15L208 21Z");
  for (const [a, b] of [
    [45, 65],
    [85, 39],
    [345, 41],
    [389, 58],
  ] as const)
    shape(
      g,
      `M${a} ${b}q14 -2 23 8q12 -10 28 -7q-20 1 -28 15q-11 -12 -23 -16Z`,
    );
  for (let i = 0; i < 5; i++) {
    const l = 8 + i * 21;
    const r = 448 - i * 24;
    const y = 147 + i * 14;
    shape(
      g,
      `M${l} ${y}q70 -10 156 7Q270 ${y + 14} ${r} ${y - 3}l-49 10Q190 ${y + 24} ${l} ${y}Z`,
    );
    shape(
      g,
      `M${l + 31} ${y + 1}l112 7 -85 -1Z M${r - 105} ${y + 8}l80 -6 -38 5Z`,
      ivory,
    );
  }
  g.restore();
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
    w: 1300,
    h: 660,
    cache: "binding",
    paint(g) {
      g.translate(-70, -20);
      binding(g);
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
        active ? ivory : vermilion,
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
