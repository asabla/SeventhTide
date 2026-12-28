import { blood, bone, coal, type Pen } from "./block.ts";

function kelp({ path, roll }: Pen) {
  for (let i = 0; i < 38; i++) {
    const x = roll(744) - 122,
      y = 395 + roll(317);
    path(
      `M${x} 929q-111 -126 0 -231Q${x + 112} 530 ${x} ${y}Q${x + 189} 575 ${x + 14} 728Q${x - 29} 809 ${x + 46} 937Z`,
      i === 17 ? blood : bone,
    );
  }
}
function shoal(p: Pen) {
  const { path, roll, g, dot } = p;
  for (let i = 0; i < 70; i++) {
    const x = roll(663);
    g.save();
    g.translate(x, 476 + x * 0.24 + roll(158));
    g.rotate(0.2 + roll(18) * 0.01);
    const scale = 0.3 + roll(14) * 0.06;
    g.scale(scale, scale);
    path(
      "M0 0L-19 -15 -15 12 0 3Q36 23 71 0Q31 -19 0 0Z",
      i === 31 ? blood : bone,
    );
    dot(56, -1, 3);
    g.restore();
  }
}
function locker({ g, path, line, dot }: Pen) {
  g.save();
  g.translate(217, 425);
  g.rotate(0.31);
  const crate = "M0 33L146 -47 416 7 331 239 52 218Z";
  line(crate, 13);
  path(crate, bone);
  path("M0 33L116 -56 406 2 284 79Z M284 79L416 7 331 239 272 244Z", blood);
  line("M0 33L284 79 416 7M284 79L272 244 M22 88L279 131 396 63", 6);
  path(
    "M31 34L56 40 95 221 74 219Z M219 68L243 70 237 233 215 235Z M122 89L175 97 178 147 130 140Z",
  );
  dot(149, 117, 6, bone);
  for (let i = 0; i < 8; i++)
    line(`M${42 + i} ${124 + i * 10}l${93 + i * 16} 27`, 2);
  line("M12 71Q-78 102 -212 272 M248 49Q265 -71 379 -41", 9, bone);
  g.restore();
}
function compass({ g, path, line, dot }: Pen) {
  g.save();
  g.translate(337, 609);
  dot(0, 0, 158);
  dot(0, 0, 152, bone);
  dot(0, 0, 146);
  for (let i = 0; i < 48; i++) {
    g.rotate(Math.PI / 24);
    line(`M0 -139v${i % 3 === 0 ? 19 : 8}`, i % 3 === 0 ? 5 : 3, bone);
  }
  g.rotate(0.38);
  for (let i = 0; i < 8; i++) {
    const tip = i % 2 === 0 ? -185 : -79;
    path(`M0 ${tip}L32 -35 0 0 -32 -35Z`, i === 0 ? blood : bone);
    path(`M0 ${tip}L0 -16 -22 -39Z`);
    g.rotate(Math.PI / 4);
  }
  dot(0, 0, 18, blood);
  g.restore();
}
function vortex({ g, path, line, dot, roll }: Pen) {
  g.save();
  g.translate(347, 617);
  g.scale(1, 0.52);
  for (let i = 0; i < 125; i++) {
    g.rotate(0.15);
    const r = roll(230) + 176;
    path(`M${r} 0Q${r} ${r - 40} -101 11Q${r - 7} ${r - 45} ${r} 0Z`, bone);
  }
  dot(0, 0, 87);
  dot(0, 0, 67, blood);
  line("M-47 -40Q-11 0 57 -22Q-77 79 -47 -40Z", 5);
  g.restore();
}
function bell({ line, dot, path }: Pen) {
  const shape =
    "M147 596Q217 584 209 491Q206 391 286 392Q362 381 379 496Q398 569 471 567L482 601 149 629Z";
  line("M247 324L274 390M317 615Q335 698 137 852", 12, bone);
  dot(277, 390, 32, bone);
  dot(277, 390, 17);
  dot(319, 624, 39, blood);
  line(shape, 18);
  path(shape, blood);
  path("M178 592Q251 539 229 438L265 413 279 557 418 537 425 555Z", bone);
  line("M164 610L456 583", 10);
  for (let i = 0; i < 8; i++)
    line(`M${325 + i * 6} 546l-15 -${110 - i * 8}`, 3);
  line(
    "M132 496L8 419 M151 456L80 378 M119 529L48 507 M487 471L591 374 M491 513L631 481",
    6,
    bone,
  );
}

