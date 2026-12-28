import {
  creaturePressure,
  creatures,
  type CreatureId,
  type TideResult,
  type ResourceChange,
} from "@seventh-tide/rules";
import type { GameView } from "./model.ts";
import { newTideResult } from "./motion-plan.ts";
import type { Cue } from "../sound.ts";

export interface CreatureSighting {
  id: CreatureId;
  name: string;
  state:
    "gripping" | "following" | "closing" | "held" | "crossing" | "diverted";
  detail: string;
  counter: string;
  marker: "warning" | "water" | "brace" | "check";
  adverse: boolean;
  ward?: { brace: number; required: number };
  tackle?: { line: boolean; hook: boolean };
}

interface SightingInput {
  id: CreatureId;
  phase: GameView["mode"];
  pursuit?: string | undefined;
  reef?: string | undefined;
  grip?: boolean | { line: boolean; hook: boolean };
  brace: number;
  swimmerRations?: number | undefined;
}

/** A public sighting, not a route forecast. Some routes can avoid its pressure. */
export function creatureSighting(
  input: SightingInput,
): CreatureSighting | undefined {
  if (!["board", "cards", "event"].includes(input.phase)) return undefined;
  const creature = creatures[input.id];
  const common = {
    id: input.id,
    name: creature.name,
    counter: creature.counterName,
  };
  if (input.reef === "drawn-off" || input.pursuit === "drawn-off")
    return {
      ...common,
      state: "diverted",
      detail:
        input.reef === "drawn-off"
          ? "Drawn off · echo crossing opens"
          : "Drawn off · pressure cleared",
      marker: "check",
      adverse: false,
    };
  if (input.reef === "following")
    return {
      ...common,
      state: "crossing",
      detail: "Bars the echo crossing",
      marker: "warning",
      adverse: true,
    };
  if (input.grip && !input.pursuit) {
    const tackle =
      typeof input.grip === "object"
        ? input.grip
        : { line: false, hook: false };
    return {
      ...common,
      state: "gripping",
      detail:
        tackle.line && tackle.hook
          ? "Both tools set · grip remains"
          : tackle.line
            ? "Water line set · raft tackle needed"
            : tackle.hook
              ? "Raft tackle set · water line needed"
              : "Grips the raft · rig both tools",
      marker: tackle.line && tackle.hook ? "check" : "warning",
      adverse: true,
      tackle,
    };
  }
  if (input.pursuit !== "following" && input.pursuit !== "closing")
    return undefined;

  const brace = input.phase === "board" ? 0 : input.brace;
  const ward = { brace, required: creature.brace };
  if (brace >= creature.brace)
    return {
      ...common,
      state: "held",
      detail: "Held back by brace",
      marker: "brace",
      adverse: false,
      ward,
    };
  if (input.pursuit === "following")
    return {
      ...common,
      state: "following",
      detail: "Follows at a distance",
      marker: "water",
      adverse: false,
      ward,
    };

  const pressure = creaturePressure(
    input.id,
    true,
    brace,
    input.swimmerRations ?? 0,
  );
  const risk =
    input.id === "mimic" && input.swimmerRations === undefined
      ? "−1 held ration or +1 cold"
      : pressure.hull
        ? "−1 hull"
        : pressure.ration
          ? "−1 held ration"
          : "+1 swimmer cold";
  return {
    ...common,
    state: "closing",
    detail: `Closing · risks ${risk}`,
    marker: "warning",
    adverse: true,
    ward,
  };
}

/** A sighting animates on state changes, never on a poll, rejoin, or menu redraw. */
export function newSighting(prior: GameView | undefined, now: GameView) {
  const sighting = now.sighting;
  if (
    !prior ||
    !sighting ||
    !["board", "cards", "event", "recover", "chart"].includes(prior.mode)
  )
    return undefined;
  return prior.sighting?.id !== sighting.id ||
    prior.sighting.state !== sighting.state
    ? sighting
    : undefined;
}

export function sightingAccent(sighting: CreatureSighting) {
  if (sighting.state === "held" || sighting.state === "diverted")
    return { color: 0xb4cba4, kind: "shelter" as const };
  return sighting.id === "maw"
    ? { color: 0xc8ad8b, kind: "water" as const }
    : sighting.id === "mimic"
      ? { color: 0xdcb169, kind: "stamp" as const }
      : { color: 0xaecbde, kind: "frost" as const };
}

