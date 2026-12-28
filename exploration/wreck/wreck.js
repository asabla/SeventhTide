import { paintMaw, paintRaft } from "./art.js";

/** @param {string} id */
function get(id) {
  const element = document.getElementById(id);
  if (!element) throw new Error("Missing " + id);
  return element;
}
/** @param {string} id */
function surface(id) {
  const el = get(id);
  if (!(el instanceof HTMLCanvasElement)) throw new Error("Missing canvas");
  const g = el.getContext("2d");
  if (!g) throw new Error("Canvas unavailable");
  return g;
}
const stage = get("stage");
const story = get("story");
const still = get("still");
function scale() {
  stage.style.setProperty(
    "--scale",
    String(Math.min(innerWidth / 1440, innerHeight / 810)),
  );
}
scale();
addEventListener("resize", scale);
/** @param {boolean} paused */
function motion(paused) {
  stage.classList.toggle("paused", paused);
  still.setAttribute("aria-pressed", String(paused));
  still.textContent = paused ? "Resume motion" : "Pause motion";
}
const preference = matchMedia("(prefers-reduced-motion: reduce)");
motion(preference.matches);
preference.addEventListener("change", (e) => motion(e.matches));
still.addEventListener("click", () =>
  motion(!stage.classList.contains("paused")),
);
const art = "../../web/assets/";
const sea = new Image(),
  oak = new Image();
sea.src = art + "abyss-table.webp";
oak.src = art + "tarred-oak.webp";
const deck = surface("wreck");
const jaw = surface("jaw");
deck.scale(1.5, 1.5);
jaw.scale(1.5, 1.5);
/** @type {boolean | undefined} */
let snapped;
/** @param {boolean} damaged */
function planks(damaged) {
  if (!oak.naturalWidth || damaged === snapped) return;
  snapped = damaged;
  deck.clearRect(0, 0, 1440, 810);
  paintRaft(deck, oak, damaged);
}
const steps = [
  "intro",
  "board",
  "hand",
  "select",
  "net",
  "retain",
  "course",
  "end",
];
const link = new URLSearchParams(location.search).get("step") ?? "intro";
let step = steps.includes(link) ? link : "intro";
/** @type {number | null} */
let route = step === "end" ? 0 : null;
let rations = 4;
const courses = [
  [
    "Pry it loose",
    "Hull holds · Ivo reaches 4 cold · All survive",
    "M6 48L42 11L43 4L54 2L58 7L55 18L48 19L13 55ZM24 48L42 31L52 48Z",
  ],
  [
    "Cut a timber",
    "Lose 2 hull · Ivo reaches 4 cold · All survive",
    "M7 56L39 7L44 10L13 58ZM24 6L34 4L55 19L41 40L38 22Z",
  ],
  [
    "Haul the swimmer through",
    "Hull holds · Ivo reaches 5 cold · Ivo dies",
    "M5 8L12 3L30 21L48 3L55 8L35 30L55 52L48 57L30 38L12 57L5 52L25 30Z",
  ],
];
/** @param {{name:string, img:string, effect:string, price?:string,action?:string,tag?:string,style?:string}} card */
function stamp({
  name,
  img,
  effect,
  price = "",
  action = "",
  tag = "",
  style = "",
}) {
  const el = action ? "button" : "div";
  return `<${el} class="stamp ${style}" ${action ? 'data-go="' + action + '"' : ""}>
    <span class="paper">
      <img class="art" src="${art + img}" alt="">
      <span class="name">${name}</span>
      <span class="effect">${effect}</span>
      <span class="price">${price}</span>
      ${tag ? '<span class="flag">' + tag + "</span>" : ""}
    </span>
  </${el}>`;
}
const line = {
  name: "Sounding line",
  img: "line-raft.jpg",
  effect: "Swimmer sheds 1 cold.",
  price: "Take 1 cold",
};
const net = {
  name: "Drift net",
  img: "net-raft.webp",
  effect: "Gain 1 ration.",
  price: "Lose 1 hull",
};
/** @param {string} id @param {string} label */
const order = (id, label) =>
  `<button data-go="${id}" class="order">${label}</button>`;
/** @param {string} id */
const back = (id, label = "Back") =>
  `<button data-go="${id}" class="back">${label}</button>`;
/** @param {string} title @param {string} body */
const note = (title, body) =>
  `<div class="note"><h2>${title}</h2><p>${body}</p></div>`;
