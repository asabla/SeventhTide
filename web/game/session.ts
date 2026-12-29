import { exchange } from "../peer/manual.ts";
import type { RetryMode } from "../../shared/voyage-retry.ts";
import { orderStamp, type OrderStamp } from "./crew-handoff.ts";
import {
  reportVoyage,
  soloJournalId,
  readJournal,
  mergeJournal,
  saveJournal,
  type JournalEntry,
} from "./journal.ts";
import {
  practiceGuide,
  practiceStart,
  type PracticeScenario,
} from "./practice.ts";
import {
  start,
  play,
  rulesVersion,
  defaultRoster,
  challengeSeed,
  type ChallengeId,
  characterIdAt,
  type CharacterId,
  type CrewRoster,
  type Voyage,
} from "@seventh-tide/rules";
import {
  finishBotTurns,
  playWithBots,
  seatMoves,
} from "@seventh-tide/rules/crew";
import type { RoomSnapshot } from "../../shared/authority.ts";
import type { CrewIntent } from "../../shared/crew-signals.ts";
import { parseSavedRun, repeatSavedRun, type SavedRun } from "../saved-run.ts";
import {
  hostRoom,
  hostSeat,
  inviteSeat,
  readRoom,
  readTurn,
  prepareRematch,
  roomUrl,
  savedHostRoom,
  storeHostRoom,
  type Room,
} from "../room.ts";

const saveKey = "seventh-tide-v1";
function newRun(
  roster: CrewRoster = defaultRoster,
  challengeId?: ChallengeId,
): SavedRun {
  return {
    rulesVersion,
    roster,
    runId: crypto.randomUUID(),
    ...(challengeId ? { challengeId } : {}),
    seed:
      challengeSeed(challengeId, rulesVersion) ??
      crypto.getRandomValues(new Uint32Array(1))[0] ??
      0,
    history: [],
  };
}
function restore(): { run: SavedRun; state: Voyage } {
  try {
    const stored = localStorage.getItem(saveKey);
    const run = stored ? parseSavedRun(stored) : newRun();
    const state = run.history.reduce(
      play,
      start(run.seed, run.rulesVersion ?? 1, run.roster),
    );
    return { run, state };
  } catch {
    const run = newRun();
    return { run, state: start(run.seed, rulesVersion, run.roster) };
  }
}

// The game owns the session, observes it through the scene, and sends only
// legal move identifiers to the existing rules or authenticated voyage API.
// No HTML controls or layout are involved in the game loop.
export class VoyageSession {
  private run: SavedRun;
  private practiceOriginal: Voyage | undefined;
  private practiceKind: PracticeScenario = "opening";
  private memoryJournal = readJournal();
  state: Voyage;
  room: Room | null;
  shared: RoomSnapshot | undefined;
  setup: boolean;
  busy = false;
  crewEnded = false;
  error = "";
  notice = "";
  private updating = false;
  private listener = () => {};
  private timer: number | undefined;

