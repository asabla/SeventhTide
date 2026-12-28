import { engravedCard } from "./engraving.ts";
import { crossingPayment } from "../../finale-reading.ts";
import { decisionPlaces } from "../layout.ts";
import { botPlanLabel } from "../crew-planning.ts";
import { horizon, ship, decisionRail, decisionOrder } from "./watch.ts";
import {
  characterIds,
  characters,
  challengeInfo,
  finales,
} from "@seventh-tide/rules";
import { boardingForecast } from "../survival-view.ts";
import { specialties } from "../harbour.ts";
import type { Player } from "../model.ts";
import { across } from "./table.ts";
import {
  picture,
  text,
  frame,
  wrap,
  ink,
  ivory,
  gold,
  teal,
  type Brush,
} from "./ink.ts";
import type { Controller } from "./controller.ts";

function portrait(
  g: Brush,
  p: Player,
  w: number,
  h: number,
  banner: string,
  selected: boolean,
) {
  const base = engravedCard(g, w, h, p.name, p.id + ".webp", 210, selected, 0);
  const shade = g.createLinearGradient(0, base - 54, 0, base - 3);
  shade.addColorStop(0, "#03131500");
  shade.addColorStop(1, "#031315ff");
  g.fillStyle = shade;
  const edge = Math.round(w * 0.062);
  g.fillRect(edge, base - 54, w - 2 * edge, 51);
  text(g, banner, w / 2, base - 20, w - 2 * edge - 8, 20, ivory, "small");
  text(g, p.job.toUpperCase(), w / 2, base + 18, w - 44, 21, ink, "small");
  text(
    g,
    p.signature + " · " + (p.signatureUsed ? "spent" : p.signaturePosition),
    w / 2,
    base + 46,
    w - 53,
    23,
    ink,
    "small",
  );
  wrap(g, p.signatureDetail, w / 2, base + 80, w - 44, 20, ink, 2);
  if (p.professionLeft !== null) {
    text(
      g,
      p.profession +
        " · " +
        p.professionPosition +
        " · " +
        p.professionLeft +
        " left",
      w / 2,
      base + 123,
      w - 53,
      23,
      ink,
      "small",
    );
    wrap(g, p.professionDetail, w / 2, base + 158, w - 44, 20, ink, 2);
  }
}

export function harbour(c: Controller) {
  const { s, v, t } = c,
    lobby = v.mode === "lobby";
  const charter = challengeInfo(v.challengeId);
  t.label(
    "title",
    lobby ? "Muster the crew" : "SEVENTH TIDE",
    720,
    62,
    860,
    65,
  );
  t.label(
    "objective",
    charter?.name ??
      "Bring all three sailors through the breakers and the crossing",
    720,
    132,
    790,
    26,
    gold,
  );
  t.label(
    "stakes",
    "Lose the raft at 0 hull or a sailor at 5 cold and the voyage ends.",
    720,
    164,
    776,
    22,
  );
  v.crew.forEach((p, i) => {
    const x = across(i, 3, 296),
      y = i === 1 ? 375 : 391;
    const editable =
      !lobby ||
      (v.departureMode !== "retry" &&
        (i === v.me || (v.me === 0 && i >= v.humans)));
    const role = lobby
      ? i >= v.humans
        ? "BOT"
        : i === v.me
          ? "YOU"
          : v.joinedSeats.includes(i)
            ? "JOINED"
            : "OPEN SEAT"
      : i === 0
        ? "YOU"
        : "CREW";
    const banner =
      role +
      "   ·   " +
      specialties(p.id, v.rulesVersion).join(" + ").toUpperCase();
    t.add({
      id: "sailor" + i,
      deal: i,
      x,
      y,
      w: 276,
      h: 376,
      angle: (i - 1) * 0.042,
      depth: true,
      ...(editable ? { action: () => c.open("crew", i) } : {}),
      paint: (g) => portrait(g, p, 276, 376, banner, false),
    });
    if (lobby && v.invites.includes(i))
      t.button(
        "invite" + i,
        "Copy " + p.name + "’s invite",
        x,
        620,
        276,
        () => void s.invite(i),
      );
  });
  if (lobby) {
    if (
      (v.me === 0 || v.me === v.helm) &&
      (!v.departureMode || v.joinedSeats.length >= v.humans)
    )
      t.button(
        "launch",
        v.joinedSeats.length >= v.humans ? "Cast off" : "Begin with open seats",
        720,
        715,
        300,
        () => void s.launch(),
        true,
      );
    else
      t.label(
        "waiting",
        v.me === 0
          ? "Waiting for your crew to join"
          : "Waiting for the helm to cast off",
        720,
        710,
        840,
        31,
      );
    return;
  }
  t.label(
    "choose",
    "SELECT A PORTRAIT TO CHANGE YOUR CREW",
    720,
    604,
    700,
    21,
    gold,
    true,
  );
  t.button("solo", "Solo voyage", 400, 665, 278, () => s.solo(), true, 76);
  t.button(
    "one",
    "Invite one friend",
    720,
    665,
    278,
    () => void s.host(2),
    false,
    76,
  );
  t.button(
    "two",
    "Invite two friends",
    1040,
    665,
    278,
    () => void s.host(3),
    false,
    76,
  );
  const items: [string, () => void][] = [
    ["Practice", () => c.open("practice")],
    ["Contracts", () => c.open("contracts")],
    ["Journal", () => c.open("history")],
  ];
  if (v.resume) items.push(["Return to crew", () => s.resume()]);
  items.forEach(([label, action], i) =>
    t.button(
      "tool" + i,
      label,
      across(i, items.length, 220),
      761,
      206,
      action,
      false,
      53,
    ),
  );
}

