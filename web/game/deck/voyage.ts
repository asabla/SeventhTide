import { Controller } from "./controller.ts";
import { harbour, boarding } from "./portraits.ts";
import { outfit } from "./outfit.ts";
import { plays } from "./play.ts";
import { crossing, ending } from "./crossing.ts";
import { book } from "./book.ts";
import { audioSettings, toggleAudio } from "../../sound.ts";
import { wrap, gold, danger, picture, text, ivory, teal } from "./ink.ts";
import { rigs, tideName } from "@seventh-tide/rules";
import { watchSeals } from "../survival-view.ts";

function instruments(c: Controller) {
  const { t, v } = c;
  t.add({
    id: "dial",
    x: 122,
    y: 84,
    w: 244,
    h: 149,
    paint: (g) => {
      const label = v.practice
        ? "Drill " + v.practice.step + " / " + v.practice.steps
        : tideName(v.tide);
      text(g, label, 114, 31, 220, 26, gold);
      watchSeals(v).forEach((seal, i) => {
        g.fillStyle = seal.current ? gold : seal.done ? teal : "#435051";
        g.beginPath();
        g.arc(22 + 26 * i, 61, seal.current ? 9 : 6, 0, 7);
        g.fill();
      });
      picture(g, "marker-hull.webp", 7, 83, 37, 37);
      text(
        g,
        "Hull " + v.hull + "/5",
        82,
        102,
        76,
        23,
        v.hull <= 1 ? danger : ivory,
        "small",
      );
      picture(g, "marker-brace.webp", 125, 83, 37, 37);
      text(g, "Brace " + v.brace, 199, 102, 74, 23, ivory, "small");
      if (v.rig) text(g, rigs[v.rig].name, 122, 134, 212, 20, teal, "small");
    },
  });
  if (v.mode === "board" || v.mode === "cards" || v.mode === "event") {
    t.button("notes", "Watch notes", 1320, 139, 208, () => c.open("notes"));
    if (
      v.online &&
      (v.mode === "board" || (v.mode === "cards" && !v.acted.includes(v.me)))
    )
      t.button("signals", "Signals", 1334, 319, 173, () => c.open("signals"));
    if (v.sighting || v.clue) {
      const label = [
        v.sighting?.name,
        v.sighting?.detail,
        v.sighting && v.tide === 8 ? "" : v.clue,
      ]
        .filter(Boolean)
        .join(" · ");
      t.label("pursuit", label, 720, 133, 877, 22, gold, true);
    }
  }
  if (v.assistSeats.length || v.helmAway)
    t.button("help", "Crew cover", 111, 354, 189, () => c.open("assist"));
  if (v.practice)
    t.button("exit", "Exit drill", 126, 304, 189, () => c.s.endPractice());
  if (v.receipt)
    t.button("last", "Last watch", 111, 460, 189, () => c.open("watch"));
}
function render(c: Controller) {
  const { t, v, s } = c;
  c.director.world(v);
  if (v.practice?.complete && v.mode !== "won" && v.mode !== "lost") {
    t.label(
      "result",
      v.practice.verdict ?? "Watch complete",
      720,
      233,
      965,
      55,
    );
    t.label(
      "lesson",
      v.practice.lesson ?? v.practice.hint,
      720,
      317,
      971,
      28,
      gold,
    );
    t.button("receipt", "Review watch", 720, 420, 345, () => c.open("watch"));
    t.button("retry", "Try again", 720, 520, 345, () => s.retryPractice());
    t.button("done", "Harbour", 720, 620, 345, () => s.endPractice(), true);
  } else if (v.mode === "setup" || v.mode === "lobby") harbour(c);
  else if (v.mode === "join") {
    t.label(
      "joining",
      v.error ? "Cannot join this crew" : "Joining the crew…",
      720,
      333,
      920,
      52,
    );
    if (v.error)
      t.button("retry", "Try again", 720, 435, 337, () => void s.refresh());
    t.button("home", "Harbour", 720, 529, 337, () => s.restart());
  } else if (v.mode === "won" || v.mode === "lost") {
    ending(c);
    if (v.receipt)
      t.button("last", "Final watch", 130, 60, 225, () => c.open("watch"));
  } else {
    const title =
      v.mode === "chart"
        ? "Plot your course"
        : v.mode === "salvage"
          ? "Salvage"
          : v.title;
    t.label("title", title, 720, 37, 766, 43);
    const forecast = v.practice?.hint ?? v.forecast;
    t.add({
      id: "subtitle",
      cache: forecast,
      x: 720,
      y: 88,
      w: 950,
      h: 57,
      paint: (g) => wrap(g, forecast, 475, 28, 931, 23, gold),
    });
    instruments(c);
    if (v.mode === "board") boarding(c);
    else if (v.mode === "cards") plays(c);
    else if (v.mode === "event") crossing(c);
    else outfit(c);
  }
  t.add({
    id: "logbook",
    cache: "book",
    x: 1319,
    y: 54,
    w: 207,
    h: 80,
    action: () => c.open("log"),
    paint: (g) => {
      picture(g, "mast-entries.webp", 1, 3, 74, 74, 37);
      text(g, "Logbook", 140, 40, 120, 26);
    },
  });
  if (v.mode === "setup" || v.mode === "lobby") {
    const on = audioSettings().enabled;
    t.add({
      id: "bell",
      x: 129,
      y: 54,
      w: 226,
      h: 80,
      cache: String(on),
      action: () => {
        toggleAudio();
        c.draw();
      },
      paint: (g) => {
        picture(
          g,
          on ? "mast-bell.webp" : "mast-bell-muted.webp",
          3,
          2,
          76,
          76,
          26,
        );
        text(g, on ? "Sound on" : "Sound off", 150, 40, 130, 25);
      },
    });
  }
  if (!c.selected && !c.panel) c.director.feedback(v);
  if (c.panel) book(c);
  if (v.busy) t.modal();
  if (v.error || v.message || v.busy)
    t.add({
      id: "notice",
      x: 720,
      y: 26,
      w: 1050,
      h: 46,
      paint: (g) => {
        const msg = v.error || v.message || "Updating the voyage…";
        g.fillStyle = "#041314f8";
        g.beginPath();
        g.roundRect(0, 0, 1050, 46, 16);
        g.fill();
        text(g, msg, 525, 23, 1000, 23, v.error ? danger : gold);
      },
    });
}
export function runVoyage(stage: ConstructorParameters<typeof Controller>[0]) {
  return new Controller(stage, render);
}
