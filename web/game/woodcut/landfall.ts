import { blood, bone, type Pen } from "./block.ts";
import { sailor } from "./sea.ts";

function light({ path, line, dot, hatch }: Pen) {
  const tower = "M1046 144L1096 144 1146 319H1001Z";
  path(tower);
  hatch(tower, () => {
    path("M1047 163L1066 177 1053 296 1010 322Z", bone);
    path("M995 252L1148 196 1151 224 984 279Z", blood);
    for (let i = 0; i < 20; i++) line(`M1014 ${164 + i * 7}l57 -10`, 2);
    for (let i = 0; i < 5; i++) path(`M1084 ${169 + i * 25}h7v13h-7Z`, bone);
  });
  line(
    "M1072 34V104 M1026 137H1118 M1026 148H1118 M1045 102V146 M1099 102V146",
    5,
  );
  path("M1028 101L1071 64 1115 101Z M1026 146H1118L1092 169H1054Z");
  dot(1072, 68, 6);
  dot(1072, 120, 14, bone);
  path("M686 162L1075 114 1075 129 687 246Z", bone);
  path("M698 203L1071 119 846 174Z", blood);
  path("M891 303L995 235 981 269 1022 236 1146 286 1230 315Z");
  for (let i = 0; i < 14; i++) line(`M${913 + i * 7} 311l61 -45`, 3, bone);
}

function cutter(p: Pen, crew: boolean) {
  const { path, line, dot, roll } = p;
  path("M693 196L823 213 914 202 1035 227 1317 190 1301 263 1257 320 780 320Z");
  path("M782 304L1295 246 1284 272 804 317Z", blood);
  for (let i = 0; i < 15; i++) dot(769 + 34 * i, 237 - 0.8 * i, 6, bone);
  for (let i = 0; i < 60; i++)
    path(
      `M${746 + roll(427)} ${250 + roll(43)}l${37 + roll(65)} -10 -32 7Z`,
      bone,
    );
  path("M809 227L804 151 891 127 907 102 1042 107 1042 189 1153 198 1160 221Z");
  for (let i = 0; i < 7; i++)
    path(`M${825 + i * 28} ${165 - i * 3}l15 -2 1 24 -15 2Z`, bone);
  path("M887 148L903 105 1042 105 1038 125Z", bone);
  line("M780 220L771 42 M786 113L1035 165M776 67L1091 205M1172 211L1158 80", 5);
  line("M708 192L772 52 847 165M794 95L1160 81 1289 189M1103 178L1164 121", 2);
  path("M773 54L701 63 726 71 688 94 775 78Z", blood);
  path("M1056 193L1067 66 1111 65 1108 193Z");
  path("M1068 82L1111 82 1108 103 1066 101Z", bone);
  for (let i = 0; i < 4; i++) line(`M${916 + i * 31} 114l2 15`, 5);
  if (crew) {
    sailor(p, 1172, 208, 0.72, true, true);
    sailor(p, 1213, 206, 0.64);
    sailor(p, 1252, 202, 0.76, true);
  }
  path("M698 212L876 220 732 222Z", bone);
}

