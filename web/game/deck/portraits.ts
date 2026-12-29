import { image, stretch, shade as shadow } from "../raft/pieces.ts";
import { port, harbourTools } from "./harbour.ts";
import { dial } from "./engraving.ts";
import { ordersAtSea } from "../course-layout.ts";
import { botPlanLabel } from "../crew-planning.ts";
import { slip } from "./watch.ts";
import { characterIds, characters } from "@seventh-tide/rules";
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

function portrait(g: Brush, p: Player, w: number, h: number, banner: string) {
  const base = h - 210;
  stretch(g, "abyss-face.webp", w, h);
  text(g, p.name, w / 2, 44, w - 48, 36, ink);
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
  const positions = ordersAtSea(v.crew.length);
  v.crew.forEach((p, i) => {
    const pos = positions[i];
    if (!pos) return;
    const { x, y, w, h } = pos;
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
      cache: JSON.stringify([p.id, role, editable, specialtiesLine]),
      ...(editable ? { action: () => c.open("crew", i) } : {}),
      paint(g) {
        slip(g, w, h, false, editable);
        const badge = h - 20;
        picture(g, p.id + "-badge.webp", 11, 10, badge, badge);
        text(g, p.name, 140, h * 0.29, 195, h * 0.33, ink, "title", "left");
        text(g, role, w - 59, h * 0.26, 168, 26, redInk, "small", "right");
        text(g, p.job, 140, h * 0.57, w - 195, 26, ink, "small", "left");
        text(
          g,
          specialtiesLine,
          140,
          h * 0.8,
          w - 195,
          24,
          ink,
          "small",
          "left",
        );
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
        252,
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
        252,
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
        250,
        578,
        32,
        ink,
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
