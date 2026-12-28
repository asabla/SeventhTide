import { blood, bone, burin, coal, type Pen } from "../woodcut/block.ts";
import type { CourseId } from "@seventh-tide/rules";
import { frame, type Brush } from "./ink.ts";

// Registration is local to the chart, with the three landmarks on a
// common waterline. Keep the arms of the course plot above the names.
export const chartWidth = 1340;
export const chartHeight = 442;
export const bearingWidth = 310;
export const mapInset = 22;
const middle = mapInset + bearingWidth * 1.5;

function wreck({ line, path, dot }: Pen) {
  path(
    "M18 127L102 114L143 115L169 102L203 98L216 87L267 72L245 124L222 142L62 157Z",
  );
  path("M31 124L46 95L74 96L78 113L130 112L150 129Z");
  line("M104 134L81 35L89 38L93 59M210 113L181 16", 5);
  line("M54 76L124 55M155 51L221 31", 5);
  line(
    "M20 124L84 46L150 115L183 19L265 78M132 118L54 76L90 67L71 120M205 102L155 51L164 108M221 31L237 79",
    2,
  );
  path("M184 17L213 7L237 13L221 17L244 19L216 24L208 18L185 26", blood);
  line("M32 130L141 122L260 83", 3, bone);
  for (let i = 0; i < 8; i++) dot(125 + i * 16, 136 - i * 4.9, 3, bone);
  path(
    "M15 147L68 136L94 141L126 134L179 140L202 136L255 131L264 177L14 173",
    bone,
  );
}
function refuge({ path, line, dot }: Pen) {
  dot(143, 43, 33, blood);
  path("M133 39L20 65L113 36M156 41L268 16L161 30", blood);
  path(
    "M124 138L136 49L129 48L128 43L131 42L131 28L126 28L143 13L160 28L155 28L155 42L159 43L158 48L152 49L165 136",
  );
  path("M136 30H150V42H136ZM141 52L135 113L152 110L147 52", bone);
  path("M139 60L152 51L154 68L136 78M133 93L155 79L158 94L132 112", blood);
  line("M144 20L144 6", 3);
  path(
    "M23 148L60 125L71 131L91 101L103 113L133 103L154 122L177 102L212 132L235 119L267 149Z",
  );
  path(
    "M49 139L60 128L63 131M75 132L91 105L96 113M139 127L124 111L109 115M165 128L178 107L178 115M185 116L202 130L193 127",
    bone,
  );
}
function ocean({ line, path }: Pen) {
  path(
    "M25 67Q42 47 67 52Q74 34 99 37Q120 9 143 28Q174 1 199 31Q223 24 233 51Q253 51 264 64L185 59L154 67L143 62L69 70Z",
  );
  path(
    "M48 51Q60 47 67 48Q80 26 94 32Q110 7 135 18Q115 14 99 39Q75 34 68 51M159 15Q176 1 191 17Q171 8 159 15",
  );
  for (let i = 0; i < 26; i++) {
    const x = 65 + i * 7;
    line("M" + x + " 65l-22 " + (27 + (i % 4) * 6), i % 3 === 0 ? 2.5 : 1);
  }
  path("M122 47L180 39L145 85L169 80L109 134L125 97L107 98L139 52Z", bone);
  path("M145 48L169 43L137 88L157 85L113 128L132 92L116 93Z", blood);
  path(
    "M9 146Q26 142 47 122Q77 90 102 121Q77 109 79 133Q89 152 125 135Q145 135 172 114Q202 96 233 116Q208 115 205 130Q205 138 220 141L268 139L141 156Z",
  );
  path(
    "M35 139L64 113L52 132M94 146Q144 140 178 112L154 137M177 137L194 116L187 132",
    bone,
  );
}
const landmarks: Record<CourseId, (p: Pen) => void> = {
  "course-refuge": refuge,
  "course-wreck": wreck,
  "course-open": ocean,
};
export function landmark(g: Brush, id: CourseId, active: boolean) {
  const pen = burin(g);
  landmarks[id](pen);
  for (let i = 0; i < 3; i++) {
    const start = 17 + i * 15;
    for (let x = start; x < 257 - i * 12; x += 45) {
      pen.path(
        `M${x} ${142 + i * 9}q13 -6 21 0t24 0q-10 8 -24 4t-21 -4`,
        i === 1 ? coal : i === 0 ? bone : coal,
      );
    }
  }
  if (active) {
    g.beginPath();
    g.ellipse(145, 91, 138, 84, -0.06, 0, Math.PI * 2);
    g.strokeStyle = blood;
    g.lineWidth = 5;
    g.stroke();
    pen.line("M20 138Q84 212 229 161", 2, blood);
  }
}

export function foldedChart(g: Brush, index: number) {
  const { path, line, dot } = burin(g);
  frame(g, chartWidth, chartHeight, false, true);
  g.save();
  g.globalAlpha = 0.16;
  for (let i = 1; i <= 3; i++) {
    const x = mapInset + bearingWidth * i;
    path(`M${x - 4} 8l12 0l-7 211l6 214h-14l5 -214Z`);
  }
  g.restore();
  for (let i = 0; i < 3; i++) {
    const x = mapInset + (i + 0.5) * bearingWidth;
    g.setLineDash([11, 8]);
    line(
      `M${middle} 45 Q${x} 12 ${x} 88`,
      i === index ? 5 : 1.75,
      i === index ? blood : coal,
    );
    g.setLineDash([]);
    dot(x, 84, i === index ? 7 : 4, i === index ? blood : coal);
  }
  g.save();
  g.translate(middle, 44);
  dot(0, 0, 27, bone);
  line("M0 -21V21M-21 0H21M-16 -16L16 16M-16 16L16 -16");
  path("M0 -31L7 -7L30 0L7 7L0 28L-7 7L-29 0L-7 -7Z");
  path("M0 -31L7 -7L0 0L-7 -7Z", blood);
  g.restore();
}
