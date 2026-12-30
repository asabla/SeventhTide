import { script } from "../waterline/ink.ts";
import { manualMode } from "../../peer/manual.ts";
import { boarding } from "../raft/crew.ts";
import { crossing } from "../raft/course.ts";
import { plays } from "../raft/hand.ts";
import { belongings, navigation } from "../raft/pieces.ts";
import { Controller } from "./controller.ts";
import { harbour } from "./portraits.ts";
import { chart } from "./chart.ts";
import { salvage } from "./outfit.ts";

import { ending } from "./crossing.ts";
import { book } from "./book.ts";
import { gold, danger, ivory, text, wrap, teal } from "./ink.ts";
import { recover } from "./recover.ts";

function render(c: Controller) {
  const { t, v, s } = c;

  const drill = v.practice?.complete && v.mode !== "won" && v.mode !== "lost";
  const afloat = !drill && ["board", "cards", "event"].includes(v.mode);
  c.director.world(v, afloat);
  if (drill || v.mode === "join") {
    const practice = drill ? v.practice : undefined;
    const title = practice
      ? (practice.verdict ?? "Watch complete")
      : s.crewEnded
        ? "Voyage ended"
        : v.error
          ? "Cannot join this crew"
          : "Joining the crew…";
    t.add({
      id: "reviewScreen",
      x: 355,
      y: 106,
      w: 610,
      h: 212,
      paint(g) {
        text(
          g,
          practice ? "PRACTICE" : "CREW INVITE",
          0,
          37,
          600,
          27,
          teal,
          "small",
          "left",
        );
        g.font = "italic 700 66px Alegreya";
        script(
          g,
          title,
          Math.min(606, g.measureText(title).width) / 2,
          90,
          606,
          66,
        );
        if (practice)
          wrap(
            g,
            practice.lesson ?? practice.hint,
            0,
            159,
            596,
            29,
            ivory,
            3,
            "left",
            "small",
          );
      },
    });
    if (practice) {
      t.button(
        "receipt",
        "Review watch",
        208,
        256,
        320,
        () => c.open("watch"),
        true,
        84,
      );
      t.button(
        "retry",
        "Try again",
        1086,
        513,
        425,
        () => s.retryPractice(),
        false,
        93,
      );
      t.button(
        "done",
        "Harbour",
        1086,
        629,
        425,
        () => s.endPractice(),
        false,
        93,
      );
    } else {
      if (v.error && !s.crewEnded)
        t.button(
          "retry",
          "Try again",
          205,
          253,
          309,
          () => {
            if (s.room?.id.startsWith("p-")) location.reload();
            else void s.refresh();
          },
          true,
          82,
        );
      t.button("home", "Harbour", 505, 253, 239, () => s.restart(), false, 82);
    }
  } else if (v.mode === "setup" || v.mode === "lobby") {
    harbour(c);
  } else if (v.mode === "won" || v.mode === "lost") {
    ending(c);
    if (v.receipt)
      t.button("last", "Final watch", 201, 257, 306, () => c.open("watch"));
  } else if (v.mode === "cards") plays(c);
  else if (v.mode === "board") boarding(c);
  else if (v.mode === "event") crossing(c);
  else if (v.mode === "chart") chart(c);
  else if (v.mode === "salvage") salvage(c);
  else if (v.mode === "recover") recover(c);
  if (afloat) belongings(c);
  navigation(c, afloat);
  if (!c.selected && !c.panel) c.director.feedback(v);
  if (c.panel) book(c);
  if (v.busy) t.modal();
  if (
    !c.panel &&
    !v.busy &&
    !s.crewEnded &&
    manualMode() &&
    (v.mode === "join" ||
      (v.mode === "lobby" && v.me === 0 && v.joinedSeats.length < v.humans))
  ) {
    const host = v.mode === "lobby";
    t.button(
      "codeFirst",
      host ? "Paste offer" : "Copy offer",
      189,
      host ? 425 : 410,
      286,
      () => void s.exchangeCode(!host),
      true,
      86,
    );
    t.button(
      "codeNext",
      host ? "Copy answer" : "Paste answer",
      511,
      host ? 425 : 410,
      286,
      () => void s.exchangeCode(host),
      false,
      86,
    );
  }
  if (v.error || v.message || v.busy)
    t.add({
      id: "notice",
      x: 720,
      y: c.panel ? 665 : 323,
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
