import { orderButton } from "../raft/pieces.ts";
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
  intentLabel,
  intentPositions,
  canTarget,
  type CrewIntent,
} from "../../../shared/crew-signals.ts";
import { audioSettings, setAudioLevel, playCue } from "../../sound.ts";
import { buoyClueCue } from "../audio-plan.ts";
import { tableWatch } from "../table-reading.ts";
import { across } from "./table.ts";
import { chosen, choices, orders } from "./play.ts";
import { fittings } from "./recover.ts";
import { equipment } from "./outfit.ts";
import { fatal, order } from "./crossing.ts";
import { roster, skills } from "./portraits.ts";
import { picture, text, wrap, ink, ivory, redInk } from "./ink.ts";
import {
  port,
  starboard,
  column,
  spread,
  entry,
  letterpress,
  vignette,
} from "./logbook.ts";
import { printTool, toolPrint } from "./tool-prints.ts";
import type { Controller } from "./controller.ts";

interface Page {
  title: string;
  notes: readonly string[];
}
function pages(c: Controller, items: Page[], chapters?: readonly string[]) {
  const { t } = c;
  const manual = Boolean(chapters);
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
  const pair = leaves.slice(c.page * 2, c.page * 2 + 2);
  const title = manual
    ? manualVersion(c.v.rulesVersion)
    : c.panel === "notes"
      ? "Watch notes"
      : "Ship’s log";
  const indicator = title + "  /  " + (c.page + 1) + " of " + (end + 1);
  spread(
    t,
    [indicator, pair[0]?.title ?? title],
    [
      manual ? "Voyage rules" : "Seventh Tide",
      pair[1]?.title ?? "End of record",
    ],
    (g) => {
      letterpress(g, pair, manual ? 338 : 402);
      if (!pair[1]) vignette(g, starboard, 397, 420);
    },
  );
  const turn = (page: number) => {
    c.page = page;
    playCue("page");
    c.draw();
  };
  if (chapters) {
    const split = Math.ceil(chapters.length / 2);
    chapters.forEach((tab, i) => {
      const count = i < split ? split : chapters.length - split;
      const w = column / count;
      const active = i === c.page;
      t.add({
        id: "chapter" + i,
        x: across(i % split, count, w, i < split ? port : starboard),
        y: 573,
        w,
        h: 74,
        action: () => turn(i),
        paint(g) {
          if (active) {
            g.fillStyle = redInk;
            g.fillRect(1, 7, w - 2, 60);
          } else {
            g.fillStyle = ink;
            g.fillRect(6, 64, w - 12, 2);
          }
          text(g, tab, w / 2, 36, w - 13, 25, active ? ivory : ink, "small");
        },
      });
    });
  }
  if (c.page)
    t.button(
      "prev",
      "Previous",
      269,
      729,
      242,
      () => turn(c.page - 1),
      false,
      82,
    );
  if (c.page < end)
    t.button("next", "Next", 1171, 729, 242, () => turn(c.page + 1), false, 82);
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
    if (v.practice) items.push(["Leave practice", () => s.endPractice()]);
    else if (v.mode === "won" || v.mode === "lost" || v.mode === "join")
      items.push(["Return to harbour", () => s.restart()]);
    else
      items.push([
        s.hosting
          ? "Pause or end voyage"
          : v.online
            ? "Leave crew"
            : "End solo voyage",
        () => c.open("restart"),
      ]);
    if (v.mode !== "join" && v.mode !== "lobby")
      items.push(["Voyage entries", () => c.open("archive")]);
    if (v.course) items.push(["Chart", () => c.open("chart")]);
    if (v.receipt) items.push(["Last watch", () => c.open("watch")]);
    if (v.hand.length && v.mode !== "lobby" && v.mode !== "join")
      items.push(["Inspect equipment", () => c.open("equipment")]);
    for (const seat of v.invites)
      items.push([
        "Copy " + v.crew[seat]?.name + "’s invite",
        () => void s.invite(seat),
      ]);
  }
  const atSea = items.length > 4;
  spread(
    t,
    ["Contents", "The ship’s log"],
    atSea
      ? [
          "This voyage",
          v.mode === "lobby" || v.mode === "join" ? "Crew room" : "On watch",
        ]
      : ["At the harbour", "Seventh Tide"],
    (g) => {
      if (!atSea) {
        vignette(g, starboard, 312, 455);
        wrap(
          g,
          "Start with a practice watch to learn the ropes. The journal keeps your last 36 voyages.",
          starboard,
          498,
          column,
          29,
          ink,
          4,
          "center",
          "small",
        );
        text(
          g,
          "F2   /   Open the accessible ledger",
          starboard,
          587,
          column,
          25,
          redInk,
          "small",
        );
      }
    },
  );
  const height = Math.min(100, 421 / Math.max(1, items.length - 4));
  items.forEach(([label, action], i) => {
    const step = i < 4 ? 100 : height;
    entry(
      t,
      "page" + i,
      i < 4 ? port : starboard,
      188 + ((i < 4 ? i : i - 4) + 0.5) * step,
      step - 4,
      String(i + 1).padStart(2, "0"),
      label,
      action,
    );
  });
}
function mixer(c: Controller) {
  const { t } = c;
  const settings = audioSettings();
  const channels = ["effects", "atmosphere", "music"] as const;
  spread(t, ["Settings", "Sound & motion"], ["Mixer", "Levels"], (g) => {
    text(
      g,
      settings.enabled ? "Sound on  ·  M to mute" : "Sound off  ·  M to enable",
      port,
      417,
      column,
      28,
      ink,
      "small",
    );
    if (!settings.enabled)
      text(
        g,
        "Enable sound to hear samples.",
        starboard,
        561,
        column,
        28,
        ink,
        "small",
      );
    if (c.motion.matches)
      text(
        g,
        "Your device limits motion.",
        port,
        607,
        column,
        23,
        redInk,
        "small",
      );
    channels.forEach((key, i) => {
      const y = 237 + 109 * i;
      const level = Math.round(settings[key] * 100);
      text(
        g,
        ["Foley", "Sea", "Score"][i] + "    " + level + "%",
        starboard,
        y - 19,
        298,
        31,
        ink,
        "small",
      );
      for (let j = 0; j < 10; j++) {
        g.fillStyle = j * 10 < level ? redInk : "#0b22273c";
        g.fillRect(starboard - 138 + j * 28, y + 12, 24, 16);
      }
    });
  });
  t.add({
    id: "mixerBell",
    x: port,
    y: 290,
    w: 300,
    h: 202,
    action: () => c.toggleSound(),
    paint(g) {
      const bell = toolPrint("bell-raft.webp");
      if (bell) printTool(g, bell, 11, 4, 278, 194);
    },
  });
  t.button(
    "sound",
    settings.enabled ? "Mute" : "Enable sound",
    port,
    477,
    369,
    () => c.toggleSound(),
    !settings.enabled,
    76,
  );
  t.button(
    "motion",
    c.quiet ? "Restore motion" : "Reduce motion",
    port,
    559,
    369,
    () => {
      c.quiet = !c.quiet;
      try {
        localStorage.setItem("seventh-tide-still", c.quiet ? "1" : "0");
      } catch {
        /* session only */
      }
      c.draw();
    },
    false,
    76,
  );
  channels.forEach((key, i) => {
    for (const d of [-1, 1])
      t.button(
        "gain" + key + d,
        d < 0 ? "−" : "+",
        starboard + d * 202,
        237 + 109 * i,
        90,
        () => {
          setAudioLevel(key, Math.max(0, Math.min(1, settings[key] + d * 0.1)));
          c.draw();
        },
        false,
        86,
      );
  });
  if (settings.enabled) {
    t.button(
      "shelter",
      "Hear shelter",
      starboard - 124,
      561,
      229,
      () => playCue("shelter"),
      false,
      82,
    );
    t.button(
      "surge",
      "Hear surge",
      starboard + 124,
      561,
      229,
      () => playCue("storm-rise"),
      false,
      82,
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
    t.button("hear", "Hear clue", 489, 729, 174, () => {
      if (audioSettings().enabled) playCue(cue);
      else c.toggleSound(cue);
    });
}
function signal(c: Controller) {
  const { t, v, s } = c;
  const intent = c.intent;
  const canChoose = canTarget(intent.signal);
  spread(
    t,
    ["Orders", "Signal the crew"],
    ["Your flag", "Position & target"],
    (g) => {
      wrap(
        g,
        intentLabel(intent, v.crew),
        starboard,
        225,
        column,
        32,
        redInk,
        2,
        "center",
        "small",
      );
      if (v.mode !== "board")
        text(
          g,
          v.swimmer === v.me ? "You are in the water" : "You are on the raft",
          starboard,
          310,
          column,
          29,
          ink,
          "small",
        );
      if (!canChoose) vignette(g, starboard, 424, 276);
      else
        text(g, "For which sailor?", starboard, 387, column, 28, ink, "small");
    },
  );
  crewSignals.forEach((id, i) =>
    entry(
      t,
      id,
      port,
      210 + i * 62,
      60,
      String(i + 1).padStart(2, "0"),
      signalLabels[id],
      () => {
        c.intent = { signal: id, position: intent.position, target: null };
        c.draw();
      },
      "",
      id === intent.signal,
    ),
  );
  if (v.mode === "board")
    intentPositions.forEach((pos, i) =>
      t.button(
        pos,
        "From " + pos,
        across(i, 3, 169, starboard),
        310,
        160,
        () => {
          c.intent = { ...intent, position: pos };
          c.draw();
        },
        pos === intent.position,
        78,
      ),
    );
  if (canChoose)
    v.crew.forEach((p, i) =>
      t.button(
        "target" + i,
        p.name,
        across(i, v.crew.length, 507 / v.crew.length, starboard),
        450,
        507 / v.crew.length - 9,
        () => {
          c.intent = {
            ...intent,
            target: intent.target === p.seat ? null : p.seat,
          };
          c.draw();
        },
        intent.target === i,
        78,
      ),
    );
  const send = (flag: CrewIntent | null) => {
    c.close();
    void s.signal(flag, v.tide, v.mode);
  };
  const raised = v.crew[v.me]?.intention;
  t.button(
    "send",
    "Raise flag",
    raised ? starboard - 128 : starboard,
    558,
    232,
    () => send(intent),
    true,
    86,
  );
  if (raised)
    t.button(
      "lower",
      "Lower flag",
      starboard + 128,
      558,
      232,
      () => send(null),
      false,
      86,
    );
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
    case "rules": {
      const guide = playingGuide(v);
      pages(
        c,
        guide.flatMap((p) => [p.left, p.right]),
        guide.map((p) => p.tab),
      );
      break;
    }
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
      c.page = Math.min(c.page, Math.max(0, Math.ceil(list.length / 6) - 1));
      const group = list.slice(c.page * 6, c.page * 6 + 6);
      spread(
        t,
        ["Journal", "Past voyages"],
        ["Seventh Tide", list.length ? "Watch records" : "First entry"],
        (g) => {
          if (!list.length) {
            vignette(g, port, 382, 440);
            wrap(
              g,
              "Complete a voyage to record its story here.",
              starboard,
              355,
              column - 50,
              35,
              ink,
              3,
            );
          } else if (group.length <= 3) vignette(g, starboard, 384, 420);
        },
      );
      group.forEach((report, i) => {
        const index = c.page * 6 + i + 1;
        entry(
          t,
          "journal" + i,
          i < 3 ? port : starboard,
          251 + (i % 3) * 141,
          131,
          String(index).padStart(2, "0"),
          reportTitle(report),
          () => c.open("archive", index),
          report.mode + " · " + report.event,
        );
      });
      if (c.page > 0)
        t.button(
          "previous",
          "Previous",
          300,
          729,
          249,
          () => {
            c.page--;
            c.draw();
          },
          false,
          82,
        );
      if (list.length > c.page * 6 + 6)
        t.button(
          "next",
          "Next",
          1140,
          729,
          249,
          () => {
            c.page++;
            c.draw();
          },
          false,
          82,
        );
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
      t.label("equipmentTitle", "Your equipment", 720, 76, 924, 52);
      v.hand.forEach((card, i) =>
        t.add({
          id: "review" + i,
          x: across(i, v.hand.length, 382),
          y: 385,
          w: 344,
          h: 447,
          depth: true,
          paint: (g) => equipment(g, card, 344, 447, false, true),
        }),
      );
      break;
    case "contracts":
      spread(
        t,
        ["At the harbour", "Choose a contract"],
        ["Seventh Tide", "Terms of passage"],
      );
      challenges.forEach((a, i) => {
        const active = v.challengeId === a.id;
        t.add({
          id: "charter" + i,
          x: i < 2 ? port : starboard,
          y: i % 2 ? 499 : 281,
          w: column,
          h: 205,
          action: () => {
            playCue("click");
            c.close();
            s.selectChallenge(a.id);
          },
          paint(g) {
            if (active) {
              g.fillStyle = ink;
              g.fillRect(0, 0, column, 203);
            }
            const label = active ? ivory : ink,
              accent = active ? ivory : redInk;
            text(g, a.name, 20, 36, 370, 38, accent, "title", "left");
            text(g, active ? "✓" : "›", 455, 34, 48, 42, accent);
            wrap(g, a.objective, 20, 97, 451, 29, label, 2, "left", "small");
            wrap(g, a.description, 20, 161, 448, 24, label, 2, "left", "small");
            g.fillStyle = ink;
            g.fillRect(0, 200, column, 2);
          },
        });
      });
      t.button(
        "none",
        "No contract",
        starboard,
        502,
        382,
        () => {
          c.close();
          s.selectChallenge(undefined);
        },
        !v.challengeId,
        90,
      );
      break;
    case "practice":
      spread(
        t,
        ["Practice", practiceScenarios[0].name],
        ["Practice", practiceScenarios[1].name],
      );
      practiceScenarios.forEach((a, i) =>
        t.add({
          id: a.id,
          x: i ? starboard : port,
          y: 397,
          w: column,
          h: 430,
          action: () => s.beginPractice(a.id),
          paint(g) {
            picture(g, a.art, 0, 9, column, 165);
            text(g, a.note, 0, 203, column, 26, redInk, "small", "left");
            wrap(g, a.description, 0, 276, column, 29, ink, 3, "left", "small");
            g.fillStyle = ink;
            g.fillRect(0, 352, column, 73);
            text(
              g,
              "Begin " + a.name.toLowerCase(),
              column / 2,
              388,
              column - 36,
              31,
              ivory,
              "small",
            );
          },
        }),
      );
      break;
    case "assist":
      spread(t, ["This watch", "Crew cover"], ["Orders", "Keep watch"], (g) =>
        vignette(g, port, 380, 420),
      );
      if (v.helmAway)
        t.button(
          "helm",
          "Take the helm",
          starboard,
          248,
          382,
          () => void s.takeHelm(v.order),
          true,
          84,
        );
      v.assistSeats.forEach((seat, i) =>
        entry(
          t,
          "assist" + i,
          starboard,
          347 + i * 96,
          91,
          String(i + 1),
          "Bot covers " + v.crew[seat]?.name,
          () => {
            c.close();
            void s.assist(seat, v.order);
          },
        ),
      );
      break;
    case "handoff": {
      const successor = v.crew[c.seat];
      const confirm = c.seat !== v.me && successor;
      spread(
        t,
        ["This voyage", "Pass the helm"],
        ["New host", confirm ? successor.name : "Choose a friend"],
        (g) => {
          vignette(g, port, 300, 355);
          wrap(
            g,
            "The new host can see every hand and the deck. Pass only to a friend you trust.",
            port,
            474,
            column,
            31,
            ink,
            4,
            "center",
            "small",
          );
          if (confirm)
            wrap(
              g,
              s.transferStatus ||
                "Everyone reconnects with the same seat. Keep this tab open until the crew returns.",
              starboard,
              276,
              column,
              32,
              ink,
              4,
              "center",
              "small",
            );
        },
      );
      if (confirm) {
        t.button(
          "confirmHost",
          "Pass to " + successor.name,
          starboard,
          445,
          401,
          () => {
            void s.transferHost(successor.seat);
          },
          true,
          92,
        );
        t.button(
          "cancelHost",
          "Choose again",
          starboard,
          554,
          386,
          () => c.open("handoff", v.me),
          false,
          84,
        );
      } else
        v.invites.forEach((seat, i) =>
          entry(
            t,
            "handoff" + seat,
            starboard,
            257 + i * 128,
            112,
            String(i + 1),
            v.crew[seat]?.name ?? "Sailor",
            () => c.open("handoff", seat),
          ),
        );
      break;
    }
    case "restart":
    case "endCrew": {
      const ending = c.panel === "endCrew";
      const host = s.hosting;
      const title = ending
        ? "End for everyone?"
        : host
          ? "Leave the helm?"
          : v.online
            ? "Leave the crew?"
            : "End solo voyage?";
      const detail = ending
        ? "This deletes the crew’s saved voyage. Nobody can resume with an invite."
        : host
          ? "Pause for everyone. Use Return to crew at the harbour to resume."
          : v.online
            ? "The crew keeps this voyage. Use your private link to rejoin."
            : "Your progress on this voyage will be lost. Your crew and journal stay.";
      spread(
        t,
        ["This voyage", "Return to harbour"],
        ["Orders", title],
        (g) => {
          vignette(g, port, 365, 423);
          wrap(
            g,
            detail,
            starboard,
            258,
            column,
            32,
            ink,
            4,
            "center",
            "small",
          );
        },
      );
      t.button(
        "stay",
        "Stay aboard",
        starboard,
        368,
        416,
        () => c.close(),
        true,
        84,
      );
      if (host && !ending) {
        t.button(
          "pause",
          "Pause and leave",
          starboard,
          464,
          416,
          () => s.restart(),
          false,
          84,
        );
        t.button(
          "endCrew",
          "End for everyone…",
          starboard,
          560,
          416,
          () => c.open("endCrew"),
          false,
          84,
        );
        if (
          s.shared?.crewLaunched &&
          !new URLSearchParams(location.search).has("manual")
        )
          t.button(
            "passHost",
            "Pass hosting",
            port,
            548,
            394,
            () => c.open("handoff", v.me),
            false,
            86,
          );
      } else {
        t.button(
          "return",
          ending
            ? "End for everyone"
            : v.online
              ? "Leave crew"
              : "End solo voyage",
          starboard,
          470,
          416,
          () => {
            if (ending) void s.endCrew();
            else s.restart();
          },
          false,
          84,
        );
      }
      return;
    }
  }
  if (["board", "cards", "event"].includes(v.mode))
    orderButton(c, "close", "Return", 720, 729, t.back, 257);
  else t.button("close", "Return", 720, 729, 257, t.back, false, 82);
}
