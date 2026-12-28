import type { Table } from "../deck/table.ts";
import { blood, bone, coal, hinge, printBlock, type Pen } from "./block.ts";
import { ironMaw } from "./maw.ts";

// The choir rises in three registers. Keep its three mouths above the tag
// area even at the bottom of the swell.
function singer({ path, line, dot, hatch, roll }: Pen) {
  const sheet =
    "M10 455Q94 351 85 213Q21 39 134 16Q259 5 228 162L194 245Q208 358 312 443L211 407 208 461 165 429 140 489 104 405Z";
  path(sheet);
  hatch(sheet, () => {
    for (let i = 0; i < 38; i++) {
      const x = 22 + 7 * i;
      path(
        `M${x} 473Q${155 + (x - 155) * 0.3} 258 ${x} 60Q${169 + (x - 155) * 0.3} 295 ${x + roll(7)} 473Z`,
        bone,
      );
    }
  });
  const mask = "M90 123Q75 43 159 32Q234 45 212 144L177 224Q149 257 118 213Z";
  path(mask, bone);
  hatch(mask, () => {
    for (let i = 0; i < 28; i++) {
      const x = 79 + i * 5;
      path(`M${x} 25L${x - 4} ${49 + roll(64)} ${x + 7} 11Z`);
    }
    path(
      "M71 83L144 119 110 133 102 121Z M164 119L221 79 207 116 186 130Z M156 108L141 151 165 150Z",
    );
    path("M124 124L130 192 113 115M178 125L179 175 196 113Z", blood);
    dot(122, 116, 4, bone);
    dot(183, 116, 4, bone);
    path("M127 172Q155 138 179 174L168 227Q151 242 137 226Z");
    path("M139 211L153 182 166 221 157 237Z", blood);
  });
  for (let i = 0; i < 9; i++) {
    const x = 38 + roll(61);
    line(
      `M${x} 325Q${-35 + roll(67)} 102 117 ${12 + roll(41)} M202 63Q300 ${roll(221)} 240 286`,
      1 + roll(5),
      bone,
    );
  }
  for (let i = 0; i < 28; i++)
    dot(15 + roll(278), roll(340), 1 + roll(3), bone);
}

function mimicBody({ path, hatch, line, dot, roll }: Pen) {
  const fish =
    "M-284 768Q-80 476 197 458L147 376 292 449 279 385 370 460Q550 455 742 667Q647 647 487 693Q532 818 778 716L594 918H-296Z";
  path(fish);
  hatch(fish, () => {
    for (let i = 0; i < 57; i++) {
      let x = -210 + i * 14;
      path(
        `M${x} 396Q${x + 134} 514 ${x + 83} 883Q${x + 129} 560 ${x - 11} 399Z`,
        bone,
      );
    }
    for (let i = 0; i < 44; i++)
      path(
        `M${608 + roll(178)} 880q-240 -164 -935 -${i * 8}Q220 652 690 829Z`,
        coal,
      );
    for (let i = 0; i < 233; i++)
      dot(roll(710), 434 + roll(354), 1 + roll(4), bone);
    path("M222 543Q365 470 591 607Q318 563 276 811L112 747Z");
    for (let i = 0; i < 25; i++) {
      const x = roll(143) + 68;
      path(`M${x} 887Q159 633 ${329 + i * 5} 574Q172 685 ${x + 26} 889Z`, bone);
    }
  });
  path("M102 762L15 847 37 695 211 599 120 707 214 672Z", blood);
  path("M211 608Q340 475 477 558L438 578Q313 667 211 608Z", bone);
  dot(367, 564, 49);
  dot(367, 564, 35, blood);
  path("M344 567Q359 543 398 558Q355 579 344 567Z");
  dot(380, 550, 6, bone);
  for (let i = 0; i < 13; i++) {
    const x = 492 + i * 19,
      y = 690 - i * 3;
    path(`M${x} ${y}l18 -9 -27 ${26 + roll(58)}Z`, bone);
    path(`M${x + 6} ${750 + i * 2}l20 7 -33 -${roll(51) + 14}Z`, bone);
  }
  line("M294 534Q405 392 563 581", 7, bone);
}
function lure({ path, line, dot }: Pen) {
  const rod = "M410 506Q539 322 682 431L685 481";
  line(rod, 19);
  line(rod, 8, bone);
  dot(685, 512, 44);
  dot(685, 512, 33, blood);
  path("M677 528Q667 519 688 488Q681 501 695 517Q691 538 677 528Z", bone);
  path("M641 487L686 461 729 487 M652 543L675 562 707 557 721 540Z");
  for (let i = 0; i < 21; i++) {
    const a = (2 * Math.PI * i) / 21,
      x = 685 + Math.cos(a) * 51,
      y = 512 + Math.sin(a) * 51;
    line(
      `M${x} ${y}l${Math.cos(a) * (15 + (i % 3) * 13)} ${Math.sin(a) * (15 + (i % 3) * 13)}`,
      3,
      bone,
    );
  }
}

export function printCreature(
  t: Table,
  name: string,
  impact: (time: number) => number,
) {
  if (name === "creature-maw.webp" || name === "under-raft.webp") {
    ironMaw(t, impact);
  } else if (name === "creature-choir.webp") {
    for (const [i, left] of [5, 485, 221].entries()) {
      printBlock(
        t,
        "choir-" + i,
        [left, 376, 320, 500],
        (p) => {
          p.g.translate(left, 376);
          singer(p);
        },
        (f, time) => {
          const lift = i === 2 ? 1 : 0.76;
          f.w *= lift;
          f.h *= lift;
          f.angle =
            (i === 0 ? -0.24 : i === 1 ? 0.26 : -0.04) +
            Math.sin(time * 0.00049 + i) * 0.032;
          f.y += Math.sin(time * 0.00078 + i * 2) * 16 - impact(time) * 38;
        },
      );
    }
  } else if (name === "creature-mimic.webp") {
    printBlock(t, "angler", [-300, 365, 1090, 560], mimicBody);
    printBlock(t, "lure", [389, 356, 425, 280], lure, (f, time) => {
      hinge(
        f,
        410,
        506,
        0.071 * Math.sin(time * 0.00135) - impact(time) * 0.15,
      );
    });
  } else return false;
  return true;
}
