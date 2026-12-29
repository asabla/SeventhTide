export * from "./challenges.ts";
import {
  finaleRulesVersion,
  finaleIn,
  preparesFinale,
  finaleAvailable,
} from "./finale.ts";
export * from "./finale.ts";
import {
  rigRulesVersion,
  rigs,
  rigIds,
  isRig,
  installedRig,
  rigBenefit,
  rigAvailable,
  type RigId,
} from "./rigs.ts";
export * from "./rigs.ts";
import {
  creatureRulesVersion,
  counterRulesVersion,
  gripTool,
  gripToolNames,
  wakeTool,
  wakeToolNames,
  manualCounter,
  creatureIn,
  creaturePressure,
  courseCreature,
} from "./creatures.ts";
export * from "./creatures.ts";
import {
  professionCharges,
  professionRulesVersion,
  professions,
  professionId,
} from "./professions.ts";
export * from "./professions.ts";
import {
  equipmentRulesVersion,
  isTool,
  pairing,
  type EquipmentPair,
} from "./equipment.ts";
export { equipmentRulesVersion, isTool, pairing } from "./equipment.ts";
import {
  chartEvents,
  encounterIdentityVersion,
  encounterIdentity,
  encounterBenefit,
  courses,
  courseInfo,
  type CourseId,
  type TideEvent,
} from "./navigation.ts";
export {
  courses,
  courseInfo,
  encounterIdentityVersion,
  encounterIdentity,
  encounterBenefit,
  type CourseId,
} from "./navigation.ts";
import {
  characterIdAt,
  characters,
  defaultRoster,
  expandedCrewVersion,
  fourSailorVersion,
  isCrewRoster,
  rosterRulesVersion,
  signatureId,
  type CrewRoster,
} from "./characters.ts";
export * from "./characters.ts";
import { nextSeed, shuffle } from "./random.ts";
import {
  cardInfo,
  cutCard,
  deal,
  equipmentPreview,
  replaceCard,
  salvageCard,
  type CardId,
  type Deck,
} from "./hands.ts";
export { handPreview, equipmentPreview } from "./hands.ts";

export function salvagePreview(id: string) {
  return cardInfo(salvageCard(id));
}
export const pursuitRulesVersion = 22;
export const survivalRulesVersion = 23;
export const navigationRulesVersion = 24;
export const responsibilityRulesVersion = 26;
export const stormRulesVersion = 31;
export const scoutRulesVersion = 32;
export const rulesVersion = encounterIdentityVersion;
export type RulesVersion =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | typeof rosterRulesVersion
  | typeof expandedCrewVersion
  | typeof pursuitRulesVersion
  | typeof survivalRulesVersion
  | typeof navigationRulesVersion
  | typeof equipmentRulesVersion
  | typeof responsibilityRulesVersion
  | typeof professionRulesVersion
  | typeof creatureRulesVersion
  | typeof rigRulesVersion
  | typeof finaleRulesVersion
  | typeof stormRulesVersion
  | typeof scoutRulesVersion
  | typeof counterRulesVersion
  | typeof encounterIdentityVersion
  | typeof fourSailorVersion;
export function isRulesVersion(value: unknown): value is RulesVersion {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= fourSailorVersion
  );
}

export type Phase =
  | "salvage"
  | "chart"
  | "board"
  | "cards"
  | "event"
  | "recover"
  | "won"
  | "lost";

export interface Move {
  id: string;
  name: string;
  detail: string;
  actor?: number;
  card?: CardId;
  retain?: true;
  pair?: EquipmentPair["id"];
}

export interface ResourceChange {
  sailor: number | null;
  resource: "hull" | "brace" | "cold" | "ration";
  amount: number;
}

export interface CrewPlay {
  actor: number;
  id: string;
  name: string;
  card?: CardId;
  changes: ResourceChange[];
  markedChannel: boolean;
  retained?: true;
  pair?: EquipmentPair["id"];
  luredCreature?: boolean;
  swimmerSheltered?: true;
}

export interface TideResult {
  tide: number;
  event: string;
  choice: string;
  swimmer: number;
  route:
    | { kind: "hull"; incoming: number; blocked: number; lost: number }
    | { kind: "cut"; lost: number }
    | { kind: "dive"; cold: number }
    | { kind: "decoy" }
    | { kind: "chain"; cold: number }
    | { kind: "pry" }
    | {
        kind: "haul-locker";
        cold: number;
        find: string;
        stowed?: boolean;
        rigFitted?: RigId;
      }
    | { kind: "leave-locker" }
    | { kind: "keep-gear"; cold: number }
    | { kind: "cut-gear"; severed?: true }
    | { kind: "echo-crossing"; lost: number }
    | { kind: "channel" }
    | {
        kind: "finale";
        lost: number;
        rationSpent: number;
        braceUsed: number;
        relief: number;
      };
  exposure: number[];
  swimmerSheltered?: true;
  pursuitCold?: 1;
  pursuitHull?: 1;
  pursuitRation?: 1;
  rigUsed?: RigId;
  finalePrepared?: true;
  channelMarked?: true;
  rationSpent?: number;
  braceUsed?: number;
  ration: number;
  /** Coast exposure on the raft before clamping each sailor at zero. */
  raftCold?: -1 | 0 | 1;
  leeShelter?: true;
}

export interface Voyage {
  rulesVersion?: number;
  channelMarked?: boolean;
  course?: CourseId;
  rig?: RigId | undefined;
  finalePrepared?: true;
  creatureFollowing?: boolean;
  creatureClosing?: true;
  signaturesUsed?: number[];
  professionUsed?: number[];
  roster?: CrewRoster;
  lockerCard?: CardId;
  deck?: Deck;
  tide: number;
  phase: Phase;
  hull: number;
  swimmer: number | null;
  acted: number[];
  plays: CrewPlay[];
  tideResult: TideResult | null;
  watchReceipt?: WatchReceipt | null;
  watchHistory?: readonly WatchRecord[];
  guard: number;
  crew: { name: string; cold: number; food: number }[];
  salvage: Move[];
  events: TideEvent[];
  log: string[];
}

export const maxHull = 5;
export const coldLimit = 5;
export const swimmerRation = 1;
export const swimmerCold = 2;

export function survivalRules(state: Pick<Voyage, "rulesVersion">) {
  return (state.rulesVersion ?? 1) >= survivalRulesVersion;
}
/** The seventh tide has an approach and a separate rescue crossing. */
export function lastWatch(state: Pick<Voyage, "rulesVersion">) {
  return survivalRules(state) ? 8 : 7;
}
export function tideName(tide: number) {
  return tide === 8 ? "Tide VII · Crossing" : "Tide " + tide;
}
export function stormWatch(state: Pick<Voyage, "rulesVersion">) {
  return (state.rulesVersion ?? 1) >= stormRulesVersion ? 4 : 5;
}
export function baseExposure(state: Pick<Voyage, "rulesVersion" | "tide">) {
  return (
    swimmerCold +
    Number(
      state.rulesVersion === fourSailorVersion &&
        state.tide >= 6 &&
        state.tide < 8,
    ) +
    Number(survivalRules(state) && state.tide >= stormWatch(state)) +
    Number((state.rulesVersion ?? 1) >= stormRulesVersion && state.tide === 8)
  );
}
export function routeRations(
  state: Pick<Voyage, "rulesVersion" | "tide"> &
    Partial<Pick<Voyage, "events">>,
  route: TideResult["route"]["kind"],
  legacy = swimmerRation,
) {
  if (!survivalRules(state)) return legacy;
  const event = state.events?.[state.tide - 1]?.[0];
  if ((state.rulesVersion ?? 1) >= finaleRulesVersion && state.tide === 7)
    return 0;
  if (route === "dive" && event === "The broken hulk") return 2;
  if (
    route === "dive" &&
    (event === "The sheltered shoal" || event === "The Atlantic squall")
  )
    return 0;
  if (route === "chain") return legacy === 3 ? 2 : 0;
  if (
    (route === "dive" && state.tide !== lastWatch(state)) ||
    route === "haul-locker"
  )
    return 1;
  return 0;
}
function shelterCost(state: Pick<Voyage, "rulesVersion">) {
  return state.rulesVersion === fourSailorVersion ? 2 : 1;
}
function ordinaryRaftRecovery(
  state: Pick<Voyage, "rulesVersion" | "guard" | "tide">,
  blocked = 0,
) {
  return survivalRules(state)
    ? state.guard - blocked >= shelterCost(state)
      ? 1
      : state.tide >= stormWatch(state)
        ? -1
        : 0
    : 1;
}

export function raftRecovery(
  state: Pick<Voyage, "rulesVersion" | "guard" | "tide" | "rig">,
  blocked = 0,
) {
  const rest = ordinaryRaftRecovery(state, blocked);
  return installedRig(state) === "screen" && rest < 0 ? 0 : rest;
}

function sheltersSwimmer(state: Voyage) {
  return (
    (state.phase === "cards" || state.phase === "event") &&
    state.plays.some(({ swimmerSheltered }) => swimmerSheltered)
  );
}

export function swimmerExposure(
  state: Voyage,
  echo = false,
  extra = pursuitExposure(state),
) {
  return (
    baseExposure(state) - Number(echo) - Number(sheltersSwimmer(state)) + extra
  );
}
const echoCrossingDamage = 1;
const secondWakeTitle = "The second wake";
const bellBuoyTitle = "The bell buoy";
const towlineTitle = "The towline";
const splitSeamTitle = "The split seam";
const squallTitle = "The black squall";
const lockerFinds = [
  "line",
  "hook",
  "bell",
  "hatch",
  "mitts",
  "lantern",
] as const;
const cutterSighting =
  "The cutter’s lamp holds steady. A second light moves against the swell.";
export const wreckBellWakeEffect = "Draw the wake away.";
export const reefBellEffect = "Lure the creature off the crossing.";
export const gripLineEffect = "Set the line.";
export const gripHookEffect = "Set the hook.";
export const gripTackleEffect = "Set the tackle.";
export const stationSignalEffect = "Prepare the pier signal.";

const salvage = [
  {
    id: "locker",
    name: "Ration locker",
    detail: "Each sailor keeps 1 ration. The heavy landing costs 1 hull.",
  },
  {
    id: "canvas",
    name: "Dry canvas",
    detail:
      "Everyone sheds 1 cold. Cut loose a timber to carry it: lose 1 hull.",
  },
  {
    id: "spar",
    name: "Spare timber",
    detail: "Gain 1 hull. Each sailor gains 1 cold while launching it.",
  },
];

const waters: TideEvent[] = [
  [
    splitSeamTitle,
    "Water beads along a seam.",
    "The lowest timber splits.",
    2,
    1,
  ],
  [
    squallTitle,
    "Rain flattens the water ahead.",
    "A squall drives spray over the bow.",
    1,
    2,
  ],
  [
    bellBuoyTitle,
    "A bell rings under the raft.",
    "Its chain catches a loose timber.",
    1,
    1,
  ],
  [
    towlineTitle,
    "A rope trails behind the wreck.",
    "The rope pulls tight around the raft.",
    2,
    2,
  ],
  [
    "The wreck field",
    "Splinters rise through the foam.",
    "A floating hatch blocks the channel.",
    3,
    1,
  ],
  [
    secondWakeTitle,
    "Another wake follows your own.",
    "Something pulls on the swimmer’s line.",
    2,
    1,
  ],
];

