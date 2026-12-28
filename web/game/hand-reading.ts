import { creatures, coldLimit, gripToolNames } from "@seventh-tide/rules";
import { objective, tableWatch } from "./table-reading.ts";
import { playPreview } from "./play-preview.ts";
import { waitingHumans } from "./crew-handoff.ts";
import type { Card, GameView } from "./model.ts";

export function tagEffect(v: GameView, card: Card) {
  // A recipient is not yet known for a sling or a tin. A swimmer already is.
  const swimmer = v.swimmer === null ? undefined : v.crew[v.swimmer];
  if (!card.effect.startsWith("They shed ")) return card.effect;
  const name = card.flavor.includes("swimmer") ? swimmer?.name : undefined;
  return card.effect.replace("They shed ", (name ?? "One sailor") + " sheds ");
}

// A tool in the wrong position still has its ordinary effect, but cannot
// set that rig. Name both jobs without making assumptions about other hands.
export function rigOrders(v: GameView) {
  const grip = v.sighting?.tackle;
  if (!grip || v.practice) return [];
  const swimmer = v.swimmer === null ? undefined : v.crew[v.swimmer];
  const tools = gripToolNames(v.rulesVersion);
  return [
    grip.line
      ? ""
      : (swimmer?.name ?? "Swimmer") + " in water · " + tools.water,
    grip.hook ? "" : "On raft · " + tools.raft,
  ].filter(Boolean);
}

function status(v: GameView) {
  const local = v.crew[v.me];
  const mark = v.practice
    ? "Drill " + v.practice.step + "/" + v.practice.steps
    : ["", "I", "II", "III", "IV", "V", "VI", "VII", "Crossing"][v.tide];
  return [
    mark,
    local?.name + " · " + local?.cold + " cold",
    local?.ration + (local?.ration === 1 ? " ration" : " rations"),
    v.hull + " hull",
    v.brace + " brace",
  ].join(" / ");
}

export function handReading(v: GameView, card?: Card) {
  const reading = tableWatch(v, card);
  const warning = reading?.warning;
  const exposure = reading
    ? "Swimmer +" + reading.watch.exposure + " cold at watch end"
    : "";
  const caution = warning
    ? [warning.title, warning.alternative || warning.detail].join(" · ")
    : "";
  const mark = status(v);
  if (!card) {
    const swimmer = v.swimmer === null ? undefined : v.crew[v.swimmer];
    const rig = v.sighting?.state === "gripping" && v.sighting.tackle;
    const showRig =
      rig && !v.practice && v.hand.length > 0 && !(rig.hook && rig.line);
    const waiting = waitingHumans(v);
    const title = !v.moves.length
      ? "Waiting for " + (waiting.join(" and ") || "the crew")
      : showRig
        ? "Rig a tool"
        : v.sighting?.state === "gripping"
          ? v.sighting.name
          : v.title;
    const detail =
      showRig && swimmer && v.moves.length
        ? swimmer.name +
          " has " +
          swimmer.cold +
          " cold in the water. " +
          coldLimit +
          " is fatal."
        : objective(v);
    return {
      fatal: false,
      mark,
      title,
      detail,
      context: showRig && v.moves.length ? objective(v) : exposure,
      caution,
      order: "",
    };
  }
  // The replacement and retention variants differ in payment. Show the
  // ordinary move here and compare both ration balances at the next step.
  const base = card.refit && card.moves.find((m) => !m.retain);
  const preview = playPreview(v, base ? { ...card, moves: [base] } : card);
  const changes = preview?.kind === "readings" ? preview.readings : [];
  const fatal = changes.find(
    (r) => r.change.resource === "cold" && !r.favorable && r.after >= coldLimit,
  );
  const sailor = fatal && v.crew[fatal.change.sailor ?? v.me]?.name;
  const details = changes
    .filter((r) => r !== fatal)
    .map((r) => {
      const actor = r.change.sailor !== null && v.crew[r.change.sailor];
      return actor && r.change.resource === "cold" && r.favorable
        ? actor.name + " drops to " + r.after + " cold"
        : r.label + " " + r.before + " → " + r.after;
    });
  const drawsOff =
    v.sighting?.id === "mimic" &&
    (v.sighting.ward || v.sighting.state === "crossing") &&
    v.me !== v.swimmer &&
    card.moves.some((m) => m.card === creatures.mimic.counter);
  if (drawsOff) details.unshift("Draw the Mimic away");
  const detail =
    card.restriction ||
    details.join(" · ") ||
    (fatal
      ? "Warm " + sailor + " before the watch ends."
      : card.effect || card.cost);
  return {
    fatal: Boolean(fatal && sailor),
    mark:
      fatal && sailor
        ? sailor +
          " " +
          fatal.before +
          " → " +
          fatal.after +
          " cold / fatal at watch end"
        : mark,
    title: card.name,
    detail,
    context: "",
    caution,
    order: !card.moves.length
      ? ""
      : card.refit
        ? card.moves.length > 1
          ? "Keep or replace"
          : "Review replacement"
        : preview?.kind === "choice"
          ? preview.prompt
          : "Play now",
  };
}
