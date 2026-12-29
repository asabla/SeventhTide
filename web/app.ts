import {
  retryJoinDetail,
  retryModeName,
  type RetryMode,
} from "../shared/voyage-retry.ts";
import {
  charterObjective,
  charterRouteReading,
  charterSettlement,
} from "./charter-reading.ts";
import {
  crossingPaymentPreview,
  crossingReadings,
} from "./crossing-reading.ts";
import { approachCourseReading, finaleReading } from "./finale-reading.ts";
import {
  manualRulesVersion,
  manualVersion,
  playingGuide,
} from "./playing-guide.ts";
import {
  journalSections,
  reportVoyage,
  soloJournalId,
  readJournal,
  mergeJournal,
  saveJournal,
} from "./game/journal.ts";
import { weatherOutlook } from "./watch-receipt.ts";
import {
  draftCourse,
  retainCourse,
  courseAction,
  noSurvivingCourse,
  confirmFatalCourse,
  type CourseDraft,
  type CourseView,
} from "./game/course-decision.ts";
import {
  swimmerSuitability,
  sameIntent,
  botPlanLabel,
} from "./game/crew-planning.ts";
import { routeDanger } from "./game/model.ts";
import { courseReadings } from "./course-reading.ts";
import {
  commonWatchForecast,
  shelterTargetReading,
  watchReadings,
  watchStatus,
  watchDangerReading,
} from "./watch-reading.ts";
import {
  hostRoom,
  peerMode,
  hostSeat,
  inviteSeat,
  prepareRematch,
  readRoom,
  readTurn,
  roomUrl,
  TurnConflict,
  savedHostRoom,
  storeHostRoom,
  type RoomAction,
} from "./room.ts";
import type { RoomSnapshot } from "../shared/authority.ts";
import type { CrewSignal } from "../shared/crew-signals.ts";
import { crewSignalStation } from "./crew-signals.ts";
import { parseSavedRun, repeatSavedRun, type SavedRun } from "./saved-run.ts";
import {
  crewPortrait,
  deckTool,
  equipmentArt,
  salvageArt,
} from "./equipment-art.ts";
import { element, select } from "./dom.ts";
import {
  changeSailor,
  closeRoster,
  crewSeat,
  openRoster,
} from "./crew-roster.ts";
import { renderTable, type CardOrigin, type TableState } from "./table.ts";
import { playCue, soundToggle, setPursuitAmbiance } from "./sound.ts";
import { cardDrag, cardFace, equipmentCard } from "./cards.ts";
import strapArt from "./assets/undertow-strap.webp";
import {
  start,
  challengeInfo,
  courses,
  courseInfo,
  rulesVersion,
  bellBuoy,
  secondWake,
  reefPursuit,
  seaPursuit,
  creatureIn,
  underRaft,
  undertowTitle,
  lockerFind,
  handPreview,
  salvagePreview,
  play,
  previewRoutes,
  watchForecast,
  encounterRequirements,
  actionAvailability,
  type CrewActionLock,
  previewWatchActions,
  previewActions,
  currentEvent,
  characterIdAt,
  characters,
  defaultRoster,
  rosterRulesVersion,
  type CharacterId,
  type CrewRoster,
  maxHull,
  coldLimit,
  baseExposure,
  survivalRules,
  lastWatch,
  swimmerRation,
  signatureCharacter,
  professionCharacter,
  professionCharges,
  professions,
  type Voyage,
  type Move,
  type TideRoute,
} from "@seventh-tide/rules";
import {
  channelScouts,
  botRolePlans,
  finishBotTurns,
  playWithBots,
  seatMoves,
} from "@seventh-tide/rules/crew";
const saveKey = "seventh-tide-v1";
function newRun(roster: CrewRoster = defaultRoster): SavedRun {
  return {
    rulesVersion,
    roster,
    seed: new DataView(
      crypto.getRandomValues(new Uint8Array(4)).buffer,
    ).getUint32(0),
    history: [],
  };
}
let run: SavedRun, state: Voyage;
try {
  const saved = localStorage.getItem(saveKey);
  run = saved ? parseSavedRun(saved) : newRun();
  state = run.history.reduce(
    play,
    start(run.seed, run.rulesVersion ?? 1, run.roster),
  );
} catch {
  run = newRun();
  state = start(run.seed, rulesVersion, run.roster);
}
let paintSea: (() => void) | undefined;
function wakeIn(voyage: Voyage | RoomSnapshot) {
  return "events" in voyage ? secondWake(voyage) : voyage.wake;
}

function buoyIn(voyage: Voyage | RoomSnapshot) {
  return "events" in voyage ? bellBuoy(voyage) : voyage.buoy;
}

function pursuitIn(voyage: Voyage | RoomSnapshot) {
  return "events" in voyage ? reefPursuit(voyage) : voyage.reefPursuit;
}

function seaPursuitIn(voyage: Voyage | RoomSnapshot) {
  return "events" in voyage ? seaPursuit(voyage) : voyage.seaPursuit;
}

function landingAt(s: Voyage | RoomSnapshot) {
  if (s.channelMarked === undefined || s.tide < 6) return undefined;
  return s.tide < lastWatch(s) ? "approach" : "reef";
}

function lostEncounter({
  phase,
  tideResult,
  rulesVersion: savedVersion,
}: TableState & {
  rulesVersion?: number;
}) {
  if (phase !== "lost" || !tideResult) return undefined;
  const version = savedVersion ?? 1;
  switch (tideResult.event) {
    case "The second wake":
      return version >= 6 ? "wake" : undefined;
    case "The bell buoy":
      return version >= 7 ? "buoy" : undefined;
    case "Something under the raft":
      return version >= 8 ? "grip" : undefined;
    case "The drifting locker":
      return version >= 9 ? "locker" : undefined;
    case undertowTitle:
      return "undertow";
    default:
      return undefined;
  }
}
const roomId = new URLSearchParams(location.search).get("room");
const room = roomId ? readRoom(roomId) : null;
let turn: RoomSnapshot | undefined;
let sending = false;
let signaling = false;
let recommending = false;
let refreshing = false;
let connectionFailed = false;
let showLobby = !room && !run.begun && run.history.length === 0;
let renderedHand: string | undefined;
const tray = select("personal-tray");
const trayButton = select("place-card");
if (!(trayButton instanceof HTMLButtonElement))
  throw new Error("Missing card control");
const placeCard = trayButton;
const trayNote = select("tray-note");
const trayHint = trayNote.textContent.trim();
const choiceArea = select("choices");
const table = select("raft-table");
const played = select("tide-plays");
const feedback = select("turn-feedback");
const deckSide = select("deck-side");
const assist = select("crew-assist");
let deferredCover = "";
const modePanel = select("mode-panel");
const crewLobby = select("crew-lobby");
const launchButton = select("launch-voyage");
const inviteFields: HTMLInputElement[] = [];
const shipLog = select("ship-log");
const compactLog = select("compact-log");
const startSolo = select("start-solo");
const openEntries = select("open-entries");
const openRules = select("open-rules");
const openInvites = select("open-invites");
const resume = select("resume-room");
const rematch = select("rematch-voyage");
const drag = cardDrag(tray);
const renderSignals = crewSignalStation(sendSignal);
compactLog.addEventListener("click", () =>
  setLogOpen(!shipLog.hasAttribute("data-open")),
);
shipLog.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && shipLog.hasAttribute("data-open")) {
    setLogOpen(false);
    compactLog.focus({ preventScroll: true });
  }
});
let routeDraft: CourseDraft | undefined;
let fatalReview: { id: string; inevitable: boolean } | undefined;
let selectedMove:
  | { button: HTMLButtonElement; moves: Move[]; targets: HTMLElement }
  | undefined;
let selectedTool:
  { button: HTMLButtonElement; commit: HTMLElement; moves: Move[] } | undefined;

function setLogOpen(open: boolean) {
  shipLog.toggleAttribute("data-open", open);
  compactLog.setAttribute("aria-expanded", String(open));
}

function clearSelection() {
  drag.cancel();
  clearTool();
  selectedMove?.button.setAttribute("aria-pressed", "false");
  selectedMove?.targets.replaceChildren();
  selectedMove = undefined;
  placeCard.disabled = true;
  tray.classList.remove("ready");
  trayNote.textContent = trayHint;
  renderWatchReadings();
}

function clearTool() {
  if (!selectedTool) return;
  selectedTool.button.setAttribute("aria-pressed", "false");
  selectedTool.commit.hidden = true;
  selectedTool.commit.replaceChildren();
  selectedTool = undefined;
  renderWatchReadings();
}

function playSelection() {
  if (!selectedMove || sending) return;
  const { button, moves: variants, targets } = selectedMove;
  const first = variants[0];
  if (!first) return;
  if (variants.length === 1) {
    act(first.id, button);
    return;
  }
  const retaining = variants.some((move) => move.retain);
  const projections = turn?.actionPreviews ?? previewActions(state, variants);
  const forecasts = turn?.watchActions ?? previewWatchActions(state, variants);
  const options = element("div", "", "ration-crew");
  for (const move of variants) {
    if (retaining) {
      const seat = turn?.seat ?? 0;
      const held = (turn ?? state).crew[seat]?.food ?? 0;
      const delta =
        projections[move.id]?.find(
          ({ sailor, resource }) => sailor === seat && resource === "ration",
        )?.amount ?? 0;
      const choice = element(
        "button",
        `${move.retain ? "Refit · keep tool" : "Use · draw replacement"} · Rations ${held} → ${held + delta}`,
      );
      choice.type = "button";
      const danger = forecasts[move.id];
      const caution = danger && watchDangerReading(danger, true);
      if (caution)
        choice.append(element("span", caution.title, "route-warning"));
      choice.addEventListener("click", () => act(move.id, button));
      options.append(choice);
      continue;
    }
    const name = move.name
      .split(" · ")
      .at(-1)
      ?.replace(/^Share with /, "");
    const target = element("button", name);
    target.type = "button";
    const seat = (turn ?? state).crew.findIndex(
      (sailor) => sailor.name === name,
    );
    if (seat >= 0) {
      const sailor = (turn ?? state).crew[seat];
      const delta =
        projections[move.id]?.find(
          (change) => change.sailor === seat && change.resource === "cold",
        )?.amount ?? 0;
      if (sailor)
        target.append(
          element(
            "span",
            `Cold ${sailor.cold} → ${sailor.cold + delta}/${coldLimit}`,
          ),
        );
      target.prepend(crewPortrait(characterIdAt((turn ?? state).roster, seat)));
    }
    const danger = forecasts[move.id];
    const caution = danger && watchDangerReading(danger, true);
    if (caution) target.append(element("span", caution.title, "route-warning"));
    target.addEventListener("click", () => act(move.id, button));
    options.append(target);
  }
  placeCard.disabled = true;
  tray.classList.remove("ready");
  targets.replaceChildren(
    element("h3", retaining ? "Keep the tool?" : "Choose a sailor"),
    options,
  );
  options.querySelector("button")?.focus();
}

placeCard.addEventListener("click", playSelection);

function selectMove(
  button: HTMLButtonElement,
  name: string,
  moves: Move[],
  targets: HTMLElement,
) {
  clearTool();
  selectedMove?.button.setAttribute("aria-pressed", "false");
  targets.replaceChildren();
  selectedMove = { button, moves, targets };
  button.setAttribute("aria-pressed", "true");
  trayNote.textContent = `${name} selected.`;
  placeCard.disabled = false;
  tray.classList.add("ready");
  renderWatchReadings();
}