const raftGrip: TideEvent = [
  "Something under the raft",
  "A hand curls around the timbers. Rig both tools to pry it loose.",
  "Its grip tightens. The timbers begin to part.",
  1,
  2,
];

const driftingLocker: TideEvent = [
  "The drifting locker",
  "An ironbound locker rides low in the swell.",
  "The lid breaks open against the raft. The swimmer has one chance to take what’s inside.",
  0,
  1,
];

export const undertowTitle = "The undertow";
const undertow: TideEvent = [
  undertowTitle,
  "Something moves against the current below the raft.",
  "It has the swimmer’s gear strap. The tether still holds.",
  0,
  1,
];

export function lockerFind(state: Voyage) {
  const card = state.lockerCard;
  if (
    card &&
    (state.phase === "event" || state.phase === "recover") &&
    state.events[state.tide - 1]?.[0] === driftingLocker[0]
  )
    return equipmentPreview(card);
  return undefined;
}

const finalTide: TideEvent = [
  "The answering light",
  "Two lanterns answer across the water.",
  "One light moves against the current. The swimmer can sound a safe path, or the crew can force a landing.",
  3,
  1,
];

const outerBreakers: TideEvent = [
  "The outer breakers",
  "The cutter lies beyond the breaking waves. Gather strength for the final crossing.",
  "The outer reef rises in the swell. The crew must reach the channel before the final crossing.",
  2,
  1,
];

const answeringLight: TideEvent = [
  "The answering light",
  "The next swell will carry the raft onto the reef.",
  "The pale light slips over the breakers. The cutter waits beyond them.",
  4,
  2,
];

export function channelWindow(s: Voyage) {
  return s.tide === 6 || s.events[s.tide - 1]?.[0] === "The glass sea";
}
function canMarkChannel(s: Voyage, card: CardId, sailor: number) {
  return (
    card === "line" &&
    sailor === s.swimmer &&
    channelWindow(s) &&
    s.channelMarked === false
  );
}

function rangBellFromRaft(s: Voyage) {
  return (
    s.swimmer !== null &&
    s.plays.some(({ card, actor }) => card === "bell" && actor !== s.swimmer)
  );
}

function drewCreatureOff(s: Voyage) {
  return creatureIn(s)
    ? s.plays.some((played) => played.luredCreature)
    : rangBellFromRaft(s);
}
export function reefPursuit(s: Voyage): "drawn-off" | "following" | undefined {
  if (
    (s.rulesVersion ?? 1) < 10 ||
    s.tide !== lastWatch(s) ||
    !s.creatureFollowing
  )
    return undefined;
  return drewCreatureOff(s) ? "drawn-off" : "following";
}

export function seaPursuit(
  s: Voyage,
): "following" | "closing" | "drawn-off" | undefined {
  if (
    (s.rulesVersion ?? 1) < pursuitRulesVersion ||
    !s.creatureFollowing ||
    s.tide === lastWatch(s) ||
    (s.phase !== "board" && s.phase !== "cards" && s.phase !== "event")
  )
    return undefined;
  if (drewCreatureOff(s)) return "drawn-off";
  return s.creatureClosing ? "closing" : "following";
}

export function pursuitDamage(s: Voyage) {
  const creature = creatureIn(s);
  const closing = s.phase !== "board" && seaPursuit(s) === "closing";
  const held = s.swimmer === null ? 0 : crewMember(s, s.swimmer).food;
  return creature
    ? creaturePressure(creature.id, closing, s.guard, held)
    : { hull: 0, ration: 0, cold: Number(closing && s.guard === 0) };
}
export function pursuitExposure(s: Voyage): 0 | 1 {
  return pursuitDamage(s).cold ? 1 : 0;
}
function canLureCreature(s: Voyage, card: CardId | undefined, sailor: number) {
  const pursuit = seaPursuit(s);
  return (
    card === (creatureIn(s)?.counter ?? "bell") &&
    sailor !== s.swimmer &&
    (reefPursuit(s) === "following" ||
      pursuit === "following" ||
      pursuit === "closing")
  );
}

export function equipmentRules(s: Pick<Voyage, "rulesVersion">) {
  return (s.rulesVersion ?? 1) >= equipmentRulesVersion;
}

function matchedPair(s: Voyage, card: CardId, sailor: number) {
  if (!equipmentRules(s)) return undefined;
  if (creatureIn(s) && canLureCreature(s, card, sailor)) return undefined;
  const water = sailor === s.swimmer;
  const pair = pairing(card, water);
  if (!pair || s.plays.some((played) => played.pair === pair.id))
    return undefined;
  const partner = water ? pair.raft : pair.water;
  return s.plays.some(
    ({ card: held, actor, luredCreature }) =>
      held === partner &&
      (actor === s.swimmer) !== water &&
      !(creatureIn(s) && luredCreature),
  )
    ? pair
    : undefined;
}

function equipmentEffect(s: Voyage, card: CardId, sailor: number) {
  const { raft, water } = cardInfo(card);
  if (sailor === s.swimmer) return water;
  if (canLureCreature(s, card, sailor)) {
    const creature = creatureIn(s);
    if (creature && creature.id !== "choir")
      return {
        ...raft,
        brace: 0,
        swimmerCold: 0,
        text:
          `Divert ${creature.name.toLowerCase()} with ${creature.counterName}. Draw it off instead of the normal effect.` +
          (raft.cold ? ` Take ${raft.cold} cold.` : ""),
        cold: raft.cold ?? 0,
      };
    return {
      ...raft,
      brace: 0,
      text:
        s.tide === lastWatch(s)
          ? `Ring toward the rocks. ${reefBellEffect} Take ${raft.cold ?? 0} cold.`
          : `Ring into the swell. Draw the creature away. Take ${raft.cold ?? 0} cold.`,
    };
  }
  return raft;
}

export function secondWake(s: Voyage): "drawn-off" | "following" | undefined {
  if (
    (s.rulesVersion ?? 1) < 6 ||
    s.events[s.tide - 1]?.[0] !== secondWakeTitle ||
    (s.phase !== "board" && s.phase !== "cards" && s.phase !== "event")
  )
    return undefined;
  return s.swimmer !== null &&
    s.plays.some(
      ({ card, actor, id }) =>
        wakeTool(s.rulesVersion ?? 1, card, actor === s.swimmer) ||
        (actor !== s.swimmer &&
          manualCounter(s.rulesVersion ?? 1, id.split("-")[0] ?? "", false)),
    )
    ? "drawn-off"
    : "following";
}

export function bellBuoy(s: Voyage): "chain" | "echo" | undefined {
  if (
    (s.rulesVersion ?? 1) < 7 ||
    s.events[s.tide - 1]?.[0] !== bellBuoyTitle ||
    (s.phase !== "board" && s.phase !== "cards" && s.phase !== "event")
  )
    return undefined;
  return s.phase !== "board" && s.guard > 0 ? "chain" : "echo";
}

export function underRaft(s: Voyage) {
  if (
    (s.rulesVersion ?? 1) < 8 ||
    s.events[s.tide - 1]?.[0] !== raftGrip[0] ||
    (s.phase !== "board" && s.phase !== "cards" && s.phase !== "event")
  )
    return undefined;
  const plays = s.phase === "board" ? [] : s.plays;
  return {
    line: plays.some(
      ({ card, actor, id }) =>
        actor === s.swimmer &&
        (gripTool(s.rulesVersion ?? 1, card, true) ||
          manualCounter(s.rulesVersion ?? 1, id.split("-")[0] ?? "", true)),
    ),
    hook: plays.some(
      ({ card, actor }) =>
        actor !== s.swimmer && gripTool(s.rulesVersion ?? 1, card, false),
    ),
  };
}

export function falseBellExtraCold(version = 1) {
  return version >= 17 ? 1 : 2;
}

function chainCost(s: Voyage) {
  if (bellBuoy(s) !== "chain")
    return { cold: falseBellExtraCold(s.rulesVersion), ration: swimmerRation };
  const extraRations = (s.rulesVersion ?? 1) >= 12 ? 2 : 1;
  return { cold: 1, ration: swimmerRation + extraRations };
}

export function gripCutDamage(version = 1) {
  return version >= 16 ? 2 : 1;
}