export function roster(c: Controller) {
  const { s, v, t, seat } = c;
  characterIds.forEach((id, i) => {
    const x = across(i % 4, 4, 256),
      y = 225 + Math.floor(i / 4) * 176;
    const p = characters[id],
      used = v.crew.find((m) => m.id === id);
    const locked = v.online && used && used.seat !== seat;
    t.add({
      id: "pick" + id,
      x,
      y,
      w: 234,
      h: 162,
      depth: true,
      ...(!locked
        ? {
            action: () => {
              c.close();
              void s.chooseCharacter(seat, id);
            },
          }
        : {}),
      paint: (g) => {
        frame(g, 234, 162, used?.seat === seat);
        picture(g, id + ".webp", 8, 8, 218, 87, 5);
        text(g, p.name + " · " + p.job, 117, 112, 210, 22);
        text(
          g,
          locked
            ? "Already aboard"
            : specialties(id, v.rulesVersion).join(" + "),
          117,
          139,
          210,
          18,
          gold,
          "small",
        );
      },
    });
  });
}

export function skills(c: Controller) {
  const { v, t } = c;
  t.label("skillTitle", "Crew skills", 720, 89, 670, 52);
  v.crew.forEach((p, i) => {
    const x = across(i, 3, 356);
    t.add({
      id: "skills" + i,
      x,
      y: 343,
      w: 316,
      h: 382,
      depth: true,
      paint: (g) =>
        portrait(
          g,
          p,
          316,
          382,
          p.role +
            " · " +
            p.cold +
            " COLD · " +
            p.ration +
            (p.ration === 1 ? " RATION" : " RATIONS"),
          false,
        ),
    });
    if (p.botRoles) {
      t.label(
        "water" + i,
        "Water plan · " + botPlanLabel(p.botRoles.water, v.crew),
        x,
        576,
        335,
        23,
        teal,
        true,
      );
      t.label(
        "raft" + i,
        "Raft plan · " + botPlanLabel(p.botRoles.raft, v.crew),
        x,
        611,
        335,
        23,
        teal,
        true,
      );
    } else if (p.signal)
      t.label("flag" + i, p.signal, x, 576, 335, 23, gold, true);
  });
}