function showRoomError(error: unknown) {
  select("room-status").textContent =
    error instanceof Error ? error.message : "Could not reach the room.";
}

function setTurn(next: RoomSnapshot, origin?: CardOrigin) {
  const rematchAdded = Boolean(
    next.rematchId && next.rematchId !== turn?.rematchId,
  );
  const helmChanged = Boolean(turn && next.helmSeat !== turn.helmSeat);
  const helmOfferChanged = Boolean(turn && next.helmAway !== turn.helmAway);
  if (
    turn &&
    (next.revision < turn.revision ||
      (next.revision === turn.revision &&
        (next.offerRevision < turn.offerRevision ||
          (next.offerRevision === turn.offerRevision &&
            next.crewRevision <= turn.crewRevision &&
            !rematchAdded &&
            !helmOfferChanged))))
  )
    return;
  const previous = turn;
  const joined = !previous;
  turn = next;
  if (joined || previous.roster?.join() !== next.roster?.join())
    renderInvites(next);
  if (next.crewLaunched && !previous?.crewLaunched) closeRoster();
  const finished = next.phase === "won" || next.phase === "lost";
  const canPrepare =
    next.seat === hostSeat(next) || next.seat === next.helmSeat;
  rematch.hidden =
    !finished || next.players < 2 || (!canPrepare && !next.rematchId);
  rematch.textContent = next.rematchId
    ? next.rematchMode
      ? `Join ${retryModeName(next.rematchMode).toLowerCase()}`
      : "Join the next voyage"
    : "Sail again";
  if (room && next.seat === hostSeat(next) && (joined || finished))
    storeHostRoom(room, finished);
  if (
    previous?.crewLaunched &&
    next.crewLaunched &&
    !helmChanged &&
    !helmOfferChanged &&
    !rematchAdded &&
    next.revision === previous.revision &&
    next.offerRevision === previous.offerRevision
  ) {
    renderSignals(next, next.seat, next.players, true, next.signals);
    renderRouteRecommendations();
    return;
  }
  render(previous, origin);
  if (previous && !previous.crewLaunched && next.crewLaunched)
    select("heading").focus();
  paintSea?.();
}

async function refreshRoom() {
  if (
    !room ||
    refreshing ||
    document.hidden ||
    turn?.rematchId ||
    (turn?.players === 1 && (turn.phase === "won" || turn.phase === "lost"))
  )
    return;
  refreshing = true;
  try {
    const atHelm =
      turn?.crewLaunched &&
      turn.players > 1 &&
      turn.seat === turn.helmSeat &&
      turn.phase !== "won" &&
      turn.phase !== "lost";
    const next = await readTurn(
      room,
      turn ? (atHelm ? "presence" : undefined) : "seat",
    );
    if (
      !turn ||
      next.revision > turn.revision ||
      next.crewRevision > turn.crewRevision ||
      next.rematchId !== turn.rematchId ||
      connectionFailed
    )
      select("room-status").textContent = "";
    connectionFailed = false;
    setTurn(next);
  } catch (error) {
    connectionFailed = true;
    showRoomError(error);
  } finally {
    refreshing = false;
  }
}

async function sailAgain(mode?: RetryMode) {
  if (!room) return;
  if (!turn?.rematchId && !mode) return;
  if (mode && turn?.rematchId && turn.rematchMode !== mode) {
    showRoomError(
      new Error("The crew prepared a different deal. Join it from the report."),
    );
    return;
  }
  rematch.setAttribute("disabled", "");
  try {
    const id = turn?.rematchId ?? (await prepareRematch(room, mode));
    location.assign(roomUrl({ id, token: room.token }));
  } catch (error) {
    showRoomError(error);
    rematch.removeAttribute("disabled");
    rematch.focus({ preventScroll: true });
  }
}

async function takeHelm() {
  if (!room || sending) return;
  sending = true;
  try {
    const next = await readTurn(room, "helm");
    setTurn(next);
    select("heading").focus({ preventScroll: true });
  } catch (error) {
    if (error instanceof TurnConflict) await refreshRoom();
    showRoomError(error);
  } finally {
    sending = false;
  }
}

async function sendSignal(
  signal: CrewSignal,
  position: import("../shared/crew-signals.ts").IntentPosition,
  target: number | null,
) {
  if (
    !room ||
    !turn ||
    (turn.phase !== "cards" && turn.phase !== "board") ||
    signaling
  )
    return false;
  const status = select("signal-status");
  signaling = true;
  status.textContent = "";
  try {
    const selected = sameIntent(turn.intentions[turn.seat], {
      signal,
      position,
      target,
    })
      ? null
      : signal;
    setTurn(
      await readTurn(room, {
        tide: turn.tide,
        phase: turn.phase,
        signal: selected,
        position,
        target,
      }),
    );
    return true;
  } catch (error) {
    if (error instanceof TurnConflict) await refreshRoom();
    status.textContent =
      error instanceof Error ? error.message : "Could not send the signal.";
    return false;
  } finally {
    signaling = false;
  }
}

async function recommendRoute(id: string) {
  if (
    !room ||
    turn?.phase !== "event" ||
    turn.seat === turn.courseSeat ||
    recommending
  )
    return;
  const { revision, seat, routeRecommendations } = turn;
  recommending = true;
  select("room-status").textContent = "";
  try {
    setTurn(
      await readTurn(room, {
        expectedRevision: revision,
        routeId: routeRecommendations[seat] === id ? null : id,
      }),
    );
  } catch (error) {
    if (error instanceof TurnConflict) await refreshRoom();
    if (turn?.phase === "event" && turn.revision === revision)
      showRoomError(error);
  } finally {
    recommending = false;
    renderCourseOrder();
  }
}

async function sendMove(action: RoomAction, origin?: CardOrigin) {
  if (!room || !turn || sending) return;
  const volunteering = "offer" in action;
  sending = true;
  choiceArea.inert = !volunteering;
  assist.inert = true;
  deckSide.inert = true;
  try {
    const next = await readTurn(room, {
      expectedRevision: turn.revision,
      ...(turn.phase === "board" && "moveId" in action
        ? { expectedOfferRevision: turn.offerRevision }
        : {}),
      ...action,
    });
    setTurn(next, origin);
    select("room-status").textContent = "";
    if (!volunteering) select("heading").focus();
  } catch (error) {
    if (error instanceof TurnConflict) await refreshRoom();
    showRoomError(error);
  } finally {
    choiceArea.inert = false;
    assist.inert = false;
    deckSide.inert = false;
    sending = false;
    renderCourseOrder();
  }
}
function act(id: string, source?: HTMLElement) {
  const rect = source?.getBoundingClientRect();
  const origin = rect && {
    id,
    x: rect.left + rect.width / 2 + scrollX,
    y: rect.top + rect.height / 2 + scrollY,
  };
  if (room) {
    void sendMove({ moveId: id }, origin);
    return;
  }
  const previous = id === "again" ? undefined : state;
  if (id === "again") {
    run = newRun(run.roster);
    state = start(run.seed, rulesVersion, run.roster);
    showLobby = true;
    renderSetupCrew();
    resume.hidden = !savedHostRoom();
  } else {
    const next = playWithBots(state, id, 1);
    state = next.state;
    run.history.push(...next.history);
  }
  saveRun();
  render(previous, origin);
  if (state.phase === "recover" || previous?.phase === "recover")
    select("heading").focus();
  paintSea?.();
  select("heading").focus();
}

function saveRun() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(run));
  } catch {
    /* Play continues in memory. */
  }
}

function usesCrewDeck() {
  return turn ? turn.rulesVersion >= 2 : Boolean(state.deck);
}
function salvageChoices(options: Move[]) {
  const spread = element("div", "", "salvage-spread");
  for (const move of options) {
    const choice = element("div", "", "salvage-choice");
    const art = salvageArt(move.id);
    art.classList.add("salvage-art");
    const face = cardFace("button", move.name, art);
    face.classList.add("salvage-card");
    face.type = "button";
    face.append(element("span", move.detail, "salvage-detail"));
    face.addEventListener("click", () => act(move.id));
    choice.append(face);
    if (usesCrewDeck()) {
      const preview = element("details");
      const card = salvagePreview(move.id);
      preview.append(
        element("summary", card.name + " effects"),
        element("p", "On the raft · " + card.raft.text, "salvage-effects"),
        element("p", "In the water · " + card.water.text, "salvage-effects"),
      );
      choice.append(preview);
    }
    spread.append(choice);
  }
  return spread;
}

function renderHand(s: TableState, actor: number, actorOptions: Move[]) {
  const section = element("div", "", "voyage-hand");
  const sailor = s.crew[actor];
  if (!sailor || !actorOptions.length) return section;
  const water = actor === s.swimmer;
  const targets = element("div", "", "equipment-targets");
  function connectCard(
    button: HTMLButtonElement,
    name: string,
    variants: Move[],
  ) {
    drag.connect(
      button,
      () => selectMove(button, name, variants, targets),
      playSelection,
      (event) => {
        if (event.detail === 0) placeCard.focus();
      },
    );
  }
  if (usesCrewDeck()) {
    const held = turn ? turn.hands[actor] : handPreview(state.deck, actor);
    const access = turn?.availability ?? actionAvailability(state, actor);
    const deck = element("div", "", "equipment-cards");
    deck.setAttribute("role", "group");
    deck.setAttribute("aria-label", "Your cards");
    for (const card of held ?? []) {
      const variants = actorOptions.filter(
        (move) => move.card && move.card === card.id,
      );
      const button = equipmentCard(
        card.name,
        variants[0]?.detail ?? (water ? card.water : card.raft),
        equipmentArt(card.id, water),
      );
      const availability = access.equipment.find(
        ({ card: id }) => id === card.id,
      );
      if (variants.length) {
        connectCard(button, card.name, variants);
        if (availability?.refit)
          button.append(
            element(
              "span",
              availability.refit.reason
                ? `Refit: ${availability.refit.reason}`
                : `Refit: ${availability.refit.required} held ration(s)`,
              "cost",
            ),
          );
      } else {
        button.disabled = true;
        button.append(
          element("span", availability?.reason ?? "Unavailable", "card-lock"),
        );
        if (availability?.refit?.reason)
          button.append(
            element("span", `Refit: ${availability.refit.reason}`, "card-lock"),
          );
      }
      deck.append(button);
    }
    const actions = crewActions(
      actorOptions.filter((move) => !move.card),
      s.crew,
      access.locked,
    );
    if (actions) deckSide.prepend(actions);
    section.append(targets, deck);
  } else {
    const cards = element("div", "", "action-hand");
    cards.setAttribute("role", "group");
    cards.setAttribute("aria-label", "Your crew action cards");
    const shares = actorOptions.filter(({ id }) => id.startsWith("feed-"));
    for (const move of actorOptions) {
      const share = move.id.startsWith("feed-");
      if (share && move !== shares[0]) continue;
      const name = share && shares.length > 1 ? "Share a ration" : move.name;
      const face = cardFace("button", name, deckTool(move.id));
      face.type = "button";
      face.setAttribute("aria-pressed", "false");
      face.append(
        element(
          "span",
          share ? "Spend 1 ration. One sailor sheds 2 cold." : move.detail,
          "effect",
        ),
      );
      connectCard(face, name, share ? shares : [move]);
      cards.append(face);
    }
    section.append(targets, cards);
  }
  return section;
}