function encounterEvent(voyage: Voyage): TideEvent {
  let event = voyage.events[voyage.tide - 1];
  if (!event) throw new RangeError("Unknown tide: " + voyage.tide);
  if (event[0] === towlineTitle && (voyage.rulesVersion ?? 1) >= 14)
    event = [
      towlineTitle,
      "A towline snags the raft.",
      "The rope drags against the timbers. The swimmer can slip it free.",
      event[3],
      1,
    ];
  const identity = encounterIdentity(voyage.rulesVersion ?? 1, event[0]);
  if (identity)
    event = [
      event[0],
      identity.clue,
      (event[0] === "The sheltered shoal"
        ? "The reef offers a moment of shelter."
        : event[2]) +
        " " +
        identity.clue,
      event[3],
      event[4],
    ];
  const wake = secondWake(voyage);
  if (wake)
    event = [
      event[0],
      wake === "drawn-off"
        ? (voyage.rulesVersion ?? 1) >= counterRulesVersion
          ? "The wake turns toward the sound. The swimmer can come in closer."
          : "The wake turns toward the bell. The swimmer can come in closer."
        : (voyage.rulesVersion ?? 1) >= counterRulesVersion
          ? "Another wake follows your own. Ring the bell, strike the iron or knock the timbers from the raft."
          : "Another wake follows your own. Ring the Wreck bell from the raft to draw it away.",
      wake === "drawn-off"
        ? (voyage.rulesVersion ?? 1) >= counterRulesVersion
          ? "The wake veers toward the echo. The line goes slack."
          : "The wake veers toward the bell’s echo. The line goes slack."
        : "The line jerks taut. A shadow passes under the swimmer.",
      event[3],
      event[4],
    ];
  const buoy = bellBuoy(voyage);
  if (buoy)
    event = [
      bellBuoyTitle,
      buoy === "chain"
        ? "The raft holds. Feel for the chain’s knocks before the bell."
        : "A bell rings under the raft. Brace to feel the chain through the timbers.",
      buoy === "chain"
        ? "The chain knocks before the bell. The buoy rolls against the swell."
        : "The bell calls first. The echo is drawing the swimmer deeper.",
      event[3],
      event[4],
    ];
  const grip = underRaft(voyage);
  if (grip) {
    const version = voyage.rulesVersion ?? 1;
    event = [...raftGrip];
    event[3] = gripCutDamage(version);
    if (version >= 15) {
      event[1] =
        "Rig both tools to pry it loose. Brace the raft to ease the haul.";
      if (voyage.guard >= 1) {
        event[2] =
          "The brace holds the timbers apart. The swimmer can come in.";
        event[4] = 1;
      }
    } else if (version >= 13) {
      event[1] =
        "Rig both tools to pry it loose. Gain 2 brace to haul the swimmer with less cold.";
      if (voyage.guard >= 2) event[4] = 1;
    }
    if (voyage.phase === "board")
      event[1] = "The timbers creak beneath the swell.";
    if (grip.line && grip.hook)
      event[2] =
        version >= counterRulesVersion
          ? "The rigging is taut. The raft crew can lever the grip away."
          : "The line is taut. The hook is under its fingers.";
  }
  if (voyage.channelMarked !== undefined && channelWindow(voyage)) {
    if (identity && event[0] === "The glass sea" && voyage.channelMarked)
      return event;
    const line = "The swimmer can mark the channel with Sounding line.";
    const sighting = voyage.channelMarked
      ? "The swimmer has marked the channel to the rescue cutter."
      : cutterSighting + " " + line;
    const combined = voyage.channelMarked ? "Channel marked." : line;
    return [
      event[0],
      (voyage.phase !== "board" && (wake || buoy)) ||
      grip ||
      event[0] === undertowTitle
        ? event[1] + " " + combined
        : event[0] === "The glass sea" ||
            (event[0] === "The abandoned station" &&
              (voyage.rulesVersion ?? 1) >= encounterIdentityVersion)
          ? event[1] + " " + combined
          : sighting,
      event[2],
      event[3],
      event[4],
    ] satisfies TideEvent;
  }
  if (voyage.channelMarked !== undefined && voyage.tide === lastWatch(voyage)) {
    const finale = finaleIn(voyage);
    const preparation = finale
      ? voyage.finalePrepared
        ? " " + finale.ready + ". " + finale.detail
        : " The approach was not prepared."
      : "";
    const route =
      (voyage.channelMarked
        ? "The marked channel leads to the cutter."
        : "The crew reaches the reef without a marked channel.") + preparation;
    const pursuit = reefPursuit(voyage);
    const creature = creatureIn(voyage);
    if (pursuit && creature)
      return [
        event[0],
        pursuit === "drawn-off"
          ? `${creature.name} is distracted. ${route}`
          : `${creature.name} crosses the cutter’s light. Use ${creature.counterName} from the raft to divert it.${preparation}`,
        pursuit === "drawn-off"
          ? "The creature turns aside. A gap opens across the reef."
          : `${creature.name} bars the crossing. ${route}`,
        event[3],
        event[4],
      ];
    if (pursuit) {
      return [
        event[0],
        pursuit === "drawn-off"
          ? "The bell lures the creature onto the rocks. " + route
          : "A webbed hand cuts across the cutter’s light. Ring the Wreck bell from the raft to draw it off." +
            (voyage.channelMarked ? " " + route : ""),
        pursuit === "drawn-off"
          ? "Its wake bends toward the bell. A gap opens across the reef."
          : "The creature crosses the cutter’s light. " + route,
        event[3],
        event[4],
      ] satisfies TideEvent;
    }
    return [
      event[0],
      route + " " + event[1],
      voyage.channelMarked
        ? "The pale light crosses the reef. The marked channel leads to the cutter." +
          preparation
        : event[2] + preparation,
      event[3],
      event[4],
    ] satisfies TideEvent;
  }
  return event;
}

export function stormImpact(voyage: Voyage) {
  const title = voyage.events[voyage.tide - 1]?.[0];
  return (voyage.rulesVersion ?? 1) >= stormRulesVersion &&
    voyage.tide >= stormWatch(voyage) &&
    voyage.tide <= 6 &&
    title !== "The sheltered shoal" &&
    title !== undertowTitle &&
    title !== raftGrip[0] &&
    title !== driftingLocker[0]
    ? 1
    : 0;
}
// The painted scene and the pursuit reading use separate public information.
export function encounterNarrative(voyage: Voyage): TideEvent {
  const original = encounterEvent(voyage);
  const impact = stormImpact(voyage);
  return impact
    ? [
        original[0],
        "Heavy swell: +1 hull pressure. " + original[1],
        "Heavy swell: +1 hull pressure. " + original[2],
        original[3] + impact,
        original[4],
      ]
    : original;
}

export function currentEvent(voyage: Voyage): TideEvent {
  const event = encounterNarrative(voyage);
  const pursuit = seaPursuit(voyage);
  const creature = creatureIn(voyage);
  if (!pursuit) {
    if (creature && underRaft(voyage))
      return [
        event[0],
        `${creature.name} grips the raft. ${event[1]}`,
        `${creature.name} grips the raft. ${event[2]}`,
        event[3],
        event[4],
      ];
    return event;
  }
  const braced =
    voyage.phase !== "board" && voyage.guard >= (creature?.brace ?? 1);
  const resolving = voyage.phase === "event";
  if (creature) {
    const pressure = pursuitDamage(voyage);
    const cost = pressure.hull
      ? "It tears away 1 hull."
      : pressure.ration
        ? "It steals 1 held ration."
        : "The swimmer takes 1 extra cold.";
    const omen =
      pursuit === "drawn-off"
        ? `${creature.name} turns away.`
        : braced
          ? `${creature.name} holds back.`
          : pursuit === "closing" && resolving
            ? `${creature.name} closes in. ${cost}`
            : resolving
              ? `${creature.name} draws closer after this watch.`
              : pursuit === "closing"
                ? `${creature.name} closes in. ${creature.threat} Gain ${creature.brace} brace or use ${creature.counterName} from the raft.`
                : `${creature.name} follows. Gain ${creature.brace} brace or use ${creature.counterName} from the raft.`;
    return [
      event[0],
      event[1] + " " + omen,
      event[2] + " " + omen,
      event[3],
      event[4],
    ];
  }
  const omen =
    pursuit === "drawn-off"
      ? "The bell draws the creature away."
      : pursuit === "closing"
        ? braced
          ? "Brace keeps the creature back."
          : resolving
            ? "The creature is close. The swimmer risks 1 extra exposure cold."
            : "The creature closes in. Gain 1 brace or the swimmer takes 1 extra exposure cold. The Wreck bell can draw it away."
        : braced
          ? "The creature follows at a distance. Brace keeps it back."
          : resolving
            ? "The creature follows. It will draw closer after this tide."
            : "The creature follows the raft. Gain 1 brace to keep it back, or ring the Wreck bell from the raft to lose it.";
  return [
    event[0],
    event[1] + " " + omen,
    event[2] + " " + omen,
    event[3],
    event[4],
  ];
}

export function crewMember(voyage: Voyage, index: number) {
  const member = voyage.crew[index];
  if (!member) throw new RangeError("Unknown crew member: " + index);
  return member;
}

export function start(
  seed: number,
  version: number = rulesVersion,
  roster: CrewRoster = defaultRoster,
): Voyage {
  if (
    !isRulesVersion(version) ||
    (version === fourSailorVersion && roster.length !== 4)
  )
    throw new Error("Unsupported voyage rules version.");
  if (
    !isCrewRoster(roster, version) ||
    (version < rosterRulesVersion &&
      roster.some((id, i) => id !== defaultRoster[i]))
  )
    throw new Error("Invalid voyage crew.");
  let bits = seed >>> 0;
  const random = () => {
    bits = nextSeed(bits);
    return bits / 4294967296;
  };
  const offeredSalvage = shuffle(salvage, random)
    .slice(0, 2)
    .map((move) =>
      version >= 11 && move.id === "spar"
        ? { ...move, detail: "Keep all 4 hull by securing the spare timber." }
        : move,
    );
  const events = shuffle(waters, random).map((event) =>
    version >= 8 && event[0] === splitSeamTitle ? raftGrip : event,
  );
  if (version >= 9) {
    const squall = events.findIndex(([title]) => title === squallTitle);
    const slot = 2 + ((seed >>> 0) % 3);
    if (squall !== slot) events[squall] = events[slot] ?? driftingLocker;
    events[slot] = driftingLocker;
  }
  if (version >= 18) {
    // Keep the locker and the grip in every deal. Draw four of the five
    // remaining encounters without moving the survivors or changing the deck.
    const openWater = events.flatMap((event, index) =>
      event === raftGrip || event === driftingLocker ? [] : [index],
    );
    const cut = openWater[nextSeed((seed ^ 0xd41c11f9) >>> 0) % 5];
    if (cut !== undefined) events[cut] = undertow;
  }
  return {
    ...(version >= 4 ? { rulesVersion: version } : {}),
    ...(version >= 3 ? { channelMarked: false } : {}),
    ...(version >= 19 ? { signaturesUsed: [] } : {}),
    ...(version >= professionRulesVersion
      ? { professionUsed: roster.map(() => 0) }
      : {}),
    ...(version >= rosterRulesVersion
      ? { roster: [...roster] as CrewRoster }
      : {}),
    ...(version >= 9
      ? {
          lockerCard:
            lockerFinds[
              nextSeed((seed ^ 0x165667b1) >>> 0) % lockerFinds.length
            ],
        }
      : {}),
    ...(version >= 2
      ? {
          deck: {
            random: (seed ^ 0xa5a5a5a5) >>> 0,
            draw: [],
            discard: [],
            hands: [],
          },
        }
      : {}),
    tide: 1,
    phase: "salvage",
    hull: 4,
    swimmer: null,
    acted: [],
    plays: [],
    tideResult: null,
    guard: 0,
    crew: roster.map((id) => ({ name: characters[id].name, cold: 1, food: 0 })),
    salvage: offeredSalvage,
    events: [
      ...events,
      ...(version >= survivalRulesVersion ? [outerBreakers] : []),
      version >= 3 ? answeringLight : finalTide,
    ],
    log: [
      roster.length === 4
        ? "The ship is going down. Three seats remain on the raft."
        : "The ship is going down. Two seats remain on the raft.",
    ],
  };
}

function lockerRoutes(s: Voyage, swimmer: number): Move[] {
  const sailor = crewMember(s, swimmer);
  const extra = driftingLocker[4];
  const exposure = (cost: number) => {
    const cold = sailor.cold + swimmerExposure(s) + cost;
    return `${sailor.name} ${sailor.cold} → ${cold}/${coldLimit} cold${cold >= coldLimit ? " (fatal)" : ""}.`;
  };
  return [
    {
      id: "haul-locker",
      name: "Haul it aboard",
      detail:
        exposure(extra) +
        (sailor.cold + swimmerExposure(s) + extra < coldLimit
          ? "\nMay swap one card."
          : ""),
    },
    {
      id: "hull",
      name: "Cut it loose",
      detail: exposure(0) + "\nKeep your equipment.",
    },
  ];
}

function recoveryMoves(s: Voyage, swimmer: number): Move[] {
  const find = lockerFind(s);
  if (!find) return [];
  return [
    ...(rigAvailable(s.rulesVersion ?? 1, s.rig, crewMember(s, swimmer).food)
      ? rigIds.map((id) => ({
          id: "rig-" + id,
          name: rigs[id].name,
          detail:
            rigs[id].detail +
            " Spend 1 held ration; use the find instead of swapping equipment.",
          actor: swimmer,
        }))
      : []),
    ...Array.from(new Set(s.deck?.hands[swimmer])).flatMap((card) =>
      card === find.id
        ? []
        : [
            {
              id: "stow-" + card,
              name: "Swap " + cardInfo(card).name,
              detail: "Stow " + find.name + ".",
              actor: swimmer,
              card,
            },
          ],
    ),
    {
      id: "keep-hand",
      name: "Keep your equipment",
      detail: "",
      actor: swimmer,
    },
  ];
}

