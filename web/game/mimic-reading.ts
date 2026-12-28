import {
  creaturePressure,
  creatures,
  type TideRoute,
} from "@seventh-tide/rules";
import { creatureReceiptReading } from "./encounter-view.ts";
import type { GameView, Player } from "./model.ts";

// Before the crew plays, the stock and brace can still change. Keep the
// conditional loss separate from the guaranteed base swim exposure.
export function mimicWarning(v: GameView, swimmer?: Player) {
  const sight = v.sighting;
  if (sight?.id !== "mimic") return "";
  const counter = sight.counter + " from the raft";
  switch (sight.state) {
    case "crossing":
      return "Mimic bars the echo crossing · Use " + counter;
    case "following":
      return "Mimic follows · Use " + counter;
    case "closing": {
      const loss = !swimmer
        ? "swimmer risks 1 held ration or 1 extra cold"
        : swimmer.name +
          " risks " +
          (creaturePressure(sight.id, true, 0, swimmer.ration).ration
            ? "1 held ration"
            : "1 extra cold");
      const risk = "Mimic closing · " + loss;
      return v.mode === "board"
        ? risk
        : "Mimic · " +
            loss +
            " · " +
            creatures.mimic.brace +
            " brace or " +
            counter;
    }
    default:
      return "";
  }
}

// Once all plays are in, use each legal route. A gear cut can remove
// pursuit even if the other cards show a loss.
export function mimicCourse(v: GameView, route: TideRoute) {
  if (v.sighting?.id !== "mimic") return "";
  const { state } = v.sighting;
  if (state === "gripping")
    return route.id === "pry"
      ? "Mimic lets go"
      : route.forecast.outcome === "lost"
        ? ""
        : "Mimic follows";
  if (state === "diverted") return "Mimic drawn off";
  if (route.id === "cut-gear") return "Mimic takes the gear";
  if (state === "held") return "Brace holds off Mimic";
  const f = route.forecast;
  const name =
    v.swimmer === null ? "Swimmer" : (v.crew[v.swimmer]?.name ?? "Swimmer");
  if (f.pursuitRation) return "Mimic steals " + name + "’s ration";
  if (route.breakdown.water.creature) return "Mimic · " + name + " +1 cold";
  return "";
}

export function commonMimicCourse(v: GameView) {
  const first = v.routes[0];
  if (v.practice || v.sighting?.id !== "mimic" || !first) return "";
  const loss = mimicCourse(v, first);
  return v.routes.every((r) => mimicCourse(v, r) === loss) ? loss : "";
}

export function mimicResult(v: GameView) {
  const r = v.result;
  if (v.creature !== "mimic" || !r) return "";
  const name = v.crew[r.swimmer]?.name ?? "Swimmer";
  if (r.pursuitRation) return "Mimic stole " + name + "’s ration";
  if (r.pursuitCold) return "Mimic · " + name + " +1 cold";
  if (r.route.kind === "pry") return "Mimic released the raft";
  return creatureReceiptReading(v)?.kind === "release" ? "Mimic drawn off" : "";
}
