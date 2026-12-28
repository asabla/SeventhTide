// The three inks of the print. Draw the cuts once, then animate the joints.
const coal = "#0b2227",
  bone = "#efdfbb",
  blood = "#bb3121";
let seed = 43;
function roll(n) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 4294967296) * n);
}
/** @param {number} count @param {(index:number)=>string} stroke */
const repeat = (count, stroke) =>
  Array.from({ length: count }, (_, i) => stroke(i)).join("");
const path = (d, fill = coal) => '<path d="' + d + '" fill="' + fill + '"/>';
const dot = (x, y, r, fill = coal) =>
  '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
const line = (d, width = 2, color = coal) =>
  '<path d="' +
  d +
  '" stroke="' +
  color +
  '" stroke-width="' +
  width +
  '" fill="none"/>';
const group = (name, inner) => '<g class="' + name + '">' + inner + "</g>";
function hatch(shape, id, lines) {
  return (
    '<defs><clipPath id="' +
    id +
    '">' +
    path(shape) +
    '</clipPath></defs><g clip-path="url(#' +
    id +
    ')">' +
    lines +
    "</g>"
  );
}
function sky() {
  const globe = "M925 166a146 146 0 1 0 292 0a146 146 0 1 0 -292 0";
  let out = path("M-200 -60H1640V390H-200Z", bone) + path(globe, blood);
  out += hatch(
    globe,
    "sun",
    repeat(95, () =>
      path(
        "M" +
          (900 + roll(310)) +
          " " +
          roll(320) +
          "l" +
          (roll(82) + 7) +
          " -1 -43 2Z",
        bone,
      ),
    ),
  );
  out += repeat(42, () =>
    path(
      "M" +
        (820 + roll(690)) +
        " " +
        (140 + roll(120)) +
        "l" +
        (36 + roll(150)) +
        " -4 -55 5z",
      bone,
    ),
  );
  out += repeat(60, () =>
    path(
      "M" +
        (1260 + roll(220)) +
        " " +
        (30 + roll(216)) +
        "l" +
        (20 + roll(48)) +
        " -10 -10 4Z",
    ),
  );
  out += repeat(
    21,
    () =>
      '<g transform="translate(' +
      (670 + roll(210)) +
      " " +
      (45 + roll(141)) +
      ") rotate(" +
      (roll(50) - 25) +
      ") scale(" +
      (0.35 + roll(12) * 0.08) +
      ')">' +
      path("M-18 -4Q-9 -5 0 1Q7 -9 18 -8Q8 -6 0 6Q-8 -2 -18 -4") +
      "</g>",
  );
  out += path(
    "M1293 306L1332 294 1344 276 1354 284 1382 247 1390 272 1425 212 1444 225 1570 110 1640 357H1290Z",
  );
  out += repeat(50, () =>
    path(
      "M" +
        (1340 + roll(158)) +
        " " +
        (288 + roll(28)) +
        "l" +
        (16 + roll(50)) +
        " -" +
        (10 + roll(47)) +
        " -16 21Z",
      bone,
    ),
  );
  out += repeat(44, () =>
    path(
      "M" +
        (roll(1660) - 120) +
        " " +
        (294 + roll(29)) +
        "l" +
        (25 + roll(98)) +
        " -" +
        roll(7) +
        " -34 4Z",
    ),
  );
  return out;
}
function waves() {
  const surface =
    "M-200 261Q-70 296 87 310T390 327Q534 330 636 303Q746 338 910 305T1280 324L1640 280V940H-200Z";
  return (
    path(surface) +
    hatch(
      surface,
      "current",
      repeat(32, (i) => {
        const y = 303 + i * 18;
        return repeat(16, (j) => {
          const x = j * 116 - 215 + roll(60);
          const h = roll(18) + 1;
          if (y > 515 && roll(10) < 7) return "";
          return path(
            "M" +
              x +
              " " +
              (y + roll(17)) +
              "q" +
              (46 + roll(30)) +
              " -" +
              h +
              " " +
              (45 + roll(129)) +
              " -5q-80 -" +
              Math.floor(h * 0.76) +
              " -95 8Z",
            bone,
          );
        });
      }) +
        repeat(700, () =>
          path(
            "M" +
              (roll(1780) - 170) +
              " " +
              (roll(210) + 306) +
              "l" +
              (32 + roll(60)) +
              " -4 -20 2Z",
            bone,
          ),
        ),
    )
  );
}
function sailor(x, y, scale, flip, scarf) {
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    (flip ? -scale : scale) +
    " " +
    scale +
    ')">' +
    path(
      "M-14 3L-9 -6 -11 -28 -15 -33 -14 -60 -10 -75 -15 -81 -17 -91 -12 -99 0 -101 7 -93 7 -79 3 -77 14 -68 15 -55 29 -47 42 -55 47 -52 31 -35 14 -39 15 -27 8 -24 22 -6 28 1 11 2 -1 -15 1 1Z",
    ) +
    path("M-23 -87L-12 -91 7 -94 13 -90Z") +
    path(
      "M-2 -86L5 -89 2 -81 -1 -81 -4 -83Z M-12 -66L-7 -74 -7 -53 -10 -40 -13 -50Z M5 -67L16 -47 7 -54Z M-4 -21L-9 -10 -7 -24Z",
      bone,
    ) +
    (scarf
      ? path(
          "M-11 -79L7 -75 -2 -69 -14 -72 -37 -60 -49 -66 -73 -63 -47 -74 -37 -70Z",
          blood,
        )
      : "") +
    "</g>"
  );
}
function boat() {
  const sail =
    "M1065 66Q1094 100 1187 179L1170 181 1211 212 1201 222 1216 244Q1146 205 1082 221L1083 196 1091 190 1081 186Z";
  let out =
    path("M1080 296L1042 -14 1048 -16 1099 298Z") +
    path("M1046 8Q1009 7 968 21L946 12 902 32 966 27 977 33 1047 22Z", blood);
  out += line(
    "M776 305L1047 27 1259 284M911 290L1058 86 1226 265M1236 278L717 225",
    3,
  );
  out +=
    path(sail) +
    hatch(
      sail,
      "canvas",
      repeat(30, (i) =>
        path("M" + (1053 + i * 5) + " 237q12 -76 -44 -178q57 94 46 167Z", bone),
      ),
    ) +
    path("M1045 27L1071 61 1082 219 1063 229Z");
  out += line(
    "M1048 39L919 315 M1066 177L1208 288 M1046 34L873 269 M935 299L1065 100 M909 259L905 192",
    2,
  );
  out += repeat(11, (i) =>
    line(
      "M" + (899 + i * 13) + " " + (241 - i * 18) + "l" + (44 - i * 3) + " -1",
      3,
    ),
  );
  out +=
    sailor(896, 290, 0.97, true, true) +
    sailor(1151, 278, 0.9, true, false) +
    group("aboard", sailor(980, 287, 0.78, false, false));
  out += path("M755 274L1258 264 1220 307 1138 328 1014 327 804 322Z");
  out += repeat(31, () =>
    path(
      "M" +
        (792 + roll(401)) +
        " " +
        (280 + roll(31)) +
        "l" +
        (roll(92) + 11) +
        " -4 -34 5Z",
      bone,
    ),
  );
  out += line("M777 302L1220 283M778 282L1240 268", 3, bone);
  out += path(
    "M779 266L842 326 817 317 778 281 M1178 279L1238 251 1228 269 1185 295Z",
  );
  return out;
}
function surf() {
  return (
    repeat(87, () => {
      const x = 705 + roll(605),
        y = 303 + roll(54);
      return path(
        "M" +
          x +
          " " +
          y +
          "q9 -" +
          (8 + roll(17)) +
          " 33 -" +
          roll(15) +
          "l-14 1 32 6 -47 -2 5 -6Z",
        bone,
      );
    }) +
    repeat(170, () => dot(754 + roll(525), 276 + roll(70), roll(3) + 0.4, bone))
  );
}
function fang(x, y, w, h, angle) {
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") rotate(" +
    angle +
    ") scale(" +
    w / 32 +
    " " +
    h / 95 +
    ')">' +
    path("M-15 -4Q-12 63 13 95Q3 62 16 0L10 6 6 0 1 7 -7 -5Z", bone) +
    path("M-13 1Q-9 24 -6 44L-8 9 -3 32 -4 5 0 12 -1 0Z") +
    "</g>"
  );
}
function eye() {
  return (
    '<g transform="translate(270 521) rotate(-17)">' +
    path("M-113 21Q-40 -95 36 -57L157 -37Q79 -36 66 -1Q42 95 -113 21Z", bone) +
    path("M-96 17Q-50 -61 37 -48L103 -33Q69 -21 61 21Q-8 66 -96 17Z") +
    dot(0, -5, 50, blood) +
    repeat(
      56,
      (i) =>
        '<g transform="rotate(' +
        (i * 360) / 56 +
        ' 0 -5)">' +
        path("M0 -52L" + roll(4) + " -" + (26 + roll(21)) + " 3 -51Z") +
        "</g>",
    ) +
    group(
      "iris",
      path("M-2 -55Q35 -9 -1 47Q-26 -4 -2 -55Z") +
        dot(11, -27, 9, bone) +
        dot(20, -15, 3, bone),
    ) +
    line("M-118 6Q-58 -85 70 -59M-81 45Q-22 75 38 53", 5, bone) +
    "</g>"
  );
}
function maw() {
  const snout =
    "M-145 364L-15 394Q40 363 112 377L85 357 195 383 175 363Q276 377 360 412L350 398Q441 385 532 415L504 395Q623 410 659 429L700 411Q765 383 800 437L768 439 760 458Q490 506 390 677Q334 795 180 890H-220Z";
  const mouth = "M90 795Q419 485 744 437Q443 675 830 582L712 689 583 789H90Z";
  let shape =
    path(mouth, blood) +
    hatch(
      mouth,
      "gullet",
      repeat(17, (i) =>
        path(
          "M" +
            (817 - i * 14) +
            " 429Q" +
            (-65 + i * 27) +
            " " +
            (695 + i * 6) +
            " 931 " +
            (804 - i * 14) +
            "Q" +
            (-16 + i * 26) +
            " " +
            (689 + i * 6) +
            " " +
            (817 - i * 14) +
            " 429Z",
        ),
      ),
    );
  let head =
    path(snout) +
    hatch(
      snout,
      "skull",
      repeat(60, (i) =>
        path(
          "M" +
            (-110 + i * 10) +
            " 354q" +
            (112 + roll(70)) +
            " 55 74 " +
            (59 + roll(41)) +
            "Q" +
            (62 + i * 10) +
            " 414 " +
            (-110 + i * 10) +
            " 354Z",
          bone,
        ),
      ) +
        repeat(20, (i) =>
          path(
            "M" +
              (-35 + i * 54) +
              " 948Q" +
              (450 + i * 3) +
              " 446 " +
              (900 + i * 2) +
              " " +
              (410 + i * 2) +
              "Q" +
              (427 + i * 3) +
              " 446 " +
              (-65 + i * 54) +
              " 954Z",
            bone,
          ),
        ) +
        repeat(34, (i) =>
          path(
            "M-95 " +
              (399 + i * 13) +
              "Q" +
              (36 + i * 11) +
              " " +
              (516 + i * 4) +
              " " +
              (132 + i * 6) +
              " " +
              (455 + i * 6) +
              "Q" +
              (39 + i * 11) +
              " " +
              (522 + i * 4) +
              " -95 " +
              (406 + i * 13) +
              "Z",
            bone,
          ),
        ) +
        repeat(30, (i) =>
          path(
            "M660 411Q" +
              (647 - i * 3) +
              " " +
              (445 + i) +
              " " +
              (347 + i * 9) +
              " " +
              (513 - i * 2) +
              "Q" +
              (650 - i * 3) +
              " " +
              (439 + i) +
              " 660 411Z",
            bone,
          ),
        ) +
        repeat(260, () =>
          path(
            "M" +
              roll(850) +
              " " +
              (355 + roll(267)) +
              "l" +
              (3 + roll(23)) +
              " -" +
              (1 + roll(9)) +
              " -4 3Z",
            bone,
          ),
        ),
    );
  head +=
    line(
      "M-47 416Q74 356 197 397Q298 385 359 425Q435 407 474 422M503 428Q559 403 669 443L697 425 736 414",
      5,
      bone,
    ) + eye();
  head += repeat(14, (i) => {
    const x = 399 + 26 * i,
      y = 615 - 22 * i + 0.74 * i * i;
    return fang(
      x,
      y,
      14 + roll(14),
      40 + roll(46) + (i === 13 ? 20 : 0),
      -57 + i * 2,
    );
  });
  const mandible =
    "M215 787Q361 688 411 587Q414 664 588 664Q818 678 873 554L912 588 878 664Q779 788 626 891H155Z";
  let jaw = repeat(17, (i) =>
    fang(
      438 + i * 26,
      649 + i * 8 - 0.77 * i * i,
      14 + roll(15),
      i === 16 ? 78 : 25 + roll(51),
      164 - i * 1.6,
    ),
  );
  jaw +=
    path(mandible) +
    hatch(
      mandible,
      "chin",
      repeat(45, (i) =>
        path(
          "M" +
            (185 + i * 7) +
            " 853Q" +
            (317 + i * 13) +
            " " +
            (444 + i * 9) +
            " 944 " +
            (765 - i * 5) +
            "Q" +
            (301 + i * 13) +
            " " +
            (451 + i * 9) +
            " " +
            (194 + i * 7) +
            " 853Z",
          bone,
        ),
      ) +
        repeat(27, (i) =>
          path(
            "M" + (530 + i * 13) + " 669l" + (roll(37) + 17) + " 111 -12 -34Z",
            bone,
          ),
        ),
    );
  jaw +=
    line("M414 637Q482 733 762 671L829 640", 5, bone) +
    line("M424 663Q486 732 681 705", 3, bone);
  return group("beast", shape + group("head", head) + group("jaw", jaw));
}
function diver() {
  return group(
    "swimmer",
    path(
      "M811 359L835 369 853 370 869 418 907 438 874 469 806 425 785 400 811 388Z",
    ) +
      line("M856 251Q792 259 815 335L830 418", 9, coal) +
      line("M856 251Q792 259 815 335L830 418", 6, blood) +
      path(
        "M827 398L810 376 812 368 818 371 823 386 844 398 854 414 897 436 892 441 866 437 880 456 870 459 838 428 827 419 798 412 798 405 823 407Z",
        bone,
      ) +
      dot(841, 389, 11, bone) +
      path(
        "M827 383L853 386 847 376 831 377Z M828 403L853 397 860 417 844 423Z",
        blood,
      ) +
      line("M828 403L843 393 848 409 856 406", 3),
  );
}
function printScene() {
  seed = 43;
  return (
    '<svg viewBox="0 0 1440 810" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    sky() +
    waves() +
    group("vessel", boat()) +
    group("foam", surf()) +
    maw() +
    diver() +
    "</svg>"
  );
}

export {
  printScene,
  roll,
  path,
  group,
  line,
  dot,
  hatch,
  repeat,
  blood,
  bone,
  coal,
};
