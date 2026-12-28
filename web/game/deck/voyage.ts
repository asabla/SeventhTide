import { Controller } from "./controller.ts";
import { harbour, boarding } from "./portraits.ts";
import { chart, salvage } from "./outfit.ts";
import { plays } from "./play.ts";
import { crossing, ending } from "./crossing.ts";
import { book } from "./book.ts";
import { audioSettings, toggleAudio } from "../../sound.ts";
import { gold, danger, picture, text } from "./ink.ts";
import { recover } from "./recover.ts";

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
  } else if (v.mode === "cards") plays(c);
  else if (v.mode === "board") boarding(c);
  else if (v.mode === "event") crossing(c);
  else if (v.mode === "chart") chart(c);
  else if (v.mode === "salvage") salvage(c);
  else if (v.mode === "recover") recover(c);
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