function undertowRoutes(s: Voyage, swimmer: number): Move[] {
  return [
    {
      id: "keep-gear",
      name: "Hold on to the gear",
      detail: `Take ${undertow[4]} extra cold. Keep your equipment.`,
    },
    ...((s.deck?.hands[swimmer]?.length ?? 0) > 1
      ? [
          {
            id: "cut-gear",
            name: "Cut the strap",
            detail:
              "Avoid the extra cold. The swimmer gives up one card for the rest of the voyage." +
              (seaPursuit(s) === "following" || seaPursuit(s) === "closing"
                ? " The lost gear draws the creature away."
                : ""),
          },
        ]
      : []),
  ];
}

function sacrificeMoves(s: Voyage, swimmer: number): Move[] {
  return Array.from(new Set(s.deck?.hands[swimmer]), (card) => ({
    id: "sever-" + card,
    name: "Cut loose " + cardInfo(card).name,
    detail: "Lose this card for the rest of the voyage.",
    actor: swimmer,
    card,
  }));
}

/** At the final crossing the reef can be sounded without extra swimmer
 * exposure, but all brace steadies the line instead of sheltering the raft. */
export function scoutCrossingCost(
  state: Pick<Voyage, "rulesVersion" | "tide" | "guard">,
) {
  if (
    (state.rulesVersion ?? 1) < scoutRulesVersion ||
    state.tide !== lastWatch(state)
  )
    return undefined;
  return { extraCold: 0, brace: state.guard };
}

function landingMoves(s: Voyage, swimmer: number): Move[] {
  const sailor = crewMember(s, swimmer);
  const [, , , incoming, extraCold] = currentEvent(s);
  const lost = Math.min(s.hull, Math.max(0, incoming - s.guard));
  const hullHolds = s.hull > 0 ? "Hull holds.\n" : "Hull at 0.\n";
  const exposure = (extra = 0, warn = false) => {
    const cold = sailor.cold + swimmerExposure(s) + extra;
    return `${sailor.name} ${sailor.cold} → ${cold}/${coldLimit} cold${warn && cold >= coldLimit ? " (fatal)" : ""}.`;
  };
  const finale = finaleIn(s);
  const scout = scoutCrossingCost(s);
  return [
    ...(finale &&
    finaleAvailable(s.course, !!s.finalePrepared, s.guard, sailor.food)
      ? [{ id: "finale", name: finale.route, detail: finale.detail }]
      : []),
    ...(s.channelMarked
      ? [
          {
            id: "channel",
            name: "Follow the marked channel",
            detail: hullHolds + exposure(),
          },
        ]
      : []),
    ...(reefPursuit(s) === "drawn-off"
      ? [
          {
            id: "echo-crossing",
            name:
              creatureIn(s) && creatureIn(s)?.id !== "choir"
                ? "Cross while it turns"
                : "Cross on the echo",
            detail:
              `Hull ${s.hull} → ${Math.max(0, s.hull - echoCrossingDamage)}${s.hull <= echoCrossingDamage ? " (raft breaks)" : ""}.\n` +
              exposure(0, true),
          },
        ]
      : []),
    {
      id: "hull",
      name: "Force a landing",
      detail:
        (lost
          ? `Hull ${s.hull} → ${s.hull - lost}.\n` + exposure()
          : hullHolds + exposure()) +
        (scout
          ? s.guard > incoming
            ? " Spare brace warms the raft."
            : " Raft crew shelter low."
          : ""),
    },
    {
      id: "dive",
      name: "Scout the reef",
      detail:
        hullHolds +
        exposure(scout?.extraCold ?? extraCold, Boolean(scout)) +
        (scout
          ? ` ${scout.brace ? "Spend all " + scout.brace + " brace on the line. " : ""}${raftRecovery(s, scout.brace) < 0 ? "Raft exposed." : "Lee screen holds raft cold."}`
          : ""),
    },
  ];
}

function gripMoves(
  s: Voyage,
  swimmer: number,
  { line, hook }: NonNullable<ReturnType<typeof underRaft>>,
): Move[] {
  const [, , , timber, extraCold] = currentEvent(s);
  const sailor = crewMember(s, swimmer);
  const exposure = (extra = 0) => {
    const cold = sailor.cold + swimmerExposure(s) + extra;
    return `${sailor.name} ${sailor.cold} → ${cold}/${coldLimit} cold${cold >= coldLimit ? " (fatal)" : ""}.`;
  };
  const holds = "No hull damage.\n";
  const hull = Math.max(0, s.hull - timber);
  const cut = `Hull ${s.hull} → ${hull}${hull === 0 ? " (raft breaks)" : ""}.\n`;
  return [
    ...(line && hook
      ? [{ id: "pry", name: "Pry it loose", detail: holds + exposure() }]
      : []),
    {
      id: "hull",
      name: "Cut a timber",
      detail: cut + exposure(),
    },
    {
      id: "dive",
      name: "Haul the swimmer through",
      detail: holds + exposure(extraCold),
    },
  ];
}

function tradeRestriction(
  s: Voyage,
  i: number,
  trade: {
    position: "raft" | "water";
    hull?: number;
    brace?: number;
    food?: number;
  },
) {
  const hullChange = trade.hull ?? 0;
  if (trade.position !== (i === s.swimmer ? "water" : "raft"))
    return trade.position === "raft" ? "Only on the raft" : "Only in the water";
  if (crewMember(s, i).food + (trade.food ?? 0) < 0)
    return "Need " + -(trade.food ?? 0) + " held ration";
  if (s.guard + (trade.brace ?? 0) < 0)
    return "Need " + -(trade.brace ?? 0) + " brace";
  if (hullChange > 0 && s.hull >= maxHull) return "Hull already full";
  if (hullChange < 0 && s.hull + hullChange <= 0) return "Not enough hull";
  return null;
}

function canUseCrewTrade(
  s: Voyage,
  i: number,
  trade: Parameters<typeof tradeRestriction>[2],
) {
  return tradeRestriction(s, i, trade) === null;
}

function rationRestriction(held: number, required: number) {
  return held < required
    ? `Need ${required} held ration${required === 1 ? "" : "s"}`
    : null;
}

export interface EquipmentAccess {
  card: CardId;
  reason: string | null;
  rationAfter: number;
  refit?: { reason: string | null; required: number; rationAfter: number };
}

export interface CrewActionLock {
  id: string;
  name: string;
  detail: string;
  reason: string;
}

/** Only the viewer's own equipment and action restrictions. These readings do
 * not add legal moves, nor do they reveal what a replacement draw will be. */
export function actionAvailability(s: Voyage, seat: number) {
  const equipment: EquipmentAccess[] = [];
  const locked: CrewActionLock[] = [];
  if (s.phase !== "cards") return { equipment, locked };
  const food = crewMember(s, seat).food;
  const acted = s.acted.includes(seat);
  const played = acted ? "Already played this watch" : null;
  for (const card of new Set(s.deck?.hands[seat])) {
    const effect = equipmentEffect(s, card, seat);
    const cost = Math.max(0, -(effect.food ?? 0));
    const reason = played ?? rationRestriction(food, cost);
    const rationAfter = food + (effect.food ?? 0);
    const required = cost + 1;
    equipment.push({
      card,
      reason,
      rationAfter,
      ...(equipmentRules(s) && isTool(card) && !effect.targetCold
        ? {
            refit: {
              reason: played ?? rationRestriction(food, required),
              required,
              rationAfter: rationAfter - 1,
            },
          }
        : {}),
    });
  }
  const identity = characterIdAt(s.roster, seat);
  const signature = characters[identity].signature;
  const profession = professions[identity];
  const add = (
    id: string,
    name: string,
    detail: string,
    reason: string | null,
  ) => {
    if (reason) locked.push({ id, name, detail, reason });
  };
  if (s.signaturesUsed)
    add(
      signatureId(signature.key, seat),
      signature.name,
      signature.detail,
      played ??
        (s.signaturesUsed.includes(seat)
          ? "Signature spent"
          : tradeRestriction(s, seat, signature)),
    );
  if (s.professionUsed)
    add(
      professionId(identity, seat),
      profession.name,
      profession.detail,
      played ??
        ((s.professionUsed[seat] ?? 0) >= professionCharges
          ? "No profession uses left"
          : tradeRestriction(s, seat, profession)),
    );
  add(
    "ration",
    "Share a ration",
    "Remove 2 cold. Spend 1 ration.",
    played ?? rationRestriction(food, 1),
  );
  return { equipment, locked };
}

export type ActionAvailability = ReturnType<typeof actionAvailability>;