  constructor() {
    const { run, state } = restore();
    this.run = run;
    this.state = state;
    const roomId = new URLSearchParams(location.search).get("room");
    this.room = roomId ? readRoom(roomId) : null;
    this.setup = !this.room && !run.begun && !run.history.length;
    if (!this.room) {
      const restored = finishBotTurns(state, 1);
      if (restored.history.length) this.record(restored);
      this.recordEnding();
    }
  }
  get challengeId(): ChallengeId | undefined {
    return this.practiceActive
      ? undefined
      : (this.shared?.challengeId ??
          (!this.room ? this.run.challengeId : undefined));
  }
  get journal() {
    const disk = readJournal();
    return [
      ...disk,
      ...this.memoryJournal.filter((e) => !disk.some((d) => d.id === e.id)),
    ]
      .toSorted((a, b) => b.time - a.time)
      .slice(0, 36);
  }
  private recordEnding() {
    if (this.practiceActive || (this.room && !this.shared)) return;
    const source = this.shared ?? this.state;
    const report = reportVoyage(source, this.challengeId);
    if (!report) return;
    const id = this.shared ? "room:" + this.shared.id : soloJournalId(this.run);
    const disk = this.journal;
    if (
      disk.some((e) => e.id === id) ||
      this.memoryJournal.some((e) => e.id === id)
    )
      return;
    const entry: JournalEntry = {
      ...report,
      id,
      time: Date.now(),
      mode: this.room ? "crew" : "solo",
    };
    this.memoryJournal = mergeJournal(disk, entry);
    saveJournal(this.memoryJournal);
  }
  selectChallenge(id: ChallengeId | undefined) {
    if (!this.setup || this.room || this.practiceActive || this.busy) return;
    this.run = newRun(this.roster, id);
    this.state = start(this.run.seed, rulesVersion, this.roster);
    this.error = "";
    this.save();
    this.changed();
  }
  get practiceActive() {
    return Boolean(this.practiceOriginal);
  }
  get practiceScenario(): PracticeScenario {
    return this.practiceKind;
  }
  get roster(): CrewRoster {
    return this.shared?.roster ?? this.run.roster ?? defaultRoster;
  }
  get hosting() {
    const s = this.shared;
    return Boolean(
      this.room?.id.startsWith("p-") &&
      s &&
      s.seat === s.helmSeat &&
      s.phase !== "lost" &&
      s.phase !== "won",
    );
  }
  get resumeAvailable() {
    return Boolean(savedHostRoom());
  }
  subscribe(listener: () => void) {
    this.listener = listener;
    if (this.room) {
      window.addEventListener("voyage:update", this.onVisible);
      void this.refresh();
      this.timer = window.setInterval(() => void this.refresh(), 2300);
      document.addEventListener("visibilitychange", this.onVisible);
      window.addEventListener("hashchange", this.onHash);
    }
  }
  private onVisible = () => {
    if (!document.hidden) void this.refresh();
  };
  private onHash = () => {
    if (/^#[\w-]{43}$/.test(location.hash)) location.reload();
  };
  dispose() {
    window.removeEventListener("voyage:update", this.onVisible);
    window.clearInterval(this.timer);
    document.removeEventListener("visibilitychange", this.onVisible);
    window.removeEventListener("hashchange", this.onHash);
    this.listener = () => {};
  }
  private save() {
    try {
      localStorage.setItem(saveKey, JSON.stringify(this.run));
    } catch {
      /* The voyage continues in memory. */
    }
  }
  private record(next: { state: Voyage; history: string[] }) {
    this.state = next.state;
    this.run.history.push(...next.history);
    this.save();
    this.recordEnding();
  }
  private changed() {
    this.listener();
  }
  private apply(next: RoomSnapshot) {
    const prior = this.shared;
    if (
      prior &&
      (next.revision < prior.revision ||
        (next.revision === prior.revision &&
          (next.offerRevision < prior.offerRevision ||
            next.crewRevision < prior.crewRevision)))
    )
      return;
    if (prior && JSON.stringify(prior) === JSON.stringify(next)) return;
    this.shared = next;
    this.recordEnding();
    if (this.room && next.seat === hostSeat(next))
      storeHostRoom(this.room, next.phase === "won" || next.phase === "lost");
    this.changed();
  }
  private fail(error: unknown) {
    if (error instanceof Error && error.name === "CrewEnded") {
      this.crewEnded = true;
      this.shared = undefined;
      this.notice = "";
      window.clearInterval(this.timer);
      if (this.room) storeHostRoom(this.room, true);
    }
    this.error =
      error instanceof Error ? error.message : "Could not update the voyage.";
    this.changed();
  }
  async refresh() {
    const room = this.room;
    if (
      !room ||
      this.crewEnded ||
      this.updating ||
      this.busy ||
      document.hidden ||
      this.shared?.rematchId
    )
      return;
    this.updating = true;
    try {
      const s = this.shared;
      const atHelm =
        s?.crewLaunched &&
        s.seat === s.helmSeat &&
        s.phase !== "won" &&
        s.phase !== "lost";
      const next = await readTurn(
        room,
        s ? (atHelm ? "presence" : undefined) : "seat",
      );
      const hadError = Boolean(this.error);
      this.error = "";
      this.apply(next);
      if (hadError) this.changed();
    } catch (error) {
      if (error instanceof Error && error.name === "Joining") return;
      this.fail(error);
    } finally {
      this.updating = false;
    }
  }
  private async send(action: Parameters<typeof readTurn>[1]) {
    if (!this.room || !this.shared || this.busy) return;
    this.busy = true;
    this.error = "";
    this.notice = "";
    this.changed();
    try {
      this.apply(await readTurn(this.room, action));
    } catch (error) {
      this.fail(error);
    } finally {
      this.busy = false;
      this.changed();
    }
  }
  beginPractice(scenario: PracticeScenario = "opening") {
    if (this.room || !this.setup || this.practiceActive || this.busy) return;
    const practice = practiceStart(this.roster, scenario);
    this.practiceOriginal = this.state;
    this.practiceKind = scenario;
    this.state = practice;
    this.setup = false;
    this.error = "";
    this.changed();
  }
  retryPractice() {
    if (!this.practiceActive) return;
    this.state = practiceStart(this.roster, this.practiceKind);
    this.error = "";
    this.changed();
  }
  endPractice() {
    if (!this.practiceOriginal) return;
    this.state = this.practiceOriginal;
    this.practiceOriginal = undefined;
    this.practiceKind = "opening";
    this.setup = true;
    this.error = "";
    this.changed();
  }
  solo() {
    if (this.room || !this.setup) return;
    this.run.begun = true;
    this.setup = false;
    this.error = "";
    this.save();
    this.changed();
  }
  retryDeal(mode: RetryMode = "retry") {
    if (
      this.room ||
      this.practiceActive ||
      this.busy ||
      (this.state.phase !== "won" && this.state.phase !== "lost")
    )
      return;
    this.run = repeatSavedRun(this.run, mode);
    this.state = start(
      this.run.seed,
      this.run.rulesVersion ?? 1,
      this.run.roster,
    );
    this.setup = false;
    this.error = "";
    this.notice = "";
    this.save();
    this.changed();
  }
  async endCrew() {
    if (!this.room || !this.hosting || this.busy) return;
    this.busy = true;
    this.error = "";
    this.notice = "";
    this.changed();
    try {
      await (await import("../peer/session.ts")).endVoyage(this.room);
      storeHostRoom(this.room, true);
      this.restart();
    } catch (error) {
      this.busy = false;
      this.fail(error);
    }
  }
  restart() {
    if (this.practiceActive) {
      this.endPractice();
      return;
    }
    if (this.room) {
      const harbour = new URL("./", location.href);
      if (new URLSearchParams(location.search).has("manual"))
        harbour.searchParams.set("manual", "1");
      location.replace(harbour);
      return;
    }
    this.run = newRun(this.roster, this.run.challengeId);
    this.state = start(this.run.seed, rulesVersion, this.roster);
    this.setup = true;
    this.error = "";
    this.notice = "";
    this.save();
    this.changed();
  }
  async host(players: number) {
    if (this.busy || !this.setup) return;
    this.busy = true;
    this.error = "";
    this.changed();
    try {
      await hostRoom(players, this.roster, this.challengeId);
    } catch (error) {
      this.fail(error);
      this.busy = false;
      this.changed();
    }
  }
  resume() {
    const saved = savedHostRoom();
    if (saved) location.assign(roomUrl(saved));
  }
  chooseCharacter(seat: number, character: CharacterId) {
    const shared = this.shared;
    if (shared)
      return this.send({
        seat,
        character,
        expectedCrewRevision: shared.crewRevision,
      });
    if (!this.setup || seat < 0 || seat > 2) return undefined;
    const selected = this.roster;
    if (selected.length !== 3) return undefined;
    const lineup: [CharacterId, CharacterId, CharacterId] = [...selected];
    const occupied = lineup.indexOf(character);
    if (occupied >= 0) lineup[occupied] = characterIdAt(selected, seat);
    lineup[seat] = character;
    this.run = {
      ...this.run,
      rulesVersion,
      roster: lineup,
      seed: challengeSeed(this.run.challengeId, rulesVersion) ?? this.run.seed,
    };
    this.state = start(this.run.seed, rulesVersion, lineup);
    this.save();
    this.changed();
    return undefined;
  }
  launch() {
    return this.send("launch");
  }
  acceptsOrder(expected: OrderStamp): boolean {
    if (expected === orderStamp(this.state, this.shared)) return true;
    this.notice = "The watch changed. Choose again.";
    this.changed();
    return false;
  }
  act(id: string, expected: OrderStamp) {
    if (!this.acceptsOrder(expected)) return;
    if (
      this.busy ||
      (this.practiceActive &&
        practiceGuide(this.state, this.practiceKind).complete)
    )
      return;
    const s = this.shared;
    if (s) {
      if (!s.choices.some((move) => move.id === id)) return;
      void this.send({
        moveId: id,
        expectedRevision: s.revision,
        expectedHelmSeat: s.helmSeat,
        ...(s.phase === "board"
          ? { expectedOfferRevision: s.offerRevision }
          : {}),
      });
      return;
    }
    if (
      this.room ||
      this.setup ||
      !seatMoves(this.state, 0, 1).some((move) => move.id === id)
    )
      return;
    try {
      this.notice = "";
      const next = playWithBots(this.state, id, 1);
      if (this.practiceActive) this.state = next.state;
      else this.record(next);
      this.error = "";
      this.changed();
    } catch (error) {
      this.fail(error);
    }
  }
  volunteer(seat: number, expected: OrderStamp) {
    if (!this.acceptsOrder(expected)) return undefined;
    const s = this.shared;
    if (s?.offerSeats.includes(seat))
      return this.send({
        sailor: seat,
        offer: !s.volunteers.includes(seat),
        expectedRevision: s.revision,
      });
    return undefined;
  }
  assist(seat: number, expected: OrderStamp) {
    if (!this.acceptsOrder(expected)) return undefined;
    const s = this.shared;
    if (s?.assistSeats.includes(seat))
      return this.send({
        assistSailor: seat,
        expectedRevision: s.revision,
        expectedHelmSeat: s.helmSeat,
      });
    return undefined;
  }
  takeHelm(expected: OrderStamp) {
    if (!this.acceptsOrder(expected)) return undefined;
    return this.send("helm");
  }
  signal(intent: CrewIntent | null, tide: number, phase: string) {
    const s = this.shared;
    if (
      s &&
      s.tide === tide &&
      s.phase === phase &&
      (s.phase === "cards" || s.phase === "board")
    )
      return this.send({
        tide: s.tide,
        phase: s.phase,
        signal: intent?.signal ?? null,
        ...(intent ? { position: intent.position, target: intent.target } : {}),
      });
    return undefined;
  }
  recommend(route: string, expected: OrderStamp) {
    if (!this.acceptsOrder(expected)) return undefined;
    const s = this.shared;
    if (s?.phase === "event" && s.seat !== s.courseSeat)
      return this.send({
        routeId: s.routeRecommendations[s.seat] === route ? null : route,
        expectedHelmSeat: s.helmSeat,
        expectedRevision: s.revision,
      });
    return undefined;
  }
  async exchangeCode(copy: boolean) {
    try {
      if (copy) await navigator.clipboard.writeText(exchange.code());
      else exchange.take(await navigator.clipboard.readText());
      this.notice = copy
        ? "Code copied. Send it privately."
        : "Code received. Wait for the connection.";
    } catch (error) {
      this.notice =
        error instanceof Error
          ? error.message
          : "Allow clipboard access to exchange codes.";
    }
    this.changed();
  }
  transferStatus = "";
  async transferHost(seat: number) {
    if (
      this.busy ||
      !this.room ||
      !this.shared ||
      this.shared.seat !== this.shared.helmSeat
    )
      return;
    this.busy = true;
    this.transferStatus = "Waiting for the new host to save the voyage…";
    this.changed();
    try {
      await (await import("../peer/session.ts")).transfer(seat);
    } catch (error) {
      this.busy = false;
      this.transferStatus =
        error instanceof Error
          ? error.message
          : "The transfer failed. You still host this voyage.";
      this.changed();
    }
  }
  async invite(seat: number) {
    const s = this.shared;
    const token = s?.invites.find((_, i) => inviteSeat(s, i) === seat);
    if (!s || !token) return;
    try {
      await navigator.clipboard.writeText(roomUrl({ id: s.id, token }));
      this.notice = `Private link for ${s.crew[seat]?.name ?? "your friend"} copied.`;
    } catch {
      this.notice =
        "Clipboard unavailable. Switch to Ledger view to copy the private invite manually.";
    }
    this.changed();
  }
  async rematch(mode?: RetryMode) {
    if (!this.room || !this.shared || this.busy) return;
    if (!this.shared.rematchId && !mode) return;
    if (mode && this.shared.rematchId && this.shared.rematchMode !== mode) {
      this.fail(
        new Error(
          "The crew has prepared a different deal. Join it from the report.",
        ),
      );
      return;
    }
    this.busy = true;
    this.changed();
    try {
      const id =
        this.shared.rematchId ?? (await prepareRematch(this.room, mode));
      location.assign(roomUrl({ id, token: this.room.token }));
    } catch (error) {
      this.busy = false;
      this.fail(error);
    }
  }
}
