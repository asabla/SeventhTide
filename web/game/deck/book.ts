import { courseReadings } from "../../course-reading.ts";
import { changeText, routeLines } from "../model.ts";
import { challenges } from "@seventh-tide/rules";
import { manualVersion, playingGuide } from "../../playing-guide.ts";
import { journalSections, reportTitle } from "../journal.ts";
import { watchSections } from "../debrief.ts";
import { bearingReadings } from "../bearing-reading.ts";
import { practiceScenarios } from "../practice.ts";
import {
  crewSignals,
  signalLabels,
  signalMarkers,
  intentLabel,
  intentPositions,
  canTarget,
  type CrewIntent,
} from "../../../shared/crew-signals.ts";
import {
  audioSettings,
  toggleAudio,
  setAudioLevel,
  playCue,
} from "../../sound.ts";
import { buoyClueCue } from "../audio-plan.ts";
import { tableWatch } from "../table-reading.ts";
import { across } from "./table.ts";
import { chosen, choices, orders } from "./play.ts";
import { fittings } from "./recover.ts";
import { equipment } from "./outfit.ts";
import { fatal, order } from "./crossing.ts";
import { roster, skills } from "./portraits.ts";
import { picture, text, frame, wrap, ink, ivory, gold, teal } from "./ink.ts";
import type { Controller } from "./controller.ts";

