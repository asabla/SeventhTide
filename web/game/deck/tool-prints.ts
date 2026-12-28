import { coal, bone, blood } from "../woodcut/palette.ts";
export { coal, bone, blood };
import type { equipmentPreview } from "@seventh-tide/rules";
import { equipmentKey } from "../model.ts";

// The 180 × 136 block fits beneath the eyelet of a 221 × 348 tag.
// Leave prices, effects and crew names to the typesetter.

type CardId = Parameters<typeof equipmentPreview>[0];
interface Cut {
  d: string;
  ink: string;
  width: number;
  clip?: string;
}
type Block = readonly Cut[];

const fill = (d: string, ink = coal): Cut => ({ d, ink, width: 0 });
const line = (d: string, width: number, ink = coal): Cut => ({ d, width, ink });
function oval(
  x: number,
  y: number,
  a: number,
  b = a,
  ink = coal,
  width = 0,
): Cut {
  return {
    d: `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0`,
    ink,
    width,
  };
}
const repeat = (count: number, cut: (i: number) => Cut) =>
  Array.from({ length: count }, (_, i) => cut(i));

const mesh = "M9 10Q91 123 171 10Q149 122 90 132Q23 115 9 10Z";
const equipment = {
  // Retain the study's two companion illustrations, including its registration marks.
  net: [
    fill(mesh),
    {
      ...line(
        Array.from(
          { length: 19 },
          (_, i) => `M${i * 15 - 100} 0l100 144m-100 -144l-100 144`,
        ).join(""),
        3,
        bone,
      ),
      clip: mesh,
    },
    line("M7 14Q87 136 170 12M9 11Q12 120 93 132Q149 125 170 13", 5),
    ...repeat(8, (i) =>
      oval(12 + i * 22, 17 + Math.sin((i * Math.PI) / 7) * 57, 6, 6, blood),
    ),
    fill("M53 54L39 26 61 39Q118 8 139 44Q94 68 64 48L42 61Z"),
    oval(123, 38, 5, 5, bone),
  ],
  line: [
    ...repeat(6, (i) => oval(56 + i * 3, 55 + i * 3, 43, 48, coal, 4)),
    line("M42 14Q73 0 98 18Q174 -8 146 41M92 75Q67 144 114 108", 5),
    fill("M131 60L143 47 153 50 174 114 124 120Z"),
    oval(146, 49, 12),
    oval(146, 49, 5, 5, bone),
    fill("M141 66L143 112 131 112Z M152 65L164 108 161 108Z", bone),
    line(
      "M36 17L76 49M36 23L65 49M47 16L78 43M86 81L107 103M81 86L104 107",
      5,
      blood,
    ),
  ],
  hook: [
    fill("M8 116L111 39L120 55L22 133Z"),
    fill("M103 35L141 16L151 27L124 61L107 66Z"),
    fill(
      "M126 26L174 3L145 31C177 60 160 99 129 92L116 99L122 67L133 81C152 86 158 57 133 46L119 46Z",
    ),
    line("M18 117L91 61M112 39L134 26", 3, bone),
    ...repeat(4, (i) => line(`M${75 + i * 6} ${60 - i * 4}l16 21`, 5, blood)),
    oval(131, 39, 4, 4, bone),
  ],
  iron: [
    fill("M4 104L61 70L82 89L38 134Z"),
    fill("M56 70L122 21L135 38L75 91Z"),
    fill("M104 24L142 2Q166 5 170 33L134 61Z"),
    line("M15 104L59 79M25 108L57 85M75 64L107 41M118 24L139 12", 3, bone),
    fill("M5 104L39 133L29 134L3 112Z", blood),
    ...repeat(3, (i) => line(`M${86 + i * 6} ${41 - i * 4}l18 25`, 5, blood)),
    line(
      "M86 104Q123 83 165 80M66 126Q114 95 175 98M121 126Q144 112 171 113",
      3,
    ),
  ],
  block: [
    line(
      "M77 36C74 3 98 2 103 12Q112 27 96 30L101 18M26 114Q9 44 61 46M116 47Q177 45 150 131",
      7,
    ),
    fill("M47 76Q44 35 87 30Q127 25 134 72L125 108Q91 147 57 115Z"),
    oval(90, 81, 35, 35, bone),
    oval(90, 81, 30),
    oval(90, 81, 15, 15, bone),
    oval(90, 81, 7, 7, blood),
    ...repeat(7, (i) => line(`M${69 + i * 6} 35l4 14`, 4, blood)),
    line(
      "M28 71Q38 58 45 65M144 67Q165 66 142 122M64 107Q84 127 111 111",
      3,
      bone,
    ),
  ],
  kettle: [
    line("M47 84C19 -6 157 -22 145 79", 8),
    fill("M45 79L18 47L4 48L28 96L55 112Z"),
    fill("M39 89Q41 52 100 53Q151 53 155 94L145 119Q108 138 54 122Z"),
    fill("M62 50Q89 33 133 48L139 54H57Z"),
    oval(97, 39, 10, 7, blood),
    line("M58 60Q98 67 140 58M56 112Q87 128 139 112M22 65L36 86", 3, bone),
    ...repeat(6, (i) => line(`M${70 + i * 5} 73l${-17 + i * 2} 31`, 3, bone)),
    line("M70 18Q89 6 113 12", 10, blood),
  ],
  mitts: [
    fill(
      "M35 119L30 92Q8 62 12 33Q17 5 40 14Q51 19 58 57C61 31 79 31 76 51L72 86L79 112Z",
    ),
    fill(
      "M104 111L109 86C93 72 92 43 102 44Q109 42 117 58Q125 9 147 15Q177 19 157 74L144 94L140 123Z",
    ),
    line("M27 92L74 82M104 82L148 93", 4, bone),
    line("M30 105L77 95M105 96L145 108", 9, blood),
    ...repeat(4, (i) =>
      line(`M${21 + i * 6} 30l10 40M${137 + i * 6} 34l-12 37`, 3, bone),
    ),
    line("M63 119Q79 141 117 114", 4),
  ],
  cask: [
    fill("M43 17Q90 -2 137 17Q158 77 136 119Q92 146 43 119Q21 61 43 17Z"),
    oval(90, 19, 44, 12, bone),
    oval(90, 19, 36, 8),
    ...repeat(7, (i) =>
      line(`M${53 + 12 * i} 34q${(i - 3) * 7} 39 0 85`, 3, bone),
    ),
    line("M35 43Q89 65 144 43M34 94Q90 121 145 94", 11, blood),
    oval(90, 79, 11, 11, bone),
    oval(90, 79, 6),
  ],
  lantern: [
    line("M58 69C24 -12 157 -12 122 69M39 105L52 65M139 105L127 65", 6),
    fill(
      "M45 124L54 105L68 95L110 94L126 106L135 127Z M55 51L73 36L77 22L103 22L109 38L126 51Z",
    ),
    oval(90, 76, 37, 35, coal, 7),
    fill("M87 102Q64 99 77 73L84 83L90 55Q118 93 94 102Z", blood),
    line("M56 49L122 106M121 49L56 106", 3),
    line("M78 40L103 40M59 116L119 116", 3, bone),
    line("M34 54L13 43M32 74L8 76M145 58L167 43M146 76L174 72", 4, blood),
  ],
  glass: [
    line("M83 25C58 -2 124 -2 99 26", 6),
    oval(90, 76, 55, 54),
    oval(90, 76, 48, 47, bone, 3),
    ...repeat(5, (i) => line(`M90 24Q${-12 + i * 51} 72 90 127`, 3, bone)),
    line("M43 51Q90 64 137 51M42 96Q90 115 139 96", 4, bone),
    fill("M49 73Q62 44 80 38L65 70Z", bone),
    oval(64, 84, 5, 5, bone),
    line("M73 19H108M65 26H113", 5, blood),
  ],
  bell: [
    oval(90, 20, 13, 13, coal, 7),
    oval(90, 114, 15, 15, blood),
    fill(
      "M21 112L40 92C59 73 38 29 90 24C140 27 125 76 142 90L161 112Q95 124 21 112Z",
    ),
    line("M44 97Q93 105 136 97M36 105Q81 116 147 105", 3, bone),
    fill("M57 89Q64 47 84 39L68 90Z", bone),
    line("M76 88L87 58", 3, bone),
    line("M37 24L22 10M29 43L3 38M145 25L158 8M150 45L174 35", 5, blood),
  ],
  hatch: [
    fill("M8 35L119 6L174 92L52 133Z"),
    ...repeat(5, (i) =>
      line(`M${26 + i * 20} ${32 - i * 5}l${43 + i} 91`, 3, bone),
    ),
    line("M28 54L127 27M52 105L153 74", 10, blood),
    ...repeat(5, (i) => oval(34 + i * 22, 52 - i * 6, 2.4, 2.4, bone)),
    ...repeat(5, (i) => oval(60 + i * 22, 102 - i * 6.6, 2.4, 2.4, bone)),
    oval(91, 67, 16, 16, coal, 9),
    oval(91, 67, 16, 16, bone, 4),
  ],
  comb: [
    fill("M13 57Q45 50 65 19L114 8Q130 30 157 16L168 35L16 94Z"),
    ...repeat(13, (i) =>
      fill(`M${17 + i * 11.7} ${90 - i * 4.54}l8 -3 13 40 -5 1Z`),
    ),
    line("M24 79L154 29M35 60L75 33L113 23", 3, bone),
    oval(94, 35, 6, 6, bone),
    line("M59 44L69 68M66 39L77 66M74 34L84 62", 5, blood),
  ],
  belt: [
    fill("M10 55Q61 101 174 32L153 81Q49 142 8 84Z"),
    line("M13 52C41 2 158 5 170 42", 7),
    ...repeat(7, (i) =>
      fill(`M${10 + i * 20} ${42 + Math.sin(i * 0.62) * 15}l18 1 12 63 -18 3Z`),
    ),
    ...repeat(7, (i) =>
      line(`M${9 + i * 20} ${43 + Math.sin(i * 0.62) * 15}l11 61`, 3, bone),
    ),
    line("M10 74Q83 106 164 56", 9, blood),
    fill("M68 76L105 72L110 100L73 105Z", bone),
    fill("M74 82L101 78L103 94L78 99Z"),
    line("M90 88L109 85", 4, blood),
  ],
  anchor: [
    // A drogue is a canvas cone with a bridle.
    line("M12 15Q17 51 77 24L16 65L87 112M16 65L72 64", 5),
    fill("M80 9L159 64L156 83L73 128Q37 85 80 9Z"),
    oval(77, 68, 23, 55, bone),
    oval(81, 68, 19, 50),
    line("M106 42L156 69M110 57L157 72M107 93L156 78M88 115L155 81", 3, bone),
    line("M117 37L119 101", 10, blood),
    line("M161 67L173 61M161 81L175 92", 5),
  ],
  patch: [
    fill("M12 83L113 20L131 31L31 103Z M42 108L148 35L171 54L58 125Z"),
    line("M22 88L104 35M55 111L129 55", 3, bone),
    fill("M44 47L61 36L129 98L115 108Z"),
    oval(73, 61, 4, 4, bone),
    oval(105, 90, 4, 4, bone),
    line("M27 68L69 113M32 63L75 109M93 25L136 73M102 19L142 71", 6, blood),
  ],
  tin: [
    fill("M40 43H139L134 116Q87 145 45 116Z"),
    oval(89, 43, 50, 16, bone, 5),
    oval(89, 43, 45, 11),
    fill("M45 44Q13 -6 79 4L136 35Q95 18 45 44Z"),
    line(
      "M58 14L74 28M74 16L81 25M49 71L54 110M57 73L62 108M48 111Q91 130 131 112",
      3,
      bone,
    ),
    fill("M60 75L77 83Q97 66 125 85Q104 104 77 91L62 101Z", bone),
    oval(112, 85, 4, 4, blood),
    line("M43 58Q89 75 137 58", 6, blood),
  ],
  wrap: [
    line("M22 28Q10 -12 52 25M155 30Q169 -8 125 21", 5),
    fill("M13 20Q89 116 169 19Q145 116 87 124Q43 124 13 20Z"),
    line(
      "M35 57Q83 124 145 61M47 80Q83 127 126 86M60 100Q84 123 108 109",
      3,
      bone,
    ),
    line("M14 37L35 25M16 44L44 30M140 26L164 42M135 31L162 48", 6, blood),
    fill("M83 18H96V32H111V45H96V60H83V45H68V32H83Z", coal),
  ],
} satisfies Record<CardId, Block>;

