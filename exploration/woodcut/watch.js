import {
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
} from "./print.js";
const root = document.querySelector("main");
const stage = document.getElementById("decision");
const print = document.getElementById("print");
print.innerHTML = printScene();

// A paper grain pass. The cuts in the artwork remain fixed across decisions.
function grain() {
  const film = document.querySelector("canvas");
  film.width = 1440;
  film.height = 810;
  const g = film.getContext("2d");
  const plate = g.createImageData(1440, 810);
  for (let i = 0; i < plate.data.length; i += 4) {
    const value = roll(38);
    plate.data[i] = plate.data[i + 1] = plate.data[i + 2] = value;
    plate.data[i + 3] = roll(10) ? roll(39) : roll(157);
  }
  g.putImageData(plate, 0, 0);
}
grain();
const words = (s, x, y, sz, colour = coal, face = "Mark", align = "start") =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="' +
  sz +
  '" text-anchor="' +
  align +
  '" fill="' +
  colour +
  '" font-family="' +
  face +
  ', sans-serif">' +
  s +
  "</text>";
const shift = (x, y, s, angle = 0) =>
  '<g transform="translate(' +
  x +
  " " +
  y +
  ") rotate(" +
  angle +
  ')">' +
  s +
  "</g>";
const plate = (w, h) =>
  "M2 5L" +
  w * 0.46 +
  " 1 " +
  (w - 14) +
  " 2 " +
  w +
  " 9 " +
  (w - 3) +
  " " +
  (h - 5) +
  " " +
  w * 0.65 +
  " " +
  (h - 1) +
  " 2 " +
  (h - 2) +
  " 3 " +
  h * 0.64 +
  " 0 7Z";
const control = (id, label, x, y, w, h, body, style = "", active = true) =>
  shift(
    x,
    y,
    "<g " +
      (active
        ? 'role="button" tabindex="0" aria-label="' +
          label +
          '" data-order="' +
          id +
          '"'
        : "") +
      '><rect width="' +
      w +
      '" height="' +
      h +
      '" fill="transparent"/><g class="piece ' +
      style +
      '">' +
      body +
      "</g></g>",
  );
function order(id, label, x = 54, w = 362, primary = true) {
  return control(
    id,
    label,
    x,
    196,
    w,
    96,
    '<path class="rim order" fill="' +
      (primary ? blood : bone) +
      '" d="' +
      plate(w, 89) +
      '"/>' +
      (primary ? "" : line("M14 68H" + (w - 14), 3, coal)) +
      words(label, w / 2, 57, 37, primary ? bone : coal, "Mark", "middle"),
  );
}
function brand(title, subtitle, caption, orders = "", size = 74) {
  return (
    words(caption, 56, 52, 30, blood) +
    words(title, 51, 127, size, coal, "Ledger") +
    words(subtitle, 55, 176, 35) +
    orders
  );
}
const pair = (id, ct, alt, action) =>
  order(id, ct, 54, 383) + order(alt, action, 466, 180, false);