function crewActions(
  options: Move[],
  crew: Voyage["crew"],
  locked: CrewActionLock[],
) {
  if (!options.length && !locked.length) return undefined;
  const rail = element("section", "", "crew-actions");
  rail.setAttribute("aria-label", "Crew actions");
  const tools = element("div", "", "crew-tools");
  const commit = element("div", "", "crew-commit");
  commit.hidden = true;
  const rations = options.filter(({ id }) => id.startsWith("feed-"));
  for (const move of options)
    if (!move.id.startsWith("feed-"))
      tools.append(actionChoice(move.name, move.detail, [move], commit, crew));
  if (rations.length)
    tools.append(
      actionChoice(
        "Share a ration",
        "Remove 2 cold. Spend 1 ration.",
        rations,
        commit,
        crew,
      ),
    );
  for (const action of locked) {
    const tool = element("div", "", "crew-tool");
    tool.setAttribute("aria-disabled", "true");
    const art = deckTool(action.id === "ration" ? "feed" : action.id);
    if (art) tool.append(art);
    const copy = element("span", "", "crew-tool-copy");
    copy.append(
      element("strong", action.name),
      element("span", action.reason, "card-lock"),
    );
    tool.append(copy);
    tools.append(tool);
  }
  rail.append(
    element("h2", "Crew actions"),
    element("p", "Use your turn. Keep your equipment."),
    tools,
    commit,
  );
  rail.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || selectedTool?.commit !== commit) return;
    const { button } = selectedTool;
    clearTool();
    button.focus({ preventScroll: true });
  });
  return rail;
}

function actionChoice(
  name: string,
  detail: string,
  options: Move[],
  commit: HTMLElement,
  crew: Voyage["crew"],
) {
  const [effect, cost = ""] = detail.split(/(?<=\.)\s+/);
  const signature = signatureCharacter(options[0]?.id ?? "");
  const profession = professionCharacter(options[0]?.id ?? "");
  const button = element("button", "", "crew-tool");
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  const art = deckTool(options[0]?.id ?? "");
  if (art) button.append(art);
  const copy = element("span", "", "crew-tool-copy");
  copy.append(element("strong", name), element("span", effect));
  if (cost)
    copy.append(
      element(
        "small",
        cost.replace(/^The trailing line strains the raft for /, "Lose "),
      ),
    );
  if (signature)
    copy.append(element("small", "Once per voyage", "signature-limit"));
  if (profession) {
    const actor = options[0]?.actor ?? 0;
    const left =
      professionCharges - ((turn ?? state).professionUsed?.[actor] ?? 0);
    copy.append(
      element("small", `${left}/2 profession uses left`, "signature-limit"),
    );
  }
  button.append(copy);
  button.addEventListener("click", (event) => {
    const alreadySelected = selectedTool?.button === button;
    clearSelection();
    if (alreadySelected) return;
    selectedTool = { button, commit, moves: options };
    renderWatchReadings();
    button.setAttribute("aria-pressed", "true");
    const sharing = options[0]?.id.startsWith("feed-");
    const actions = element(
      "div",
      "",
      sharing ? "ration-crew" : "crew-commit-actions",
    );
    const forecasts = turn?.watchActions ?? previewWatchActions(state, options);
    for (const move of options) {
      const target = sharing ? Number(move.id.split("-")[2]) : -1;
      const sailor = crew[target];
      const action = element("button");
      action.type = "button";
      if (sailor) {
        action.setAttribute("aria-label", "Give one ration to " + sailor.name);
        action.append(
          crewPortrait(characterIdAt((turn ?? state).roster, target)),
          element("strong", sailor.name),
        );
      } else action.textContent = name;
      const danger = forecasts[move.id];
      const caution = danger && watchDangerReading(danger, true);
      if (caution)
        action.append(element("span", caution.title, "route-warning"));
      action.addEventListener("click", () => act(move.id, action));
      actions.append(action);
    }
    commit.append(
      element(
        "p",
        sharing
          ? "Who gets the ration?"
          : signature
            ? "Use your signature this tide?"
            : "Use your turn?",
      ),
      actions,
    );
    commit.hidden = false;
    if (event.detail === 0) actions.querySelector("button")?.focus();
    if (commit.getBoundingClientRect().bottom > innerHeight)
      commit.scrollIntoView({ block: "nearest" });
  });
  return button;
}

type RouteHazard = "hull" | number;

function routeHazards(
  { crew }: TableState,
  { forecast }: TideRoute,
): RouteHazard[] {
  return [
    ...(forecast.hull === 0 ? ["hull" as const] : []),
    ...crew.flatMap((_, seat) =>
      (forecast.cold[seat] ?? 0) >= coldLimit ? [seat] : [],
    ),
  ];
}

function routeWarning(
  { crew }: TableState,
  hazards: RouteHazard[],
  shared = false,
) {
  const names = hazards.flatMap((seat) =>
    seat !== "hull" && crew[seat] ? [crew[seat].name] : [],
  );
  const ending = shared ? " on every route." : ".";
  return [
    ...(hazards.includes("hull") ? ["The raft breaks" + ending] : []),
    ...(names.length
      ? [
          new Intl.ListFormat("en").format(names) +
            (names.length === 1 ? " succumbs" : " succumb") +
            " to cold" +
            ending,
        ]
      : []),
  ].join(" ");
}

interface RouteView {
  position: Voyage | RoomSnapshot;
  commonHazards: RouteHazard[];
  compareRations: boolean;
}

function routeOption(
  route: TideRoute,
  canChoose: boolean,
  view: RouteView,
  art?: HTMLElement,
) {
  const { id, name, forecast } = route;
  const { position, commonHazards, compareRations } = view;
  const guest = Boolean(turn && turn.seat !== turn.courseSeat);
  const option = element(
    canChoose || guest ? "button" : "div",
    "",
    "encounter-response",
  );
  const cost = element("span", "", "route-cost");
  const swimmer = position.swimmer ?? -1;
  const sailor = position.crew[swimmer];
  cost.append(
    element(
      "span",
      forecast.hull === position.hull
        ? forecast.hull > 0
          ? `Hull holds at ${forecast.hull}.`
          : "Hull at 0."
        : `Hull ${position.hull} → ${forecast.hull}.`,
    ),
  );
  if (sailor)
    cost.append(
      element(
        "span",
        `${sailor.name} ${sailor.cold} → ${forecast.cold[swimmer]}/${coldLimit} cold.`,
      ),
    );
  if (sailor && compareRations)
    cost.append(
      element(
        "span",
        `+${forecast.ration} ${forecast.ration === 1 ? "ration" : "rations"} for ${sailor.name}.`,
      ),
    );
  if (forecast.pursuitRation)
    cost.append(element("span", "Lantern Mimic steals 1 held ration."));
  if (forecast.pursuitHull)
    cost.append(element("span", "Iron Maw tears away 1 hull."));
  if (forecast.raftCold !== undefined)
    cost.append(
      element(
        "span",
        forecast.raftCold < 0
          ? forecast.leeShelter
            ? "The lee shelters the raft crew. each sheds 1 cold."
            : "Raft sheltered: each raft sailor sheds 1 cold."
          : forecast.raftCold > 0
            ? "Exposed raft: each raft sailor takes 1 cold."
            : "Too little spare brace for raft recovery.",
      ),
    );
  if (id === "keep-gear" && sailor)
    cost.append(element("span", `${sailor.name} keeps their equipment.`));
  if (id === "cut-gear" && forecast.outcome === "recover")
    cost.append(
      element("span", `${sailor?.name} carries one card for the voyage.`),
    );
  if (
    id === "cut-gear" &&
    (seaPursuitIn(position) === "following" ||
      seaPursuitIn(position) === "closing")
  )
    cost.append(element("span", "The creature takes the lost gear."));
  if (id === "haul-locker" && forecast.outcome === "recover")
    cost.append(element("span", `${sailor?.name} may swap one card.`));
  const approach = approachCourseReading(position, route);
  if (approach) cost.append(element("strong", approach));
  const breakdown = element("span", "", "course-breakdown");
  for (const reading of courseReadings(route.breakdown, false, false))
    breakdown.append(element("span", reading.text));
  cost.append(breakdown);
  const hazards = routeHazards(position, route).filter(
    (reason) => !commonHazards.includes(reason),
  );
  if (hazards.length)
    cost.append(
      element("strong", routeWarning(position, hazards), "route-warning"),
    );
  const charter = charterRouteReading(
    turn?.challengeId ?? (!turn ? run.challengeId : undefined),
    position,
    route,
  );
  if (charter)
    cost.append(
      element(
        "strong",
        `${forecast.outcome === "won" ? "Rescue" : "Loss"} · ${charter.status}. ${charter.detail}`,
        "route-charter",
      ),
    );
  if (art) option.append(art);
  option.append(element("strong", name), cost);
  if (option instanceof HTMLButtonElement) {
    option.type = "button";
    cost.id = "route-cost-" + id;
    const describedBy = [
      cost.id,
      ...(commonHazards.length ? ["route-omen"] : []),
    ];
    option.setAttribute("aria-describedby", describedBy.join(" "));
    option.setAttribute("aria-label", "Select " + name);
    option.dataset.course = id;
    option.setAttribute("aria-pressed", "false");
    option.addEventListener("click", () => {
      routeDraft = draftCourse(currentCourseView(), id);
      renderCourseOrder();
      document.getElementById("course-order")?.querySelector("button")?.focus();
    });
  }
  if (turn && turn.players > 1) {
    const pennants = element("span", "", "route-pennants");
    pennants.dataset.route = id;
    pennants.setAttribute("aria-hidden", "true");
    option.append(pennants);
  }
  return option;
}

function currentCourseView(): CourseView & {
  crew: { seat: number; name: string }[];
} {
  const s = turn ?? state;
  const me = turn?.seat ?? 0;
  return {
    mode: s.phase,
    tide: s.tide,
    me,
    courseSeat: turn?.courseSeat ?? 0,
    helm: turn?.helmSeat ?? 0,
    moves: turn?.choices ?? seatMoves(state, me, 1),
    routes: turn?.event?.routes ?? previewRoutes(state),
    recommendations: turn?.routeRecommendations ?? [null, null, null],
    busy: sending || recommending,
    crew: s.crew.map(({ name }, seat) => ({ name, seat })),
  };
}

function renderCourseOrder() {
  const current = currentCourseView();
  routeDraft = retainCourse(current, routeDraft);
  const action = courseAction(current, routeDraft);
  const dialog = select("fatal-course");
  if (!(dialog instanceof HTMLDialogElement)) return;
  if (
    dialog.open &&
    (!fatalReview ||
      !confirmFatalCourse(
        current,
        routeDraft,
        fatalReview.id,
        fatalReview.inevitable,
      ))
  ) {
    dialog.close();
    fatalReview = undefined;
  }
  for (const option of choiceArea.querySelectorAll<HTMLButtonElement>(
    "[data-course]",
  ))
    option.setAttribute(
      "aria-pressed",
      String(option.dataset.course === routeDraft?.id),
    );
  const order = document.getElementById("course-order");
  if (!order) return;
  const existing = order.querySelector<HTMLButtonElement>("button");
  const label = action ? `${action.label} · ${action.route.name}` : "";
  if (existing && existing.textContent === label) {
    existing.disabled = !!action?.disabled;
    return;
  }
  if (!action) {
    order.replaceChildren(element("p", "Select a course to review its order."));
    return;
  }
  const button = element("button", label);
  button.type = "button";
  button.disabled = action.disabled;
  button.addEventListener("click", () => {
    const latest = currentCourseView();
    const selected = courseAction(latest, routeDraft);
    if (!selected || selected.disabled) return;
    if (selected.kind === "review") {
      fatalReview = { id: selected.route.id, inevitable: selected.inevitable };
      select("fatal-course-title").textContent = selected.inevitable
        ? "No safe passage"
        : "A fatal course";
      select("fatal-course-message").textContent =
        `${selected.route.name} · ${routeDanger(latest, selected.route)}. ${selected.inevitable ? "No course saves everyone. Choose how the voyage ends." : "The voyage ends if you commit this course."}`;
      select("fatal-course-return").textContent = selected.inevitable
        ? "Return to courses"
        : "Reconsider";
      select("fatal-course-confirm").textContent = selected.inevitable
        ? "Accept the loss"
        : "Commit fatal course";
      dialog.showModal();
      select("fatal-course-return").focus();
    } else if (selected.kind === "commit") act(selected.route.id);
    else void recommendRoute(selected.route.id);
  });
  order.replaceChildren(button);
}

