import { hostSeat, inviteSeat } from "../room.ts";
import { endingPlan } from "./ending-plan.ts";
import type { RetryMode } from "../../shared/voyage-retry.ts";
import { manualRulesVersion } from "../playing-guide.ts";
import { orderStamp, type OrderStamp } from "./crew-handoff.ts";
import { botPlanLabel } from "./crew-planning.ts";
import { cardCopy } from "../equipment-copy.ts";
import { reportVoyage, type VoyageReport } from "./journal.ts";
import { challengeInfo, type ChallengeId } from "@seventh-tide/rules";
import {
  practiceGuide,
  type PracticeGuide,
  type PracticeScenario,
} from "./practice.ts";
import {
  baseExposure,
  rigs,
  finaleIn,
  finales,
  type RigId,
  creatureIn,
  creaturePressure,
  type CreatureId,
  equipmentRules,
  isTool,
  pairing,
  equipmentPreview,
  type CourseId,
  raftRecovery,
  bellBuoy,
  characterIdAt,
  characters,
  coldLimit,
  tideName,
  currentEvent,
  encounterNarrative,
  counterRulesVersion,
  defaultRoster,
  handPreview,
  lockerFind,
  maxHull,
  previewRoutes,
  watchForecast,
  encounterRequirements,
  type EncounterRequirement,
  actionAvailability,
  type EquipmentAccess,
  previewWatchActions,
  type WatchForecast,
  previewActions,
  reefPursuit,
  secondWake,
  seaPursuit,
  signatureCharacter,
  professions,
  professionCharges,
  professionCharacter,
  underRaft,
  salvagePreview,
  type CrewPlay,
  type ResourceChange,
  type Move,
  type TideRoute,
  type Voyage,
  type CharacterId,
  type CrewRoster,
  type TideResult,
  type WatchReceipt,
  type WatchRecord,
  type Phase,
} from "@seventh-tide/rules";
import { creatureSighting, type CreatureSighting } from "./encounter-view.ts";
import {
  botIntent,
  botPlan,
  botRolePlans,
  channelScouts,
  seatMoves,
  type BotPlan,
  type BotRoles,
} from "@seventh-tide/rules/crew";
import type { RoomSnapshot } from "../../shared/authority.ts";
import {
  isPlanSignal,
  intentLabel,
  type CrewIntent,
  signalLabels,
  type CrewSignal,
} from "../../shared/crew-signals.ts";
export { signalLabels } from "../../shared/crew-signals.ts";

export interface SalvageReading {
  resource: "hull" | "cold" | "ration";
  label: string;
  before: number;
  after: number;
}
export interface Card {
  key: string;
  name: string;
  art: string;
  flavor: string;
  effect: string;
  cost: string;
  moves: Move[];
  positions?: { name: string; raft: string; water: string };
  tool?: boolean;
  restriction?: string;
  refit?: EquipmentAccess["refit"];
  rationAfter?: number;
  pairHint?: string;
  salvageReadings?: SalvageReading[];
}
export interface Player {
  id: CharacterId;
  name: string;
  job: string;
  cold: number;
  ration: number;
  seat: number;
  role: string;
  signal: string;
  plan: CrewSignal | null;
  intention?: CrewIntent;
  botPlan?: BotPlan;
  botRoles?: BotRoles;
  signature: string;
  signatureDetail: string;
  signaturePosition: string;
  signatureUsed: boolean;
  profession: string;
  professionDetail: string;
  professionPosition: string;
  professionLeft: number | null;
}
export interface GameView {
  order: OrderStamp;
  mode: Phase | "setup" | "lobby" | "join";
  practice?: PracticeGuide;
  challengeId?: ChallengeId;
  report?: VoyageReport;
  tide: number;
  course?: CourseId;
  rig?: RigId;
  finalePrepared?: true;
  channelMarked?: true;
  rulesVersion: number;
  title: string;
  forecast: string;
  art: string;
  pursuit: string;
  creature?: CreatureId;
  sighting?: CreatureSighting;
  clue: string;
  hull: number;
  brace: number;
  roster: CrewRoster;
  crew: Player[];
  me: number;
  helm: number;
  courseSeat: number;
  humans: number;
  online: boolean;
  swimmer: number | null;
  hand: Card[];
  tools: Card[];
  decisions: Card[];
  rigMoves: Move[];
  moves: Move[];
  actionPreviews: Record<string, ResourceChange[]>;
  watch: WatchForecast | null;
  requirements: EncounterRequirement[];
  watchActions: Record<string, WatchForecast | null>;
  acted: number[];
  plays: CrewPlay[];
  routes: TideRoute[];
  recommendations: (string | null)[];
  volunteers: number[];
  offerSeats: number[];
  assistSeats: number[];
  helmAway: boolean;
  joinedSeats: number[];
  coveredSeats: number[];
  invites: number[];
  channelScouts: number[];
  log: string[];
  result: TideResult | null;
  receipt: WatchReceipt | null;
  watchHistory: readonly WatchRecord[];
  rematch: boolean;
  rematchPending: boolean;
  rematchMode: RetryMode | null;
  departureMode: RetryMode | null;
  resume: boolean;
  busy: boolean;
  message: string;
  error: string;
}

