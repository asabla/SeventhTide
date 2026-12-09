import {
  creatureIn,
  lastWatch,
  survivalRules,
  stormWatch,
} from "@seventh-tide/rules";
import { swimmerSuitability } from "./crew-planning.ts";
import type { GameView } from "./model.ts";

export function watchSeals(
  v: Pick<GameView, "rulesVersion" | "tide" | "mode" | "practice">,
) {
  if (v.practice)
    return Array.from({ length: v.practice.steps }, (_, i) => ({
      watch: i + 1,
      label: String(i + 1),
      crossing: false,
      current: !v.practice?.complete && i + 1 === v.practice?.step,
      done: Boolean(v.practice?.complete) || i + 1 < (v.practice?.step ?? 0),
    }));
  const current = v.mode === "salvage" || v.mode === "chart" ? 0 : v.tide;
  return Array.from({ length: lastWatch(v) }, (_, i) => ({
    watch: i + 1,
    label: ["I", "II", "III", "IV", "V", "VI", "VII", "VII"][i] ?? "",
    crossing: i === 7,
    current: i + 1 === current && v.mode !== "won",
    done: i + 1 < current || (v.mode === "won" && i + 1 === current),
  }));
}

export function stormStage(v: Pick<GameView, "rulesVersion" | "tide">) {
  if (!survivalRules(v) || v.tide < stormWatch(v)) return "open";
  if (v.tide === 7) return "breakers";
  if (v.tide === 8) return "crossing";
  return "storm";
}

export function boardingForecast(
  v: Pick<GameView, "rulesVersion" | "tide">,
  cold: number,
) {
  const reading = swimmerSuitability(v, cold);
  return { ...reading, needsWarmth: reading.warmth > 0 };
}

export function raftForecast(
  v: Pick<GameView, "crew" | "swimmer">,
  route: GameView["routes"][number],
) {
  const shelter = route.forecast.raftCold;
  if (shelter === undefined) return undefined;
  const sailors = v.crew
    .filter((s) => s.seat !== v.swimmer)
    .map((s) => ({
      name: s.name,
      before: s.cold,
      after: route.forecast.cold[s.seat] ?? s.cold,
    }));
  return {
    marker: shelter < 0 ? "shelter" : shelter > 0 ? "exposed" : "brace",
    label:
      shelter < 0
        ? route.forecast.leeShelter
          ? "LEE · −1 COLD"
          : "RAFT −1 COLD"
        : shelter > 0
          ? "RAFT +1 COLD"
          : route.forecast.rigUsed === "screen"
            ? "LEE SCREEN · HOLDS"
            : "RAFT COLD HOLDS",
    sailors,
  };
}

export function lastWatchReceipt(
  v: Pick<
    GameView,
    "result" | "receipt" | "tide" | "mode" | "course" | "rulesVersion"
  >,
) {
  const result = v.result;
  if (
    v.mode !== "board" ||
    result?.tide !== v.tide - 1 ||
    (result.raftCold === undefined && !v.receipt)
  )
    return undefined;
  const raftCold = result.raftCold ?? v.receipt?.breakdown.raft.cold ?? 0;
  const supply = v.receipt?.breakdown.supply;
  const netRations = supply
    ? supply.found +
      supply.fitting -
      supply.spent -
      supply.stolen -
      (v.receipt?.recoverySpent ?? 0)
    : result.ration;
  return {
    marker: raftCold < 0 ? "shelter" : raftCold > 0 ? "exposed" : "brace",
    exposure:
      result.route.kind === "haul-locker" && result.route.rigFitted
        ? "Rig fitted"
        : raftCold < 0
          ? result.leeShelter
            ? "Shoal sheltered the raft"
            : "Raft sheltered"
          : raftCold > 0
            ? "Raft exposed"
            : result.rigUsed === "screen"
              ? "Lee screen held"
              : result.rigUsed === "ribs"
                ? "Copper ribs absorbed 1"
                : "Cold held",
    supply: netRations
      ? `${netRations > 0 ? "+" : "−"}${Math.abs(netRations)} net ration${Math.abs(netRations) === 1 ? "" : "s"}`
      : "No net rations",
    pursuit: result.pursuitHull
      ? { marker: "hull", detail: "Maw −1 hull" }
      : result.pursuitRation
        ? { marker: "ration", detail: "Mimic −1 held ration" }
        : result.pursuitCold
          ? {
              marker: "cold",
              detail: `${creatureIn(v)?.id === "mimic" ? "Mimic" : creatureIn(v)?.id === "choir" ? "Choir" : "Creature"} +1 swimmer cold`,
            }
          : undefined,
  };
}

export function endingReadings(v: Pick<GameView, "result" | "crew">) {
  const r = v.result;
  if (!r || r.raftCold === undefined) return [];
  const damage = ("lost" in r.route ? r.route.lost : 0) + (r.pursuitHull ?? 0);
  return [
    {
      marker: "hull",
      title: "HULL DAMAGE",
      detail: damage ? `−${damage} hull` : "Hull held",
      adverse: damage > 0,
    },
    {
      marker: "cold",
      title: "SWIMMER EXPOSURE",
      detail: `${v.crew[r.swimmer]?.name ?? "Swimmer"} +${(r.exposure[r.swimmer] ?? 0) + ("cold" in r.route ? r.route.cold : 0)} cold`,
      adverse: true,
    },
    {
      marker: r.raftCold < 0 ? "shelter" : r.raftCold > 0 ? "exposed" : "brace",
      title: "RAFT EXPOSURE",
      detail:
        r.raftCold < 0
          ? "Sheltered"
          : r.raftCold > 0
            ? "+1 cold each"
            : r.rigUsed === "screen"
              ? "Lee screen held"
              : "Cold held",
      adverse: r.raftCold > 0,
    },
    {
      marker: "ration",
      title: "SUPPLIES",
      detail: r.rationSpent
        ? "1 ration spent on crossing"
        : r.ration
          ? `${v.crew[r.swimmer]?.name ?? "Swimmer"} +${r.ration}`
          : "None recovered",
      adverse: Boolean(r.rationSpent),
    },
  ];
}

export function weatherIntensity(v: GameView | undefined) {
  if (!v || ["setup", "lobby", "join", "salvage"].includes(v.mode)) return 0.32;
  if (v.mode === "won") return 0.18;
  if (v.mode === "lost") return 0.38;
  const stage = stormStage(v);
  const force =
    stage === "crossing"
      ? 0.98
      : stage === "breakers"
        ? 0.88
        : stage === "storm"
          ? 0.72
          : 0.45;
  return Math.max(
    force,
    v.pursuit === "closing" ? 1 : v.mode === "event" ? 0.75 : 0,
  );
}