const fatalDialog = select("fatal-course");
if (!(fatalDialog instanceof HTMLDialogElement))
  throw new Error("Missing fatal course dialog");
fatalDialog.addEventListener("close", () => {
  fatalReview = undefined;
  document
    .querySelector<HTMLButtonElement>("#course-order button")
    ?.focus({ preventScroll: true });
});
select("fatal-course-return").addEventListener("click", () =>
  fatalDialog.close(),
);
select("fatal-course-confirm").addEventListener("click", () => {
  if (!fatalReview) return;
  const route = confirmFatalCourse(
    currentCourseView(),
    routeDraft,
    fatalReview.id,
    fatalReview.inevitable,
  );
  if (!route) {
    fatalDialog.close();
    renderCourseOrder();
    return;
  }
  fatalDialog.close();
  act(route.id);
});
choiceArea.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !routeDraft) return;
  const selected = routeDraft.id;
  routeDraft = undefined;
  renderCourseOrder();
  [...choiceArea.querySelectorAll<HTMLButtonElement>("[data-course]")]
    .find((button) => button.dataset.course === selected)
    ?.focus();
});

function renderRouteRecommendations() {
  const snapshot = turn?.phase === "event" ? turn : undefined;
  for (const slot of choiceArea.querySelectorAll<HTMLElement>(
    ".route-pennants",
  )) {
    const route = slot.dataset.route;
    const supporters =
      snapshot?.crew.flatMap(({ name }, seat) =>
        snapshot.routeRecommendations[seat] === route ? [{ name, seat }] : [],
      ) ?? [];
    const seats = supporters.map(({ seat }) => seat).join(" ");
    if (slot.dataset.supporters === seats) continue;
    slot.dataset.supporters = seats;
    slot.replaceChildren(
      ...supporters.map(({ name, seat }) => {
        const pennant = element("span", name, "signal-pennant route-pennant");
        pennant.dataset.seat = String(seat);
        return pennant;
      }),
    );
  }
  const message =
    snapshot?.crew
      .flatMap(({ name }, seat) => {
        const route = snapshot.event?.routes.find(
          ({ id }) => id === snapshot.routeRecommendations[seat],
        );
        return route ? [`${name} recommends ${route.name}.`] : [];
      })
      .join(" ") ?? "";
  const announcement = select("route-announcement");
  if (announcement.textContent !== message) announcement.textContent = message;
  renderCourseOrder();
}

const encounterLabels = {
  wake: "Respond to the second wake",
  buoy: "Respond to the bell buoy",
  reef: "Choose the landing route",
  grip: "Break the grip on the raft",
  locker: "Decide what to do with the locker",
  undertow: "Free the swimmer from the undertow",
  towline: "Pass the towline",
  wreck: "Cross the wreck field",
  passage: "Choose the passage",
};

type Encounter = keyof typeof encounterLabels;

function encounterRouteArt(encounter: Encounter, id: string) {
  const dive = id === "dive";
  if (encounter === "towline")
    return dive ? equipmentArt("line", true) : equipmentArt("block", false);
  if (encounter === "wreck") return equipmentArt("hatch", dive);
  if (encounter === "locker")
    return deckTool(id === "haul-locker" ? "haul" : "float");
  if (encounter === "undertow") {
    if (id !== "cut-gear") return deckTool("haul");
    const icon = element("img");
    icon.src = strapArt;
    icon.alt = "";
    return icon;
  }
  if (id === "channel") return equipmentArt("lantern", false);
  if (id === "pry") return equipmentArt("hook", false);
  if (id === "chain" || id === "decoy" || id === "echo-crossing")
    return equipmentArt("bell", id === "chain");
  return equipmentArt(
    id === "hull" && encounter !== "wake" ? "hatch" : "line",
    dive,
  );
}

function encounterDecision(
  routes: readonly TideRoute[],
  canChoose: boolean,
  encounter: Encounter,
  view: RouteView,
) {
  const scene = element("section", "", "encounter-decision");
  scene.dataset.encounter = encounter;
  scene.setAttribute("aria-label", encounterLabels[encounter]);
  for (const route of routes) {
    const { id } = route;
    const choice = routeOption(
      route,
      canChoose,
      view,
      encounterRouteArt(encounter, id),
    );
    if (id === "channel" || id === "pry")
      choice.setAttribute("data-marked", "");
    scene.append(choice);
  }
  const crossing = crossingReadings(
    view.position,
    turn?.requirements ?? encounterRequirements(state),
  );
  const locked = element("section", "", "locked-courses");
  locked.setAttribute("aria-label", "Unavailable courses");
  for (const requirement of turn?.requirements ??
    encounterRequirements(state)) {
    if (
      !requirement.route ||
      requirement.state !== "locked" ||
      routes.some(({ id }) => id === requirement.id)
    )
      continue;
    const reading = crossing.find(({ id }) => id === requirement.id);
    const plate = element("div", "", "locked-course");
    plate.setAttribute("aria-disabled", "true");
    plate.append(
      element("strong", requirement.name),
      element("span", reading?.detail ?? requirement.detail),
      element("span", reading?.status ?? requirement.timing),
      element("strong", "Unavailable", "route-warning"),
    );
    locked.append(plate);
  }
  if (!locked.childElementCount) return scene;
  const courseTable = element("div");
  courseTable.append(scene, locked);
  return courseTable;
}

type LockerGear = NonNullable<ReturnType<typeof lockerFind>>;

function equipmentChoiceCard(
  gear: LockerGear,
  choice?: Move,
  label = "Swap this card",
) {
  const face = cardFace(
    choice ? "button" : "div",
    gear.name,
    equipmentArt(gear.id, false),
  );
  face.classList.add("locker-card");
  for (const [role, text] of [
    ["On the raft", gear.raft],
    ["In the water", gear.water],
  ] as const) {
    const line = element("span", "", "locker-effect");
    line.append(element("small", role), element("span", text));
    face.append(line);
  }
  if (choice && face instanceof HTMLButtonElement) {
    face.type = "button";
    face.setAttribute("aria-label", choice.name);
    face.setAttribute(
      "aria-description",
      `On the raft. ${gear.raft} In the water. ${gear.water}`,
    );
    face.append(element("small", label, "locker-swap"));
    face.addEventListener("click", () => act(choice.id));
  }
  return face;
}

function lockerPrize(find: LockerGear) {
  const prize = element("figure", "", "locker-prize");
  prize.append(
    element("figcaption", "In the locker"),
    equipmentChoiceCard(find),
  );
  return prize;
}

function equipmentChoices(seat: number, options: Move[], label?: string) {
  const hand = element("div", "", "locker-hand");
  const cards = turn?.hands[seat] ?? handPreview(state.deck, seat);
  for (const option of options) {
    const card = cards.find(({ id }) => id === option.card);
    if (card) hand.append(equipmentChoiceCard(card, option, label));
  }
  return hand;
}

function recoverEquipment(seat: number, find: LockerGear, options: Move[]) {
  const recovery = element("section", "", "locker-stow");
  recovery.setAttribute("aria-label", "Stow recovered equipment");
  recovery.append(lockerPrize(find));
  const hand = equipmentChoices(seat, options);
  if (hand.childElementCount) recovery.append(hand);
  for (const option of options.filter(({ id }) => id.startsWith("rig-"))) {
    const fit = element(
      "button",
      option.name + " — " + option.detail,
      "locker-keep",
    );
    fit.type = "button";
    fit.addEventListener("click", () => act(option.id));
    recovery.append(fit);
  }
  const keepChoice = options.find(({ id }) => id === "keep-hand");
  if (keepChoice) {
    const keep = element("button", keepChoice.name, "locker-keep");
    keep.type = "button";
    keep.addEventListener("click", () => act(keepChoice.id));
    recovery.append(keep);
  }
  return recovery;
}

function renderGrip(grip: ReturnType<typeof underRaft>, show: boolean) {
  const tools = select("grip-tools");
  tools.hidden = !grip || !show;
  if (tools.hidden || !grip) return;
  const toolsToSet = [
    { card: "line", name: "Sounding line", role: "Swimmer", set: grip.line },
    { card: "hook", name: "Boathook", role: "On the raft", set: grip.hook },
  ] as const;
  for (const { card, name, role, set } of toolsToSet) {
    const tool = select(`grip-${card}`);
    if (!tool.firstChild) {
      const art = equipmentArt(card, card === "line");
      if (art) tool.append(art);
      tool.append(element("strong", name), element("small"));
    }
    tool.toggleAttribute("data-set", set);
    const status = tool.querySelector("small");
    const label = set ? role + " · Set" : role;
    if (status && status.textContent !== label) status.textContent = label;
  }
}

function buoyCadence(buoy: NonNullable<ReturnType<typeof bellBuoy>>) {
  const clue = element("ol", "", "buoy-cadence");
  clue.setAttribute("aria-label", "The order of the sounds");
  const knocks = element("li", "Two chain knocks", "chain-knocks");
  const bell = element("li", "Bell rings", "buoy-ring");
  clue.append(...(buoy === "chain" ? [knocks, bell] : [bell, knocks]));
  return clue;
}