export function moves(s: Voyage): Move[] {
  if (s.phase === "chart")
    return courses.map((course) => ({
      id: course.id,
      name: course.name,
      detail:
        course.description +
        ((s.rulesVersion ?? 1) >= creatureRulesVersion
          ? ` ${courseCreature(course.id)?.name}: ${courseCreature(course.id)?.threat}`
          : ""),
    }));
  if (s.phase === "salvage")
    return s.deck
      ? s.salvage.map((m) => ({
          ...m,
          detail:
            m.detail +
            " Add two copies of " +
            salvagePreview(m.id).name +
            " to the crew deck.",
        }))
      : s.salvage;
  if (s.phase === "board")
    return s.crew.map((p, i) => ({
      id: "swim-" + i,
      name: p.name,
      detail: survivalRules(s)
        ? `Take the line. Normal exposure: +${baseExposure(s)} cold. Only risky routes recover rations.`
        : "Take the line. Recover a ration when the tide ends.",
    }));
  if (s.phase === "recover" && s.swimmer !== null)
    return s.tideResult?.route.kind === "cut-gear"
      ? sacrificeMoves(s, s.swimmer)
      : recoveryMoves(s, s.swimmer);
  const grip = underRaft(s);
  if (s.phase === "cards")
    return s.crew.flatMap((p, i) => {
      if (s.acted.includes(i)) return [];
      const options =
        i === s.swimmer
          ? [
              {
                id: "sound",
                name: "Sound the depths",
                detail: "Gain 1 brace against event damage. Take 1 cold.",
              },
              {
                id: "float",
                name: "Float on the line",
                detail:
                  "Shed 1 cold. The trailing line strains the raft for 1 hull.",
              },
            ]
          : [
              {
                id: "lash",
                name: "Lash the timbers",
                detail: s.deck
                  ? "Repair 1 hull by hand. Take 2 cold."
                  : "Repair 1 hull. Take 1 cold.",
              },
              {
                id: "haul",
                name: "Haul the line",
                detail: "The swimmer sheds 1 cold. Take 1 cold yourself.",
              },
            ];
      const manual = (s.rulesVersion ?? 1) >= counterRulesVersion;
      const rigByHand = manual && Boolean(grip) && i === s.swimmer;
      const knockByHand =
        manual && secondWake(s) === "following" && i !== s.swimmer;
      const basic = (
        s.deck
          ? options.filter(
              (o) =>
                o.id === "float" ||
                o.id === "lash" ||
                (rigByHand && o.id === "sound"),
            )
          : options
      ).map((o) =>
        rigByHand && o.id === "sound"
          ? {
              ...o,
              name: "Rig the line by hand",
              detail: "Set the water line and gain 1 brace. Take 1 cold.",
            }
          : knockByHand && o.id === "lash"
            ? {
                ...o,
                name: "Lash and knock",
                detail: "Repair 1 hull and draw the wake away. Take 2 cold.",
              }
            : o,
      );
      const hand: Move[] = basic.map((o) => ({
        ...o,
        id: o.id + "-" + i,
        actor: i,
      }));
      if (isStationSignalWindow(s) && i !== s.swimmer && !stationSignalReady(s))
        hand.push({
          id: "signal-" + i,
          name: "Raise the pier signal",
          detail: "Prepare the pier signal. Take 1 cold.",
          actor: i,
        });
      const identity = characterIdAt(s.roster, i);
      const signature = characters[identity].signature;
      if (
        s.signaturesUsed &&
        !s.signaturesUsed.includes(i) &&
        canUseCrewTrade(s, i, signature)
      ) {
        const { key, name, detail } = signature;
        hand.push({ id: signatureId(key, i), name, detail, actor: i });
      }
      const profession = professions[identity];
      if (
        s.professionUsed &&
        (s.professionUsed[i] ?? professionCharges) < professionCharges &&
        canUseCrewTrade(s, i, profession)
      ) {
        hand.push({
          id: professionId(identity, i),
          name: profession.name,
          detail: profession.detail,
          actor: i,
        });
      }
      for (const card of new Set(s.deck?.hands[i])) {
        const definition = cardInfo(card);
        const effect = equipmentEffect(s, card, i);
        if (rationRestriction(p.food, Math.max(0, -(effect.food ?? 0))))
          continue;
        const option = {
          card,
          actor: i,
          name: definition.name,
          detail:
            effect.text +
            (canMarkChannel(s, card, i)
              ? " Mark the safe channel for tide seven."
              : "") +
            (isStationSignalWindow(s) &&
            card === "lantern" &&
            i !== s.swimmer &&
            !canLureCreature(s, card, i) &&
            !stationSignalReady(s)
              ? " " + stationSignalEffect
              : "") +
            (wakeTool(s.rulesVersion ?? 1, card, i === s.swimmer) &&
            secondWake(s) === "following"
              ? " " + wreckBellWakeEffect
              : "") +
            (grip &&
            i === s.swimmer &&
            gripTool(s.rulesVersion ?? 1, card, true)
              ? " " + gripLineEffect
              : grip &&
                  i !== s.swimmer &&
                  gripTool(s.rulesVersion ?? 1, card, false)
                ? " " + (card === "block" ? gripTackleEffect : gripHookEffect)
                : ""),
          id: card + "-" + i,
        };
        if (effect.targetCold) {
          s.crew.forEach((target, j) =>
            hand.push({
              ...option,
              id: option.id + "-" + j,
              name: option.name + " · " + target.name,
            }),
          );
        } else {
          const pair = matchedPair(s, card, i);
          const paired = pair
            ? {
                ...option,
                pair: pair.id,
                detail: option.detail + " " + pair.name + ": " + pair.detail,
              }
            : option;
          hand.push(paired);
          if (
            equipmentRules(s) &&
            isTool(card) &&
            !rationRestriction(p.food, 1 + Math.max(0, -(effect.food ?? 0)))
          )
            hand.push({
              ...paired,
              id: paired.id + "-keep",
              retain: true,
              name: definition.name,
              detail:
                paired.detail +
                " Spend 1 additional ration to retain this tool instead of drawing.",
            });
        }
      }
      if (p.food > 0)
        s.crew.forEach((target, j) => {
          hand.push({
            id: "feed-" + i + "-" + j,
            actor: i,
            name: "Share with " + target.name,
            detail:
              "Spend 1 of your rations. " + target.name + " sheds 2 cold.",
          });
        });
      return hand;
    });
  if (s.phase === "event" && s.swimmer !== null) {
    if (s.events[s.tide - 1]?.[0] === undertowTitle)
      return undertowRoutes(s, s.swimmer);
    if (lockerFind(s)) return lockerRoutes(s, s.swimmer);
    if (s.tide === lastWatch(s) && s.channelMarked !== undefined)
      return landingMoves(s, s.swimmer);
    if (grip) return gripMoves(s, s.swimmer, grip);
    const buoy = bellBuoy(s);
    if (buoy) {
      const { cold, ration: legacyRations } = chainCost(s);
      const ration = routeRations(s, "chain", legacyRations);
      const swimmer = crewMember(s, s.swimmer).name;
      const hullLoss = Math.max(0, currentEvent(s)[3] - s.guard);
      const hullCost = hullLoss ? `Lose ${hullLoss} hull.` : "No hull damage.";
      return [
        {
          id: "hull",
          name: "Break away",
          detail: `${hullCost} ${swimmer} takes ${swimmerExposure(s)} cold and ${survivalRules(s) ? "recovers no rations" : "recovers 1 ration"}.`,
        },
        {
          id: "chain",
          name: "Follow the chain",
          detail: `${swimmer} takes ${swimmerExposure(s) + cold} cold and recovers ${ration} ${ration === 1 ? "ration" : "rations"}.`,
        },
      ];
    }
    const finale = finaleIn(s);
    if (finale && s.tide === 7) {
      return [
        {
          id: "hull",
          name:
            s.course === "course-wreck"
              ? "Brace through the iron"
              : "Hold the raft",
          detail:
            "Brace against the approach. " +
            (preparesFinale(s.course, "hull", s.guard)
              ? finale.ready
              : "No preparation."),
        },
        {
          id: "dive",
          name: s.course === "course-wreck" ? "Bypass the iron" : finale.method,
          detail:
            "Take extra swimmer cold. " +
            (preparesFinale(s.course, "dive", s.guard)
              ? finale.ready
              : "No preparation."),
        },
      ];
    }
    const wake = secondWake(s);
    const [event, , , incoming, diveCold] = currentEvent(s);
    const towline = event === towlineTitle && (s.rulesVersion ?? 1) >= 14;
    const identity = encounterIdentity(s.rulesVersion ?? 1, event);
    const hullBenefit = localEncounterBenefit(s, "hull", event, incoming);
    const diveBenefit = localEncounterBenefit(s, "dive", event, incoming);
    return [
      ...(wake === "drawn-off"
        ? [
            {
              id: "decoy",
              name: "Haul in on the echo",
              detail: `Lose 0 hull. ${crewMember(s, s.swimmer).name} takes only ${swimmerExposure(s, true)} cold from exposure.`,
            },
          ]
        : []),
      {
        id: "hull",
        name:
          (identity &&
          event === "The abandoned station" &&
          !hullBenefit.signalChannel
            ? "Pass the pier"
            : identity &&
                event === "The wreck field" &&
                !hullBenefit.caughtRation
              ? "Brace past the hatch"
              : identity?.hull) ??
          (towline
            ? "Let the rope drag"
            : wake
              ? "Hold the line"
              : s.tide === lastWatch(s)
                ? "Force a landing"
                : event === outerBreakers[0]
                  ? "Brace through the breakers"
                  : "Let the raft take it"),
        detail:
          "Lose " +
          Math.max(0, incoming - s.guard) +
          " hull after bracing." +
          (event === "The sheltered shoal"
            ? " The lee shelters the raft crew."
            : "") +
          (hullBenefit.caughtRation ? " Catch 1 ration for the swimmer." : "") +
          (hullBenefit.signalChannel
            ? " Signal the safe channel if the crew survives."
            : ""),
      },
      {
        id: "dive",
        name:
          identity?.dive ??
          (towline
            ? "Slip the towline"
            : wake
              ? "Follow the pull"
              : s.tide === lastWatch(s)
                ? "Follow the swimmer"
                : event === outerBreakers[0]
                  ? "Search the reef edge"
                  : event === "The broken hulk"
                    ? "Salvage its hold"
                    : "Send the swimmer"),
        detail:
          (diveBenefit.shallows
            ? "The swimmer takes 1 less base exposure cold. Spend all brace holding the line instead of sheltering the raft."
            : crewMember(s, s.swimmer).name +
              " takes " +
              diveCold +
              " extra cold.") +
          (courseInfo(s.course)
            ? " Recover " + routeRations(s, "dive") + " ration(s)."
            : ""),
      },
    ];
  }
  return [];
}

function resourceChanges(before: Voyage, after: Voyage) {
  const changes: ResourceChange[] = [
    { sailor: null, resource: "hull", amount: after.hull - before.hull },
    { sailor: null, resource: "brace", amount: after.guard - before.guard },
  ];
  after.crew.forEach((sailor, i) => {
    const previous = crewMember(before, i);
    changes.push(
      { sailor: i, resource: "cold", amount: sailor.cold - previous.cold },
      { sailor: i, resource: "ration", amount: sailor.food - previous.food },
    );
  });
  return changes.filter(({ amount }) => amount !== 0);
}

// Preview only immediate public resource changes. No drawn card or private
// hand is returned. The caller supplies the moves authorised for that seat.
export function previewActions(state: Voyage, choices: readonly Move[]) {
  if (state.phase !== "cards" && state.phase !== "salvage") return {};
  return Object.fromEntries(
    choices.map((move) => [
      move.id,
      resourceChanges(state, play(state, move.id)),
    ]),
  );
}

function stationSignalReady(state: Voyage) {
  return state.plays.some(
    (p) =>
      p.actor !== state.swimmer &&
      ((p.card === "lantern" && !p.luredCreature) ||
        p.id.startsWith("signal-")),
  );
}
function isStationSignalWindow(s: Voyage) {
  return (
    (s.rulesVersion ?? 1) >= encounterIdentityVersion &&
    s.events[s.tide - 1]?.[0] === "The abandoned station" &&
    s.channelMarked === false
  );
}

function localEncounterBenefit(
  state: Voyage,
  route: string,
  title: string,
  incoming: number,
) {
  return encounterBenefit(
    state.rulesVersion ?? 1,
    title,
    route,
    state.guard,
    incoming,
    stationSignalReady(state),
    Boolean(state.channelMarked),
  );
}

