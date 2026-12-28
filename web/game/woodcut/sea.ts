import { blood, bone, coal, type Pen } from "./block.ts";

export function sky({ g, path, roll, hatch }: Pen) {
  const sun = "M925 166a146 146 0 1 0 292 0a146 146 0 1 0 -292 0";
  path(sun, blood);
  hatch(sun, () => {
    for (let i = 0; i < 95; i++)
      path(`M${900 + roll(310)} ${roll(320)}l${7 + roll(82)} -1 -43 2Z`, bone);
  });
  for (let i = 0; i < 42; i++)
    path(
      `M${820 + roll(690)} ${140 + roll(120)}l${36 + roll(150)} -4 -55 5z`,
      bone,
    );
  for (let i = 0; i < 60; i++)
    path(`M${1260 + roll(220)} ${115 + roll(131)}l${20 + roll(48)} -10 -10 4Z`);
  for (let i = 0; i < 21; i++) {
    g.save();
    g.translate(720 + roll(168), 45 + roll(141));
    g.rotate(((roll(50) - 25) * Math.PI) / 180);
    const s = 0.35 + roll(12) * 0.08;
    g.scale(s, s);
    path("M-18 -4Q-9 -5 0 1Q7 -9 18 -8Q8 -6 0 6Q-8 -2 -18 -4");
    g.restore();
  }
  path(
    "M1293 306L1332 294 1344 276 1354 284 1382 247 1390 272 1425 212 1444 225 1570 110 1640 237 1692 205 1800 313 1900 328V355H1290Z",
  );
  for (let i = 0; i < 76; i++)
    path(
      `M${1340 + roll(330)} ${288 + roll(28)}l${16 + roll(50)} -${10 + roll(47)} -16 21Z`,
      bone,
    );
  for (let i = 0; i < 53; i++)
    path(
      `M${roll(2000) - 300} ${304 + roll(26)}l${25 + roll(98)} -${roll(7)} -34 4Z`,
    );
}
export function waves({ path, hatch, roll }: Pen) {
  const sea =
    "M-490 320Q-250 258 87 310T390 327Q534 330 636 303Q746 338 910 305T1280 324L1640 280 1930 320V1150H-490Z";
  path(sea);
  hatch(sea, () => {
    let ripples = "";
    for (let i = 0; i < 34; i++) {
      const y = 303 + i * 18;
      for (let j = 0; j < 20; j++) {
        const x = j * 116 - 414 + roll(60),
          h = roll(18) + 1;
        if (y > 515 && roll(10) < 7) continue;
        ripples += `M${x} ${y + roll(17)}q${46 + roll(30)} -${h} ${45 + roll(129)} -5q-80 -${Math.floor(h * 0.76)} -95 8Z`;
      }
    }
    for (let i = 0; i < 750; i++)
      ripples += `M${roll(2190) - 384} ${roll(210) + 306}l${32 + roll(60)} -4 -20 2Z`;
    path(ripples, bone);
  });
}
export function sailor(
  { g, path }: Pen,
  x: number,
  y: number,
  scale: number,
  flip = false,
  scarf = false,
) {
  g.save();
  g.translate(x, y);
  g.scale(flip ? -scale : scale, scale);
  path(
    "M-14 3L-9 -6 -11 -28 -15 -33 -14 -60 -10 -75 -15 -81 -17 -91 -12 -99 0 -101 7 -93 7 -79 3 -77 14 -68 15 -55 29 -47 42 -55 47 -52 31 -35 14 -39 15 -27 8 -24 22 -6 28 1 11 2 -1 -15 1 1Z",
  );
  path("M-23 -87L-12 -91 7 -94 13 -90Z");
  path(
    "M-2 -86L5 -89 2 -81 -1 -81 -4 -83Z M-12 -66L-7 -74 -7 -53 -10 -40 -13 -50Z M5 -67L16 -47 7 -54Z M-4 -21L-9 -10 -7 -24Z",
    bone,
  );
  if (scarf)
    path(
      "M-11 -79L7 -75 -2 -69 -14 -72 -37 -60 -49 -66 -73 -63 -47 -74 -37 -70Z",
      blood,
    );
  g.restore();
}
export function boat(p: Pen, wet: boolean, damage: number) {
  const { path, line, hatch, roll } = p;
  const sail =
    "M1065 66Q1094 100 1187 179L1170 181 1211 212 1201 222 1216 244Q1146 205 1082 221L1083 196 1091 190 1081 186Z";
  path("M1080 296L1042 -14 1048 -16 1099 298Z");
  path("M1046 8Q1009 7 968 21L946 12 902 32 966 27 977 33 1047 22Z", blood);
  line(
    "M776 305L1047 27 1259 284M911 290L1058 86 1226 265M1236 278L717 225",
    3,
  );
  path(sail);
  hatch(sail, () => {
    for (let i = 0; i < 30; i++)
      path(`M${1053 + i * 5} 237q12 -76 -44 -178q57 94 46 167Z`, bone);
  });
  path("M1045 27L1071 61 1082 219 1063 229Z");
  line(
    "M1048 39L919 315 M1066 177L1208 288 M1046 34L873 269 M935 299L1065 100 M909 259L905 192",
  );
  for (let i = 0; i < 11; i++)
    line(`M${899 + i * 13} ${241 - i * 18}l${44 - i * 3} -1`, 3);
  sailor(p, 896, 290, 0.97, true, true);
  sailor(p, 1151, 278, 0.9, true);
  if (!wet) sailor(p, 980, 287, 0.78);
  path("M755 274L1258 264 1220 307 1138 328 1014 327 804 322Z");
  for (let i = 0; i < 31; i++)
    path(
      `M${792 + roll(401)} ${280 + roll(31)}l${roll(92) + 11} -4 -34 5Z`,
      bone,
    );
  line("M777 302L1220 283M778 282L1240 268", 3, bone);
  path(
    "M779 266L842 326 817 317 778 281 M1178 279L1238 251 1228 269 1185 295Z",
  );
  // One split per lost hull. Preserve the bow and the point where the
  // swimmer is attached. At two hull the pennant tears away.
  for (let i = 0; i < damage; i++) {
    const x = 948 + 59 * i;
    path(`M${x} 271l18 13 -15 12 23 25 -15 -3 -20 -24 12 -9 -12 -13Z`, bone);
    path(`M${1116 + i * 11} ${167 + i * 17}l58 -7 -53 14Z`, blood);
  }
  if (damage >= 3) {
    path("M919 8L972 1 949 22 986 28 937 41 885 32Z", bone);
    line("M1027 142L998 103 977 134", 3);
  }
  if (damage >= 4) line("M1074 115L1032 162 986 157 998 199", 7);
}
export function surf({ path, roll, dot }: Pen) {
  for (let i = 0; i < 87; i++)
    path(
      `M${705 + roll(605)} ${303 + roll(54)}q9 -${8 + roll(17)} 33 -${roll(15)}l-14 1 32 6 -47 -2 5 -6Z`,
      bone,
    );
  for (let i = 0; i < 170; i++)
    dot(754 + roll(525), 276 + roll(70), roll(3) + 0.4, bone);
}
export function diver({ path, line, dot }: Pen) {
  path(
    "M811 359L835 369 853 370 869 418 907 438 874 469 806 425 785 400 811 388Z",
  );
  line("M856 251Q792 259 815 335L830 418", 9, coal);
  line("M856 251Q792 259 815 335L830 418", 6, blood);
  path(
    "M827 398L810 376 812 368 818 371 823 386 844 398 854 414 897 436 892 441 866 437 880 456 870 459 838 428 827 419 798 412 798 405 823 407Z",
    bone,
  );
  dot(841, 389, 11, bone);
  path(
    "M827 383L853 386 847 376 831 377Z M828 403L853 397 860 417 844 423Z",
    blood,
  );
  line("M828 403L843 393 848 409 856 406", 3);
}