const supplies = {
  locker: [
    fill("M10 30L107 9L172 35L166 107L57 131L15 108Z"),
    line(
      "M9 30L58 56L174 35M58 56L57 133M10 58L56 84L173 62M25 29L62 45M87 24L131 39M66 97L141 82M66 107L119 97",
      3,
      bone,
    ),
    line("M24 35L28 113M75 53L74 126M149 40L146 112", 8, blood),
    fill("M97 64L124 59L123 88L97 93Z", bone),
    oval(110, 75, 5),
    line("M110 75L110 83", 3),
  ],
  canvas: [
    fill("M14 59L98 8L163 32L136 72L157 100L69 132Z"),
    line("M24 67L115 19M41 76L115 40M64 108L134 78M69 118L141 90", 3, bone),
    fill("M65 68L140 24Q188 38 155 67L91 102Z"),
    oval(76, 85, 24, 24, bone),
    oval(76, 85, 19),
    line("M89 86C89 58 55 73 68 92L76 87M92 65L152 31", 3, bone),
    line("M86 51Q121 60 125 87M95 47Q132 55 133 84", 6, blood),
  ],
  spar: [
    fill("M6 80L140 8L171 33L172 62L42 132L10 112Z"),
    line(
      "M7 81L42 98L42 131M42 98L173 32M22 80L127 22M42 82L95 55M51 108L159 53M20 95L33 103M20 103L33 112",
      3,
      bone,
    ),
    line("M112 21L143 46L143 79M101 26L132 51L132 86", 6, blood),
    oval(98, 81, 7, 4, bone),
  ],
} satisfies Record<string, Block>;

const impressions = new Map<string, Block>();
for (const [id, block] of Object.entries(equipment)) {
  impressions.set(equipmentKey(id), block);
  impressions.set(equipmentKey(id, true), block);
}
for (const [id, block] of Object.entries(supplies))
  impressions.set("supply:" + id, block);

export function toolPrint(art: string) {
  return impressions.get(art);
}

export function printTool(
  g: CanvasRenderingContext2D,
  block: Block,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const k = Math.min(w / 180, h / 136);
  g.save();
  g.translate(x + (w - 180 * k) / 2, y + (h - 136 * k) / 2);
  g.scale(k, k);
  for (const cut of block) {
    if (cut.clip) {
      g.save();
      g.clip(new Path2D(cut.clip));
    }
    const p = new Path2D(cut.d);
    if (cut.width) {
      g.strokeStyle = cut.ink;
      g.lineWidth = cut.width;
      g.stroke(p);
    } else {
      g.fillStyle = cut.ink;
      // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type -- Canvas fill takes a Path2D.
      g.fill(p);
    }
    if (cut.clip) g.restore();
  }
  g.restore();
}
