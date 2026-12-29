import { mimicCourse, commonMimicCourse } from "../mimic-reading.ts";
import type { TideRoute, CreatureId } from "@seventh-tide/rules";
import { routeArt, routeDanger, type GameView } from "../model.ts";

export function gripPrints(id: CreatureId) {
  const prefix = id === "mimic" ? "watch-mimic-" : "watch-";
  return {
    cut: prefix + "cut.webp",
    haul: prefix + "haul.webp",
    pry: id === "choir" ? undefined : prefix + "pry.webp",
  };
}

// Hull and dive orders can appear outside a grip.
export function coursePicture(v: GameView, route: TideRoute) {
  if (v.sighting?.state === "gripping") {
    const prints = gripPrints(v.sighting.id);
    if (route.breakdown.pressureKind === "timber") return prints.cut;
    if (route.id === "dive") return prints.haul;
    if (route.id === "pry" && prints.pry) return prints.pry;
  }
  if (route.breakdown.pressureKind === "timber") return "watch-cut.webp";
  if (route.id === "dive") return "float-on-the-line.webp";
  return routeArt(route.id, v.title, v.plays, v.swimmer, v.rulesVersion);
}

function shelter(route: TideRoute) {
  const f = route.forecast;
  if (!f.raftCold) return "";
  return f.raftCold > 0
    ? "Exposed · Raft gains 1 cold"
    : (f.leeShelter ? "Shelter" : "Spare brace") + " · Raft sheds 1 cold";
}

// The shared line must disappear if even one option changes the protection.
export function sharedShelter(routes: readonly TideRoute[]) {
  const first = routes[0];
  return first &&
    routes.length > 1 &&
    routes.every((r) => shelter(r) === shelter(first))
    ? shelter(first)
    : "";
}

export function courseReading(v: GameView, route: TideRoute) {
  const f = route.forecast;
  const risk = routeDanger(v, route);
  const flags = v.crew.filter((p) => v.recommendations[p.seat] === route.id);
  const swimmer =
    v.sighting?.id === "mimic" && v.swimmer !== null
      ? v.crew[v.swimmer]?.name
      : undefined;
  const impact = Boolean(f.pursuitRation || route.breakdown.water.creature);
  const supply = [
    f.ration ? "+" + f.ration : "",
    f.rationSpent ? "−" + f.rationSpent : "",
    f.pursuitRation && v.sighting?.id !== "mimic" ? "−" + f.pursuitRation : "",
  ]
    .filter(Boolean)
    .join(" ");
  const outcome =
    risk ||
    (f.outcome === "recover"
      ? route.id === "cut-gear"
        ? "Lose a hand slot"
        : "Equipment decision"
      : f.outcome === "won"
        ? "Rescue"
        : f.finalePrepared
          ? "Crossing prepared"
          : route.breakdown.channelMarked
            ? "Mark safe channel"
            : v.crew.length === 4
              ? "All four survive"
              : "All three survive");
  const price = [
    v.hull === f.hull
      ? (swimmer && supply ? "Hull " : "Hull holds at ") + f.hull
      : "Hull " + v.hull + " → " + f.hull,
    supply
      ? (swimmer ? swimmer + " " : "") +
        supply +
        (f.ration > 1 ? " rations" : " ration")
      : "",
    f.braceUsed ? f.braceUsed + " brace spent" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    mimic: impact || !commonMimicCourse(v) ? mimicCourse(v, route) : "",
    impact,
    art: coursePicture(v, route),
    price,
    outcome,
    fatal: Boolean(risk),
    flag: flags.length ? "Flag · " + flags.map((p) => p.name).join(" + ") : "",
    shelter: shelter(route),
  };
}