export function boarding(c: Controller) {
  const { v, t, s } = c;
  const cost =
    v.tide === 8 && v.finalePrepared && v.course
      ? finales[v.course].cost
      : undefined;
  const swimmer = v.crew.find(
    (p) =>
      c.selected === "swim-" + p.seat &&
      v.moves.some((m) => m.id === c.selected),
  );
  const baseline = boardingForecast(v, 0);
  horizon(c, {
    title: v.title,
    detail:
      v.practice?.hint ??
      (cost
        ? "Prepared crossing · " +
          crossingPayment(cost) +
          " to shed " +
          cost.relief +
          " cold."
        : v.clue.includes("→")
          ? v.clue
          : v.forecast),
    links: [
      ["skills", "Crew skills", () => c.open("skills")],
      ["equipment", "Equipment", () => c.open("equipment")],
    ],
  });
  t.back = () => c.select("");
  decisionPlaces(v.crew.length).forEach(({ x, y, w, h, angle }, i) => {
    const p = v.crew[i];
    if (!p) return;
    const id = "swim-" + p.seat;
    const allowed = v.moves.some((m) => m.id === id);
    const active = p === swimmer;
    const offered = v.volunteers.includes(p.seat);
    const forecast = boardingForecast(v, p.cold);
    const plan =
      p.signal ||
      (p.botRoles
        ? "Water plan · " + botPlanLabel(p.botRoles.water, v.crew)
        : p.job);
    t.add({
      id: "sailor" + i,
      deal: i,
      x,
      y: active ? y - 18 : y,
      w,
      h,
      angle: active ? 0 : angle,
      depth: true,
      ...(allowed ? { action: () => c.select(active ? "" : id) } : {}),
      paint: (g) => {
        engravedCard(g, w, h, p.name, p.id + ".webp", 193, active, 0);
        if (active) {
          g.fillStyle = "#071c20ee";
          g.beginPath();
          g.arc(w - 49, 82, 24, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = gold;
          g.lineWidth = 2;
          g.stroke();
          picture(g, "marker-water.webp", w - 68, 63, 38, 38);
        }
        const shade = g.createLinearGradient(0, 128, 0, 176);
        shade.addColorStop(0, "#03131500");
        shade.addColorStop(1, "#031315fa");
        g.fillStyle = shade;
        g.fillRect(17, 128, w - 34, 48);
        text(
          g,
          offered ? "OFFERED" : p.role,
          w / 2,
          158,
          138,
          22,
          offered ? teal : ivory,
          "small",
        );
        picture(g, "marker-ink-cold.webp", 32, 187, 37, 37);
        text(
          g,
          p.cold + " → " + forecast.projected,
          74,
          206,
          92,
          29,
          ink,
          "small",
          "left",
        );
        picture(g, "marker-ink-ration.webp", 173, 187, 37, 37);
        text(g, String(p.ration), 218, 206, 34, 29, ink, "small", "left");
        const need = forecast.warmth;
        if (need) picture(g, "marker-ink-warning.webp", 30, 232, 30, 30);
        text(
          g,
          need
            ? "Need " + need + " warmth"
            : forecast.margin + " cold to spare",
          w / 2 + (need ? 13 : 0),
          247,
          w - 74,
          26,
          ink,
        );
        g.fillStyle = "#54301866";
        g.fillRect(33, 270, w - 66, 1.5);
        text(g, plan, w / 2, 291, w - 54, 24, ink, "small");
        const hint =
          !allowed && v.me === v.helm
            ? "Has not volunteered"
            : v.channelScouts.includes(p.seat)
              ? "Can mark channel"
              : cost
                ? "With relief · need " +
                  Math.max(0, need - cost.relief) +
                  " warmth"
                : p.botRoles || p.signal
                  ? p.job
                  : "";
        if (hint) text(g, hint, w / 2, 322, w - 54, 22, ink, "small");
      },
    });
  });
  ship(c);
  decisionRail(
    c,
    "Swim · +" + baseline.exposure + " cold",
    v.me !== v.helm
      ? v.volunteers.includes(v.me)
        ? "You offered to swim. The helm chooses."
        : "The helm chooses. Volunteer to take the line."
      : v.online && !swimmer
        ? "Choose a portrait or offer to swim yourself."
        : "Before plays and course effects. 5 cold is fatal.",
    gold,
  );
  if (swimmer)
    decisionOrder(c, "Send " + swimmer.name + " into the water", () =>
      c.act("swim-" + swimmer.seat),
    );
  else if (v.offerSeats.includes(v.me))
    t.button(
      "offer",
      v.volunteers.includes(v.me) ? "Withdraw offer" : "Volunteer",
      1195,
      708,
      294,
      () => void s.volunteer(v.me, v.order),
      false,
      86,
    );
  else
    t.label(
      "swimPrompt",
      v.me === v.helm ? "Choose a swimmer" : "The helm chooses",
      1195,
      703,
      318,
      30,
    );
}