/** @param {number} cold @param {string} caption @param {string} detail */
function character(cold, caption, detail) {
  return `<aside class="sailor"><img src="${art}ivo-badge.webp" alt=""><h2>Ivo</h2><p class="${cold >= 5 ? "danger" : ""}">${caption}<small>${detail}</small></p></aside>`;
}
function render() {
  const cut = step === "end" && route === 1;
  const lost = step === "end" && route === 2;
  stage.classList.toggle("tethered", !["intro", "board", "end"].includes(step));
  stage.classList.toggle("tight", ["select", "retain"].includes(step));
  stage.dataset.ending = step === "end" ? (lost ? "lost" : "alive") : "";
  planks(cut);
  let title = "The Iron Maw";
  let prompt = "";
  let content = "";
  let swimmer = character(3, "3 / 5 cold", "In the water");
  switch (step) {
    case "intro":
      prompt = "One tide from land. One raft left.";
      content =
        '<p class="welcome">Something has bitten<br>through the keel.</p>' +
        order("board", "Gather the crew");
      swimmer = "";
      break;
    case "board":
      title = "Ivo takes the line";
      prompt =
        "The swimmer takes 3 cold at watch’s end. <strong>5 cold is fatal.</strong>";
      content =
        stamp({
          name: "Mara",
          img: "mara.webp",
          effect: "4 cold · Raft",
          style: "crew",
          tag: "You",
        }) +
        stamp({
          name: "Ivo",
          img: "ivo.webp",
          effect: "3 cold · Water",
          style: "crew",
          tag: "Swimmer",
        }) +
        stamp({
          name: "Nell",
          img: "nell.webp",
          effect: "2 cold · Raft",
          style: "crew",
        }) +
        order("hand", "Send Ivo over");
      swimmer = "";
      break;
    case "hand":
      prompt =
        "Rig both tools to pry it loose. <strong>Choose a card.</strong>";
      content =
        stamp({ ...net, action: "net" }) + stamp({ ...line, action: "select" });
      break;
    case "net":
      title = "Drift net";
      prompt = "Lose 1 hull for 1 ration.";
      content =
        stamp({ ...net, style: "single" }) +
        note(
          "The line is still slack",
          "This recorded watch follows Sounding line.",
        ) +
        back("hand", "Return to hand");
      break;
    case "select":
      title = "Sounding line";
      prompt = "Mara takes 1 cold. Ivo sheds 1 cold.";
      content =
        stamp({ ...line, style: "single" }) +
        note("Mara reaches 5 cold", "Cool her before the watch ends.") +
        back("hand", "Put it back") +
        order("retain", "Choose how to use it");
      swimmer = character(2, "3 → 2 cold", "After your play");
      break;
    case "retain":
      title = "Keep the tool?";
      prompt = "Mara takes 1 cold. Ivo sheds 1 cold.";
      content =
        stamp({ ...line, style: "single" }) +
        '<div class="paths" style="left:446px;top:302px;width:542px">' +
        ["Draw replacement", "Keep for 1 ration"]
          .map(
            (name, i) =>
              `<button class="path" style="padding-left:54px" data-go="${i ? "keep" : "draw"}"><b>${name}</b><span>${4 - i} rations left</span></button>`,
          )
          .join("") +
        "</div>" +
        back("select", "Return");
      swimmer = character(2, "3 → 2 cold", "After your play");
      break;
    case "course":
      title = "Choose a course";
      prompt = "Both tools hold. Mara cools to 4. Nell cools to 2.";
      content =
        '<div class="paths">' +
        courses
          .map(
            ([name, detail, icon], i) =>
              `<button class="path" data-route="${i}" aria-pressed="${route === i}"><svg viewBox="0 0 60 60" aria-hidden="true"><path fill="currentColor" d="${icon}"/></svg><b>${name}</b><span class="${i === 2 ? "danger" : ""}">${detail}</span></button>`,
          )
          .join("") +
        "</div>";
      swimmer =
        route === null
          ? character(1, "1 / 5 cold", "After all three plays")
          : character(
              route === 2 ? 5 : 4,
              route === 2 ? "1 → 5 cold" : "1 → 4 cold",
              route === 2 ? "Fatal" : "Survives",
            );
      if (route !== null)
        content +=
          order("end", route === 2 ? "Confirm Ivo’s death" : "Set course") +
          back("clear", "Cancel");
      break;
    case "end":
      title = lost ? "Lost to the cold" : "The jaws let go";
      prompt = courses[route ?? 0][0];
      swimmer = "";
      content =
        `<article class="result">${lost ? "Ivo goes still. The voyage ends." : cut ? "The raft loses two hull.<br>Three sailors still breathe." : "The line holds. Ivo crawls back<br>over the broken edge."}
        <p>Hull 5 → ${cut ? 3 : 5} &nbsp; · &nbsp; Mara 4 cold &nbsp; · &nbsp; Ivo ${lost ? 5 : 4} cold &nbsp; · &nbsp; Nell 2 cold</p>
        <p>${lost ? "5 cold is fatal." : "The seventh tide approaches."}</p></article>` +
        back("clear", "Try another") +
        order("intro", "Replay the watch");
      break;
  }
  story.innerHTML = `<header><div class="ink"><b>Tide VI</b> &nbsp; / &nbsp; ${step === "intro" ? "Seventh Tide" : "Mara · You"}</div><h1>${title}</h1><p>${prompt}</p></header>${content}${swimmer}
    <footer><span>Hull ${cut ? 3 : 5} / 5</span><div aria-hidden="true">${Array.from({ length: 5 }, (_, i) => '<i class="' + (cut && i > 2 ? "gone" : "") + '"></i>').join("")}</div><span>Brace ${step === "course" ? 1 : 0}</span><span>${rations} rations</span></footer>`;
}
story.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  if (!button) return;
  const { go, route: choice } = button.dataset;
  if (choice !== undefined) {
    route = route === Number(choice) ? null : Number(choice);
  } else if (go === "keep" || go === "draw" || go === "clear") {
    step = "course";
    route = null;
    if (go !== "clear") rations = go === "keep" ? 3 : 4;
  } else if (go && steps.includes(go)) {
    step = go;
    if (go === "intro") {
      rations = 4;
      route = null;
    }
  }
  render();
  if (!event.detail) {
    const focus = choice !== undefined ? `[data-route="${choice}"]` : "button";
    const next = story.querySelector(focus);
    if (next instanceof HTMLElement) next.focus();
  }
});
addEventListener("keydown", (event) => {
  const button = story.querySelector(".back");
  if (event.key === "Escape" && button instanceof HTMLButtonElement)
    button.click();
});
render();
void Promise.all([sea.decode(), oak.decode()]).then(() => {
  paintMaw(jaw, sea);
  planks(step === "end" && route === 1);
});