export function equipmentKey(id: string, water = false): string {
  if (id === "tin") return "salvage:locker";
  if (id === "patch") return "salvage:spar";
  if (id === "wrap") return "salvage:canvas";
  const name = id === "hook" ? "boathook" : id;
  const extension = id === "hook" || id === "line" ? "jpg" : "webp";
  return `${name}-${water ? "water" : "raft"}.${extension}`;
}
export function toolKey(id: string) {
  const sig = signatureCharacter(id) ?? professionCharacter(id);
  if (sig) return `${sig}-badge.webp`;
  const key = id.split("-")[0];
  if (key === "signal") return "abandoned-station.webp";
  return key === "feed"
    ? "share-a-ration.webp"
    : key === "lash"
      ? "lash-the-timbers.webp"
      : key === "float"
        ? "float-on-the-line.webp"
        : key === "haul"
          ? "haul-the-line.jpg"
          : key === "sound"
            ? "sound-the-depths.jpg"
            : "abyss-back.webp";
}
// Preserve exact move descriptions; the split is presentation only. All
// actions retain the rules-provided move(s), including target variants.
export function equipmentCard(
  held: ReturnType<typeof handPreview>[number],
  water: boolean,
  moves: Move[],
  both = false,
  reusable = false,
): Card {
  const detail = moves[0]?.detail ?? (water ? held.water : held.raft);
  const pair = reusable ? pairing(held.id, water) : undefined;
  return {
    key: held.id,
    name: held.name,
    art: equipmentKey(held.id, water),
    ...(reusable && isTool(held.id) ? { tool: true } : {}),
    ...(pair && !both && !moves.some((move) => move.pair)
      ? {
          pairHint: `${water ? "Raft" : "Water"} ${equipmentPreview(water ? pair.raft : pair.water).name}: ${pair.brace ? "+1 brace" : "+1 hull"}`,
        }
      : {}),
    ...(both
      ? {
          flavor: "",
          effect: `On the raft · ${held.raft}\nIn the water · ${held.water}`,
          positions: { name: held.name, raft: held.raft, water: held.water },
          cost: "",
        }
      : cardCopy(detail)),
    moves,
  };
}
// Targeted equipment and ration orders both encode the recipient after
// the actor. A tool retention suffix must never resolve to a sailor.
export function moveRecipient(id: string, crew: Player[]) {
  const recipient = /^[^-]+-[0-2]-([0-2])$/.exec(id)?.[1];
  return recipient === undefined ? undefined : crew[Number(recipient)];
}
export function actionCards(moves: Move[]): Card[] {
  const groups = new Map<string, Move[]>();
  for (const move of moves) {
    const key = move.id.startsWith("feed-") ? "ration" : (move.card ?? move.id);
    const group = groups.get(key) ?? [];
    group.push(move);
    groups.set(key, group);
  }
  return [...groups].flatMap(([key, choices]) => {
    const first = choices[0];
    if (!first) return [];
    return [
      {
        key,
        name: key === "ration" ? "Share a ration" : first.name,
        art: first.card ? equipmentKey(first.card) : toolKey(first.id),
        flavor: "",
        effect:
          key === "ration"
            ? "Spend 1 ration to shed up to 2 cold."
            : first.detail,
        cost: key === "ration" ? "Spend 1 ration." : "",
        moves: choices,
      },
    ];
  });
}
export function changeText(
  p: { crew: { name: string }[] },
  change: CrewPlay["changes"][number],
) {
  const target =
    change.sailor === null ? "Raft" : (p.crew[change.sailor]?.name ?? "Crew");
  return `${target} ${change.amount >= 0 ? "+" : "−"}${Math.abs(change.amount)} ${change.resource}`;
}
export function raftColdText(cold: -1 | 0 | 1, lee = false) {
  return cold < 0
    ? lee
      ? "Shoal shelter · warmth"
      : "Spare brace · warmth"
    : cold > 0
      ? "Exposed raft · +1 cold each"
      : "No shelter · cold holds";
}
export function routeLines(
  view: Pick<GameView, "crew" | "hull" | "swimmer" | "course">,
  route: TideRoute,
) {
  const sailor = view.swimmer === null ? undefined : view.crew[view.swimmer];
  return [
    route.forecast.hull === view.hull
      ? `Hull holds at ${view.hull}`
      : `Hull ${view.hull} → ${route.forecast.hull}`,
    ...(sailor
      ? [
          `${sailor.name} ${sailor.cold} → ${route.forecast.cold[sailor.seat]}/${coldLimit} cold`,
          `+${route.forecast.ration} ration${route.forecast.ration === 1 ? "" : "s"}`,
          ...(route.forecast.rationSpent
            ? ["Spend " + route.forecast.rationSpent + " held ration"]
            : []),
          ...(route.forecast.pursuitRation
            ? ["Lantern Mimic steals 1 held ration"]
            : []),
          ...(route.forecast.pursuitHull ? ["Iron Maw tears away 1 hull"] : []),
        ]
      : []),
    ...(route.forecast.finalePrepared && view.course
      ? [finales[view.course].ready]
      : []),
    ...(route.forecast.rigUsed
      ? [
          rigs[route.forecast.rigUsed].name +
            ": " +
            rigs[route.forecast.rigUsed].short,
        ]
      : []),
    ...(route.forecast.raftCold !== undefined
      ? [raftColdText(route.forecast.raftCold, route.forecast.leeShelter)]
      : []),
    ...(route.forecast.outcome === "recover"
      ? [
          route.id === "cut-gear"
            ? "Permanently reduce hand from 2 to 1 slot"
            : "Equipment decision follows",
        ]
      : []),
  ];
}
export function routeDanger(
  view: { crew: readonly { seat: number; name: string }[] },
  route: TideRoute,
) {
  const lost = view.crew
    .filter((p) => (route.forecast.cold[p.seat] ?? 0) >= coldLimit)
    .map((p) => p.name);
  return [
    route.forecast.hull === 0 ? "Raft lost" : "",
    ...(lost.length ? [lost.join(" & ") + " lost to cold"] : []),
  ]
    .filter(Boolean)
    .join(" · ");
}
const chartArtwork: Record<string, string> = {
  "The broken hulk": "broken-hulk.webp",
  "The sheltered shoal": "sheltered-shoal.webp",
  "The glass sea": "glass-sea.webp",
  "The iron graveyard": "iron-graveyard.webp",
  "The abandoned station": "abandoned-station.webp",
  "The Atlantic squall": "atlantic-squall.webp",
  "The iron breakwater": "finale-breakwater.webp",
  "The false light": "finale-false-light.webp",
  "The long swell": "finale-long-swell.webp",
  "The tow cable": "finale-tow-cable.webp",
  "The cutter's signal": "finale-cutter-signal.webp",
  "The final current": "finale-current.webp",
};
export function routeArt(
  id: string,
  title: string,
  plays: readonly CrewPlay[] = [],
  swimmer: number | null = null,
  version = 1,
) {
  if (version >= counterRulesVersion && id === "decoy") {
    const signal = plays.find(
      (p) =>
        p.actor !== swimmer &&
        (p.card === "bell" || p.card === "iron" || p.id.startsWith("lash-")),
    );
    if (signal?.card) return equipmentKey(signal.card);
    if (signal) return toolKey(signal.id);
  }
  if (version >= counterRulesVersion && id === "pry") {
    const tackle = plays.find(
      (p) => p.actor !== swimmer && (p.card === "hook" || p.card === "block"),
    );
    if (tackle?.card === "block") return "under-raft.webp";
    if (tackle?.card) return equipmentKey(tackle.card);
  }
  if (version >= counterRulesVersion && id === "echo-crossing") {
    const counter = plays.find((p) => p.luredCreature && p.card);
    if (counter?.card) return equipmentKey(counter.card);
  }
  const chart = chartArtwork[title];
  if (id === "finale" && chart) return chart;
  if (id === "channel") return equipmentKey("lantern");
  if (id === "echo-crossing") return equipmentKey("bell");
  if (
    chart?.startsWith("finale-") &&
    id === "hull" &&
    ["The tow cable", "The cutter's signal", "The final current"].includes(
      title,
    )
  )
    return equipmentKey("anchor");
  if (chart)
    return id === "hull"
      ? chart
      : title === "The broken hulk"
        ? equipmentKey("tin", true)
        : equipmentKey("line", true);
  if (id === "decoy" || id === "chain")
    return equipmentKey("bell", id === "chain");
  if (id === "pry") return equipmentKey("hook");
  if (id === "cut-gear") return "undertow-strap.webp";
  if (id === "haul-locker") return "drifting-locker.webp";
  if (title === "The outer breakers")
    return equipmentKey("anchor", id === "dive");
  if (title === "The wreck field") return equipmentKey("hatch", id === "dive");
  return equipmentKey(
    id === "dive" || id === "keep-gear" ? "line" : "block",
    id === "dive",
  );
}
export function recap(
  result: TideResult | null,
  crew: readonly { name: string }[],
) {
  if (!result) return [];
  const route = result.route;
  const details =
    route.kind === "hull"
      ? [
          `${route.incoming} incoming hull damage · ${route.blocked} blocked · ${route.lost} lost`,
        ]
      : route.kind === "finale"
        ? [
            `Prepared crossing · ${route.lost} hull lost · ${route.rationSpent} ration spent · ${route.braceUsed} brace used · ${route.relief} less exposure`,
          ]
        : route.kind === "cut" || route.kind === "echo-crossing"
          ? [`${route.lost} hull lost`]
          : route.kind === "haul-locker"
            ? [
                `Recovered ${route.find}${route.rigFitted ? " · fitted " + rigs[route.rigFitted].name : route.stowed ? " · stowed" : ""}`,
              ]
            : route.kind === "cut-gear"
              ? [route.severed ? "Gear cut loose" : "Cut the gear loose"]
              : [];
  return [
    `${tideName(result.tide)} · ${result.event}`,
    result.choice,
    ...(result.rigUsed
      ? [rigs[result.rigUsed].name + " · " + rigs[result.rigUsed].short]
      : []),
    ...details,
    ...result.exposure.flatMap((cold, seat) =>
      cold
        ? [
            `${crew[seat]?.name ?? "Sailor"} ${cold > 0 ? "+" : "−"}${Math.abs(cold)} cold`,
          ]
        : [],
    ),
    result.ration === 0
      ? "No rations recovered"
      : `${crew[result.swimmer]?.name ?? "Swimmer"} +${result.ration} ration${result.ration === 1 ? "" : "s"}`,
    ...(result.raftCold !== undefined
      ? [raftColdText(result.raftCold, result.leeShelter)]
      : []),
    ...(result.pursuitCold ? ["Creature inflicted extra exposure"] : []),
    ...(result.pursuitHull ? ["Iron Maw: 1 additional hull lost"] : []),
    ...(result.pursuitRation ? ["Lantern Mimic: 1 held ration stolen"] : []),
  ];
}

