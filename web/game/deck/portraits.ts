import { port, harbourTools } from "./harbour.ts";
import { dial, engravedCard } from "./engraving.ts";
import { crossingPayment } from "../../finale-reading.ts";
import { ordersAtSea } from "../course-layout.ts";
import { botPlanLabel } from "../crew-planning.ts";
import { horizon, orderOnSky, slip } from "./watch.ts";
import { characterIds, characters, finales } from "@seventh-tide/rules";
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
  redInk,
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
  port(c);
  v.crew.forEach((p, i) => {
    const x = across(i, 3, 292),
      y = i === 1 ? 374 : 393;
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
      h: 392,
      angle: (i - 1) * 0.072,
      depth: true,
      ...(editable ? { action: () => c.open("crew", i) } : {}),
      paint: (g) => portrait(g, p, 276, 392, banner, false),
    });
    if (lobby && v.invites.includes(i))
      t.button(
        "invite" + i,
        "Copy " + p.name + "’s invite",
        x,
        645,
        276,
        () => void s.invite(i),
        false,
        82,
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
        738,
        355,
        () => void s.launch(),
        true,
        85,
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
    619,
    700,
    21,
    gold,
    true,
  );
  t.button("solo", "Solo voyage", 406, 678, 301, () => s.solo(), true, 84);
  t.button(
    "one",
    "Invite one friend",
    720,
    678,
    301,
    () => void s.host(2),
    false,
    84,
  );
  t.button(
    "two",
    "Invite two friends",
    1034,
    678,
    301,
    () => void s.host(3),
    false,
    84,
  );
  harbourTools(c);
}

export function roster(c: Controller) {
  const { s, v, t, seat } = c;
  t.label(
    "seat",
    seat === v.me ? "Choose your sailor" : "Choose a crewmate",
    720,
    74,
    840,
    51,
  );
  characterIds.forEach((id, i) => {
    const x = across(i % 4, 4, 316),
      y = 220 + Math.floor(i / 4) * 175;
    const p = characters[id],
      used = v.crew.find((m) => m.id === id);
    const locked = v.online && used && used.seat !== seat;
    const selected = used?.seat === seat;
    t.add({
      id: "pick" + id,
      x,
      y,
      w: 304,
      h: 150,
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
        frame(g, 304, 150, selected);
        dial(g, 74, 75, 126);
        picture(g, id + "-badge.webp", 21, 22, 106, 106, 53);
        text(g, p.name, 217, 39, 144, 34, selected ? gold : ivory);
        text(g, p.job, 217, 76, 144, 24, ivory, "small");
        text(
          g,
          locked
            ? "Already aboard"
            : specialties(id, v.rulesVersion).join(" + "),
          217,
          111,
          144,
          22,
          locked ? gold : teal,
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
    title: swimmer ? "Send " + swimmer.name + " over?" : v.title,
    kicker: (v.crew[v.helm]?.name ?? "Crew") + " at helm",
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

  ordersAtSea(v.crew.length).forEach(({ x, y, w, h }, i) => {
    const p = v.crew[i];
    if (!p) return;
    const id = "swim-" + p.seat,
      active = p === swimmer;
    const allowed = v.moves.some((m) => m.id === id);
    const offered = v.volunteers.includes(p.seat);
    const f = boardingForecast(v, p.cold);
    const plan =
      p.signal || (p.botRoles ? botPlanLabel(p.botRoles.water, v.crew) : p.job);
    const status =
      !allowed && v.me === v.helm
        ? "Has not volunteered"
        : offered
          ? "Offered"
          : p.role;
    const hint = v.channelScouts.includes(p.seat)
      ? "Mark channel"
      : cost
        ? "Need " + Math.max(0, f.warmth - cost.relief) + " with relief"
        : "";
    t.add({
      id: "sailor" + i,
      x: active ? x - 15 : x,
      y,
      w,
      h,
      ...(allowed ? { action: () => c.select(active ? "" : id) } : {}),
      paint(g) {
        slip(g, w, h, active);
        if (!allowed) g.fillStyle = ink;
        if (!allowed) g.fillRect(w - 48, 12, 37, h - 24);
        picture(g, p.id + "-badge.webp", 11, 10, 110, 110);
        text(g, p.name, 137, 28, 139, 38, ink, "title", "left");
        text(
          g,
          status +
            "  /  " +
            p.ration +
            (p.ration === 1 ? " ration" : " rations"),
          w - 51,
          29,
          239,
          24,
          ink,
          "small",
          "right",
        );
        text(
          g,
          p.cold +
            " → " +
            f.projected +
            " cold  ·  " +
            (f.warmth
              ? "Need " + f.warmth + " warmth"
              : f.margin + " cold to spare"),
          137,
          68,
          w - 190,
          29,
          f.warmth ? redInk : ink,
          "small",
          "left",
        );
        text(
          g,
          [plan, hint].filter(Boolean).join("  /  "),
          137,
          102,
          w - 190,
          24,
          ink,
          "small",
          "left",
        );
      },
    });
  });
  if (swimmer)
    orderOnSky(c, "Send " + swimmer.name + " into the water", () =>
      c.act("swim-" + swimmer.seat),
    );
  else if (v.offerSeats.includes(v.me))
    orderOnSky(
      c,
      v.volunteers.includes(v.me) ? "Withdraw offer" : "Volunteer",
      () => void s.volunteer(v.me, v.order),
      false,
    );
  else
    t.add({
      id: "swimPrompt",
      x: 344,
      y: 254,
      w: 600,
      h: 72,
      paint(g) {
        text(
          g,
          "Swim +" + baseline.exposure + " cold before plays. Five is fatal.",
          6,
          36,
          583,
          28,
          redInk,
          "small",
          "left",
        );
      },
    });
}
