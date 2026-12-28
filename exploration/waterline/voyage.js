// Fixed encounter storyboard. Do not copy these fixtures into the game.
const root = document.querySelector("main");
const body = document.body;
const toggle = document.querySelector("#still");
if (!root || !toggle) throw new Error("Missing stage");
const main = root,
  still = toggle;
/** @type {Array<[string, number, string, number]>} */
const crew = [
  ["Mara", 4, "You", 4],
  ["Ivo", 3, "Shipwright", 0],
  ["Nell", 2, "Lookout", 0],
];
/** @type {Array<[string, string, string]>} */
const courses = [
  ["Pry it loose", "Hull 5 · Ivo 4 cold", "All three survive"],
  ["Cut a timber", "Hull 5 → 3 · Ivo 4 cold", "All three survive"],
  [
    "Haul the swimmer through",
    "Hull 5 · Ivo gains 1 ration",
    "Ivo dies at 5 cold",
  ],
];
const tally =
  '<svg aria-hidden="true" class="tally" viewBox="0 0 68 32"><path d="M7 4L6 27M18 5L17 29M29 3L28 26M40 3L39 26M3 27L45 4M58 6L57 28"/></svg>';
const start = location.hash.slice(1);
let view = [
  "intro",
  "board",
  "hand",
  "line",
  "net",
  "keep",
  "courses",
  "fatal",
  "result",
  "loss",
].includes(start)
  ? start
  : "intro";
let selected =
  start === "fatal" || start === "loss" ? 2 : start === "result" ? 0 : -1;
let swimmer = -1;
let kept = false;
let keyboard = false;
/** @type {string|undefined} */
let last;
/**
 * @param {string} title
 * @param {string} description
 */
function lead(title, description, kicker = "Tide VI") {
  return (
    '<div class="lead"><div class="kicker">' +
    tally +
    kicker +
    '</div><h1 tabindex="-1">' +
    title +
    "</h1>" +
    description +
    "</div>"
  );
}
/**
 * @param {string} id
 * @param {string} action
 */
function order(id, action, red = false) {
  return (
    '<button data-do="' +
    id +
    '" class="order' +
    (red ? " red" : "") +
    '">' +
    action +
    "</button>"
  );
}
/**
 * @param {string} id
 */
function back(id, label = "Cancel") {
  return '<button class="back" data-do="' + id + '">' + label + "</button>";
}
function heading() {
  return lead(
    "The Iron Maw",
    "<p>It has the raft by the keel.<br>Someone must go under.</p>" +
      order("board", "Take the helm"),
    "Sixth tide",
  );
}
function boarding() {
  const rows = crew.map(
    ([name, cold, trade, stock], i) =>
      '<button data-do="seat' +
      i +
      '" class="sailor ' +
      (i === swimmer ? "active" : "") +
      '" aria-pressed="' +
      (i === swimmer) +
      '"><span class="mark">›</span><img src="../../web/assets/' +
      name.toLowerCase() +
      '-badge.webp" alt=""><span><b>' +
      name +
      "</b><small>" +
      trade +
      " · " +
      cold +
      " cold · " +
      stock +
      " rations</small></span></button>",
  );
  const notice =
    swimmer === 1
      ? "<h2>Ivo needs 2 warmth.</h2><p>Unprotected, he goes from 3 to 6 cold.</p>" +
        order("hand", "Send Ivo under") +
        back("clear")
      : swimmer < 0
        ? ""
        : "<h2>" +
          crew[swimmer][0] +
          " needs " +
          (crew[swimmer][1] - 1) +
          " warmth.</h2><p>This study follows Ivo in the water.</p>" +
          back("clear", "Choose again");
  return (
    lead(
      "Who takes the line?",
      "<p>The swimmer takes 3 cold.<br>At 5 cold after the watch, they die.</p>",
      "Tide VI · At the helm",
    ) +
    '<div class="crew">' +
    rows.join("") +
    '</div><div class="wake">' +
    notice +
    "</div>"
  );
}
/**
 * @param {number} cold
 */
function marker(cold) {
  return (
    '<div class="swimmer"><b>Ivo</b><span>' +
    cold +
    " cold · in the water</span></div>"
  );
}
/**
 * @param {string} id
 * @param {string} name
 * @param {string} effect
 * @param {string} cost
 * @param {string} image
 */