function boarding(s: Voyage | RoomSnapshot) {
  const board = element("section", "", "boarding");
  board.setAttribute("aria-label", "Pass the swimmer’s line");
  const crew = element("div", "", "boarding-crew");
  const scouts = turn?.channelScouts ?? channelScouts(state);
  const mySeat = turn?.seat ?? 0;
  const players = turn?.players ?? 1;
  s.crew.forEach((sailor, i) => {
    const id = characterIdAt(s.roster, i);
    const seat = crewSeat(
      "section",
      id,
      i === mySeat ? "You" : i >= players ? "Bot" : "",
    );
    const offered = element("span", "Volunteered", "volunteer-mark");
    offered.hidden = true;
    const { projected, warmth, margin } = swimmerSuitability(s, sailor.cold);
    const cold = element("p", "", "boarding-cold");
    const reading = element(
      "span",
      `${sailor.cold} → ${projected}/${coldLimit}`,
    );
    reading.setAttribute("aria-hidden", "true");
    cold.append(
      element("span", "Cold", "cold-label"),
      reading,
      element(
        "span",
        `${sailor.cold} of ${coldLimit} cold now. Baseline ${projected} before card plays and course.`,
        "signal-announcement",
      ),
    );
    seat.append(cold, offered);
    seat.append(
      element(
        "p",
        warmth
          ? `Need ${warmth} warmth to reach 4/5 baseline`
          : `No warmth needed · ${margin} margin`,
        warmth ? "exposure-warning" : "signature-note",
      ),
    );
    if (scouts.includes(i))
      seat.append(element("p", "Can mark channel", "channel-mark"));
    const roles =
      turn?.botRoles[i] ??
      (!turn && i >= players ? botRolePlans(state, i) : null);
    if (roles)
      seat.append(
        element(
          "p",
          `Water plan: ${botPlanLabel(roles.water, s.crew)}. Raft plan: ${botPlanLabel(roles.raft, s.crew)}.`,
          "signature-note",
        ),
      );
    const signature = characters[id].signature;
    if (s.signaturesUsed) {
      const used = s.signaturesUsed.includes(i);
      const note = element("p", "", "signature-note");
      note.append(
        element("strong", signature.name),
        element(
          "span",
          used
            ? "Used this voyage"
            : signature.position === "water"
              ? "From the water"
              : "From the raft",
        ),
      );
      note.toggleAttribute("data-used", used);
      seat.append(note);
    }

    if (s.professionUsed) {
      const profession = professions[id];
      seat.append(
        element(
          "p",
          `${profession.name} · ${professionCharges - (s.professionUsed[i] ?? 0)}/2 · ${profession.position}. ${profession.detail}`,
          "signature-note",
        ),
      );
    }
    const controls = element("div", "", "crew-seat-controls");
    if (mySeat === (turn?.helmSeat ?? 0)) {
      const assign = element("button", "Send " + sailor.name, "assign-swimmer");
      assign.type = "button";
      assign.setAttribute("aria-label", "Send " + sailor.name + " swimming");
      assign.addEventListener("click", () => act("swim-" + i));
      controls.append(assign);
    }
    if (turn?.offerSeats.includes(i)) {
      const offer = element("button", "", "volunteer-swim");
      offer.type = "button";
      offer.addEventListener(
        "click",
        () =>
          void sendMove({ sailor: i, offer: !turn?.volunteers.includes(i) }),
      );
      controls.append(offer);
    }
    seat.append(controls);
    crew.append(seat);
  });

  board.append(
    element(
      "p",
      survivalRules(s)
        ? `The swimmer takes ${baseExposure(s)} cold. Rations depend on the route. Spare brace shelters the raft.`
        : `The swimmer takes ${baseExposure(s)} cold and recovers ${swimmerRation} ration.`,
      "boarding-scale",
    ),
    crew,
  );
  const cards = turn ? turn.hands[mySeat] : handPreview(state.deck, mySeat);
  if (cards?.length) {
    const equipment = element("section", "", "boarding-equipment");
    equipment.setAttribute("aria-label", "Your hand");
    const faces = element("div", "", "boarding-equipment-faces");
    for (const card of cards) {
      const face = cardFace("div", card.name, equipmentArt(card.id, false));
      const effects = element("dl");
      for (const [location, detail] of [
        ["On the raft", card.raft],
        ["In the water", card.water],
      ] as const) {
        const effect = element("div");
        effect.append(element("dt", location), element("dd", detail));
        effects.append(effect);
      }
      face.append(effects);
      faces.append(face);
    }
    equipment.append(faces);
    board.append(equipment);
  }
  return board;
}

function updateBoarding(board: HTMLElement, choices: Move[]) {
  board.querySelectorAll(".crew-seat").forEach((seat, i) => {
    const offered = turn?.volunteers.includes(i) ?? false;
    const mark = seat.querySelector<HTMLElement>(".volunteer-mark");
    if (mark) mark.hidden = !offered;
    const canAssign = choices.some(({ id }) => id === "swim-" + i);
    const offer = seat.querySelector<HTMLButtonElement>(".volunteer-swim");
    const label = offered ? "Withdraw offer" : "Volunteer";
    if (offer) {
      offer.hidden = canAssign && !offered;
      if (offer.textContent !== label) offer.textContent = label;
    }
    const assign = seat.querySelector<HTMLButtonElement>(".assign-swimmer");
    if (assign) assign.hidden = !canAssign;
  });
}

function showPlayMode() {
  modePanel.hidden = !showLobby;
  const ready = !showLobby && (!room || Boolean(turn?.crewLaunched));
  table.toggleAttribute("data-muster", !ready);
  shipLog.hidden = !ready;
  choiceArea.hidden = !ready;
  crewLobby.hidden = !turn || turn.crewLaunched;
  openEntries.hidden = !ready;
  openRules.hidden = !ready;
  openInvites.hidden =
    !ready ||
    !turn?.invites.length ||
    turn.phase === "won" ||
    turn.phase === "lost";
}

function renderAssists(
  s: Voyage | RoomSnapshot,
  players: number,
  status: string,
) {
  const recovering = s.phase === "recover";
  const cutting = recovering && s.tideResult?.route.kind === "cut-gear";
  const helmOffer =
    turn?.helmAway && turn.seat !== turn.helmSeat ? turn : undefined;
  const sailors =
    recovering || s.phase === "event" || s.acted.includes(turn?.helmSeat ?? 0)
      ? (turn?.assistSeats ?? [])
      : [];
  const key = helmOffer
    ? `helm:${helmOffer.id}:${helmOffer.helmSeat}`
    : sailors.length
      ? `${turn?.id}:${s.tide}:${s.phase}:${sailors.join(",")}`
      : "";
  if (
    s.phase === "event" &&
    !helmOffer &&
    key &&
    assist.dataset.view !== key &&
    assist.dataset.view !== key + ":waiting"
  )
    deferredCover = key;
  const deferred = key !== "" && deferredCover === key;
  const view = deferred ? key + ":waiting" : key;
  const message = key && !deferred ? "" : status;
  if (feedback.textContent !== message) feedback.textContent = message;
  assist.hidden = !key;
  if (assist.dataset.view === view) return;
  assist.dataset.view = view;
  assist.toggleAttribute("data-waiting", deferred);
  assist.replaceChildren();
  if (!key) return;

  const waiting = sailors.filter((i) => i < players);
  const controls = element("div", "", "waiting-controls");
  if (deferred) {
    const reopen = element(
      "button",
      helmOffer
        ? "Take the helm?"
        : recovering
          ? cutting
            ? "Let a bot cut the gear loose?"
            : "Let a bot choose what to stow?"
          : s.phase === "event"
            ? "Let a bot choose the course?"
            : "Let a bot take a turn?",
    );
    reopen.type = "button";
    reopen.addEventListener("click", () => {
      deferredCover = "";
      renderAssists(s, players, status);
      assist.querySelector("button")?.focus();
    });
    controls.append(reopen);
  } else {
    const sailor =
      waiting.length === 1 ? s.crew[waiting[0] ?? -1]?.name : undefined;
    const question = helmOffer
      ? `${helmOffer.crew[helmOffer.helmSeat]?.name} is away. Take the helm?`
      : sailor
        ? recovering
          ? cutting
            ? `Let a bot cut the gear loose for ${sailor}?`
            : `Let a bot stow the find for ${sailor}?`
          : s.phase === "event"
            ? `Let a bot choose the course for ${sailor}?`
            : `Let a bot play for ${sailor} this tide?`
        : waiting.length
          ? "Should a bot cover a crewmate this tide?"
          : "Let the bots finish the tide?";
    const heading = element("h2", question);
    heading.setAttribute("role", "status");
    assist.append(heading);
    if (waiting.length || helmOffer) {
      const wait = element("button", "Keep waiting");
      wait.type = "button";
      wait.addEventListener("click", () => {
        deferredCover = key;
        renderAssists(s, players, status);
        assist.querySelector("button")?.focus();
      });
      controls.append(wait);
    }
    if (helmOffer) {
      const take = element("button", "Take the helm");
      take.type = "button";
      take.addEventListener("click", () => void takeHelm());
      controls.append(take);
    }
    for (const i of sailors) {
      const name = s.crew[i]?.name ?? "";
      const cover = element(
        "button",
        recovering
          ? "Let a bot choose"
          : i < players
            ? `Cover ${name} this turn`
            : `Let ${name} play`,
      );
      cover.type = "button";
      cover.addEventListener("click", () => void sendMove({ assistSailor: i }));
      controls.append(cover);
    }
  }
  assist.append(controls);
}