// A coil passes below the departing ship. Its reflected red light is the
// only hint of what follows the crew beyond the harbour.
function coil({ g, path, line, dot, roll, hatch }: Pen) {
  const shape =
    "M-231 431C18 328 348 705 487 597C678 451 274 442 440 389C513 372 676 408 653 612C609 948 16 647 -221 858Z";
  path(shape);
  hatch(shape, () => {
    for (let i = 0; i < 46; i++) {
      path(
        `M-163 ${420 + i * 10}Q180 ${432 + i * 4} 493 ${603 + i * 6}Q233 ${497 + i * 3} -166 ${432 + i * 11}Z`,
        bone,
      );
      path(
        `M${409 + i * 4} 777Q${712 + i * 3} 526 453 ${389 + i * 2}Q${704 + i * 3} 519 ${408 + i * 4} 766Z`,
        bone,
      );
    }
    for (let i = 0; i < 300; i++)
      dot(roll(674), 403 + roll(396), roll(4) + 0.6, bone);
  });
  line(
    "M-185 428C53 328 330 707 497 601C678 451 274 442 440 389C513 372 676 408 653 612",
    9,
    bone,
  );
  for (let i = 0; i < 12; i++) {
    const u = i / 12;
    g.save();
    g.translate(
      -105 + u * 551,
      439 + Math.sin((u - 0.35) * 2.8) * 101 + u * 148,
    );
    g.rotate(0.36 * Math.sin(u * 3));
    g.scale(1, 0.75);
    dot(0, 0, 42 - i * 1.6);
    dot(0, 0, 37 - i * 1.6, bone);
    dot(0, 0, 28 - i * 1.6, blood);
    dot(0, 3, 19 - i * 1.3);
    dot(12, -5, 4, bone);
    g.restore();
  }
  path("M698 464L570 774 657 626 509 792 610 745Z", blood);
}
export function harbour(p: Pen) {
  light(p);
  p.g.save();
  p.g.translate(359, 176);
  p.g.scale(0.45, 0.45);
  cutter(p, false);
  p.g.restore();
  coil(p);
}

export function rescue(p: Pen, narrow: boolean) {
  cutter(p, true);
  const { line, path, dot, roll } = p;
  line("M841 297Q506 798 232 530", 7, blood);
  if (narrow) path("M127 493L377 574 302 557 152 571Z", bone);
  dot(236, 533, 104);
  dot(236, 533, 91, bone);
  dot(236, 533, 81, blood);
  dot(236, 533, 52);
  for (let i = 0; i < 4; i++) {
    line(
      `M${236 + Math.cos((i * Math.PI) / 2) * 50} ${533 + Math.sin((i * Math.PI) / 2) * 50} l${Math.cos((i * Math.PI) / 2) * 37} ${Math.sin((i * Math.PI) / 2) * 37}`,
      40,
      bone,
    );
  }
  for (let i = 0; i < 47; i++)
    path(
      `M${92 + roll(429)} ${621 + roll(117)}l${20 + roll(120)} -7 -12 3Z`,
      bone,
    );
}

export function broken({ path, line, dot, roll }: Pen, ice: boolean) {
  path(
    "M723 235L864 251 948 294 909 287 936 312 828 333Z M1045 309L1194 254 1187 283 1377 212 1293 306Z",
  );
  path(
    "M814 309L915 111 921 115 831 299Z M1190 311L1118 185 1150 216 1141 191 1195 274Z",
  );
  line("M732 238L915 123Q892 276 1048 321M1067 295L1144 204 1346 267", 3);
  path("M912 118Q861 108 817 157L853 139 868 151 907 137Z", blood);
  const rope = "M809 302C651 605 337 319 319 567C315 675 414 642 376 560";
  line(rope, 16);
  line(rope, 9, bone);
  path(
    "M330 501Q98 459 23 583L132 530 228 557 310 542Z M392 554L286 541 300 501 376 519Z",
    blood,
  );
  for (let i = 0; i < 46; i++) {
    const x = 70 + roll(603);
    path(`M${x} ${415 + roll(342)}l${30 + roll(72)} -${roll(33)} -35 5Z`, bone);
    if (ice) dot(x, 400 + roll(405), 2 + roll(4), bone);
  }
}

export function fatalCold(p: Pen) {
  const { path, line, roll } = p;
  path("M65 633Q175 424 264 525L298 511 264 561 190 497Z", bone);
  path("M254 533L334 673 374 654 315 521Z", blood);
  for (let i = 0; i < 71; i++) {
    const x = roll(577),
      y = 350 + roll(420);
    line(`M${x} ${y}l23 -16 -12 13 41 -10`, 3, bone);
  }
}