function card(id, name, effect, cost, image) {
  const active = view === id || view === "keep";
  return (
    '<button class="card ' +
    id +
    (active ? " active" : "") +
    '" aria-pressed="' +
    active +
    '" data-do="' +
    (view === "keep" ? "line" : active ? "hand" : id) +
    '"><span class="print"><strong>' +
    name +
    '</strong><img alt="" src="../../web/assets/' +
    image +
    '"><span class="effect">' +
    effect +
    "</span><em>" +
    cost +
    "</em></span></button>"
  );
}
function held() {
  const keep = view === "keep";
  const title = keep
    ? "Keep the line?"
    : view === "line"
      ? "Sounding line"
      : view === "net"
        ? "Drift net"
        : "The Iron Maw";
  const task = keep
    ? "Ivo sheds 1 cold. You take 1."
    : view === "line"
      ? "Pull Ivo closer. He sheds 1 cold."
      : view === "net"
        ? "Gain 1 ration. Lose 1 hull."
        : "Choose a tool to help Ivo.";
  const controls = keep
    ? '<div class="price">' +
      order("replace", "Draw replacement") +
      '<span>4 rations left</span></div><div class="price">' +
      order("retain", "Keep for 1 ration") +
      "<span>3 rations left</span></div>" +
      back("line", "Go back")
    : view === "line"
      ? "<h2>You take 1 cold.</h2><p>5 cold is fatal if it lasts through the watch.</p>" +
        order("keep", "Choose how to play") +
        back("hand")
      : view === "net"
        ? "<h2>Ivo is still exposed.</h2><p>Try the line to reach him in this study.</p>" +
          order("line", "Lift Sounding line") +
          back("hand")
        : '<h2 class="danger">No safe course yet.</h2><p>Ivo takes 3 cold at watch’s end.<br>At 5 cold, he dies.</p>';
  return (
    lead(
      title,
      "<p>" +
        task +
        '</p><p class="footnote">You · 4 cold &nbsp; / &nbsp; 4 rations &nbsp; / &nbsp; Hull 5</p>',
      "Tide VI · Mara",
    ) +
    marker(3) +
    '<div id="hand" class="' +
    (last === "board" || !last ? "deal" : "") +
    '">' +
    (!keep
      ? card(
          "net",
          "Drift net",
          "Gain 1 ration.",
          "Lose 1 hull",
          "net-raft.webp",
        )
      : "") +
    card(
      "line",
      "Sounding line",
      "Ivo sheds 1 cold.",
      "Take 1 cold",
      "line-raft.jpg",
    ) +
    '</div><div class="wake">' +
    controls +
    "</div>"
  );
}
function comparison() {
  const fatal = view === "fatal";
  const options = courses.map(
    ([title, cost, outcome], i) =>
      '<button class="course ' +
      (i === selected ? "active" : "") +
      '" data-do="route' +
      i +
      '" aria-pressed="' +
      (selected === i) +
      '"><strong>' +
      title +
      "</strong><span>" +
      cost +
      '</span><b class="' +
      (i === 2 ? "danger" : "") +
      '">' +
      outcome +
      "</b></button>",
  );
  const prompt =
    selected < 0
      ? "Select a course to preview it."
      : fatal
        ? back("reconsider", "Reconsider") + order("loss", "Let Ivo die", true)
        : back("compare", "Cancel") +
          order(
            selected === 2 ? "fatal" : "result",
            selected === 2 ? "Review fatal order" : "Set course",
            selected === 2,
          );
  return (
    lead(
      fatal ? "Ivo will die." : "Choose a course",
      fatal
        ? "<p>Hauling him through ends the voyage.</p>"
        : '<p>Both lines hold. Order the crew.</p><p class="footnote">Sounding line ' +
            (kept ? "kept · 3" : "played · 4") +
            " rations left</p>",
      "Tide VI · You hold the helm",
    ) +
    marker(1) +
    '<div class="choices">' +
    options.join("") +
    '</div><div class="course-action"><span>Every course &nbsp; / &nbsp; Mara 4 cold · Nell 2 cold</span><div>' +
    prompt +
    "</div></div>"
  );
}
function end() {
  const lost = view === "loss";
  return lead(
    lost ? "Ivo is gone." : "The grip breaks.",
    "<p>" +
      (lost
        ? "The line comes back empty."
        : "All three survive the sixth tide.") +
      '</p><p class="resultline">Hull ' +
      (selected === 1 ? 3 : 5) +
      " · You hold " +
      (kept ? 3 : 4) +
      " rations<br>Mara 4 cold · Ivo " +
      (lost ? 5 : 4) +
      " cold · Nell 2 cold</p>" +
      order("intro", "Replay the watch"),
    lost ? "Voyage lost" : "Tide VII",
  );
}
/**
 * @param {string} [focus]
 */