function renderWatchReadings() {
  const s = turn ?? state;
  const variants = selectedMove?.moves ?? selectedTool?.moves ?? [];
  const legal = variants.filter(({ id }) =>
    (turn?.choices ?? seatMoves(state, 0, 1)).some((move) => move.id === id),
  );
  const forecasts = turn?.watchActions ?? previewWatchActions(state, legal);
  const projection = commonWatchForecast(
    variants.map(({ id }) => id),
    forecasts,
  );
  const watch = projection ?? (turn ? turn.watch : watchForecast(state));
  const requirements = select("encounter-requirements");
  const beforeEvent = s.phase === "board" || s.phase === "cards";
  const publicRequirements = turn?.requirements ?? encounterRequirements(state);
  const crossing = crossingReadings(s, publicRequirements);
  const conditions = beforeEvent
    ? publicRequirements.filter(
        ({ id }) => id !== "prepare" && !crossing.some((r) => r.id === id),
      )
    : [];
  const otherCrossings = beforeEvent
    ? crossing.filter((r) => r.id !== "finale")
    : [];
  requirements.hidden = !conditions.length && !otherCrossings.length;
  requirements.replaceChildren(
    ...conditions.map((requirement) =>
      element(
        "li",
        `${requirement.name}: ${requirement.detail} · ${requirement.state === "ready" ? "met" : requirement.timing}`,
      ),
    ),
    ...otherCrossings.map((reading) =>
      element("li", `${reading.name}: ${reading.detail} · ${reading.status}`),
    ),
  );
  const finale =
    beforeEvent || s.phase === "event"
      ? finaleReading(s, publicRequirements)
      : undefined;
  const milestones = select("finale-milestones");
  milestones.hidden = !finale;
  milestones.replaceChildren();
  if (finale) {
    const payment = crossing.find(({ id }) => id === "finale");
    for (const [title, detail] of [
      [
        "1 · Breakers · " + finale.status,
        finale.preparation + " · " + finale.condition,
      ],
      [
        "2 · Crossing · +" + finale.crossingExposure + " base cold",
        (payment?.state === "locked" ? "Locked · " : "") +
          finale.crossing +
          (payment?.state === "locked"
            ? ""
            : payment?.state === "ready"
              ? " · available"
              : " · optional") +
          " · " +
          finale.payment +
          " · " +
          finale.relief +
          (finale.approach
            ? " · " + finale.transition
            : " · " +
              (payment
                ? payment.detail + " · " + payment.status
                : finale.crossingStatus)),
      ],
    ]) {
      const item = element("div");
      item.append(element("strong", title), element("span", detail));
      milestones.append(item);
    }
  }
  const paymentPreview =
    legal.length === 1 && variants.length === 1
      ? crossingPaymentPreview(
          s,
          (turn?.actionPreviews ?? previewActions(state, legal))[
            legal[0]?.id ?? ""
          ] ?? [],
        )
      : undefined;
  const outlook = weatherOutlook(s);
  const danger =
    watch && watchDangerReading(watch, !!projection, Object.values(forecasts));
  const watchText = select("watch-readings");
  watchText.hidden = !watch;
  watchText.textContent = watch
    ? [
        ...(projection ? ["If played"] : []),
        ...(paymentPreview
          ? ["Crossing if played: " + paymentPreview.text]
          : []),
        watchStatus(watch),
        ...(outlook ? [outlook.detail] : []),
        ...(danger
          ? [danger.title, danger.detail, danger.alternative].filter(Boolean)
          : []),
        ...watchReadings(watch).map(({ text }) => text),
        ...(shelterTargetReading(watch) ? [shelterTargetReading(watch)] : []),
        ...(watch.hullNeeded ? ["Hull needs repair before settlement"] : []),
        ...watch.warmthNeeded.flatMap((count, i) =>
          count
            ? [`${s.crew[i]?.name} needs ${count} warmth before settlement`]
            : [],
        ),
        ...(watch.hullAfter !== null && watch.coldAfter
          ? [
              `If taking ${watch.pressure?.braceable ? "the hull course" : "the cut timber course"}: hull ${watch.hullAfter}/${maxHull}`,
              ...watch.coldAfter.map(
                (cold, i) => `${s.crew[i]?.name} ${cold}/${coldLimit} cold`,
              ),
            ]
          : []),
      ].join(" · ")
    : "";
}
function render(previous?: Voyage | RoomSnapshot, origin?: CardOrigin) {
  showPlayMode();
  if (turn && !turn.crewLaunched) {
    setPursuitAmbiance(undefined);
    renderCrewLobby(turn);
    return;
  }
  const s = turn ?? state;
  const wake = wakeIn(s);
  const buoy = buoyIn(s);
  const grip = "events" in s ? underRaft(s) : s.underRaft;
  const find = "events" in s ? lockerFind(s) : s.lockerFind;
  const pursuit = pursuitIn(s);
  const chase = seaPursuitIn(s);
  const landing = landingAt(s);
  const phase = s.phase;
  const phaseRope = select("phase-rope");
  phaseRope.hidden = showLobby;
  const current =
    phase === "won" || phase === "lost"
      ? "end"
      : phase === "recover"
        ? "event"
        : phase;
  for (const knot of phaseRope.children) {
    if (!(knot instanceof HTMLElement)) continue;
    const step = knot.dataset.phase;
    knot.hidden =
      (step === "end" || step === "salvage" || step === "chart") &&
      step !== current;
    if (step === current) knot.setAttribute("aria-current", "step");
    else knot.removeAttribute("aria-current");
  }
  select("voyage-closeout").hidden = phase !== "won" && phase !== "lost";
  if (!room) {
    rematch.hidden = phase !== "won" && phase !== "lost";
    rematch.textContent = "Sail again";
  }
  const seat = turn?.seat ?? 0;
  const helm = turn?.helmSeat ?? 0;
  const helmName = s.crew[helm]?.name ?? "the host";
  const routeFocus =
    seat !== helm &&
    (previous?.phase === "event" || previous?.phase === "recover") &&
    phase !== previous.phase &&
    choiceArea.contains(document.activeElement);
  const players = turn?.players ?? 1;
  const options = turn?.choices ?? seatMoves(state, seat, players);
  const hand =
    s.phase === "cards"
      ? JSON.stringify([
          s.tide,
          options,
          turn?.availability ?? actionAvailability(state, seat),
        ])
      : undefined;
  const keepHand = hand !== undefined && hand === renderedHand;
  const keepBoard =
    previous?.phase === "board" &&
    s.phase === "board" &&
    (!("helmSeat" in previous) || previous.helmSeat === helm) &&
    previous.tide === s.tide;
  const keepRecovery =
    previous?.phase === "recover" &&
    phase === "recover" &&
    previous.tide === s.tide;
  renderedHand = hand;
  if (!keepHand && !keepBoard && !keepRecovery) {
    clearSelection();
    deckSide.querySelector(".crew-actions")?.remove();
    choiceArea.replaceChildren();
  }
  select("heading")
    .closest("main")
    ?.toggleAttribute("data-table", s.phase !== "won" && s.phase !== "lost");
  const showHand = s.phase === "cards" && options.length > 0;
  tray.hidden =
    !showHand || (usesCrewDeck() && !options.some(({ card }) => card));
  table.toggleAttribute("data-hand", showHand && usesCrewDeck());
  table.toggleAttribute("data-boarding", s.phase === "board");
  deckSide.hidden = !showHand || !usesCrewDeck();
  if (!deckSide.hidden && played.parentElement !== deckSide)
    deckSide.append(played);
  else if (phase === "event") {
    const playSpace = select("play-space");
    if (played.previousElementSibling !== playSpace) playSpace.after(played);
  } else if (deckSide.hidden && played.previousElementSibling !== assist)
    assist.after(played);
  const finalEncounter = lostEncounter(s);
  const localEvent = room ? null : currentEvent(state);
  const eventTitle = turn?.event?.title ?? localEvent?.[0] ?? "";
  const cutting =
    phase === "recover" && s.tideResult?.route.kind === "cut-gear";
  const undertow = phase === "event" && eventTitle === undertowTitle;
  const seaUndertow = undertow || cutting || finalEncounter === "undertow";
  const seeLights =
    landing &&
    !finalEncounter &&
    !seaUndertow &&
    !(phase === "event" && (wake || buoy || grip));
  const seaWake = seeLights
    ? undefined
    : (wake ?? (finalEncounter === "wake" ? "following" : undefined));
  const seaBuoy = seeLights
    ? undefined
    : (buoy ?? (finalEncounter === "buoy" ? "echo" : undefined));
  const seaGrip =
    finalEncounter === "grip" ||
    Boolean(!seeLights && grip && phase !== "board");
  const seaLocker = Boolean(find || finalEncounter === "locker");
  const showReef = Boolean(seeLights && landing === "reef");
  const reefChase = showReef && pursuit === "following" && phase !== "won";
  const openSeaChase = Boolean(
    chase &&
    chase !== "drawn-off" &&
    !seeLights &&
    !seaWake &&
    !seaBuoy &&
    !seaGrip &&
    !seaLocker &&
    !seaUndertow,
  );
  const encounter = undertow
    ? "undertow"
    : find
      ? "locker"
      : landing === "reef"
        ? "reef"
        : grip
          ? "grip"
          : buoy
            ? "buoy"
            : wake
              ? "wake"
              : eventTitle === "The towline"
                ? "towline"
                : eventTitle === "The wreck field"
                  ? "wreck"
                  : "passage";
  const scene = select("scene");
  scene.hidden =
    !seeLights &&
    !seaWake &&
    !seaBuoy &&
    !seaGrip &&
    !seaLocker &&
    !seaUndertow &&
    !openSeaChase;
  scene.dataset.wake = seaWake ?? "";
  scene.dataset.buoy = seaBuoy ?? "";
  scene.toggleAttribute("data-grip", seaGrip);
  scene.toggleAttribute("data-locker", seaLocker);
  scene.toggleAttribute("data-undertow", seaUndertow);
  scene.dataset.landing = seeLights ? landing : "";
  scene.toggleAttribute("data-reef-pursuit", reefChase);
  scene.dataset.seaPursuit = chase ?? "";
  scene.toggleAttribute("data-open-sea-pursuit", openSeaChase);
  scene.dataset.landfall = phase === "won" || phase === "lost" ? phase : "";
  scene.toggleAttribute(
    "data-channel-marked",
    Boolean(seeLights && s.channelMarked),
  );
  scene.toggleAttribute("data-reveal", Boolean(seaWake && phase === "event"));
  select("approach-art").hidden = !(seeLights && landing === "approach");
  select("landing-art").hidden = !showReef || reefChase;
  select("pursuit-art").hidden = !reefChase;
  select("sea-pursuit-art").hidden = !openSeaChase;
  select("wake-art").hidden = !seaWake;
  select("buoy-art").hidden = !seaBuoy;
  select("grip-art").hidden = !seaGrip;
  select("locker-art").hidden = !seaLocker;
  select("undertow-art").hidden = !seaUndertow;
  renderGrip(grip, phase === "cards");
  table.toggleAttribute("data-routes", phase === "event");
  const eventDescription = turn?.event?.description ?? localEvent?.[2] ?? "";
  const choosingRoute = phase === "event";
  const forecast = choosingRoute
    ? eventDescription
    : (turn?.forecast ?? localEvent?.[1] ?? "");
  const logAtTable =
    phase === "cards" || phase === "event" || phase === "recover";
  shipLog.toggleAttribute("data-compact", logAtTable);
  if (!logAtTable || (previous && previous.tide !== s.tide)) setLogOpen(false);
  const clue = select("forecast");
  clue.hidden =
    !forecast || (!choosingRoute && phase !== "cards" && phase !== "board");
  if (clue.textContent !== forecast) clue.textContent = forecast;
  renderWatchReadings();
  const heads = {
    salvage: "What can you save?",
    chart: "Chart the voyage",
    board: "Who will swim?",
    cards: turn?.forecastTitle ?? localEvent?.[0] ?? "Play the crew’s hand",
    event: eventTitle,
    recover: cutting ? "What goes overboard?" : "Stow the find",
    won: "Three souls ashore",
    lost: "Lost at sea",
  };
  const instructions = {
    salvage:
      "The ship is sinking. Take one salvage card for the crew before you board the raft.",
    chart: options.length
      ? "Choose a bearing. It changes the encounters ahead."
      : `Waiting for ${helmName} to chart the voyage.`,
    board: "",
    cards: "",
    event: "Select a course to review it, then Set course to commit.",
    recover: cutting
      ? options.length
        ? "Choose one card to lose permanently. Your hand shrinks to one slot."
        : `${s.crew[s.swimmer ?? -1]?.name} is cutting one card loose.`
      : options.length
        ? "Choose an available replacement or fitting, or leave the find."
        : `${s.crew[s.swimmer ?? -1]?.name} is choosing what to stow.`,
    won: landing === "reef" ? "" : "The entire crew survived the seventh tide.",
    lost:
      s.hull === 0
        ? s.crew.some((p) => p.cold >= coldLimit)
          ? "Raft lost and fatal cold. No sailor rescued."
          : "Raft lost. No sailor rescued."
        : "Fatal cold. No sailor rescued.",
  };
  const numerals = ["", "I", "II", "III", "IV", "V", "VI", "VII"];
  select("step").textContent = showLobby
    ? ""
    : phase === "salvage" || phase === "chart"
      ? "Prologue"
      : s.tide === 8
        ? "Tide VII · Final crossing"
        : s.tide === 7 && survivalRules(s)
          ? "Tide VII · Outer breakers"
          : `Tide ${numerals[s.tide]} of VII`;
  if (!showLobby && s.course)
    select("step").textContent += " · " + (courseInfo(s.course)?.name ?? "");
  select("heading").textContent = showLobby ? "Choose your crew" : heads[phase];
  const charterId = turn ? turn.challengeId : run.challengeId;
  const charter = charterObjective(charterId, s.course);
  const charterReport = reportVoyage(s, charterId);
  if (charterReport) {
    const id = turn ? "room:" + turn.id : soloJournalId(run);
    const journal = readJournal();
    if (!journal.some((entry) => entry.id === id))
      saveJournal(
        mergeJournal(journal, {
          ...charterReport,
          id,
          time: Date.now(),
          mode: turn ? "crew" : "solo",
        }),
      );
  }

  const settledCharter =
    charterReport && charterSettlement(charterReport, s.crew);
  const charterLine = select("charter-objective");
  charterLine.hidden = !charter || showLobby;
  charterLine.textContent = settledCharter
    ? `${settledCharter.name} · ${settledCharter.status}. ${settledCharter.detail}`
    : charter
      ? `${charter.name} · ${charter.bearing} · ${charter.objective}${charter.wrongBearing ? " Charter cannot be met on this bearing. Rescue remains possible." : ""}`
      : "";

  select("heading").classList.toggle(
    "event-arrival",
    previous?.phase === "cards" && phase === "event",
  );
  let instruction = showLobby
    ? "Guide the crew through seven tides."
    : instructions[phase];
  if (turn?.rematchMode && (phase === "won" || phase === "lost"))
    instruction = [instruction, retryJoinDetail(turn.rematchMode)]
      .filter(Boolean)
      .join(" ");
  if (
    turn &&
    (phase === "won" || phase === "lost") &&
    turn.seat !== hostSeat(turn) &&
    turn.seat !== turn.helmSeat &&
    !turn.rematchId
  )
    instruction = [
      instruction,
      "The helm can offer another voyage. You choose whether to join.",
    ]
      .filter(Boolean)
      .join(" ");

  if (turn && !options.length && (phase === "salvage" || phase === "event")) {
    instruction =
      phase === "salvage"
        ? `You’re ${s.crew[seat]?.name}. Waiting for ${helmName} to choose salvage.`
        : `Select a course to review it, then Raise flag to recommend it to ${s.crew[turn.courseSeat]?.name ?? helmName}. Use Lower flag to withdraw.`;
  }
  let turnText = "";
  if (phase === "cards") {
    const waiting = s.crew
      .filter((_, i) => i < players && i !== seat && !s.acted.includes(i))
      .map((p) => p.name);
    if (options.length) turnText = tray.hidden ? "Your move." : "";
    else {
      const done =
        turn?.assistedTide === s.tide ? "" : "Your turn is complete. ";
      turnText =
        done +
        (waiting.length
          ? `Waiting for ${new Intl.ListFormat("en").format(waiting)}.`
          : "The bots can take their turns.");
    }
  }
  const assisted = turn?.assistedTide;
  const notice = select("seat-notice");
  const noticeText =
    assisted === s.tide
      ? phase === "won" || phase === "lost"
        ? "A bot played your move on the last tide."
        : "A bot played your move this tide. You can play again next tide."
      : assisted === s.tide - 1 &&
          (phase === "board" || (phase === "cards" && !s.acted.includes(seat)))
        ? `A bot played for you on tide ${assisted}. You can take your next turn.`
        : "";
  if (notice.textContent !== noticeText) notice.textContent = noticeText;
  if (phase === "chart") {
    const map = element("div", "", "salvage-spread");
    for (const course of courses) {
      const choice = element("div", "", "salvage-choice");
      const face = element("button", "", "salvage-card");
      face.type = "button";
      face.append(
        element("strong", course.name),
        element("p", course.bearing),
        element("p", course.description),
      );
      face.disabled = !options.some(({ id }) => id === course.id);
      face.addEventListener("click", () => act(course.id));
      choice.append(face);
      map.append(choice);
    }
    choiceArea.append(map);
  } else if (phase === "board") {
    if (turn) {
      if (seat === helm)
        instruction = turn.volunteers.length
          ? players < s.crew.length
            ? "Choose a volunteer or a bot to swim."
            : "Choose a volunteer to swim."
          : "Your friends can volunteer.";
      else
        instruction = turn.volunteers.includes(seat)
          ? `You volunteered. ${helmName} confirms who swims.`
          : `You can volunteer. ${helmName} passes the line.`;
    }
    const list =
      choiceArea.querySelector<HTMLElement>(".boarding") ?? boarding(s);
    updateBoarding(list, options);
    if (!list.isConnected) choiceArea.append(list);
  } else if (phase === "cards") {
    if (!keepHand) choiceArea.append(renderHand(s, seat, options));
  } else if (phase === "event") {
    const routes = turn?.event?.routes ?? previewRoutes(state);
    const allFatal = noSurvivingCourse(routes);
    if (allFatal)
      choiceArea.append(
        element(
          "p",
          "No course saves everyone. Choose how the voyage ends.",
          "route-omen",
        ),
      );
    const hazards = routes.map((route) => routeHazards(s, route));
    const commonHazards = (hazards[0] ?? []).filter((reason) =>
      hazards.every((route) => route.includes(reason)),
    );
    const compareRations =
      survivalRules(s) ||
      routes.some((route) => route.forecast.ration !== swimmerRation);
    const view = { position: s, commonHazards, compareRations };
    if (buoy) choiceArea.append(buoyCadence(buoy));
    if (commonHazards.length) {
      const omen = element(
        "p",
        routeWarning(s, commonHazards, true),
        "route-omen",
      );
      omen.id = "route-omen";
      choiceArea.append(omen);
    }
    const decision = encounterDecision(
      routes,
      options.length > 0,
      encounter,
      view,
    );
    if (find) {
      const locker = element("div", "", "locker-decision");
      locker.append(lockerPrize(find), decision);
      choiceArea.append(locker);
    } else choiceArea.append(decision);
    const order = element("div", "", "course-order");
    order.id = "course-order";
    choiceArea.append(order);
  } else if (cutting && options.length) {
    if (!keepRecovery) {
      const gear = equipmentChoices(seat, options, "Cut this card loose");
      gear.setAttribute("role", "group");
      gear.setAttribute("aria-label", "Equipment to cut loose");
      gear.classList.add("undertow-hand");
      choiceArea.append(gear);
    }
  } else if (phase === "recover" && find) {
    if (!keepRecovery) choiceArea.append(recoverEquipment(seat, find, options));
  } else if (phase === "salvage" && options.length)
    choiceArea.append(salvageChoices(options));
  renderRouteRecommendations();
  if (routeFocus) select("heading").focus({ preventScroll: true });
  const prompt = select("instruction");
  if (prompt.textContent !== instruction) prompt.textContent = instruction;
  const crew = select("crew");
  crew.replaceChildren();
  s.crew.forEach((p, i) => {
    const row = element("tr");
    const role = i === seat ? " · You" : i >= players ? " · Bot" : "";
    const identity = element("th", p.name + role);
    identity.scope = "row";
    const location =
      phase === "won"
        ? "Ashore"
        : phase === "lost"
          ? p.cold >= coldLimit
            ? "Not rescued · fatal cold"
            : "Not rescued"
          : s.swimmer === null
            ? characters[characterIdAt(s.roster, i)].job
            : i === s.swimmer
              ? "In the water"
              : "On the raft";
    identity.append(
      element(
        "small",
        location +
          (helm !== 0 && i === helm && phase !== "won" && phase !== "lost"
            ? " · Helm"
            : ""),
      ),
      element("span", "", "crew-signal-label"),
    );
    row.append(
      identity,
      element("td", `${p.cold} / ${coldLimit}`),
      element("td", String(p.food)),
    );
    crew.append(row);
  });
  renderSignals(
    s,
    seat,
    players,
    Boolean(turn),
    turn?.signals ?? [],
    turn?.intentions ?? [],
  );
  select("hull").textContent = `${s.hull} / ${maxHull}`;
  select("brace").textContent = String(
    phase === "cards" || phase === "event" ? s.guard : 0,
  );
  const entries = select("entries");
  const sections = journalSections({
    log: s.log,
    watchHistory: s.watchHistory ?? [],
    crew: s.crew,
    report: charterReport,
  });
  const entryKey = JSON.stringify(sections);
  if (entries.dataset.entries !== entryKey) {
    entries.dataset.entries = entryKey;
    entries.replaceChildren(
      ...sections.map(({ title, notes }) => {
        const group = element("li");
        const lines = element("ul");
        lines.append(...notes.map((line) => element("li", line)));
        group.append(element("strong", title), lines);
        return group;
      }),
    );
  }
  select("empty-entries").hidden = s.log.length > 0;
  renderTable(
    s,
    { seat, players, coveredSeats: turn?.coveredSeats ?? [] },
    previous,
    origin,
  );
  renderAssists(s, players, turnText);
  setPursuitAmbiance(
    showLobby ? undefined : (chase ?? (reefChase ? "closing" : undefined)),
    creatureIn(s)?.id,
  );
  if (previous) {
    const result =
      s.tideResult?.tide !== previous.tideResult?.tide ? s.tideResult : null;
    if (chase === "drawn-off" && seaPursuitIn(previous) !== "drawn-off")
      playCue("wake-bell");
    else if (chase === "closing" && seaPursuitIn(previous) !== "closing")
      playCue(
        creatureIn(s)?.id === "maw"
          ? "iron-maw"
          : creatureIn(s)?.id === "mimic"
            ? "lantern-mimic"
            : creatureIn(s)?.id === "choir"
              ? "drowned-choir"
              : "undertow",
      );
    else if (chase === "following" && !seaPursuitIn(previous))
      playCue(
        creatureIn(s)?.id === "maw"
          ? "iron-maw"
          : creatureIn(s)?.id === "mimic"
            ? "lantern-mimic"
            : creatureIn(s)?.id === "choir"
              ? "drowned-choir"
              : "wake",
      );
    else if (undertow && previous.phase !== "event") playCue("undertow");
    else if (buoy && phase === "event" && previous.phase !== "event")
      playCue(buoy === "chain" ? "buoy-chain" : "buoy-echo");
    else if (wake === "drawn-off" && wakeIn(previous) !== "drawn-off")
      playCue("wake-bell");
    else if (pursuit === "drawn-off" && pursuitIn(previous) !== "drawn-off")
      playCue("wake-bell");
    else if (
      wake === "following" &&
      phase === "event" &&
      previous.phase !== "event"
    )
      playCue("wake");
    else if (
      (s.channelMarked && !previous.channelMarked) ||
      result?.route.kind === "channel"
    )
      playCue("channel");
    else if (
      landing &&
      (previous.tide !== s.tide ||
        (landing === "reef" && phase === "event" && previous.phase !== "event"))
    )
      playCue(landing);
    else if (result?.route.kind === "hull" && result.route.blocked > 0)
      playCue("brace");
    else if (previous.phase === "board" && phase === "cards") playCue("rope");
  }
}