interface Page {
  title: string;
  notes: readonly string[];
}
function pages(c: Controller, items: Page[], manual = false) {
  const { t } = c;
  const leaves = manual
    ? items
    : items.flatMap((p) => {
        const chunks: Page[] = [];
        for (let i = 0; i < p.notes.length; i += 4)
          chunks.push({ title: p.title, notes: p.notes.slice(i, i + 4) });
        return chunks;
      });
  if (!leaves.length)
    leaves.push({ title: "Ship’s log", notes: ["No entries yet."] });
  const end = Math.floor((leaves.length - 1) / 2);
  c.page = Math.min(c.page, end);
  t.add({
    id: "bookPages",
    x: 720,
    y: 327,
    w: 1040,
    h: 646,
    depth: true,
    paint: (g) => {
      frame(g, 1040, 646, false, true);
      picture(g, "voyage-book.webp", 0, 0, 1040, 646, 10);
      leaves.slice(c.page * 2, c.page * 2 + 2).forEach((p, i) => {
        const x = 298 + 444 * i;
        text(g, p.title, x, 68, 385, 33, ink);
        g.fillStyle = "#54301866";
        g.fillRect(x - 151, 97, 302, 1.5);
        p.notes.forEach((s, j) =>
          wrap(g, s, x, 163 + j * 121, 380, 22, ink, 5),
        );
        text(g, "— " + (1 + i + c.page * 2) + " —", x, 588, 280, 19, ink);
      });
    },
  });
  if (c.page)
    t.button("prev", "Previous", 354, 719, 243, () => {
      c.page--;
      c.draw();
    });
  if (c.page < end)
    t.button("next", "Next", 1086, 719, 243, () => {
      c.page++;
      c.draw();
    });
  t.label(
    "pageNo",
    (manual ? manualVersion(c.v.rulesVersion) + " · " : "") +
      (c.page + 1) +
      " / " +
      (end + 1),
    720,
    671,
    240,
    20,
    gold,
    true,
  );
}
function options(c: Controller) {
  const { t, v, s } = c;
  const items: [string, () => void][] = [
    ["Voyage rules", () => c.open("rules")],
    ["Sound & motion", () => c.open("sound")],
    ["Past voyages", () => c.open("history")],
    [
      "Accessible ledger",
      () =>
        document
          .querySelector<HTMLAnchorElement>("#orientation-ledger")
          ?.click(),
    ],
  ];
  if (v.mode !== "setup") {
    items.push(["Voyage entries", () => c.open("archive")]);
    if (v.course) items.push(["Chart", () => c.open("chart")]);
    if (v.receipt) items.push(["Last watch", () => c.open("watch")]);
    if (v.hand.length && v.mode !== "lobby" && v.mode !== "join")
      items.push(["Inspect equipment", () => c.open("equipment")]);
    if (v.practice) items.push(["Leave practice", () => s.endPractice()]);
    else items.push(["Return to harbour", () => c.open("restart")]);
    for (const seat of v.invites)
      items.push([
        "Copy " + v.crew[seat]?.name + "’s invite",
        () => void s.invite(seat),
      ]);
  }
  t.add({
    id: "cover",
    x: 720,
    y: 392,
    w: 980,
    h: 588,
    cache: "cover" + v.mode,
    depth: true,
    paint: (g) => {
      picture(g, "voyage-book.webp", 0, 0, 980, 588, 12);
      text(g, "The ship’s log", 285, 68, 354, 39, ink);
      text(g, "Seventh Tide", 695, 68, 354, 39, ink);
      if (v.mode === "setup") {
        picture(g, "mast-chart.webp", 219, 277, 125, 125, 56);
        picture(g, "mast-rules.webp", 631, 277, 125, 125, 56);
        wrap(
          g,
          "Start with a practice watch to learn the ropes. The journal keeps your last 36 voyages.",
          280,
          461,
          314,
          22,
          ink,
          4,
        );
        wrap(
          g,
          "Select a card to read it. Drag it into the centre to play. Press F2 for the ledger.",
          690,
          461,
          318,
          22,
          ink,
          4,
        );
      }
    },
  });
  items.forEach(([label, action], i) =>
    t.button(
      "page" + i,
      label,
      across(i % 2, 2, 418),
      230 +
        Math.floor(i / 2) *
          Math.min(87, 405 / Math.max(1, Math.floor((items.length - 1) / 2))),
      353,
      action,
    ),
  );
}
function mixer(c: Controller) {
  const { t } = c;
  const settings = audioSettings();
  t.button(
    "sound",
    settings.enabled ? "Mute" : "Enable sound",
    720,
    175,
    346,
    () => {
      toggleAudio();
      c.draw();
    },
    true,
  );
  (["effects", "atmosphere", "music"] as const).forEach((key, i) => {
    const y = 284 + 80 * i;
    t.label(
      "bus" + key,
      ["Foley", "Sea", "Score"][i] +
        "    " +
        Math.round(settings[key] * 100) +
        "%",
      720,
      y,
      398,
      32,
    );
    for (const d of [-1, 1])
      t.button(
        "gain" + key + d,
        d < 0 ? "−" : "+",
        720 + d * 294,
        y,
        124,
        () => {
          setAudioLevel(key, Math.max(0, Math.min(1, settings[key] + d * 0.1)));
          c.draw();
        },
      );
  });
  t.button(
    "motion",
    c.quiet ? "Motion reduced" : "Reduce motion",
    720,
    552,
    379,
    () => {
      c.quiet = !c.quiet;
      try {
        localStorage.setItem("seventh-tide-still", c.quiet ? "1" : "0");
      } catch {
        /* session only */
      }
      c.draw();
    },
  );
  if (settings.enabled) {
    t.button("shelter", "Hear shelter", 412, 635, 263, () =>
      playCue("shelter"),
    );
    t.button("surge", "Hear surge", 1028, 635, 263, () =>
      playCue("storm-rise"),
    );
  }
}
export function notes(c: Controller) {
  const { v, t } = c;
  const observation = v.sighting;
  const readings = tableWatch(v, chosen(c));
  const pagesOfNotes: Page[] = [
    {
      title: v.title,
      notes: [
        v.forecast,
        v.clue,
        observation
          ? [observation.name, observation.detail, observation.counter].join(
              " · ",
            )
          : "",
        v.practice?.hint ?? "",
      ].filter(Boolean),
    },
    {
      title: "Crew plays",
      notes: v.plays.map((p) =>
        [
          v.crew[p.actor]?.name,
          p.name,
          ...p.changes.map((delta) => changeText(v, delta)),
        ].join(" · "),
      ),
    },
    {
      title: readings?.projected ? "If you play this" : "Before the course",
      notes: readings?.readings.map((a) => a.text) ?? [],
    },
    ...v.requirements.map((r) => ({
      title: r.name,
      notes: [r.state.toUpperCase(), r.detail, r.timing],
    })),
  ];
  pages(c, pagesOfNotes);
  const cue = buoyClueCue(v.clue);
  if (cue)
    t.button("hear", "Hear clue", 720, 35, 224, () =>
      audioSettings().enabled ? playCue(cue) : toggleAudio(cue),
    );
}
function signal(c: Controller) {
  const { t, v, s } = c;
  const intent = c.intent;
  t.label("flags", "Signal the crew", 720, 68, 730, 44);
  t.label("intent", intentLabel(intent, v.crew), 720, 128, 820, 28, gold);
  crewSignals.forEach((id, i) => {
    const active = id === intent.signal;
    t.add({
      id,
      x: across(i % 4, i < 4 ? 4 : 3, 293),
      y: 208 + Math.floor(i / 4) * 83,
      w: 271,
      h: 73,
      depth: true,
      action: () => {
        c.intent = { signal: id, position: intent.position, target: null };
        playCue("lift");
        c.draw();
      },
      paint: (g) => {
        frame(g, 271, 73, active);
        picture(g, "marker-" + signalMarkers[id] + ".webp", 14, 11, 51, 51);
        text(g, signalLabels[id], 163, 37, 180, 24, active ? ivory : gold);
      },
    });
  });
  if (v.mode === "board")
    intentPositions.forEach((pos, i) =>
      t.button(
        pos,
        "From " + pos,
        across(i, 3, 281),
        401,
        260,
        () => {
          c.intent = { ...intent, position: pos };
          c.draw();
        },
        pos === intent.position,
      ),
    );
  else
    t.label(
      "post",
      v.swimmer === v.me ? "You are in the water" : "You are on the raft",
      720,
      403,
      760,
      28,
    );
  if (canTarget(intent.signal))
    v.crew.forEach((p, i) =>
      t.button(
        "target" + i,
        p.name,
        across(i, 3, 281),
        485,
        260,
        () => {
          c.intent = {
            ...intent,
            target: intent.target === p.seat ? null : p.seat,
          };
          c.draw();
        },
        intent.target === i,
      ),
    );
  const send = (flag: CrewIntent | null) => {
    c.close();
    void s.signal(flag, v.tide, v.mode);
  };
  t.button(
    "send",
    "Raise flag",
    v.crew[v.me]?.intention ? 560 : 720,
    606,
    271,
    () => send(intent),
    true,
  );
  if (v.crew[v.me]?.intention)
    t.button("lower", "Lower flag", 880, 606, 271, () => send(null));
}
export function book(c: Controller) {
  const { t, v, s } = c;
  t.modal();
  t.add({
    id: "screen",
    cache: "screen",
    w: 2800,
    h: 1600,
    x: 720,
    y: 405,
    paint: (g) => {
      g.fillStyle = "#020d11e8";
      g.fillRect(0, 0, 2800, 1600);
    },
  });
  t.back = () => {
    if (
      c.panel === "choices" &&
      v.tools.some((card) => card.key === c.selected)
    ) {
      c.selected = "";
      c.open("orders");
    } else c.close();
  };
  switch (c.panel) {
    case "skills":
      skills(c);
      break;
    case "breakdown": {
      const route = order(c)?.route;
      if (route) {
        const readings = courseReadings(route.breakdown, false, false).map(
          (r) => r.text,
        );
        const lines = routeLines(v, route);
        pages(c, [
          { title: route.name, notes: readings.slice(0, 4) },
          {
            title: "After the course",
            notes: [
              ...readings.slice(4),
              lines.slice(0, 2).join(" · "),
              lines.slice(3).join(" · "),
            ].filter(Boolean),
          },
        ]);
      }
      break;
    }
    case "crew":
      roster(c);
      break;
    case "log":
      options(c);
      break;
    case "sound":
      mixer(c);
      break;
    case "rules":
      pages(
        c,
        playingGuide(v).flatMap((p) => [p.left, p.right]),
        true,
      );
      break;
    case "watch":
      pages(c, watchSections(v.watchHistory.slice(-1), v.crew));
      break;
    case "notes":
      notes(c);
      break;
    case "chart":
      pages(
        c,
        bearingReadings(v.rulesVersion).map((b) => ({
          title: (b.id === v.course ? "Our course · " : "") + b.name,
          notes: [
            b.benefit,
            b.risk,
            [b.creature?.name, b.counter].filter(Boolean).join(" · "),
            [b.preparation, b.payment, b.relief].filter(Boolean).join(" · "),
          ],
        })),
      );
      break;
    case "archive":
      pages(c, journalSections(c.seat ? (s.journal[c.seat - 1] ?? v) : v));
      break;
    case "history": {
      const list = s.journal;
      t.label("past", "Past voyages", 720, 95, 860, 48);
      if (!list.length)
        t.label(
          "empty",
          "Complete a voyage to record its story here.",
          720,
          349,
          910,
          28,
        );
      list
        .slice(c.page * 6, c.page * 6 + 6)
        .forEach((entry, i) =>
          t.button(
            "journal" + i,
            reportTitle(entry) + " · " + entry.mode + " · " + entry.event,
            720,
            178 + i * 85,
            832,
            () => c.open("archive", c.page * 6 + i + 1),
          ),
        );
      if (c.page > 0)
        t.button("previous", "Previous", 320, 719, 235, () => {
          c.page--;
          c.draw();
        });
      if (list.length > c.page * 6 + 6)
        t.button("next", "Next", 1120, 719, 235, () => {
          c.page++;
          c.draw();
        });
      break;
    }
    case "orders":
      orders(c);
      break;
    case "choices":
      choices(c);
      break;
    case "fatal":
      fatal(c);
      return;
    case "signals":
      signal(c);
      break;
    case "fittings":
      fittings(c);
      break;
    case "equipment":
      v.hand.forEach((card, i) =>
        t.add({
          id: "review" + i,
          x: across(i, v.hand.length, 382),
          y: 367,
          w: 344,
          h: 447,
          depth: true,
          paint: (g) => equipment(g, card, 344, 447, false),
        }),
      );
      break;
    case "contracts":
      t.label("charters", "Choose a contract", 720, 108, 930, 49);
      challenges.forEach((a, i) => {
        t.button(
          "charter" + i,
          a.name,
          413,
          219 + i * 104,
          324,
          () => {
            c.close();
            s.selectChallenge(a.id);
          },
          v.challengeId === a.id,
        );
        t.label("goal" + i, a.objective, 896, 215 + i * 104, 566, 24);
        t.label("story" + i, a.description, 896, 244 + i * 104, 566, 20, gold);
      });
      t.button("none", "No contract", 720, 608, 384, () => {
        c.close();
        s.selectChallenge(undefined);
      });
      break;
    case "practice":
      t.label("drill", "Practice without risking a voyage", 720, 135, 1000, 45);
      practiceScenarios.forEach((a, i) =>
        t.add({
          id: a.id,
          x: across(i, 2, 458),
          y: 394,
          w: 425,
          h: 372,
          depth: true,
          action: () => s.beginPractice(a.id),
          paint: (g) => {
            frame(g, 425, 372);
            picture(g, a.art, 9, 9, 407, 170, 5);
            text(g, a.name, 213, 218, 378, 33);
            wrap(g, a.description, 213, 287, 374, 21, ivory, 3);
            text(g, a.note, 213, 342, 360, 20, teal, "small");
          },
        }),
      );
      break;
    case "assist":
      if (v.helmAway)
        t.button(
          "helm",
          "Take the helm",
          720,
          198,
          388,
          () => void s.takeHelm(v.order),
        );
      v.assistSeats.forEach((seat, i) =>
        t.button(
          "assist" + i,
          "Bot covers " + v.crew[seat]?.name,
          720,
          313 + i * 91,
          482,
          () => {
            c.close();
            void s.assist(seat, v.order);
          },
        ),
      );
      break;
    case "restart":
      t.label(
        "restart",
        v.online ? "Leave the crew room?" : "Abandon the current voyage?",
        720,
        295,
        916,
        42,
      );
      t.button("stay", "Stay aboard", 515, 429, 341, () => c.close(), true);
      t.button("return", "Return to harbour", 925, 429, 341, () => s.restart());
      break;
  }
  t.button("close", "Return", 720, 720, 257, t.back);
}
