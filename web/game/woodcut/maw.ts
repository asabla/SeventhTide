import { blood, bone, hinge, printBlock, type Pen } from "./block.ts";
import type { Table } from "../deck/table.ts";

function fang(
  { g, path }: Pen,
  x: number,
  y: number,
  w: number,
  h: number,
  degrees: number,
) {
  g.save();
  g.translate(x, y);
  g.rotate((degrees * Math.PI) / 180);
  g.scale(w / 32, h / 95);
  path("M-15 -4Q-12 63 13 95Q3 62 16 0L10 6 6 0 1 7 -7 -5Z", bone);
  path("M-13 1Q-9 24 -6 44L-8 9 -3 32 -4 5 0 12 -1 0Z");
  g.restore();
}
function eye({ g, path, line, dot, roll }: Pen) {
  g.save();
  g.translate(270, 521);
  g.rotate((-17 * Math.PI) / 180);
  path("M-113 21Q-40 -95 36 -57L157 -37Q79 -36 66 -1Q42 95 -113 21Z", bone);
  path("M-96 17Q-50 -61 37 -48L103 -33Q69 -21 61 21Q-8 66 -96 17Z");
  dot(0, -5, 50, blood);
  for (let i = 0; i < 56; i++) {
    g.save();
    g.translate(0, -5);
    g.rotate((i * Math.PI * 2) / 56);
    path(`M0 -47L${roll(4)} -${21 + roll(21)} 3 -46Z`);
    g.restore();
  }
  line("M-118 6Q-58 -85 70 -59M-81 45Q-22 75 38 53", 5, bone);
  g.restore();
}
function pupil({ g, path, dot }: Pen) {
  g.translate(270, 521);
  g.rotate((-17 * Math.PI) / 180);
  path("M-2 -55Q35 -9 -1 47Q-26 -4 -2 -55Z");
  dot(11, -27, 9, bone);
  dot(20, -15, 3, bone);
}
function head(p: Pen) {
  const { path, hatch, roll, line } = p;
  const snout =
    "M-360 476L-145 364 -15 394Q40 363 112 377L85 357 195 383 175 363Q276 377 360 412L350 398Q441 385 532 415L504 395Q623 410 659 429L700 411Q765 383 800 437L768 439 760 458Q490 506 390 677Q334 795 180 890L-216 1030 -360 911Z";
  const mouth = "M90 795Q419 485 744 437Q443 675 830 582L712 689 583 789H90Z";
  path(mouth, blood);
  hatch(mouth, () => {
    for (let i = 0; i < 17; i++)
      path(
        `M${817 - i * 14} 429Q${-65 + i * 27} ${695 + i * 6} 931 ${804 - i * 14}Q${-16 + i * 26} ${689 + i * 6} ${817 - i * 14} 429Z`,
      );
  });
  path(snout);
  hatch(snout, () => {
    for (let i = 0; i < 60; i++)
      path(
        `M${-110 + i * 10} 354q${112 + roll(70)} 55 74 ${59 + roll(41)}Q${62 + i * 10} 414 ${-110 + i * 10} 354Z`,
        bone,
      );
    for (let i = 0; i < 20; i++)
      path(
        `M${-35 + i * 54} 948Q${450 + i * 3} 446 ${900 + i * 2} ${410 + i * 2}Q${427 + i * 3} 446 ${-65 + i * 54} 954Z`,
        bone,
      );
    for (let i = 0; i < 34; i++)
      path(
        `M-300 ${387 + i * 13}Q${36 + i * 11} ${516 + i * 4} ${132 + i * 6} ${455 + i * 6}Q${39 + i * 11} ${522 + i * 4} -300 ${395 + i * 13}Z`,
        bone,
      );
    for (let i = 0; i < 30; i++)
      path(
        `M660 411Q${647 - i * 3} ${445 + i} ${347 + i * 9} ${513 - i * 2}Q${650 - i * 3} ${439 + i} 660 411Z`,
        bone,
      );
    for (let i = 0; i < 260; i++)
      path(
        `M${roll(850)} ${355 + roll(267)}l${3 + roll(23)} -${1 + roll(9)} -4 3Z`,
        bone,
      );
  });
  line(
    "M-47 416Q74 356 197 397Q298 385 359 425Q435 407 474 422M503 428Q559 403 669 443L697 425 736 414",
    5,
    bone,
  );
  eye(p);
  for (let i = 0; i < 14; i++)
    fang(
      p,
      399 + 26 * i,
      615 - 22 * i + 0.74 * i * i,
      14 + roll(14),
      40 + roll(46) + (i === 13 ? 20 : 0),
      -57 + i * 2,
    );
}
function jaw(p: Pen) {
  const { path, hatch, roll, line } = p;
  for (let i = 0; i < 17; i++)
    fang(
      p,
      438 + i * 26,
      649 + i * 8 - 0.77 * i * i,
      14 + roll(15),
      i === 16 ? 78 : 25 + roll(51),
      164 - i * 1.6,
    );
  const mandible =
    "M215 787Q361 688 411 587Q414 664 588 664Q818 678 873 554L912 588 878 664Q779 788 626 891L311 976 155 910Z";
  path(mandible);
  hatch(mandible, () => {
    for (let i = 0; i < 45; i++)
      path(
        `M${185 + i * 7} 853Q${317 + i * 13} ${444 + i * 9} 944 ${765 - i * 5}Q${301 + i * 13} ${451 + i * 9} ${194 + i * 7} 853Z`,
        bone,
      );
    for (let i = 0; i < 27; i++)
      path(`M${530 + i * 13} 669l${roll(37) + 17} 111 -12 -34Z`, bone);
  });
  line("M414 637Q482 733 762 671L829 640", 5, bone);
  line("M424 663Q486 732 681 705", 3, bone);
}
export function ironMaw(t: Table, impact: (time: number) => number) {
  printBlock(t, "snout", [-362, 350, 1200, 696], head);
  printBlock(t, "pupil", [216, 458, 112, 118], pupil, (f, time) => {
    f.x += Math.sin(time * 0.00066) * 9;
    f.y -= Math.sin(time * 0.00066) * 2;
  });
  printBlock(t, "jaw", [150, 448, 775, 540], jaw, (f, time) => {
    hinge(f, 367, 653, Math.sin(time * 0.00061) * 0.036 - impact(time) * 0.15);
  });
}