function restoreCrewFocus(id: string, seat: number) {
  select(id)
    .children[seat]?.querySelector<HTMLButtonElement>(".change-sailor")
    ?.focus({ preventScroll: true });
}

function renderSetupCrew() {
  const list = select("start-crew");
  const roster = run.roster ?? defaultRoster;
  list.replaceChildren(
    ...roster.map((id, seat) => {
      const row = crewSeat("li", id, seat === 0 ? "You" : "");
      const controls = element("div", "", "crew-seat-controls");
      controls.append(
        changeSailor(characters[id].name, () =>
          openRoster(
            roster,
            seat,
            rulesVersion,
            true,
            async (next) => {
              if (roster.length !== 3) return;
              const lineup: [CharacterId, CharacterId, CharacterId] = [
                ...roster,
              ];
              const occupied = roster.indexOf(next);
              if (occupied >= 0) lineup[occupied] = id;
              lineup[seat] = next;
              run = { ...run, rulesVersion, roster: lineup };
              state = start(run.seed, rulesVersion, lineup);
              saveRun();
              renderSetupCrew();
            },
            () => restoreCrewFocus("start-crew", seat),
          ),
        ),
      );
      row.append(controls);
      return row;
    }),
  );
  select("pair-crew").textContent =
    characters[roster[2]].name + " plays as a bot";
}

function openRoomRoster(seat: number) {
  if (!room || !turn || turn.crewLaunched || turn.departureMode === "retry")
    return;
  const activeRoom = room;
  openRoster(
    turn.roster ?? defaultRoster,
    seat,
    turn.rulesVersion,
    false,
    async (character) => {
      if (!turn || turn.crewLaunched) throw new Error("The voyage has begun.");
      try {
        setTurn(
          await readTurn(activeRoom, {
            seat,
            character,
            expectedCrewRevision: turn.crewRevision,
          }),
        );
      } catch (error) {
        if (error instanceof TurnConflict) {
          setTurn(await readTurn(activeRoom));
          if (!turn.crewLaunched) openRoomRoster(seat);
        }
        throw error;
      }
    },
    () => restoreCrewFocus("lobby-seats", seat),
  );
}

