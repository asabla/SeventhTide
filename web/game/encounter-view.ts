import {
  creaturePressure,
  creatures,
  type CreatureId,
  type TideResult,
  type ResourceChange,
} from "@seventh-tide/rules";
import type { GameView } from "./model.ts";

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
}

interface SightingInput {
  id: CreatureId;
  phase: GameView["mode"];
  pursuit?: string | undefined;
  reef?: string | undefined;
  grip?: boolean;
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
  if (input.grip && !input.pursuit)
    return {
      ...common,
      state: "gripping",
      detail: "Grips the raft · rig both tools",
      marker: "warning",
      adverse: true,
    };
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

export function sightingCue(sighting: CreatureSighting) {
  if (sighting.state === "held") return "blocked" as const;
  if (sighting.state === "diverted") return undefined; // the confirmed counter has its own material voice
  return sighting.id === "maw"
    ? ("iron-maw" as const)
    : sighting.id === "mimic"
      ? ("lantern-mimic" as const)
      : ("drowned-choir" as const);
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
