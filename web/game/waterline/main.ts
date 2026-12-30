import { coldLimit, play, type Voyage } from "@seventh-tide/rules";
import { playWithBots } from "@seventh-tide/rules/crew";
import { Table } from "../deck/table.ts";
import { text, ink } from "../deck/ink.ts";
import { createStage } from "../world/stage.ts";
import {
  audioSettings,
  playCue,
  setSeaAtmosphere,
  toggleAudio,
} from "../../sound.ts";
import { ready, view, card, target } from "./paint.ts";
import { stroke, script, cream, dark, red, mint } from "./ink.ts";
import { watch, read, forecast, losses } from "./watch.ts";

const root = document.querySelector<HTMLElement>("#game");
if (!root) throw new Error("Missing game surface");
await ready();
const stage = await createStage(root);
const t = new Table(stage, sound);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let state: Voyage = watch(),
  v = read(state);
let selected = "",
  crew = false,
  leaving = false;
let lastOrder = "";

function sound() {
  toggleAudio("click");
  draw();
}
function reset() {
  state = watch();
  v = read(state);
  selected = "";
  crew = false;
  leaving = false;
  lastOrder = "";
  setSeaAtmosphere("storm");
  draw();
}
function pick(id = "") {
  playCue(id ? "lift" : "tag-return");
  selected = selected === id ? "" : id;
  draw();
}
function commit(id: string) {
  const event = v.mode === "event";
  if (event) lastOrder = v.routes.find((r) => r.id === id)?.name ?? "";
  state = event ? play(state, id) : playWithBots(state, id, 1).state;
  v = read(state);
  selected = "";
  crew = false;
  if (event) {
    const lost = v.mode === "lost";
    playCue(lost ? "cold-ending" : id === "pry" ? "maw-release" : "cut");
    setSeaAtmosphere(lost ? "lost" : "open");
  } else {
    playCue("drop");
    playCue("rope", 0.18);
    playCue("splash", 0.42);
  }
  draw();
}
function button(
  title: string,
  x: number,
  y: number,
  width: number,
  action: () => void,
  detail = "",
  tone: "light" | "dark" | "danger" = "light",
  angle = 0,
) {
  const h = detail ? 118 : 86;
  t.add({
    id: title,
    x,
    y,
    w: width,
    h,
    angle,
    action,
    paint(g) {
      stroke(
        g,
        width,
        h,
        tone === "light" ? cream : tone === "danger" ? "#962716" : dark,
      );
      const color = tone === "light" ? ink : cream;
      text(
        g,
        title,
        width / 2,
        detail ? 43 : h / 2,
        width - 46,
        detail ? 40 : 34,
        color,
      );
      if (detail)
        text(g, detail, width / 2, 84, width - 44, 29, color, "small");
    },
  });
}
function label(
  id: string,
  x: number,
  y: number,
  w: number,
  lines: string[],
  alert = false,
  angle = 0,
) {
  const h = lines.length * 41 + 26;
  t.add({
    id,
    x,
    y,
    w,
    h,
    angle,
    paint(g) {
      stroke(g, w, h, dark);
      lines.forEach((s, i) =>
        text(
          g,
          s,
          w / 2,
          34 + 41 * i,
          w - 48,
          i ? 30 : 34,
          i === 1 && alert ? red : i === 2 ? mint : cream,
          i ? "small" : "title",
        ),
      );
    },
  });
}