function render(focus) {
  body.dataset.view = view;
  body.dataset.previous = last ?? "";
  main.innerHTML =
    view === "intro"
      ? heading()
      : view === "board"
        ? boarding()
        : view === "courses" || view === "fatal"
          ? comparison()
          : view === "result" || view === "loss"
            ? end()
            : held();
  if (keyboard) {
    const target =
      main.querySelector('button[data-do="' + focus + '"]') ||
      main.querySelector("h1");
    if (target instanceof HTMLElement) target.focus({ preventScroll: true });
  }
}
/**
 * @param {string} id
 */
function move(id) {
  last = view;
  let focus;
  if (id.startsWith("seat") || id === "clear") {
    swimmer =
      id === "clear" || swimmer === Number(id.at(-1)) ? -1 : Number(id.at(-1));
    focus = id === "clear" ? "seat1" : id;
  } else if (
    id.startsWith("route") ||
    id === "compare" ||
    id === "reconsider"
  ) {
    const prev = selected;
    const index = Number(id.at(-1));
    selected =
      id === "reconsider"
        ? 2
        : id === "compare" || selected === index
          ? -1
          : index;
    view = "courses";
    focus = "route" + (selected >= 0 ? selected : prev);
  } else if (id === "replace" || id === "retain") {
    kept = id === "retain";
    view = "courses";
    selected = -1;
  } else {
    view = id;
    if (id === "intro") swimmer = selected = -1;
    if (id === "fatal") focus = "reconsider";
    if (id === "hand" && ["line", "net"].includes(last)) focus = last;
    if (id === "line" || id === "net") focus = "hand";
  }
  render(focus);
}
main.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const action = event.target.closest("[data-do]")?.getAttribute("data-do");
  if (action) move(action);
});
document.addEventListener("pointerdown", () => (keyboard = false));
document.addEventListener("keydown", (event) => {
  keyboard = true;
  if (event.key !== "Escape") return;
  /** @type {Record<string, string|null>} */
  const exits = {
    board: swimmer < 0 ? "intro" : "clear",
    line: "hand",
    net: "hand",
    keep: "line",
    fatal: "reconsider",
    courses: selected < 0 ? null : "compare",
  };
  const exit = exits[view];
  if (exit) move(exit);
});
render();

// Rain is behind the hand and independent of the reading path.
const surface = document.querySelector("canvas");
const brush = surface?.getContext("2d");
if (!surface || !brush) throw new Error("Missing surface");
const canvas = surface,
  ctx = brush;
let frame = 0;
let w = 0,
  h = 0;
function resize() {
  w = canvas.width = window.innerWidth;
  h = canvas.height = window.innerHeight;
}
resize();
window.addEventListener("resize", resize);
/** @type {Array<[number,number,number]>} */
const drops = Array.from({ length: 142 }, () => [
  Math.random(),
  Math.random(),
  0.33 + Math.random() * 0.75,
]);
/**
 * @param {number} t
 */
function rain(t) {
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = "#b5ecf1";
  for (const [x, y, z] of drops) {
    const speed = t * 0.00078 * z;
    const top = ((y + speed) % 1) * h;
    const left = ((((x - speed * 0.22) % 1) + 1) % 1) * w;
    const len = h * z * 0.024;
    ctx.globalAlpha = z * 0.2;
    ctx.lineWidth = z * 1.35;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left - len * 0.41, top + len);
    ctx.stroke();
  }
  frame = requestAnimationFrame(rain);
}
/**
 * @param {boolean} paused
 */
function setStill(paused) {
  body.dataset.still = String(paused);
  still.textContent = paused ? "Motion off" : "Motion on";
  still.setAttribute("aria-label", "Pause motion");
  still.setAttribute("aria-pressed", String(paused));
  cancelAnimationFrame(frame);
  ctx.clearRect(0, 0, w, h);
  if (!paused) frame = requestAnimationFrame(rain);
}
const preference = matchMedia("(prefers-reduced-motion: reduce)");
setStill(preference.matches);
preference.addEventListener("change", () => setStill(preference.matches));
still.addEventListener("click", () => setStill(body.dataset.still !== "true"));