export function confirmedCreatureImpact(
  result: TideResult,
): ResourceChange | undefined {
  return result.pursuitHull
    ? { resource: "hull", sailor: null, amount: -result.pursuitHull }
    : result.pursuitRation
      ? {
          resource: "ration",
          sailor: result.swimmer,
          amount: -result.pursuitRation,
        }
      : result.pursuitCold
        ? {
            resource: "cold",
            sailor: result.swimmer,
            amount: result.pursuitCold,
          }
        : undefined;
}

export type ReactionKind =
  "approach" | "prepare" | "ward" | "release" | "miss" | "attack";
export interface CreatureReaction {
  from?: CreatureSighting["state"];
  id: CreatureId;
  kind: ReactionKind;
  cue: Cue;
  delay: number;
  duration: number;
}

const characterCues = {
  maw: { approach: "iron-maw", release: "maw-release", attack: "maw-attack" },
  mimic: {
    approach: "lantern-mimic",
    release: "mimic-release",
    attack: "mimic-attack",
  },
  choir: {
    approach: "drowned-choir",
    release: "choir-release",
    attack: "choir-attack",
  },
} as const;

/** Only confirmed public transitions. A ward or earned tackle is not a
 * diversion; a missed counter is not an attack until the course settles. */
export function creatureReaction(
  prior: GameView | undefined,
  now: GameView,
): CreatureReaction | undefined {
  if (
    !prior ||
    !["chart", "board", "cards", "event", "recover"].includes(prior.mode)
  )
    return undefined;
  const id = prior.sighting?.id ?? now.sighting?.id ?? now.creature;
  if (!id) return undefined;
  const reaction = (
    kind: ReactionKind,
    cue: Cue,
    delay: number,
    duration: number,
  ): CreatureReaction => ({
    id,
    kind,
    cue,
    delay,
    duration,
    ...(prior.sighting ? { from: prior.sighting.state } : {}),
  });
  const result = newTideResult(prior, now);
  if (result) {
    if (confirmedCreatureImpact(result))
      return reaction("attack", characterCues[id].attack, 120, 830);
    if (
      result.route.kind === "pry" ||
      (result.route.kind === "cut-gear" &&
        prior.sighting &&
        prior.sighting.state !== "diverted")
    )
      return reaction("release", characterCues[id].release, 140, 900);
    // The new watch is behind the receipt. Do not announce its pressure
    // before this watch is acknowledged.
    return undefined;
  }
  const sighting = newSighting(prior, now);
  if (sighting?.state === "diverted")
    return reaction("release", characterCues[id].release, 120, 920);
  if (prior.tide === now.tide) {
    const before = prior.sighting?.tackle,
      after = now.sighting?.tackle;
    if (
      before &&
      after &&
      ((!before.line && after.line) || (!before.hook && after.hook))
    )
      return reaction("prepare", "counter-tackle", 120, 610);
    const missed = now.requirements.some(
      (r) =>
        ["counter", "pry", "echo-crossing"].includes(r.id) &&
        r.state === "locked" &&
        prior.requirements.some((p) => p.id === r.id && p.state === "pending"),
    );
    if (
      missed &&
      now.sighting?.state !== "held" &&
      now.sighting?.state !== "diverted"
    )
      return reaction("miss", "counter-missed", 100, 620);
  }
  if (sighting?.state === "held") return reaction("ward", "blocked", 120, 610);
  if (sighting)
    return reaction("approach", characterCues[sighting.id].approach, 0, 820);
  return undefined;
}

/** Persistent receipt context, reconstructed from accepted results and
 * public plays even after a reload. It never promises survival. */
export function creatureReceiptReading(view: GameView) {
  const id = view.creature,
    result = view.result;
  if (!id || !result) return undefined;
  const name = creatures[id].name;
  const impact = confirmedCreatureImpact(result);
  if (impact) {
    const detail =
      impact.resource === "hull"
        ? "−1 hull"
        : impact.resource === "ration"
          ? "−1 held ration"
          : "+1 swimmer cold";
    return {
      id,
      kind: "attack" as const,
      caption: `${name} · ${detail}`,
      marker: impact.resource,
    };
  }
  const record = view.watchHistory.find((w) => w.result.tide === result.tide);
  if (
    result.route.kind === "pry" ||
    record?.plays.some((p) => p.luredCreature)
  ) {
    return {
      id,
      kind: "release" as const,
      caption:
        result.route.kind === "pry" ? "Grip released" : `${name} · diverted`,
      marker: "check",
    };
  }
  return undefined;
}