function status() {
  const data = forecast(v, selected);
  const [mara, ivo, nell] = v.crew;
  if (!mara || !ivo || !nell) return;
  const cold = (i: number) => {
    const n = v.crew[i]?.cold;
    return n === data.cold[i]
      ? n + " cold"
      : n + " → " + data.cold[i] + " cold";
  };
  const danger = (data.cold[0] ?? 0) >= coldLimit;
  const main = [
    "Mara · You   /   " + cold(0),
    danger
      ? "Warm up by watch end or die"
      : mara.ration + " rations   ·   Nell " + cold(2),
    danger ? "2 crew plays left to help" : "5 cold kills at watch end",
  ];
  label("mara", 208, 171, 405, main, danger, -0.04);
  label("ivo", 1258, 154, 313, ["Ivo · Water", cold(1)], false, -0.052);
  t.add({
    id: "tide",
    x: 198,
    y: 44,
    w: 364,
    h: 74,
    paint(g) {
      script(g, "VI", 44, 37, 77, 64);
      text(
        g,
        "Hull " +
          v.hull +
          (data.hull === v.hull ? "" : " → " + data.hull) +
          "   /   Brace " +
          v.brace,
        220,
        39,
        266,
        32,
        cream,
        "small",
      );
    },
  });
}
function hand() {
  status();
  const line = selected === "line-0";
  if (line) target(t);
  for (const tool of v.hand.toSorted(
    (a, b) =>
      Number(a.moves[0]?.id === selected) - Number(b.moves[0]?.id === selected),
  )) {
    const id = tool.moves[0]?.id;
    if (!id) continue;
    const net = id === "net-0",
      active = selected === id;
    const x = active ? 407 : selected ? 164 : net ? 183 : 519;
    t.add({
      id,
      x,
      y: active ? 548 : selected ? 652 : net ? 568 : 560,
      w: 306,
      h: 421,
      angle: active ? -0.16 : selected ? -0.27 : net ? -0.14 : 0.054,
      depth: true,
      playingCard: true,
      action: () => pick(id),
      drag: {
        select: () => {
          selected = id;
          playCue("lift");
          draw();
        },
        drop: (p) => {
          if (p.y > 630) pick();
        },
      },
      paint(g) {
        card(
          g,
          306,
          421,
          net ? 0 : 1,
          net ? "Drift net" : "Sounding line",
          net ? "Gain 1 ration" : "Ivo sheds 1 cold",
          net ? "−1 hull" : "+1 cold to you",
          true,
        );
      },
    });
  }
  if (selected) {
    button("Lower card", 125, 741, 224, () => pick(), "", "dark", -0.08);
    const tool = v.hand.find((a) => a.moves[0]?.id === selected);
    for (const move of tool?.moves ?? []) {
      const food = forecast(v, move.id).food;
      button(
        move.retain ? "Play & keep" : line ? "Play & draw" : "Cast the net",
        move.retain ? 1215 : line ? 884 : 928,
        move.retain ? 679 : 711,
        312,
        () => commit(move.id),
        move.retain
          ? "Pay 1 ration  /  " + food + " left"
          : food + " rations left",
        "light",
        move.retain ? 0.04 : -0.05,
      );
    }
  } else {
    t.add({
      id: "order",
      x: 951,
      y: 506,
      w: 539,
      h: 159,
      paint(g) {
        g.shadowBlur = 10;
        g.shadowColor = "#001212";
        script(g, "The Iron Maw", 269, 44, 505, 65);
        text(
          g,
          "Help Ivo survive the watch",
          269,
          106,
          480,
          34,
          cream,
          "small",
        );
      },
    });
    button(
      "Help by hand",
      1009,
      692,
      352,
      () => {
        crew = true;
        draw();
      },
      "Lash or share a ration",
      "dark",
      -0.055,
    );
  }
}
function crewOrders() {
  status();
  const moves = v.moves.filter((m) => !m.card);
  if (!selected) {
    label("question", 686, 406, 452, ["How will you help?"]);
    moves.forEach((m, i) => {
      const after = forecast(v, m.id);
      const seat = Number(m.id.split("-").at(-1));
      const lash = m.id === "lash-0";
      button(
        lash ? "Lash timbers" : m.name,
        207 + i * 341,
        553,
        326,
        () => pick(m.id),
        lash
          ? "Hull full  /  +2 cold"
          : "1 ration   /   " +
              v.crew[seat]?.cold +
              " → " +
              after.cold[seat] +
              " cold",
        "light",
        (i - 1.5) * 0.043,
      );
    });
    button(
      "Back to hand",
      688,
      729,
      295,
      () => {
        crew = false;
        draw();
      },
      "",
      "dark",
    );
  } else {
    const lash = selected === "lash-0";
    const m = moves.find((a) => a.id === selected);
    if (!m) return;
    const seat = Number(selected.split("-").at(-1));
    const after = forecast(v, selected);
    label(
      "action",
      720,
      500,
      532,
      [
        m.name,
        lash
          ? "Hull already full · Mara takes 2 cold"
          : v.crew[seat]?.name + " drops to " + after.cold[seat] + " cold",
        lash ? "Mara reaches 6 cold" : "1 ration  /  " + after.food + " left",
      ],
      lash,
    );
    button("Reconsider", 467, 702, 330, () => pick(), "", "dark");
    button(
      lash ? "Lash anyway" : "Give ration",
      963,
      702,
      325,
      () => commit(m.id),
      "",
      lash ? "danger" : "light",
    );
  }
}

