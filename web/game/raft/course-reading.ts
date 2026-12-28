import type { TideRoute } from "@seventh-tide/rules";
import { routeArt, routeDanger, type GameView } from "../model.ts";

// Several watches share the hull and dive orders. Only a timber cut
// belongs to the grip. Other creatures keep their own counter artwork.
export function coursePicture(v: GameView, route: TideRoute) {
  if (route.breakdown.pressureKind === "timber") return "watch-cut.webp";
  if (v.sighting?.state === "gripping") {
    if (route.id === "dive") return "watch-haul.webp";
    if (route.id === "pry" && v.sighting.id === "maw") return "watch-pry.webp";
  }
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
  const supply = [
    f.ration ? "+" + f.ration : "",
    f.rationSpent ? "−" + f.rationSpent : "",
    f.pursuitRation ? "−" + f.pursuitRation : "",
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
            : "All three survive");
  const price = [
    v.hull === f.hull
      ? "Hull holds at " + f.hull
      : "Hull " + v.hull + " → " + f.hull,
    supply ? supply + " ration" : "",
    f.braceUsed ? f.braceUsed + " brace spent" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    art: coursePicture(v, route),
    price,
    outcome,
    fatal: Boolean(risk),
    flag: flags.length ? "Flag · " + flags.map((p) => p.name).join(" + ") : "",
    shelter: shelter(route),
  };
}