function renderCrewLobby(snapshot: RoomSnapshot) {
  const heading = select("heading");
  heading.textContent = snapshot.departureMode
    ? retryModeName(snapshot.departureMode)
    : "Assemble your crew";
  const list = select("lobby-seats");
  const copyStatus = select("lobby-copy-status");
  const host = snapshot.seat === hostSeat(snapshot);
  const atHelm = snapshot.seat === snapshot.helmSeat;
  const roster = snapshot.roster ?? defaultRoster;
  const rosterKey = roster.join();
  if (list.dataset.roster !== rosterKey) {
    list.dataset.roster = rosterKey;
    list.replaceChildren();
    snapshot.crew.forEach((sailor, seat) => {
      const row = crewSeat(
        "li",
        characterIdAt(roster, seat),
        seat === snapshot.seat ? "You" : "",
      );
      const status = element("span", "", "lobby-seat-status");
      status.setAttribute("aria-live", "polite");
      row.append(status);
      const controls = element("div", "", "crew-seat-controls");
      const canChange =
        seat === snapshot.seat || (host && seat >= snapshot.players);
      if (
        canChange &&
        snapshot.departureMode !== "retry" &&
        snapshot.rulesVersion >= rosterRulesVersion
      )
        controls.append(changeSailor(sailor.name, () => openRoomRoster(seat)));
      const field = inviteFields[seat];
      if (host && field) {
        const copy = element("button", "Copy " + sailor.name + "’s link");
        copy.type = "button";
        copy.addEventListener("click", () =>
          copyInvite(field, copyStatus, () => {
            const dialog = select("crew-invites");
            if (dialog instanceof HTMLDialogElement) dialog.showModal();
            field.focus();
            return select("invite-status");
          }),
        );
        controls.append(copy);
      }
      if (controls.childElementCount) row.append(controls);
      list.append(row);
    });
  }
  for (const [seat, row] of Array.from(list.children).entries()) {
    const label = row.querySelector(".lobby-seat-status");
    const joined = snapshot.joinedSeats.includes(seat);
    const text =
      seat === hostSeat(snapshot)
        ? joined
          ? "Host"
          : "Host · Away"
        : seat >= snapshot.players
          ? "Bot"
          : seat === snapshot.helmSeat
            ? "Helm"
            : joined
              ? "Joined"
              : "Invite pending";
    if (label && label.textContent !== text) label.textContent = text;
  }
  const peer = snapshot.id.startsWith("p-");
  const waiting = snapshot.joinedSeats.length < snapshot.players;
  const prompt = select("instruction");
  const helm = snapshot.crew[snapshot.helmSeat]?.name;
  const text = atHelm
    ? waiting
      ? snapshot.sameCrew
        ? "Your friends can join from the last voyage."
        : peer
          ? "Share each private link. Wait for every sailor to be ready."
          : "Share a private link with each friend. Friends can join after you begin."
      : "Your crew is ready. You choose the salvage."
    : host
      ? `${helm} is at the helm and chooses salvage.`
      : `You’ll play ${snapshot.crew[snapshot.seat]?.name}. ${helm} is at the helm and chooses salvage.`;
  if (prompt.textContent !== text) prompt.textContent = text;
  launchButton.hidden =
    !host && !atHelm && (!peer || snapshot.joinedSeats.includes(snapshot.seat));
  launchButton.textContent =
    peer && !host
      ? "Ready to sail"
      : peer && waiting
        ? "Waiting for friends"
        : waiting
          ? snapshot.departureMode
            ? "Waiting for friends"
            : "Begin with open seats"
          : "Begin voyage";
  if ((snapshot.departureMode || (peer && host)) && waiting && (!peer || host))
    launchButton.setAttribute("disabled", "");
  else if (!sending) launchButton.removeAttribute("disabled");
}

launchButton.addEventListener("click", () => void launchVoyage());

async function launchVoyage() {
  if (!room || turn?.crewLaunched || sending) return;
  sending = true;
  launchButton.setAttribute("disabled", "");
  try {
    const next = await readTurn(room, "launch");
    select("room-status").textContent = "";
    setTurn(next);
  } catch (error) {
    showRoomError(error);
  } finally {
    sending = false;
    if (!turn?.departureMode || turn.joinedSeats.length >= turn.players)
      launchButton.removeAttribute("disabled");
  }
}

function copyInvite(
  field: HTMLInputElement,
  status: HTMLElement,
  fallback: () => HTMLElement | void,
) {
  const selectLink = () => {
    const fallbackStatus = fallback();
    field.select();
    (fallbackStatus ?? status).textContent = "Copy the selected invite link.";
  };
  if (!navigator.clipboard) {
    selectLink();
    return;
  }
  void navigator.clipboard.writeText(field.value).then(() => {
    status.textContent = "Invite link copied.";
  }, selectLink);
}

function renderInvites(snapshot: RoomSnapshot) {
  const links = select("invite-links");
  const status = select("invite-status");
  links.replaceChildren();
  inviteFields.length = 0;
  snapshot.invites.forEach((token, i) => {
    const seat = inviteSeat(snapshot, i);
    const name = snapshot.crew[seat]?.name;
    const label = element("label", name + "’s invite link");
    const field = element("input");
    field.readOnly = true;
    field.value = roomUrl({ id: snapshot.id, token });
    inviteFields[seat] = field;
    field.addEventListener("focus", () => field.select());
    label.append(field);
    const copy = element("button", "Copy " + name + "’s link");
    copy.type = "button";
    copy.addEventListener("click", () =>
      copyInvite(field, status, () => field.focus()),
    );
    links.append(label, copy);
  });
}

for (const [button, id] of [
  [openEntries, "voyage-entries"],
  [openRules, "voyage-rules"],
  [openInvites, "crew-invites"],
] as const) {
  const dialog = select(id);
  if (!(dialog instanceof HTMLDialogElement))
    throw new Error("Missing voyage dialog: " + id);
  button.addEventListener("click", () => {
    if (id === "voyage-rules") {
      const version = manualRulesVersion(turn ?? state);
      const topics = playingGuide(
        {
          rulesVersion: version,
          challengeId: turn ? turn.challengeId : run.challengeId,
        },
        "ledger",
      );
      select("rules-version").textContent = manualVersion(version);
      const content = select("rules-topics");
      content.replaceChildren();
      for (const { left, right } of topics) {
        for (const leaf of [left, right]) {
          const section = element("section");
          section.append(
            element("h3", leaf.title),
            ...leaf.notes.map((note) => element("p", note)),
          );
          content.append(section);
        }
      }
    }
    dialog.showModal();
  });
}

soundToggle(select("sound-toggle"), select("sound-state"), () => {
  const s = turn ?? state;
  if (
    s.phase === "event" &&
    ("events" in s ? currentEvent(s)[0] : s.event?.title) === undertowTitle
  )
    return "undertow";
  const buoy = buoyIn(s);
  if (s.phase === "event" && buoy)
    return buoy === "chain" ? "buoy-chain" : "buoy-echo";
  const wake = wakeIn(s);
  const landing = landingAt(s);
  if (landing && !(s.phase === "event" && wake)) return landing;
  return wake === "drawn-off" ? "wake-bell" : wake ? "wake" : "brace";
});

const retryDialog = select("retry-deal");
if (!(retryDialog instanceof HTMLDialogElement))
  throw new Error("Missing retry dialog");
rematch.addEventListener("click", () => {
  if (room && turn?.rematchId) {
    void sailAgain();
    return;
  }
  const charter = challengeInfo(turn ? turn.challengeId : run.challengeId);
  select("retry-deal-detail").textContent =
    `Same opening and deck, rules ${(turn ?? state).rulesVersion ?? 1}, same sailors.${charter ? " Keep " + charter.name + "." : ""}`;
  select("fresh-deal-detail").textContent =
    `New shuffle, current rules, same sailors.${charter ? " Leave " + charter.name + " behind." : ""}`;
  select("retry-consent").textContent = room
    ? "Friends join from their own reports before the crew sets sail."
    : "The last voyage remains in the journal.";
  retryDialog.showModal();
});
const repeat = (mode: RetryMode) => {
  retryDialog.close();
  if (room) {
    void sailAgain(mode);
    return;
  }
  if (state.phase !== "won" && state.phase !== "lost") return;
  run = repeatSavedRun(run, mode);
  state = start(run.seed, run.rulesVersion ?? 1, run.roster);
  showLobby = false;
  saveRun();
  render();
  paintSea?.();
  select("heading").focus();
};
select("retry-same").addEventListener("click", () => repeat("retry"));
select("retry-fresh").addEventListener("click", () => repeat("fresh"));

if (room) {
  const leave = select("leave-voyage");
  leave.setAttribute("href", location.pathname);
  leave.hidden = false;

  window.addEventListener("hashchange", () => {
    if (/^#[\w-]{43}$/.test(location.hash)) location.reload();
  });
  showPlayMode();
  select("heading").textContent = "Joining the crew";
  void refreshRoom();
  window.addEventListener("voyage:update", () => void refreshRoom());
  window.setInterval(() => void refreshRoom(), 2500);
  document.addEventListener("visibilitychange", () => void refreshRoom());
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      rematch.removeAttribute("disabled");
      void refreshRoom();
    }
  });
} else {
  const restart = select("choose-crew");
  restart.addEventListener("click", () => act("again"));
  restart.hidden = false;
  const restored = finishBotTurns(state, 1);
  if (restored.history.length) {
    state = restored.state;
    run.history.push(...restored.history);
    saveRun();
  }
  resume.hidden = !savedHostRoom();
  renderSetupCrew();
  startSolo.addEventListener("click", () => {
    select("room-status").textContent = "";
    showLobby = false;
    run.begun = true;
    saveRun();
    render();
    select("heading").focus();
  });
  resume.addEventListener("click", () => {
    const previous = savedHostRoom();
    if (previous) location.assign(roomUrl(previous));
    else resume.hidden = true;
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      modePanel.inert = false;
      select("room-status").textContent = "";
      resume.hidden = !savedHostRoom();
    }
  });
  for (const [id, players] of [
    ["host-two", 2],
    ["host-three", 3],
    ["host-four", 4],
  ] as const) {
    const button = select(id);
    if (players === 4) {
      if (!peerMode) continue;
      button.parentElement?.removeAttribute("hidden");
    }
    button.addEventListener("click", () => {
      modePanel.inert = true;
      select("room-status").textContent = "Opening a crew room…";
      void hostRoom(players, run.roster ?? defaultRoster).catch(
        (error: unknown) => {
          modePanel.inert = false;
          showRoomError(error);
          button.focus();
        },
      );
    });
  }
  render();
}

// The crew controls are ready before the presentation engine finishes loading.
void import("./sea.ts")
  .then(({ mountSea }) => {
    paintSea = mountSea(select("scene"), select("sea"));
  })
  .catch((error: unknown) => console.warn("Sea scene unavailable", error));

// Preserve the authenticated seat and local run when changing presentation.
const gameReturn = document.getElementById("game-return");
if (gameReturn instanceof HTMLAnchorElement) {
  const url = new URL("./", location.href);
  url.search = location.search;
  url.searchParams.set("presentation", "game");
  gameReturn.href = url.href;
}