function courses() {
  const route = v.routes.find((r) => r.id === selected);
  // Keep the commit control off the originating course, including on two-card deals.
  const right = route && v.routes.indexOf(route) === v.routes.length - 1;
  const order = route?.forecast;
  const who = order && losses(v, order.cold);
  label(
    "helm",
    210,
    109,
    395,
    [
      "Mara · Your order",
      route ? route.name : "Choose a course",
      v.hull + " hull   /   " + v.brace + " brace",
    ],
    false,
    -0.04,
  );
  label(
    "water",
    1230,
    161,
    371,
    ["Ivo · " + v.crew[1]?.cold + " cold", "5 cold kills at watch end"],
    false,
    -0.045,
  );
  if (!route) {
    const both = v.routes.some((r) => r.id === "pry");
    label("rigs", 722, 368, 641, [
      both ? "Both tools set" : "The grip holds · Cannot pry",
      v.plays
        .slice(1)
        .map((p) => v.crew[p.actor]?.name + " · " + p.name)
        .join("   /   "),
    ]);
  }
  v.routes.forEach((r, i) => {
    if (route && route !== r) return;
    const f = r.forecast;
    const lost = losses(v, f.cold);
    const drift = i - (v.routes.length - 1) / 2;
    const title = r.id === "dive" ? "Haul Ivo" : r.name;
    t.add({
      id: "course" + r.id,
      x: route ? (right ? 1135 : 305) : 720 + drift * 406,
      y: route ? 544 : 602 + Math.abs(drift) * 9,
      w: 351,
      h: 350,
      angle: route ? -0.1 : drift * 0.064,
      depth: true,
      playingCard: true,
      action: () => pick(r.id),
      paint(g) {
        card(
          g,
          351,
          350,
          r.id === "pry" ? 3 : r.id === "hull" ? 2 : 4,
          title,
          "Hull " +
            f.hull +
            "   /   Ivo " +
            f.cold[1] +
            " cold" +
            (f.ration ? "   /   +1 ration" : ""),
          lost ? lost + " will die" : "All three survive",
          !!lost,
        );
      },
    });
  });
  if (route && order) {
    label(
      "danger",
      right ? 478 : 962,
      500,
      629,
      [
        who ? who + " will die of cold" : "All three survive",
        "Mara " +
          order.cold[0] +
          "   ·   Ivo " +
          order.cold[1] +
          "   ·   Nell " +
          order.cold[2] +
          " cold",
        who
          ? v.routes.some((r) => !losses(v, r.forecast.cold))
            ? "Another order can save the crew"
            : "No safe course remains"
          : "Hull " +
            v.hull +
            " → " +
            order.hull +
            "   /   " +
            (route.id === "pry" ? "Maw released" : "Maw follows"),
      ],
      !!who,
    );
    button(
      "Reconsider",
      right ? 676 : 760,
      692,
      302,
      () => pick(),
      "",
      "dark",
      -0.035,
    );
    button(
      who ? "Accept loss" : "Give order",
      right ? 292 : 1148,
      690,
      346,
      () => commit(route.id),
      who ? "End this voyage" : route.name,
      who ? "danger" : "light",
      0.035,
    );
  }
}
function result() {
  const who = losses(
    v,
    v.crew.map((p) => p.cold),
  );
  t.add({
    id: "end",
    x: 315,
    y: 303,
    w: 580,
    h: 385,
    paint(g) {
      text(
        g,
        "TIDE VI   /   " + lastOrder.toUpperCase(),
        289,
        48,
        494,
        31,
        mint,
        "small",
      );
      script(
        g,
        who ? "Lost to the deep" : "All three aboard",
        290,
        135,
        548,
        74,
      );
      text(
        g,
        who ? who + " lost to cold" : "The crew reaches tide VII",
        290,
        214,
        532,
        38,
        cream,
      );
      text(
        g,
        v.crew.map((p) => p.name + " " + p.cold).join("    /    ") + " cold",
        290,
        280,
        509,
        31,
        cream,
        "small",
      );
      text(
        g,
        "Hull " + v.hull + "   /   Mara has " + v.crew[0]?.ration + " rations",
        290,
        329,
        501,
        30,
        cream,
        "small",
      );
    },
  });
  button(
    "Replay watch",
    281,
    667,
    392,
    reset,
    "Deal 43  /  Tide VI",
    "light",
    -0.05,
  );
}
function back() {
  if (leaving) leaving = false;
  else if (selected) selected = "";
  else if (crew) crew = false;
  else if (v.mode === "cards" || v.mode === "event") leaving = true;
  draw();
}
function draw() {
  t.begin();
  t.back = back;
  const finished = v.mode !== "cards" && v.mode !== "event";
  view(t, !finished ? "watch" : v.mode === "lost" ? "lost" : "safe");
  if (finished) result();
  else if (v.mode === "event") courses();
  else if (crew) crewOrders();
  else hand();
  button(
    audioSettings().enabled ? "Sound on" : "Sound off",
    finished ? 1303 : 1068,
    47,
    193,
    sound,
    "",
    "dark",
  );
  if (!finished)
    button(
      "Restart",
      1303,
      47,
      224,
      () => {
        leaving = true;
        draw();
      },
      "",
      "dark",
    );
  if (leaving) {
    t.modal();
    t.add({
      id: "wash",
      x: 720,
      y: 405,
      w: 2048,
      h: 1190,
      paint(g) {
        g.fillStyle = "#030912d9";
        g.fillRect(0, 0, 2048, 1190);
        script(g, "Restart this watch?", 1024, 483, 924, 79);
        text(
          g,
          "Your choices this watch will be lost.",
          1024,
          572,
          900,
          35,
          cream,
        );
      },
    });
    button("Stay", 507, 548, 314, back);
    button("Restart", 933, 548, 314, reset, "", "danger");
  }
  t.end();
}
setSeaAtmosphere("storm");
draw();
document.querySelector("#loading")?.remove();
stage.run((dt) => t.tick(dt, reduced.matches));
if (import.meta.hot)
  import.meta.hot.dispose(() => {
    t.dispose();
    stage.dispose();
  });
