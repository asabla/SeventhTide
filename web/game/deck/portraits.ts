import { image, shade as shadow } from "../raft/pieces.ts";
import { manualMode } from "../../peer/manual.ts";
import { port, harbourTools } from "./harbour.ts";
import { cream, script, paper } from "../waterline/ink.ts";
import { stamp } from "../waterline/stamp.ts";
import { botPlanLabel } from "../crew-planning.ts";

import { characterIds, characters } from "@seventh-tide/rules";
import { specialties } from "../harbour.ts";
import type { Player } from "../model.ts";
import { across } from "./table.ts";
import {
  text,
  greenInk,
  wrap,
  ink,
  ivory,
  gold,
  teal,
  type Brush,
} from "./ink.ts";
import type { Controller } from "./controller.ts";

function portrait(g: Brush, p: Player, w: number, h: number, banner: string) {
  const base = h - 210;
  paper(g, w, h);
  script(g, p.name, w / 2, 41, w - 48, 40, ink);
  image(g, p.id + ".webp", 23, 72, w - 46, base - 72, 4, 0.12);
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
  wrap(g, p.signatureDetail, w / 2, base + 80, w - 44, 23, ink, 2);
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
      base + 127,
      w - 53,
      23,
      ink,
      "small",
    );
    wrap(g, p.professionDetail, w / 2, base + 168, w - 44, 23, ink, 2);
  }
}

export function harbour(c: Controller) {
  const { s, v, t } = c,
    lobby = v.mode === "lobby";
  port(c);
  const peer = s.room?.id.startsWith("p-");
  const host = peer ? v.helm : 0;

  v.crew.forEach((p, i) => {
    const four = v.crew.length === 4;
    const w = four ? 154 : 195,
      h = 244,
      x = across(i, v.crew.length, w + 8, 1073),
      y = 642 + Math.abs(i - (v.crew.length - 1) / 2) * 10;
    const editable =
      !lobby ||
      (v.departureMode !== "retry" &&
        (i === v.me || (v.me === host && i >= v.humans)));
    const role = lobby
      ? i >= v.humans
        ? "BOT"
        : i === v.me
          ? "YOU"
          : v.joinedSeats.includes(i)
            ? peer
              ? "READY"
              : "JOINED"
            : "OPEN SEAT"
      : i === 0
        ? "YOU"
        : "CREW";
    const specialtiesLine = specialties(p.id, v.rulesVersion).join("  +  ");
    const invite = lobby && v.invites.includes(i);
    t.add({
      id: "sailor" + i,
      x,
      y,
      w,
      h,
      angle: (i - (v.crew.length - 1) / 2) * 0.076,
      depth: true,
      playingCard: true,
      cache: JSON.stringify([p.id, role, editable, specialtiesLine]),
      ...(editable ? { action: () => c.open("crew", i) } : {}),
      paint(g) {
        stamp(g, p, w, h, role, specialtiesLine);
      },
    });
    if (invite && (!peer || !v.joinedSeats.includes(i)))
      t.button(
        "invite" + i,
        "Copy " + p.name + "’s invite",
        228,
        v.humans === 4 ? 423 + i * 96 : 454 + i * 103,
        362,
        () => void s.invite(i),
        false,
        86,
      );
  });
  if (lobby) {
    if (peer && v.me !== host && !v.joinedSeats.includes(v.me))
      t.button(
        "ready",
        "Ready to sail",
        235,
        377,
        360,
        () => void s.launch(),
        true,
        85,
      );
    else if (
      (!peer || v.joinedSeats.length >= v.humans) &&
      (v.me === host || v.me === v.helm) &&
      (!v.departureMode || v.joinedSeats.length >= v.humans)
    )
      t.button(
        "launch",
        v.joinedSeats.length >= v.humans ? "Cast off" : "Begin with open seats",
        253,
        377,
        410,
        () => void s.launch(),
        true,
        85,
      );
    else
      t.label(
        "waiting",
        v.me === host
          ? "Waiting for your crew to join"
          : "Waiting for the helm to cast off",
        337,
        peer && v.me === host && manualMode() ? 348 : 370,
        578,
        32,
        ivory,
      );
    return;
  }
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
        g.fillStyle = selected ? "#ffb360" : cream;
        g.beginPath();
        g.roundRect(2, 2, 300, 146, 8);
        g.fill();
        image(g, id + ".webp", 10, 10, 110, 130, 4, 0.15);
        script(g, p.name, 208, 38, 151, 38, ink);
        text(g, p.job, 208, 78, 156, 25, ink, "small");
        text(
          g,
          locked
            ? "Already aboard"
            : selected
              ? "Aboard"
              : specialties(id, v.rulesVersion).join(" + "),
          208,
          112,
          154,
          24,
          greenInk,
          "small",
        );
      },
    });
  });
}

export function skills(c: Controller) {
  const { v, t } = c;
  t.label("skillTitle", "Crew skills", 720, 56, 670, 52);
  v.crew.forEach((p, i) => {
    const width = v.crew.length === 4 ? 310 : 394;
    const x = across(i, v.crew.length, width + 27);
    t.add({
      id: "skills" + i,
      x,
      y: 330,
      w: width,
      h: 444,
      depth: true,
      paint: (g) =>
        portrait(
          g,
          p,
          width,
          444,
          p.role +
            " · " +
            p.cold +
            " COLD · " +
            p.ration +
            (p.ration === 1 ? " RATION" : " RATIONS"),
        ),
    });
    if (p.botRoles || p.signal)
      t.add({
        id: "plan" + i,
        x,
        y: 609,
        w: width,
        h: 96,
        paint: (g) => shadow(g, width, 96),
      });
    if (p.botRoles) {
      t.label(
        "water" + i,
        "Water · " + botPlanLabel(p.botRoles.water, v.crew),
        x,
        590,
        width - 30,
        26,
        teal,
        true,
      );
      t.label(
        "raft" + i,
        "Raft · " + botPlanLabel(p.botRoles.raft, v.crew),
        x,
        628,
        width - 30,
        26,
        teal,
        true,
      );
    } else if (p.signal)
      t.label("flag" + i, p.signal, x, 590, width - 30, 23, gold, true);
  });
}
