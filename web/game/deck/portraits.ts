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
  danger,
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
  frame(g, w, h, selected, true);
  picture(g, p.id + ".webp", 11, 11, w - 22, 149, 6);
  g.fillStyle = "#101e20df";
  g.fillRect(11, 126, w - 22, 34);
  text(g, banner, w / 2, 143, w - 34, 20, ivory, "small");
  text(g, p.name, w / 2, 184, w - 28, 37, ink);
  text(g, p.job.toUpperCase(), w / 2, 211, w - 28, 19, ink, "small");
  text(
    g,
    p.signature + " · " + (p.signatureUsed ? "spent" : p.signaturePosition),
    w / 2,
    241,
    w - 32,
    21,
    ink,
  );
  wrap(g, p.signatureDetail, w / 2, 272, w - 32, 20);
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
      306,
      w - 32,
      21,
      ink,
    );
    wrap(g, p.professionDetail, w / 2, 339, w - 32, 20);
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

export function boarding(c: Controller) {
  const { v, t, s } = c;
  const cost =
    v.tide === 8 && v.finalePrepared && v.course
      ? finales[v.course].cost
      : undefined;
  v.crew.forEach((p, i) => {
    const x = across(i, 3, 296);
    const id = "swim-" + i;
    const allowed = v.moves.some((m) => m.id === id),
      offer = v.offerSeats.includes(i);
    const active = c.selected === id;
    const forecast = boardingForecast(v, p.cold);
    const banner =
      (v.volunteers.includes(i) ? p.role + " · OFFERED" : p.role) +
      "   ·   " +
      p.cold +
      " COLD   ·   " +
      p.ration +
      (p.ration === 1 ? " RATION" : " RATIONS");
    t.add({
      id: "sailor" + i,
      x,
      y: active ? 376 : 381,
      w: 276,
      h: 376,
      depth: true,
      ...(allowed ? { action: () => c.select(id) } : {}),
      paint: (g) => portrait(g, p, 276, 376, banner, active),
    });
    const need = forecast.warmth;
    t.label(
      "exposure" + i,
      "Swim  " +
        p.cold +
        " + " +
        forecast.exposure +
        " cold   ·   " +
        (need ? "Need " + need + " warmth" : "Before course"),
      x,
      599,
      291,
      22,
      need ? danger : teal,
      true,
    );
    const plan = cost
      ? (cost.ration
          ? "1 swimmer ration"
          : cost.hull
            ? "1 hull"
            : cost.brace + " brace") +
        " → −" +
        cost.relief +
        " cold · need " +
        Math.max(0, need - cost.relief) +
        " warmth"
      : p.signal || (v.channelScouts.includes(i) ? "Can mark channel" : "");
    if (plan) t.label("plan" + i, plan, x, 628, 286, 21, ivory, true);
    if (cost && p.signal)
      t.label("flag" + i, p.signal, x, 168, 285, 22, gold, true);
    if (offer)
      t.button(
        "offer" + i,
        v.volunteers.includes(i) ? "Withdraw offer" : "Volunteer",
        x,
        674,
        260,
        () => void s.volunteer(i, v.order),
      );
  });
  const decision = v.moves.find((m) => m.id === c.selected);
  if (decision)
    t.button(
      "swim",
      "Send " + v.crew[Number(decision.id.slice(5))]?.name + " into the water",
      720,
      753,
      414,
      () => c.act(decision.id),
      true,
      73,
    );
  else
    t.label(
      "swimPrompt",
      v.me === v.helm ? "Choose a swimmer" : "The helm chooses the swimmer",
      720,
      749,
      650,
      32,
    );
  t.button("equipment", "Equipment", 171, 733, 244, () => c.open("equipment"));
}