function projectTide(state: Voyage, swimmer: number, move: Move) {
  const [event, , , incoming, extraCold] = currentEvent(state);
  const localBenefit = localEncounterBenefit(state, move.id, event, incoming);
  let route: TideResult["route"];
  let ration = swimmerRation;
  let hull = state.hull;
  let hullPressure = 0;
  let swimmerColdCost = 0;
  let rationSpent = 0;
  let relief = 0;
  let braceUsed = 0;
  const find = lockerFind(state);
  const grip = underRaft(state);
  if (move.id === "keep-gear") {
    swimmerColdCost = extraCold;
    route = { kind: "keep-gear", cold: extraCold };
  } else if (move.id === "cut-gear") {
    route = { kind: "cut-gear" };
  } else if (find && move.id === "haul-locker") {
    swimmerColdCost = extraCold;
    route = { kind: "haul-locker", cold: extraCold, find: find.name };
  } else if (find) {
    route = { kind: "leave-locker" };
  } else if (move.id === "hull" && grip) {
    hullPressure = incoming;
    hull = Math.max(0, hull - incoming);
    route = { kind: "cut", lost: state.hull - hull };
  } else if (move.id === "hull") {
    hullPressure = incoming;
    const blocked = Math.min(incoming, state.guard);
    hull = Math.max(0, hull - (incoming - blocked));
    route = { kind: "hull", incoming, blocked, lost: state.hull - hull };
  } else if (move.id === "dive") {
    const scout = scoutCrossingCost(state);
    swimmerColdCost = localBenefit.shallows
      ? 0
      : (scout?.extraCold ?? extraCold);
    if (localBenefit.shallows) relief = 1;
    braceUsed = localBenefit.shallows ? state.guard : (scout?.brace ?? 0);
    route = { kind: "dive", cold: swimmerColdCost };
  } else if (move.id === "decoy") {
    route = { kind: "decoy" };
  } else if (move.id === "pry") {
    route = { kind: "pry" };
  } else if (move.id === "echo-crossing") {
    hullPressure = echoCrossingDamage;
    hull = Math.max(0, hull - echoCrossingDamage);
    route = { kind: "echo-crossing", lost: state.hull - hull };
  } else if (move.id === "chain") {
    const cost = chainCost(state);
    swimmerColdCost = cost.cold;
    ration = cost.ration;
    route = { kind: "chain", cold: cost.cold };
  } else if (move.id === "finale") {
    const finale = finaleIn(state);
    if (!finale) throw new Error("No finale.");
    const cost = finale.cost;
    hullPressure = cost.hull;
    hull = Math.max(0, hull - cost.hull);
    rationSpent = cost.ration;
    relief = cost.relief;
    braceUsed = cost.brace;
    route = {
      kind: "finale",
      lost: state.hull - hull,
      rationSpent,
      braceUsed,
      relief,
    };
  } else if (move.id === "channel") {
    route = { kind: "channel" };
  } else {
    throw new Error("Unknown tide route: " + move.id);
  }
  ration = localBenefit.caughtRation
    ? 1
    : routeRations(state, route.kind, ration);
  const routeSupply = ration;
  const leeShelter = event === "The sheltered shoal" && route.kind === "hull";
  let rest = leeShelter
    ? 1
    : ordinaryRaftRecovery(
        state,
        route.kind === "hull" ? route.blocked : braceUsed,
      );
  // On the final force landing, raft crew can shelter low behind the timbers.
  // The reef scout instead needs their hands on the line.
  const landingShelter =
    route.kind === "hull" && Boolean(scoutCrossingCost(state)) && rest < 0;
  if (landingShelter) rest = 0;
  const rig = installedRig(state);
  const benefit = rigBenefit(
    rig,
    route.kind === "hull" ? route.incoming - route.blocked : 0,
    rest,
    ration,
  );
  if (benefit.hull && route.kind === "hull") {
    hull = Math.max(
      0,
      state.hull - (route.incoming - route.blocked - benefit.hull),
    );
    route.lost = state.hull - hull;
  }
  rest += benefit.shelter;
  ration += benefit.ration;
  const rigUsed =
    benefit.hull || benefit.shelter || benefit.ration ? rig : undefined;
  const raftCold = rest === 1 ? -1 : rest === -1 ? 1 : 0;
  const pressure =
    route.kind === "cut-gear"
      ? { hull: 0, ration: 0, cold: 0 }
      : pursuitDamage(state);
  const pursuitHull = Math.min(hull, pressure.hull);
  hull -= pursuitHull;
  const pursuitCold: 0 | 1 = pressure.cold ? 1 : 0;
  const exposureCost = Math.max(
    0,
    swimmerExposure(state, route.kind === "decoy", pursuitCold) - relief,
  );
  const exposure: number[] = [];
  const crew = state.crew.map((sailor, i) => {
    const inWater = i === swimmer;
    const beforeExposure = sailor.cold + (inWater ? swimmerColdCost : 0);
    const cold = Math.max(0, beforeExposure + (inWater ? exposureCost : -rest));
    exposure.push(cold - beforeExposure);
    return {
      ...sailor,
      cold,
      food:
        sailor.food + (inWater ? ration - pressure.ration - rationSpent : 0),
    };
  });
  const lost = crew.filter((sailor) => sailor.cold >= coldLimit);
  const outcome: RouteForecast["outcome"] =
    !hull || lost.length
      ? "lost"
      : state.tide === lastWatch(state)
        ? "won"
        : route.kind === "haul-locker" || route.kind === "cut-gear"
          ? "recover"
          : "board";
  const prepared = Boolean(
    finaleIn(state) &&
    state.tide === 7 &&
    outcome === "board" &&
    preparesFinale(state.course, move.id, state.guard),
  );
  const markedChannel = localBenefit.signalChannel && outcome !== "lost";
  const result: TideResult = {
    tide: state.tide,
    event,
    choice: move.name,
    swimmer,
    route,
    exposure,
    ...(sheltersSwimmer(state) ? { swimmerSheltered: true } : {}),
    ...(pursuitCold ? { pursuitCold: 1 as const } : {}),
    ...(pursuitHull ? { pursuitHull: 1 as const } : {}),
    ...(pressure.ration ? { pursuitRation: 1 as const } : {}),
    ...(survivalRules(state) ? { raftCold } : {}),
    ...(leeShelter ? { leeShelter: true } : {}),
    ...(rigUsed ? { rigUsed } : {}),
    ...(prepared ? { finalePrepared: true as const } : {}),
    ...(markedChannel ? { channelMarked: true as const } : {}),
    ...(rationSpent ? { rationSpent } : {}),
    ...(braceUsed ? { braceUsed } : {}),
    ration,
  };
  const blocked = route.kind === "hull" ? route.blocked : 0;
  const breakdown: RouteBreakdown = {
    pressure: hullPressure,
    pressureKind:
      route.kind === "hull"
        ? "swell"
        : route.kind === "cut"
          ? "timber"
          : "course",
    blocked,
    rigHull: benefit.hull,
    creatureHull: pursuitHull,
    braceSpent: braceUsed,
    braceSpare: state.guard - blocked - braceUsed,
    water: {
      base: baseExposure(state),
      route: swimmerColdCost,
      shelter: Number(sheltersSwimmer(state)),
      echo: Number(route.kind === "decoy"),
      relief,
      creature: pursuitCold,
      exposure: exposureCost,
    },
    raft: {
      cold: raftCold,
      source: landingShelter
        ? "landing"
        : leeShelter
          ? "lee"
          : benefit.shelter
            ? "screen"
            : !survivalRules(state)
              ? "legacy"
              : rest > 0
                ? "brace"
                : rest < 0
                  ? "exposed"
                  : "none",
    },
    ...(markedChannel ? { channelMarked: true as const } : {}),
    supply: {
      found: routeSupply,
      fitting: benefit.ration,
      spent: rationSpent,
      stolen: pressure.ration,
    },
  };
  return { hull, crew, lost, outcome, result, breakdown };
}

/** Components of a single legal settlement, before resource limits clamp losses. */
export interface RouteBreakdown {
  pressure: number;
  pressureKind: "swell" | "timber" | "course";
  blocked: number;
  rigHull: number;
  creatureHull: number;
  braceSpent: number;
  braceSpare: number;
  water: {
    base: number;
    route: number;
    shelter: number;
    echo: number;
    relief: number;
    creature: number;
    exposure: number;
  };
  raft: {
    cold: -1 | 0 | 1;
    source:
      "lee" | "screen" | "legacy" | "brace" | "exposed" | "none" | "landing";
  };
  channelMarked?: true;
  supply: { found: number; fitting: number; spent: number; stolen: number };
}

/** Public accounting for the completed watch. Keep the legacy TideResult
 * intact so archived move histories retain their original settlement semantics. */
export interface WatchCondition {
  hull: number;
  brace: number;
  crew: { cold: number; ration: number }[];
}
export interface WatchReceipt {
  tide: number;
  opening: WatchCondition;
  before: WatchCondition;
  after: WatchCondition;
  breakdown: RouteBreakdown;
  recoverySpent: number;
}

/** Only confirmed public plays and the legal courses at settlement. */
export interface WatchRecord {
  result: TideResult;
  receipt: WatchReceipt;
  plays: CrewPlay[];
  survivingCourses: string[];
}

function watchCondition(
  state: Pick<Voyage, "hull" | "guard" | "crew">,
): WatchCondition {
  return {
    hull: state.hull,
    brace: state.guard,
    crew: state.crew.map(({ cold, food }) => ({ cold, ration: food })),
  };
}

function settledReceipt(
  state: Voyage,
  after: { hull: number; crew: Voyage["crew"]; breakdown: RouteBreakdown },
): WatchReceipt {
  const before = watchCondition(state);
  const opening = structuredClone(before);
  // Each confirmed play records its clamped, actual change. Reversing those
  // changes gives the public opening condition without retaining any hand.
  for (const committed of state.plays) {
    for (const change of committed.changes) {
      if (change.resource === "hull") opening.hull -= change.amount;
      else if (change.resource === "brace") opening.brace -= change.amount;
      else if (change.sailor !== null) {
        const sailor = opening.crew[change.sailor];
        if (sailor) sailor[change.resource] -= change.amount;
      }
    }
  }
  return {
    tide: state.tide,
    opening,
    before,
    after: watchCondition({ hull: after.hull, guard: 0, crew: after.crew }),
    breakdown: after.breakdown,
    recoverySpent: 0,
  };
}

export interface RouteForecast {
  hull: number;
  cold: number[];
  ration: number;
  pursuitHull?: 1;
  pursuitRation?: 1;
  rigUsed?: RigId;
  finalePrepared?: true;
  channelMarked?: true;
  rationSpent?: number;
  braceUsed?: number;
  raftCold?: -1 | 0 | 1;
  leeShelter?: true;
  outcome: "lost" | "won" | "recover" | "board";
}

export type TideRoute = Pick<Move, "id" | "name" | "detail"> & {
  forecast: RouteForecast;
  breakdown: RouteBreakdown;
};