export interface Projection {
  state: Voyage;
  practiceActive?: boolean;
  practiceScenario?: PracticeScenario;
  challengeId?: ChallengeId | undefined;
  shared?: RoomSnapshot | undefined;
  setup: boolean;
  online: boolean;
  resume: boolean;
  busy: boolean;
  error: string;
  notice: string;
}
// Salvage is a public decision. Read actual legal-move deltas from the
// shared rules or authenticated snapshot, never from the printed prose.
export function salvageReadings(
  state: Pick<Voyage, "hull" | "crew">,
  changes: readonly ResourceChange[] | undefined,
): SalvageReading[] | undefined {
  if (!changes) return undefined;
  const hull =
    state.hull + (changes.find((c) => c.resource === "hull")?.amount ?? 0);
  const readings: SalvageReading[] = [
    { resource: "hull", label: "Hull", before: state.hull, after: hull },
  ];
  for (const resource of ["cold", "ration"] as const) {
    const before = state.crew.map((s) =>
      resource === "cold" ? s.cold : s.food,
    );
    const after = before.map(
      (value, seat) =>
        value +
        (changes.find((c) => c.resource === resource && c.sailor === seat)
          ?.amount ?? 0),
    );
    // All starting sailors share a condition. If that ever changes, preserve
    // the full descriptive fallback rather than misrepresenting their values.
    const from = before[0],
      to = after[0];
    if (
      from === undefined ||
      to === undefined ||
      !before.every((v) => v === from) ||
      !after.every((v) => v === to)
    )
      return undefined;
    readings.push({
      resource,
      label: resource === "cold" ? "Cold each" : "Rations each",
      before: from,
      after: to,
    });
  }
  return readings;
}