function hulk({ g, path, dot, line }: Pen) {
  g.save();
  g.translate(-45, 521);
  g.rotate(-0.27);
  const prow = "M-78 0L340 43 711 2 581 235 127 387Z";
  path(prow);
  line(prow, 7, bone);
  for (let i = 0; i < 11; i++) {
    dot(120 + 45 * i, 102 - i * 4, 11, bone);
    dot(120 + 45 * i, 102 - i * 4, 7);
    line(`M${150 + i * 9} ${179 + i * 12}l${461 - i * 34} -39`, 2, bone);
  }
  line("M61 145L635 109", 12, blood);
  g.restore();
}
function torrent({ path, roll }: Pen) {
  path(
    "M-147 516Q247 862 618 559Q666 492 605 452Q762 451 712 603Q534 840 -129 861Z",
  );
  for (let i = 0; i < 53; i++) {
    const y = 542 + i * 8;
    path(
      `M-94 ${y}Q675 ${956 + i * 2} ${630 + i * 3} ${495 + roll(74)}Q675 ${1010 + i} -89 ${y}Z`,
      bone,
    );
  }
  for (let i = 0; i < 65; i++)
    path(`M${roll(512)} ${394 + roll(174)}l46 -48 -37 47Z`, bone);
}

function reef({ path, roll, line }: Pen) {
  for (let i = 0; i < 17; i++) {
    const x = roll(687) - 106,
      y = 437 + roll(293);
    const rock = `M${x - 112} 853L${x} ${y}l61 131 14 -33 81 387Z`;
    path(rock);
    line(`M${x - 112} 853L${x} ${y}l61 131`, 4, bone);
    for (let j = 1; j < 10; j++)
      path(`M${x + j * 2} ${y + j * 10}l-53 ${roll(210) + 30} 33 -52Z`, bone);
  }
}
function beacon({ path, line, dot, roll }: Pen) {
  path("M-35 806L316 498 635 829Z", blood);
  for (let i = 0; i < 38; i++) line(`M${roll(658)} 824L318 508`, 3);
  dot(318, 508, 69);
  dot(318, 508, 53, blood);
  dot(318, 508, 29, bone);
  path("M279 453L311 397 365 464Z M278 563H360L334 605H295Z");
  line("M311 400Q462 686 696 330", 7, bone);
}
function cable({ line }: Pen) {
  const rope =
    "M-240 826Q119 462 377 571Q585 648 484 722Q323 788 328 591Q333 448 740 390";
  line(rope, 84);
  line(rope, 74, bone);
  line(rope, 52);
  line(rope, 34, blood);
  line(rope, 9, coal);
}

const motifs: Record<string, (p: Pen) => void> = {
  "first-water.jpg": kelp,
  "drifting-locker.webp": locker,
  "bell-buoy.webp": bell,
  "broken-hulk.webp": hulk,
  "sheltered-shoal.webp": shoal,
  "glass-sea.webp": vortex,
  "iron-graveyard.webp": hulk,
  "abandoned-station.webp": beacon,
  "atlantic-squall.webp": torrent,
  "undertow.webp": vortex,
  "second-wake.webp": torrent,
  "pursuit-at-sea.webp": shoal,
  "answering-light.jpg": beacon,
  "answering-light-reef.webp": reef,
  "creature-at-landfall.webp": reef,
  "finale-breakwater.webp": reef,
  "finale-false-light.webp": beacon,
  "finale-long-swell.webp": torrent,
  "finale-tow-cable.webp": cable,
  "finale-cutter-signal.webp": bell,
  "finale-current.webp": vortex,
};
export function motif(mode: string, art: string) {
  if (mode === "chart") return compass;
  if (mode === "salvage" || mode === "recover") return locker;
  return motifs[art] ?? kelp;
}