export function previewRoutes(state: Voyage): TideRoute[] {
  const swimmer = state.swimmer;
  if (state.phase !== "event" || swimmer === null) return [];
  return moves(state).map((move) => {
    const { hull, crew, outcome, result, breakdown } = projectTide(
      state,
      swimmer,
      move,
    );
    return {
      id: move.id,
      name: move.name,
      detail: move.detail,
      breakdown,
      forecast: {
        hull,
        cold: crew.map((sailor) => sailor.cold),
        ration: result.ration,
        ...(result.pursuitHull ? { pursuitHull: result.pursuitHull } : {}),
        ...(result.pursuitRation
          ? { pursuitRation: result.pursuitRation }
          : {}),
        ...(result.raftCold !== undefined ? { raftCold: result.raftCold } : {}),
        ...(result.leeShelter ? { leeShelter: true } : {}),
        ...(result.rigUsed ? { rigUsed: result.rigUsed } : {}),
        ...(result.finalePrepared ? { finalePrepared: true } : {}),
        ...(result.channelMarked ? { channelMarked: true } : {}),
        ...(result.rationSpent ? { rationSpent: result.rationSpent } : {}),
        ...(result.braceUsed ? { braceUsed: result.braceUsed } : {}),
        outcome,
      },
    };
  });
}

export interface EncounterRequirement {
  id: string;
  name: string;
  state: "ready" | "pending" | "locked";
  detail: string;
  timing: string;
  /** An actual conditional course, rather than a preparation or clue. */
  route: boolean;
}

/** Public requirements for the current encounter. Never inspect a private hand
 * to predict availability during play. The undertow route inventory check only
 * becomes public when the legitimate event choices are published. */
export function encounterRequirements(state: Voyage): EncounterRequirement[] {
  if (
    state.phase !== "board" &&
    state.phase !== "cards" &&
    state.phase !== "event"
  )
    return [];
  const board = state.phase === "board";
  const s = board
    ? { ...state, swimmer: null, guard: 0, plays: [], acted: [] }
    : state;
  const open = s.phase !== "event";
  const canAct = (water: boolean) =>
    open &&
    (board ||
      s.crew.some(
        (_, i) => !s.acted.includes(i) && (i === s.swimmer) === water,
      ));
  const canChange = open && (board || s.acted.length < s.crew.length);
  const requirements: EncounterRequirement[] = [];
  const add = (
    id: string,
    name: string,
    ready: boolean,
    possible: boolean,
    detail: string,
    timing: string,
    route = true,
  ) => {
    requirements.push({
      id,
      name,
      state: ready ? "ready" : possible ? "pending" : "locked",
      detail,
      timing:
        ready && id !== "prepare" && id !== "station-signal"
          ? "Requirement met"
          : timing,
      route,
    });
  };
  const grip = underRaft(s);
  if (grip) {
    const mayMeet = (grip.line || canAct(true)) && (grip.hook || canAct(false));
    const tools = gripToolNames(s.rulesVersion ?? 1);
    add(
      "pry",
      "Pry it loose",
      grip.line && grip.hook,
      mayMeet,
      `Water · ${tools.water} ${grip.line ? "set" : "needed"}. Raft · ${tools.raft} ${grip.hook ? "set" : "needed"}.`,
      mayMeet ? "Play both this watch" : "Required plays missed",
    );
  }
  const wake = secondWake(s);
  if (wake)
    add(
      "decoy",
      "Haul in on the echo",
      wake === "drawn-off",
      canAct(false),
      wake === "drawn-off"
        ? (s.rulesVersion ?? 1) >= counterRulesVersion
          ? "Echo drawn from the raft"
          : "Wreck bell rang from the raft"
        : `${wakeToolNames(s.rulesVersion ?? 1)} from the raft`,
      canAct(false) ? "Play this watch" : "Required raft play missed",
    );
  const buoy = bellBuoy(s);
  if (buoy)
    add(
      "chain",
      "True chain signal",
      buoy === "chain",
      canChange,
      buoy === "chain"
        ? "Chain knocks before bell"
        : "Bell rings first · need 1 brace",
      canChange
        ? "Gain brace this watch"
        : "Follow the chain still costs extra cold",
      false,
    );
  if (s.events[s.tide - 1]?.[0] === undertowTitle) {
    const available =
      s.phase === "event" && moves(s).some(({ id }) => id === "cut-gear");
    add(
      "cut-gear",
      "Cut the strap",
      available,
      open,
      "Swimmer needs at least 2 equipment cards",
      open ? "Checked when plays finish" : "Not enough gear to cut",
    );
  }
  if (
    s.channelMarked !== undefined &&
    channelWindow(s) &&
    s.tide !== lastWatch(s)
  )
    add(
      "mark-channel",
      "Mark the channel",
      s.channelMarked,
      canAct(true),
      s.channelMarked ? "Safe channel marked" : "Sounding line from the water",
      canAct(true) ? "Mark this watch" : "Marking opportunity missed",
      false,
    );
  if (isStationSignalWindow(s)) {
    const lantern = stationSignalReady(s);
    add(
      "station-signal",
      "Mark from the pier",
      lantern,
      canAct(false),
      "Raft lantern or manual signal · commit pier route",
      lantern
        ? "Commit hull course"
        : canAct(false)
          ? "Play this watch"
          : "Lantern missed",
      false,
    );
  }
  const finale = finaleIn(s);
  if (finale && s.tide === 7) {
    const course = s.course === "course-wreck" ? "hull" : "dive";
    add(
      "prepare",
      finale.method,
      preparesFinale(s.course, course, s.guard),
      canChange,
      finale.condition,
      "Choose the required course and survive",
      false,
    );
  }
  if (s.tide === lastWatch(s) && s.channelMarked !== undefined) {
    add(
      "channel",
      "Follow the marked channel",
      s.channelMarked,
      false,
      s.channelMarked ? "Channel marked earlier" : "Safe channel not marked",
      "Earlier watch only",
    );
    const reef = reefPursuit(s);
    if (reef) {
      const counter = creatureIn(s)?.counterName ?? "Wreck bell";
      add(
        "echo-crossing",
        creatureIn(s) && creatureIn(s)?.id !== "choir"
          ? "Cross while it turns"
          : "Cross on the echo",
        reef === "drawn-off",
        canAct(false),
        `${counter} from the raft`,
        canAct(false) ? "Play this watch" : "Counter missed",
      );
    }
    if (finale) {
      const food = s.swimmer === null ? null : crewMember(s, s.swimmer).food;
      const { brace, ration } = finale.cost;
      const prepared = Boolean(s.finalePrepared);
      const ready =
        prepared &&
        s.guard >= brace &&
        (!ration || (food !== null && food >= ration));
      const missing = !prepared
        ? "Approach not prepared"
        : [
            ...(brace ? [`Brace ${s.guard}/${brace}`] : []),
            ...(ration
              ? [
                  food === null
                    ? `Swimmer needs ${ration} held ration`
                    : `Swimmer ration ${food}/${ration}`,
                ]
              : []),
          ].join(" · ") || finale.ready;
      add(
        "finale",
        finale.route,
        ready,
        prepared && canChange,
        missing,
        !prepared
          ? "Approach missed"
          : canChange
            ? "Meet cost this watch"
            : "Crossing cost not met",
      );
    }
  } else if (!wake && !grip && seaPursuit(s)) {
    const counter = creatureIn(s)?.counterName ?? "Wreck bell";
    add(
      "counter",
      "Draw the creature away",
      seaPursuit(s) === "drawn-off",
      canAct(false),
      `${counter} from the raft`,
      canAct(false) ? "Play this watch" : "Counter missed",
      false,
    );
  }
  return requirements;
}

/** A public reading of the current watch, not a prediction of unplayed cards.
 * The hull route is a reference course, not a recommendation. Some encounters
 * have no hull route; those must wait for their actual choices.
 */
export function watchForecast(state: Voyage, publishEvent = true) {
  if (!["board", "cards", "event"].includes(state.phase)) return null;
  const boarding = state.phase === "board";
  const position = boarding
    ? { ...state, swimmer: null, guard: 0, acted: [], plays: [] }
    : state;
  const [event, , , incoming] = currentEvent(position);
  const special = event === undertowTitle || event === driftingLocker[0];
  const certainty = boarding
    ? "boarding"
    : state.phase === "cards"
      ? "pending"
      : "confirmed";
  const grip = Boolean(underRaft(position));
  const pressure = special
    ? null
    : {
        incoming,
        blocked: grip ? 0 : Math.min(incoming, position.guard),
        spare: grip ? position.guard : Math.max(0, position.guard - incoming),
        braceable: !grip,
      };
  const reference =
    !special && position.swimmer !== null
      ? projectTide(position, position.swimmer, {
          id: "hull",
          name: "",
          detail: "",
        })
      : null;
  // For ordinary encounters the current public condition is sufficient to try
  // each course. Do not assume any further contribution from the waiting crew.
  // Hidden locker/undertow eligibility must wait for the actual event publication,
  // including when a hypothetical final play would advance to that phase.
  const routes =
    !boarding &&
    position.swimmer !== null &&
    (!special || (state.phase === "event" && publishEvent))
      ? previewRoutes({ ...position, phase: "event" })
      : [];
  const courseOutcomes = routes.length
    ? {
        total: routes.length,
        surviving: routes.filter(({ forecast }) => forecast.outcome !== "lost")
          .length,
      }
    : null;
  return {
    certainty,
    courses: courseOutcomes,
    pending: position.crew.flatMap((_, i) =>
      position.acted.includes(i) ? [] : [i],
    ),
    pressure,
    shelterTarget:
      pressure && survivalRules(position) && event !== "The sheltered shoal"
        ? (pressure.braceable ? pressure.incoming : 0) + shelterCost(position)
        : null,
    exposure: boarding
      ? baseExposure(position)
      : Math.max(0, swimmerExposure(position)),
    raftCold: reference
      ? (reference.result.raftCold ?? -1)
      : pressure && boarding
        ? event === "The sheltered shoal"
          ? -1
          : 0 - raftRecovery(position, pressure.blocked)
        : null,
    hullAfter: reference?.hull ?? null,
    coldAfter: reference?.crew.map(({ cold }) => cold) ?? null,
    warmthNeeded: position.crew.map(({ cold }) =>
      Math.max(0, cold - (coldLimit - 1)),
    ),
    hullNeeded: Math.max(0, 1 - position.hull),
  };
}

export type WatchForecast = NonNullable<ReturnType<typeof watchForecast>>;

/** Only project actions the viewer is authorized to make. The projection
 * contains no replacement card, hand, deck, future encounter or private move.
 */
export function previewWatchActions(state: Voyage, choices: readonly Move[]) {
  if (state.phase !== "cards") return {};
  return Object.fromEntries(
    choices.map(({ id }) => [id, watchForecast(play(state, id), false)]),
  );
}