function strip(id, label, sub, y, chosen = false, enabled = true) {
  const w = 488;
  const mark = chosen ? path("M0 0H25L21 99H2Z", blood) : "";
  return control(
    id,
    label + ". " + sub,
    901,
    y,
    w,
    109,
    '<path class="rim" fill="' +
      bone +
      '" d="' +
      plate(w, 109) +
      '"/>' +
      mark +
      words(label, 34, 47, 39, coal, "Ledger") +
      words(sub, 35, 88, 32, chosen || id === "risk" ? blood : coal) +
      (enabled
        ? path(
            chosen
              ? "M416 53L424 45 434 57 459 29 468 36 434 75Z"
              : "M435 36L466 54 435 72 445 54Z",
            blood,
          )
        : ""),
    "",
    enabled,
  );
}
function crew() {
  return (
    strip(
      "mara",
      "Mara · You",
      "4 cold · 4 rations · Raft",
      381,
      false,
      false,
    ) +
    strip(
      "ivo",
      "Ivo · Swimmer",
      "3 cold · Swim +3 · Needs 2 warmth",
      506,
      step === "ivo",
    ) +
    strip("nell", "Nell", "2 cold · Raft", 631, false, false)
  );
}
function engraving(tool) {
  if (tool === "net") {
    const shape = "M9 10Q91 123 171 10Q149 122 90 132Q23 115 9 10Z";
    return (
      path(shape) +
      hatch(
        shape,
        "net",
        repeat(19, (i) =>
          line("M" + (i * 15 - 100) + " 0l100 144m-100 -144l-100 144", 3, bone),
        ),
      ) +
      line("M7 14Q87 136 170 12M9 11Q12 120 93 132Q149 125 170 13", 5) +
      repeat(8, (i) =>
        dot(12 + i * 22, 17 + Math.sin((i * Math.PI) / 7) * 57, 6, blood),
      ) +
      path("M53 54L39 26 61 39Q118 8 139 44Q94 68 64 48L42 61Z") +
      dot(123, 38, 5, bone)
    );
  }
  return (
    repeat(
      6,
      (i) =>
        '<ellipse cx="' +
        (56 + i * 3) +
        '" cy="' +
        (55 + i * 3) +
        '" rx="43" ry="48" stroke="' +
        coal +
        '" stroke-width="4" fill="none"/>',
    ) +
    line("M42 14Q73 0 98 18Q174 -8 146 41M92 75Q67 144 114 108", 5) +
    path("M131 60L143 47 153 50 174 114 124 120Z") +
    dot(146, 49, 12) +
    dot(146, 49, 5, bone) +
    path("M141 66L143 112 131 112Z M152 65L164 108 161 108Z", bone) +
    line(
      "M36 17L76 49M36 23L65 49M47 16L78 43M86 81L107 103M81 86L104 107",
      5,
      blood,
    )
  );
}
/** @param {string} id @param {number} x @param {number} tilt */
function tag(id, x, tilt, selected = false, enabled = true) {
  const net = id === "net";
  const name = net ? "Drift net" : "Sounding line";
  const gain = net ? "Gain 1 ration" : "Ivo sheds 1 cold";
  const cost = net ? "Lose 1 hull" : "Take 1 cold";
  const top = selected ? 351 : 385;
  const paper = "M3 42L44 0H177L221 41L219 344L0 348Z";
  return (
    line("M" + (x + 110) + " 285L" + (x + 109) + " " + (top + 31), 9, coal) +
    line("M" + (x + 110) + " 285L" + (x + 109) + " " + (top + 31), 4, blood) +
    control(
      id,
      name + ". " + gain + ". " + cost,
      x,
      top,
      221,
      348,
      shift(
        0,
        0,
        '<path class="rim" d="' +
          paper +
          '" fill="' +
          bone +
          '" stroke="' +
          (selected ? blood : coal) +
          '" stroke-width="7"/>' +
          dot(111, 25, 11) +
          line("M111 24V-6", 5, blood) +
          shift(21, 46, engraving(id)) +
          line("M16 184H203", 3) +
          words(name, 110, 228, 35, coal, "Mark", "middle") +
          words(gain, 110, 274, 31, coal, "Mark", "middle") +
          words(cost, 110, 314, 31, blood, "Mark", "middle"),
        tilt,
      ),
      "",
      enabled,
    )
  );
}
function tools(selected = "") {
  return group(
    "hanging",
    tag("net", 924, 2, selected === "net") +
      tag("select", 1160, -2, selected === "select"),
  );
}
function options() {
  return (
    strip(
      "pry",
      "Pry it loose",
      "Hull 5 · Ivo 4 cold · All survive",
      381,
      step === "pry",
    ) +
    strip(
      "cut",
      "Cut a timber",
      "Hull 3 (−2) · Ivo 4 cold · All survive",
      506,
      step === "cut",
    ) +
    strip(
      "risk",
      "Haul swimmer through",
      "Ivo dies at 5 cold · Hull 5 · +1 ration",
      631,
      step === "risk",
    )
  );
}
let kept = false;
const helm = "TIDE VI   /   MARA AT THE HELM   /   5 HULL";
const hand = "VI   /   MARA · 4 COLD   /   4 RATIONS   /   5 HULL";
/** @type {Record<string, () => string>} */
const phase = {
  intro: () =>
    brand(
      "The Iron Maw",
      "Something has its teeth in the timbers.",
      helm,
      order("board", "Take the watch"),
      88,
    ),
  board: () =>
    brand(
      "Who dives?",
      "Choose Ivo for this watch. Five cold is fatal.",
      "TIDE VI   /   MARA AT THE HELM   /   5 HULL",
      order("intro", "Return", 54, 164, false),
    ) + crew(),
  ivo: () =>
    brand(
      "Ivo in the water",
      "The others must warm him twice.",
      helm,
      pair("hand", "Send Ivo", "board", "Back"),
      70,
    ) + crew(),
  hand: () =>
    brand("Rig a tool", "Ivo has 3 cold in the water. Five is fatal.", hand) +
    tools(),
  select: () =>
    brand(
      "Sounding line",
      "Ivo drops to 2 cold. Warm Mara before night.",
      "MARA REACHES 5 COLD   /   FATAL AT WATCH END",
      pair("keep", "Choose payment", "hand", "Cancel"),
    ) + tools("select"),
  net: () =>
    brand(
      "Drift net",
      "Gain 1 ration. Lose 1 hull.",
      "TOOL PREVIEW   /   TRY SOUNDING LINE",
      order("hand", "Back to hand"),
    ) + tools("net"),
  keep: () =>
    brand(
      "Keep the tool?",
      "Mara takes 1 cold. Ivo sheds 1 cold.",
      hand,
      order("select", "Back", 54, 150, false),
    ) +
    tag("select", 967, -2, false, false) +
    control(
      "draw",
      "Draw replacement, 4 rations left",
      1191,
      382,
      212,
      162,
      '<path class="rim" fill="' +
        bone +
        '" d="' +
        plate(212, 162) +
        '"/>' +
        words("Draw a", 105, 46, 34, coal, "Mark", "middle") +
        words("replacement", 105, 85, 34, coal, "Mark", "middle") +
        words("4 rations left", 105, 134, 30, blood, "Mark", "middle"),
    ) +
    control(
      "retain",
      "Keep for 1 ration, 3 left",
      1191,
      563,
      212,
      162,
      '<path class="rim" fill="' +
        bone +
        '" d="' +
        plate(212, 162) +
        '"/>' +
        words("Keep for", 105, 46, 34, coal, "Mark", "middle") +
        words("1 ration", 105, 85, 34, coal, "Mark", "middle") +
        words("3 rations left", 105, 134, 30, blood, "Mark", "middle"),
    ),
  course: () =>
    brand(
      "Find a way out",
      "Mara ends at 4 cold. Nell ends at 2.",
      "MARA   /   " +
        (kept ? "TOOL KEPT · 3 RATIONS" : "TOOL DRAWN · 4 RATIONS"),
    ) + options(),
  pry: () =>
    brand(
      "Pry it loose",
      "All survive. The hull stays at 5.",
      helm,
      pair("result", "Set course", "course", "Cancel"),
    ) + options(),
  cut: () =>
    brand(
      "Cut a timber",
      "All survive. Hull falls from 5 to 3.",
      helm,
      pair("cutResult", "Set course", "course", "Cancel"),
    ) + options(),
  risk: () =>
    brand(
      "Ivo will die",
      "The crew gains 1 ration. Hull stays at 5.",
      helm,
      pair("fatal", "Review loss", "course", "Cancel"),
    ) + options(),
  fatal: () =>
    brand(
      "Lose Ivo?",
      "Five cold will end this voyage.",
      "FINAL ORDER   /   CANNOT BE UNDONE",
      pair("course", "Change course", "lost", "Lose Ivo"),
    ) +
    strip(
      "risk",
      "Haul swimmer through",
      "Ivo dies at 5 cold · Hull 5 · +1 ration",
      505,
      false,
      false,
    ),
  result: () =>
    brand(
      "All three live",
      "Mara 4 cold · Ivo 4 · Nell 2",
      "PRY IT LOOSE   /   5 HULL   /   TIDE VII",
      order("intro", "Replay watch"),
    ),
  cutResult: () =>
    brand(
      "All three live",
      "Mara 4 cold · Ivo 4 · Nell 2",
      "CUT A TIMBER   /   3 HULL   /   TIDE VII",
      order("intro", "Replay watch"),
    ),
  lost: () =>
    brand(
      "Taken by cold",
      "Ivo reached 5 cold. The voyage is lost.",
      "HAUL SWIMMER THROUGH   /   5 HULL",
      order("intro", "Replay watch"),
    ),
};
let step = "intro";
/** @param {string | null} next */
function show(next, keyInput = false) {
  if (next === "draw" || next === "retain") {
    kept = next === "retain";
    next = "course";
  }

  step = next && Object.hasOwn(phase, next) ? next : "intro";
  const ending =
    step === "lost"
      ? "lost"
      : ["result", "cutResult"].includes(step)
        ? "alive"
        : "";
  root.dataset.ending = ending;
  root.toggleAttribute(
    "data-wet",
    !ending && !["intro", "board", "ivo"].includes(step),
  );
  stage.innerHTML = phase[step]();
  root.querySelector("p").textContent = Array.from(
    stage.querySelectorAll("text"),
    (el) => el.textContent,
  ).join(". ");
  const first = stage.querySelector('[role="button"]');
  if (keyInput && first instanceof SVGElement) first.focus();
}
/** @param {EventTarget | null} target @param {boolean} keyboard */
function choose(target, keyboard) {
  if (!(target instanceof Element)) return;
  const key = target.closest("[data-order]")?.getAttribute("data-order");
  if (!key) return;
  show(
    step === key
      ? step === "select" || step === "net"
        ? "hand"
        : step === "ivo"
          ? "board"
          : "course"
      : key,
    keyboard,
  );
}
stage.addEventListener("click", (event) => choose(event.target, false));
window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.key === "Escape") {
    const back = new Map(
      Object.entries({
        ivo: "board",
        select: "hand",
        net: "hand",
        keep: "select",
        pry: "course",
        cut: "course",
        risk: "course",
        fatal: "course",
      }),
    );
    show(back.get(step) || step, true);
  } else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    choose(event.target, true);
  }
});
show(new URLSearchParams(location.search).get("step"));