export function projectGame(input: Projection): GameView {
  const { state, shared, online, setup } = input;
  const s = shared ?? state;
  const practice =
    input.practiceActive && !online
      ? practiceGuide(state, input.practiceScenario)
      : undefined;
  const me = shared?.seat ?? 0,
    helm = shared?.helmSeat ?? 0,
    humans = shared?.players ?? 1;
  const mode =
    online && !shared
      ? "join"
      : shared && !shared.crewLaunched
        ? "lobby"
        : setup
          ? "setup"
          : s.phase;
  const roster = s.roster ?? defaultRoster;
  const moves = practice?.complete
    ? []
    : (shared?.choices ??
      (online || setup ? [] : seatMoves(state, me, humans)));
  const actionPreviews =
    shared?.actionPreviews ??
    (online || setup ? {} : previewActions(state, moves));
  const localEvent = !online ? currentEvent(state) : undefined;
  const pursuit = shared ? shared.seaPursuit : seaPursuit(state);
  const creature = creatureIn(s);
  const finale = finaleIn(s);
  const wake = shared ? shared.wake : secondWake(state);
  const buoy = shared ? shared.buoy : bellBuoy(state);
  const grip = shared ? shared.underRaft : underRaft(state);
  const find = shared ? shared.lockerFind : lockerFind(state);
  const reef = shared ? shared.reefPursuit : reefPursuit(state);
  const sighting = creature
    ? creatureSighting({
        id: creature.id,
        phase: mode,
        pursuit,
        reef,
        ...(grip ? { grip } : {}),
        brace: s.guard,
        swimmerRations:
          s.swimmer === null ? undefined : s.crew[s.swimmer]?.food,
      })
    : undefined;
  const narrative = !online && sighting ? encounterNarrative(state) : undefined;
  const forecast = sighting
    ? (shared?.sceneForecast ??
      narrative?.[mode === "event" ? 2 : 1] ??
      (mode === "event" ? shared?.event?.description : shared?.forecast) ??
      "")
    : mode === "event"
      ? (shared?.event?.description ?? localEvent?.[2] ?? "")
      : (shared?.forecast ?? localEvent?.[1] ?? "");
  const ended = mode === "won" || mode === "lost";
  const eventTitle =
    (ended ? s.tideResult?.event : undefined) ??
    shared?.event?.title ??
    shared?.forecastTitle ??
    localEvent?.[0] ??
    s.tideResult?.event ??
    "The open sea";
  const title = practice?.complete
    ? practice.scenario === "crossing"
      ? "The crossing settled"
      : "First watch settled"
    : mode === "setup"
      ? "Seventh Tide"
      : mode === "lobby"
        ? "Assemble your crew"
        : mode === "join"
          ? "Joining the crew"
          : mode === "salvage"
            ? "What can you save?"
            : mode === "chart"
              ? "Chart the voyage"
              : mode === "board"
                ? "Who takes the line?"
                : mode === "recover"
                  ? s.tideResult?.route.kind === "cut-gear"
                    ? "What goes overboard?"
                    : "Stow the find"
                  : eventTitle;
  const chartArt =
    chartArtwork[
      practice?.complete ? (s.tideResult?.event ?? eventTitle) : eventTitle
    ];
  const art = ended
    ? endingPlan(
        mode === "won",
        s.hull,
        s.crew.map((p) => p.cold),
      ).art
    : practice?.complete && chartArt
      ? chartArt
      : finale && s.tide >= 7 && chartArt
        ? chartArt
        : creature && sighting && sighting.state !== "diverted"
          ? `creature-${creature.id}.webp`
          : mode === "setup" || mode === "lobby" || mode === "salvage"
            ? "first-water.jpg"
            : mode === "chart"
              ? "first-water.jpg"
              : (chartArt ??
                (eventTitle === "The undertow" ||
                (mode === "recover" && s.tideResult?.route.kind === "cut-gear")
                  ? "undertow.webp"
                  : grip
                    ? "under-raft.webp"
                    : find
                      ? "drifting-locker.webp"
                      : buoy
                        ? "bell-buoy.webp"
                        : wake
                          ? "second-wake.webp"
                          : s.tide >= 7
                            ? reef === "following"
                              ? "creature-at-landfall.webp"
                              : "answering-light-reef.webp"
                            : s.tide === 6
                              ? "answering-light.jpg"
                              : pursuit === "following" || pursuit === "closing"
                                ? "pursuit-at-sea.webp"
                                : "first-water.jpg"));
  const signals = shared?.signals ?? [];
  const crew = s.crew.map((p, seat) => {
    const id = characterIdAt(roster, seat),
      char = characters[id];
    const signal =
      signals[seat] ??
      (!online && (s.rulesVersion ?? 1) >= 26 && seat >= humans
        ? botIntent(state, seat)
        : null);
    const intention = shared?.intentions[seat] ?? null;
    const currentPlan =
      shared?.botPlans[seat] ??
      (!online && seat >= humans ? botPlan(state, seat) : null);
    const roles =
      shared?.botRoles[seat] ??
      (!online && seat >= humans ? botRolePlans(state, seat) : null);
    const auto =
      mode === "cards" && seat >= humans
        ? p.cold + (s.swimmer === seat ? baseExposure(s) : -raftRecovery(s)) >=
          coldLimit
          ? "Need warmth"
          : s.hull <= 2 && s.guard === 0 && !s.acted.includes(seat)
            ? "Need brace"
            : ""
        : "";
    return {
      id,
      name: p.name,
      job: char.job,
      cold: p.cold,
      ration: p.food,
      seat,
      role:
        seat === me
          ? "YOU"
          : seat >= humans
            ? "BOT"
            : seat === helm
              ? "HELM"
              : "CREW",
      signal: intention
        ? intentLabel(intention, s.crew, true)
        : currentPlan
          ? "Plan · " + botPlanLabel(currentPlan, s.crew)
          : signal
            ? signalLabels[signal]
            : auto,
      ...(intention ? { intention } : {}),
      ...(currentPlan ? { botPlan: currentPlan } : {}),
      ...(roles ? { botRoles: roles } : {}),
      plan: isPlanSignal(signal) ? signal : null,
      signature: char.signature.name,
      signatureDetail: char.signature.detail,
      signaturePosition: char.signature.position,
      signatureUsed: s.signaturesUsed?.includes(seat) ?? false,
      profession: professions[id].name,
      professionDetail: professions[id].detail,
      professionPosition: professions[id].position,
      professionLeft: s.professionUsed
        ? professionCharges - (s.professionUsed[seat] ?? 0)
        : null,
    };
  });
  const held = shared?.hands[me] ?? (online ? [] : handPreview(state.deck, me));
  const availability =
    shared?.availability ??
    (online || setup ? undefined : actionAvailability(state, me));
  const hand = held.map((card, index) => {
    const access = availability?.equipment.find(
      ({ card: id }) => id === card.id,
    );
    return {
      ...equipmentCard(
        card,
        s.swimmer === me,
        mode === "cards" ? moves.filter((move) => move.card === card.id) : [],
        mode === "board",
        equipmentRules(s),
      ),
      key: `${card.id}:${index}`,
      ...(access?.reason ? { restriction: access.reason } : {}),
      ...(access?.refit
        ? { refit: access.refit, rationAfter: access.rationAfter }
        : {}),
    };
  });
  let tools = actionCards(moves.filter((move) => !move.card));
  if (mode === "cards" && !held.length) tools = actionCards(moves);
  if (mode === "cards" && moves.length && availability) {
    tools.push(
      ...availability.locked.map((action): Card => ({
        key: action.id,
        name: action.name,
        art: toolKey(action.id === "ration" ? "feed" : action.id),
        flavor: "",
        effect: action.detail,
        cost: "",
        moves: [],
        restriction: action.reason,
      })),
    );
  }
  // The order of the rail must not change when an action becomes legal.
  const actionRank = (card: Card) =>
    card.key === "ration"
      ? 3
      : professionCharacter(card.key)
        ? 2
        : signatureCharacter(card.key)
          ? 1
          : 0;
  tools = tools.toSorted((a, b) => actionRank(a) - actionRank(b));
  const decisions: Card[] =
    mode === "salvage"
      ? moves.map((move) => {
          const readings = salvageReadings(s, actionPreviews[move.id]);
          return {
            key: move.id,
            name: move.name,
            art: `salvage:${move.id}`,
            flavor: "Salvage",
            effect: move.detail,
            ...(readings ? { salvageReadings: readings } : {}),
            ...((shared ? (shared.rulesVersion ?? 1) >= 2 : Boolean(state.deck))
              ? {
                  positions: {
                    name: salvagePreview(move.id).name,
                    raft: salvagePreview(move.id).raft.text,
                    water: salvagePreview(move.id).water.text,
                  },
                }
              : {}),
            cost: "",
            moves: [move],
          };
        })
      : mode === "recover"
        ? [
            ...(find ? [equipmentCard(find, false, [], true)] : []),
            ...(s.swimmer === me && moves.length ? held : []).map((card) =>
              equipmentCard(
                card,
                false,
                moves.filter((move) => move.card === card.id),
                true,
              ),
            ),
          ]
        : [];
  const threat = creature
    ? creaturePressure(
        creature.id,
        pursuit === "closing",
        s.guard,
        s.swimmer === null ? 0 : (s.crew[s.swimmer]?.food ?? 0),
      )
    : undefined;
  const pressure =
    mode === "event" && threat
      ? threat.hull
        ? "−1 HULL"
        : threat.ration
          ? "−1 HELD RATION"
          : threat.cold
            ? "+1 SWIMMER COLD"
            : ""
      : "";
  const challenge = practice
    ? undefined
    : challengeInfo(input.challengeId ?? shared?.challengeId);
  const report = practice ? undefined : reportVoyage(s, challenge?.id);
  const clue =
    mode === "won" || mode === "lost"
      ? ""
      : s.tide === 8 && s.finalePrepared && finale
        ? finale.ready.toUpperCase() +
          (reef === "following" && creature
            ? " · " + creature.name.toUpperCase() + " AT THE CROSSING"
            : s.channelMarked
              ? " · CHANNEL MARKED"
              : "")
        : grip
          ? (s.rulesVersion ?? 1) >= counterRulesVersion
            ? `Water rig ${grip.line ? "SET" : "unset"} · Raft rig ${grip.hook ? "SET" : "unset"}`
            : `Sounding line ${grip.line ? "SET" : "unset"} · Boathook ${grip.hook ? "SET" : "unset"}`
          : buoy
            ? buoy === "chain"
              ? "Two chain knocks → Bell rings"
              : "Bell rings → Two chain knocks"
            : sighting
              ? s.channelMarked
                ? "Safe channel marked"
                : ""
              : pursuit === "closing"
                ? creature
                  ? `${creature.name.toUpperCase()} CLOSING · ${pressure || `${creature.brace} BRACE HOLDS IT BACK`}`
                  : "CREATURE CLOSING · Brace holds it back"
                : pursuit === "following"
                  ? creature
                    ? `${creature.name.toUpperCase()} FOLLOWING · ${creature.brace} BRACE HOLDS IT BACK`
                    : "CREATURE FOLLOWING · Brace holds it back"
                  : s.channelMarked
                    ? "Safe channel marked"
                    : "";
  return {
    order: orderStamp(state, shared),
    mode,
    ...(practice ? { practice } : {}),
    ...(challenge ? { challengeId: challenge.id } : {}),
    ...(report ? { report } : {}),
    tide: s.tide,
    ...(s.course ? { course: s.course } : {}),
    ...(s.rig ? { rig: s.rig } : {}),
    ...(s.finalePrepared ? { finalePrepared: true } : {}),
    ...(s.channelMarked ? { channelMarked: true } : {}),
    rulesVersion: manualRulesVersion(s),
    title,
    forecast: practice?.complete
      ? "The drill is over. Review the settled watch before sailing in earnest."
      : mode === "salvage"
        ? "The ship is sinking. Save one supply for the crew."
        : mode === "chart"
          ? "Three bearings lead towards the rescue cutter. The course changes the voyage."
          : mode === "setup" || mode === "lobby" || mode === "join"
            ? ""
            : mode === "won" || mode === "lost"
              ? (s.tideResult?.choice ?? "Voyage settled")
              : forecast,
    art,
    pursuit: pursuit ?? "",
    ...(creature ? { creature: creature.id } : {}),
    ...(sighting ? { sighting } : {}),
    clue,
    hull: s.hull,
    brace: mode === "cards" || mode === "event" ? s.guard : 0,
    roster,
    crew,
    me,
    helm,
    courseSeat: shared?.courseSeat ?? helm,
    humans,
    online,
    swimmer: s.swimmer,
    hand,
    tools,
    decisions,
    rigMoves:
      mode === "recover" ? moves.filter((m) => m.id.startsWith("rig-")) : [],
    moves,
    actionPreviews,
    requirements:
      shared?.requirements ??
      (online || setup ? [] : encounterRequirements(state)),
    watch: shared
      ? shared.watch
      : online || setup
        ? null
        : watchForecast(state),
    watchActions:
      shared?.watchActions ??
      (online || setup ? {} : previewWatchActions(state, moves)),
    acted: s.acted,
    plays: s.plays,
    routes: shared?.event?.routes ?? (online ? [] : previewRoutes(state)),
    recommendations: shared?.routeRecommendations ?? [],
    volunteers: shared?.volunteers ?? [],
    offerSeats: shared?.offerSeats ?? [],
    assistSeats: shared?.assistSeats ?? [],
    helmAway: shared?.helmAway ?? false,
    joinedSeats: shared?.joinedSeats ?? [],
    coveredSeats: shared?.coveredSeats ?? [],
    invites: shared?.invites.map((_, i) => inviteSeat(shared, i)) ?? [],
    channelScouts:
      shared?.channelScouts ?? (online ? [] : channelScouts(state)),
    log: s.log,
    result: s.tideResult,
    receipt: s.watchReceipt ?? null,
    watchHistory: s.watchHistory ?? [],
    rematch: Boolean(
      shared &&
      (shared.rematchId ||
        shared.seat === hostSeat(shared) ||
        shared.seat === shared.helmSeat),
    ),
    rematchPending: Boolean(shared?.rematchId),
    rematchMode: shared?.rematchMode ?? null,
    departureMode: shared?.departureMode ?? null,
    resume: input.resume,
    busy: input.busy,
    message: input.notice,
    error: input.error,
  };
}
export { maxHull, coldLimit };