export function play(state: Voyage, moveId: string): Voyage {
  const move = moves(state).find((option) => option.id === moveId);
  if (!move) throw new Error("This move is unavailable.");
  // The completed watches are append-only public records. Do not repeatedly
  // clone the full voyage journal for each projected or confirmed card play.
  const { watchHistory, ...position } = state;
  const s: Voyage = structuredClone(position);
  if (watchHistory) s.watchHistory = watchHistory;
  const [action, who, target] = move.id.split("-");
  const cold = (i: number, amount: number) => {
    const member = crewMember(s, i);
    member.cold = Math.max(0, member.cold + amount);
  };
  if (s.phase === "salvage") {
    const secured = action === "spar" && (s.rulesVersion ?? 1) >= 11;
    if (!secured) s.hull += action === "spar" ? 1 : -1;
    s.crew.forEach((p, i) => {
      if (action === "locker") p.food++;
      if (action === "canvas") cold(i, -1);
      if (action === "spar" && !secured) cold(i, 1);
    });
    s.log.push("Salvaged " + move.name.toLowerCase() + ".");
    if (s.deck) deal(s.deck, move.id, s.rulesVersion ?? 2, s.crew.length);
    s.phase =
      (s.rulesVersion ?? 1) >= navigationRulesVersion ? "chart" : "board";
  } else if (s.phase === "chart") {
    const course = courses.find(({ id }) => id === move.id);
    if (!course) throw new Error("Unknown course.");
    s.course = course.id;
    s.events = chartEvents(s.events, course.id);
    const finale = finaleIn(s);
    if (finale) {
      s.events[6] = [...finale.approach];
      s.events[7] = [...finale.crossing];
    }
    s.log.push(
      "Charted a course towards " +
        courseInfo(s.course)?.name.toLowerCase() +
        ".",
    );
    s.phase = "board";
  } else if (s.phase === "board") {
    s.swimmer = Number(who);
    s.acted = [];
    s.plays = [];
    s.guard = 0;
    s.log.push(
      tideName(s.tide) +
        " — " +
        crewMember(s, s.swimmer).name +
        " took the line.",
    );
    s.phase = "cards";
  } else if (s.phase === "cards" && s.swimmer !== null) {
    const i = Number(who);
    const identity = characterIdAt(s.roster, i);
    const role = characters[identity].signature;
    const signature = signatureId(role.key, i) === move.id ? role : undefined;
    const profession =
      professionId(identity, i) === move.id ? professions[identity] : undefined;
    const trade = signature ?? profession;
    const changeRaftCold = (amount: number) => {
      s.crew.forEach((_, index) => {
        if (index !== s.swimmer) cold(index, amount);
      });
    };
    if (trade) {
      if (signature && s.signaturesUsed) s.signaturesUsed.push(i);
      if (profession && s.professionUsed)
        s.professionUsed[i] = (s.professionUsed[i] ?? 0) + 1;
      s.guard += trade.brace ?? 0;
      s.hull = Math.min(maxHull, s.hull + (trade.hull ?? 0));
      cold(i, trade.cold ?? 0);
      if (trade.raftCold) changeRaftCold(trade.raftCold);
      if (trade.swimmerCold) cold(s.swimmer, trade.swimmerCold);
      if (trade.swimmerFood) crewMember(s, s.swimmer).food += trade.swimmerFood;
      crewMember(s, i).food += trade.food ?? 0;
    } else if (s.deck && move.card) {
      const effect = equipmentEffect(s, move.card, i);
      s.hull = Math.max(0, Math.min(maxHull, s.hull + (effect.hull ?? 0)));
      s.guard += effect.brace ?? 0;
      cold(i, effect.cold ?? 0);
      if (effect.swimmerCold) cold(s.swimmer, effect.swimmerCold);
      if (effect.swimmerFood)
        crewMember(s, s.swimmer).food += effect.swimmerFood;
      if (effect.raftCold) changeRaftCold(effect.raftCold);
      if (effect.targetCold) cold(Number(target), effect.targetCold);
      crewMember(s, i).food += effect.food ?? 0;
      if (move.retain) crewMember(s, i).food--;
      else replaceCard(s.deck, i, move.card);
      const pair = matchedPair(state, move.card, i);
      if (pair) {
        s.guard += pair.brace ?? 0;
        s.hull = Math.min(maxHull, s.hull + (pair.hull ?? 0));
        s.log.push(pair.name + " · " + pair.detail);
      }
      if (canMarkChannel(s, move.card, i)) {
        s.channelMarked = true;
        s.log.push(
          crewMember(s, i).name + " marked the safe channel to the cutter.",
        );
      }
    } else
      switch (action) {
        case "feed":
          crewMember(s, i).food--;
          cold(Number(target), -2);
          break;
        case "signal":
          cold(i, 1);
          break;
        case "sound":
          s.guard++;
          cold(i, 1);
          break;
        case "float":
          cold(i, -1);
          s.hull = Math.max(0, s.hull - 1);
          break;
        case "lash":
          s.hull = Math.min(maxHull, s.hull + 1);
          cold(i, s.deck ? 2 : 1);
          break;
        case "haul":
          cold(s.swimmer, -1);
          cold(i, 1);
          break;
      }
    s.acted.push(i);
    const targetName =
      action === "haul" || (action === "line" && i !== s.swimmer)
        ? " for " + crewMember(s, s.swimmer).name
        : action === "lash" || action === "sound"
          ? " for the raft"
          : action === "float"
            ? " for themself"
            : "";
    s.log.push(
      crewMember(s, i).name + " played " + move.name + targetName + ".",
    );
    s.plays.push({
      actor: i,
      id: move.id,
      name: move.name,
      ...(move.card ? { card: move.card } : {}),
      ...(move.retain ? { retained: true } : {}),
      ...(move.pair ? { pair: move.pair } : {}),
      ...(signature?.sheltersSwimmer ? { swimmerSheltered: true } : {}),
      changes: resourceChanges(state, s),
      markedChannel: s.channelMarked === true && state.channelMarked === false,
      ...(canLureCreature(state, move.card, i) ? { luredCreature: true } : {}),
    });
    if (s.acted.length === s.crew.length) s.phase = "event";
  } else if (s.phase === "event" && s.swimmer !== null) {
    const projected = projectTide(state, s.swimmer, move);
    const { result, lost, outcome } = projected;
    const { ration } = result;
    s.hull = projected.hull;
    s.crew = projected.crew;
    s.tideResult = result;
    s.watchReceipt = settledReceipt(state, projected);
    s.watchHistory = [
      ...(watchHistory ?? []),
      {
        result,
        receipt: s.watchReceipt,
        plays: s.plays,
        survivingCourses: previewRoutes(state)
          .filter(({ forecast }) => forecast.outcome !== "lost")
          .map(({ name }) => name),
      },
    ];
    if (result.channelMarked) {
      s.channelMarked = true;
      s.log.push(
        "The station’s lantern marked the safe channel to the cutter.",
      );
    }
    if (result.finalePrepared) {
      s.finalePrepared = true;
      s.log.push(finaleIn(s)?.ready ?? "Final approach prepared.");
    }
    if (result.route.kind === "finale")
      s.log.push(finaleIn(s)?.detail ?? "Prepared crossing.");
    s.log.push(
      move.name +
        ". " +
        crewMember(s, s.swimmer).name +
        (survivalRules(s) && ration === 0
          ? " recovered no supplies."
          : " recovered " + ration + (ration === 1 ? " ration." : " rations.")),
    );
    if (result.raftCold !== undefined)
      s.log.push(
        result.raftCold < 0
          ? result.leeShelter
            ? "The lee of the shoal sheltered the raft crew."
            : "Spare brace sheltered the raft crew."
          : result.raftCold > 0
            ? "The exposed raft crew took 1 cold each."
            : s.crew.length === 4
              ? "Insufficient spare brace. The raft crew could not recover warmth."
              : "No spare brace. The raft crew could not recover warmth.",
      );
    if (result.rigUsed)
      s.log.push(
        rigs[result.rigUsed].name +
          " helped: " +
          rigs[result.rigUsed].short +
          ".",
      );
    if (result.pursuitHull) s.log.push("The Iron Maw tears away 1 hull.");
    if (result.pursuitRation)
      s.log.push("The Lantern Mimic steals 1 held ration.");
    if (underRaft(s) && (s.rulesVersion ?? 1) >= 10) {
      s.creatureFollowing = result.route.kind !== "pry";
      s.log.push(
        s.creatureFollowing
          ? creatureIn(s)
            ? `${creatureIn(s)?.name} follows the raft.`
            : "Its wake follows the raft."
          : "The grip breaks. Its wake falls behind.",
      );
    }
    const pursuit = seaPursuit(state);
    if (
      pursuit === "drawn-off" ||
      (pursuit && result.route.kind === "cut-gear")
    ) {
      s.creatureFollowing = false;
      delete s.creatureClosing;
      s.log.push(
        pursuit === "drawn-off"
          ? creatureIn(state)
            ? `${creatureIn(state)?.name} turns aside and falls behind.`
            : "The creature turns toward the bell and falls behind."
          : "The creature takes the lost gear and falls behind.",
      );
    } else if (pursuit) {
      if (s.guard >= (creatureIn(state)?.brace ?? 1)) {
        delete s.creatureClosing;
        s.log.push("The timbers hold. The creature falls back into the swell.");
      } else {
        s.creatureClosing = true;
        if (pursuit === "following")
          s.log.push("The creature draws closer to the swimmer.");
        else
          s.log.push(
            creatureIn(state)
              ? `${creatureIn(state)?.name} hangs close to the raft.`
              : "The creature forced the swimmer to stay submerged longer.",
          );
      }
    }
    s.phase = outcome;
    if (outcome === "lost") {
      const reasons: string[] = [];
      if (s.hull === 0) reasons.push("The last timber came loose.");
      if (lost.length)
        reasons.push(
          lost.map((p) => p.name).join(" and ") + " succumbed to cold.",
        );
      s.log.push(reasons.join(" "));
    } else if (outcome === "won") {
      s.log.push(
        s.crew.length === 4
          ? "All four reached the rescue vessel."
          : "All three reached the rescue vessel.",
      );
    } else if (outcome === "recover") {
      s.guard = 0;
    } else {
      s.tide++;
      s.swimmer = null;
    }
  } else if (s.phase === "recover" && s.swimmer !== null && s.deck) {
    const sailor = crewMember(s, s.swimmer).name;
    const route = s.tideResult?.route;
    if (route?.kind === "cut-gear" && move.card) {
      cutCard(s.deck, s.swimmer, move.card);
      route.severed = true;
      s.log.push(`${sailor} cut one card loose.`);
    } else if (route?.kind === "haul-locker" && s.lockerCard) {
      route.stowed = Boolean(move.card);
      if (action === "rig" && isRig(who)) {
        s.rig = who;
        route.rigFitted = who;
        crewMember(s, s.swimmer).food--;
        if (s.watchReceipt?.tide === s.tide) {
          s.watchReceipt.recoverySpent = 1;
          s.watchReceipt.after = watchCondition({ ...s, guard: 0 });
        }
        s.log.push(
          sailor +
            " fitted " +
            rigs[who].name +
            " from the locker. Spent 1 ration.",
        );
      } else if (move.card) {
        replaceCard(s.deck, s.swimmer, move.card, s.lockerCard);
        s.log.push(`${sailor} stowed ${route.find}.`);
      } else {
        s.log.push(`${sailor} left ${route.find} in the locker.`);
      }
    }
    const recovered = watchHistory?.at(-1);
    if (watchHistory && recovered && s.tideResult && s.watchReceipt)
      s.watchHistory = [
        ...watchHistory.slice(0, -1),
        { ...recovered, result: s.tideResult, receipt: s.watchReceipt },
      ];
    s.tide++;
    s.phase = "board";
    s.swimmer = null;
  }
  return s;
}
