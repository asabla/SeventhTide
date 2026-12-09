import { tableTools, tableWatch } from "./table-reading.ts";
import { endingPlan, newEnding } from "./ending-plan.ts";
import { CreatureEffects } from "./creature-effects.ts";
import { retryJoinDetail, retryModeName } from "../../shared/voyage-retry.ts";
import {
  charterObjective,
  charterRouteReading,
  charterSettlement,
} from "../charter-reading.ts";
import {
  crossingPaymentPreview,
  crossingReadings,
  type CrossingReading,
} from "../crossing-reading.ts";
import { approachCourseReading, finaleReading } from "../finale-reading.ts";
import { manualPage, manualVersion, playingGuide } from "../playing-guide.ts";
import {
  recoveryReading,
  recoveryOrder,
  recoveryCardMove,
  cutSlotReading,
  type RecoveryReading,
  type RecoveryOrder,
} from "./recovery-reading.ts";
import { bearingReadings, bearingCharterWarning } from "./bearing-reading.ts";
import {
  draftDecision,
  retainDecision,
  confirmDecision,
  refitOptions,
  type DecisionDraft,
} from "./decision-order.ts";
import { practiceScenarios } from "./practice.ts";
import { rescueObjective, specialties } from "./harbour.ts";
import { crewPlayStatus, handoffKey, waitingHumans } from "./crew-handoff.ts";
import {
  watchReceiptReadings,
  signedDelta,
  weatherOutlook,
} from "../watch-receipt.ts";
import { courseReadings } from "../course-reading.ts";
import {
  shelterTargetReading,
  watchReadings,
  watchStatus,
  watchDangerReading,
} from "../watch-reading.ts";
import { challenges, challengeInfo } from "@seventh-tide/rules";
import { reportTitle, journalSections, type JournalEntry } from "./journal.ts";
import { debrief, sailorEnding } from "./debrief.ts";
import { GameObjects } from "phaser";
import {
  characterIds,
  rigs,
  rigRulesVersion,
  finaleRulesVersion,
  rigIds,
  courseInfo,
  professions,
  professionRulesVersion,
  professionCharacter,
  characters,
  maxHull,
  coldLimit,
  survivalRules,
  counterRulesVersion,
  stormWatch,
  tideName,
  type Move,
  type CrewPlay,
  type EncounterRequirement,
  type ResourceChange,
} from "@seventh-tide/rules";
import {
  crewSignals,
  isPlanSignal,
  needSignals,
  signalMarkers,
  canTarget,
  intentLabel,
  intentPositions,
  type CrewIntent,
} from "../../shared/crew-signals.ts";
import {
  audioSettings,
  setAudioLevel,
  resetAudioLevels,
  playCue,
  playVoyageCues,
  setPursuitAmbiance,
  setSeaAtmosphere,
  toggleAudio,
} from "../sound.ts";
import { SeaWeather, TableEffects } from "./effects.ts";
import { seaState } from "./weather-plan.ts";
import {
  boardingForecast,
  endingReadings,
  raftForecast,
  stormStage,
  watchSeals,
} from "./survival-view.ts";
import {
  animationPrior,
  newPublicPlay,
  newTideResult,
  resourceImpact,
  settlementImpacts,
  SETTLEMENT_HOLD_MS,
  settlementTiming,
  publicPlayTiming,
  RESOURCE_IMPACT_STAGGER_MS,
} from "./motion-plan.ts";
import { buoyClueCue, voyageCues } from "./audio-plan.ts";
import {
  newSighting,
  sightingAccent,
  creatureReaction,
  creatureReceiptReading,
} from "./encounter-view.ts";
import { botPlanLabel, sameIntent, shortIntent } from "./crew-planning.ts";
import { playPreview } from "./play-preview.ts";
import {
  availableCourse,
  courseAction,
  confirmFatalCourse,
  noSurvivingCourse,
  draftCourse,
  retainCourse,
  type CourseDraft,
} from "./course-decision.ts";
import { VoyageSession } from "./session.ts";
import {
  projectGame,
  routeDanger,
  routeArt,
  changeText,
  equipmentKey,
  toolKey,
  signalLabels,
  type GameView,
  type Card,
  type Player,
} from "./model.ts";
import {
  WIDTH,
  HEIGHT,
  DESIGN_HEIGHT,
  TABLE_SHIFT,
  tableY,
  decisionY,
  RAIL,
  BOARD_CENTER,
  PLAY_CENTERS,
  TIDE_ROW,
  HAND_WIDTH,
  HAND_HEIGHT,
  TABLEAU_HEIGHT,
  TABLEAU_WIDTH,
  DROP_MARGIN,
  dragGrip,
  dragPosition,
  playSeatX,
  handPlaces,
  crewActionPlaces,
  spread,
  routePlaces,
  lockedCoursePlaces,
  insidePlayArea,
  pageCount,
  type Place,
} from "./layout.ts";
import {
  VoyageSurface,
  type Layer,
  ivory,
  bronze,
  muted,
  teal,
  red,
  ink,
  motion,
  motionPreference,
  setReducedMotion,
} from "./surface.ts";

type Panel =
  | "contracts"
  | "journal"
  | "chart"
  | "rules"
  | "entries"
  | "invites"
  | "roster"
  | "practice"
  | "signals"
  | "target"
  | "assist"
  | "audio"
  | "fatal-course"
  | "settlement"
  | "retry"
  | "logbook"
  | "watch-notes"
  | "crew-actions";
const blankCard: Card = {
  key: "",
  name: "",
  art: "abyss-back.webp",
  flavor: "",
  effect: "",
  cost: "",
  moves: [],
};

export class VoyageScene extends VoyageSurface {
  private session!: VoyageSession;
  private world!: Layer;
  private stage: Layer | undefined;
  private dialogLayer: Layer | undefined;
  private weather!: SeaWeather;
  private effects!: TableEffects;
  private creatureEffects!: CreatureEffects;
  private dropHovered = false;
  private drawnModal: Panel | undefined;
  private returnFocus = "";
  private view: GameView | undefined;
  private selected = "";
  private selectedTool = false;
  private modal: Panel | undefined;
  private page = 0;
  private journalEntry: JournalEntry | undefined;
  private bookTurn = 0;
  private rosterSeat = 0;
  private pending: Card | undefined;
  private dirty = true;
  private dragging = false;
  private cancelDrag: (() => void) | undefined;
  private audioOn = audioSettings().enabled;
  private assistKey = "";
  private lastPhase = "";
  private signalDraft: CrewIntent | undefined;
  private playOrigin: { x: number; y: number; key: string } | undefined;
  private focusedName = "";
  private drawnSelection = "";
  private cardSprites = new Map<string, Layer>();
  private dropGlow: GameObjects.Graphics | undefined;
  private playHeading: GameObjects.Text | undefined;
  private watchStrip: Layer | undefined;
  private dropGuide: GameObjects.Graphics | undefined;
  private forecastMarks: GameObjects.Graphics | undefined;
  private renderPlaySlot: ((card: Card | undefined) => void) | undefined;
  private routePreview = "";
  private decisionDraft: DecisionDraft | undefined;
  private courseDraft: CourseDraft | undefined;
  private fatalCourse = "";
  private settlementSerial = 0;
  private settlementAutomatic = false;

  constructor() {
    super("seventh-tide");
  }
  preload() {
    this.loadArt();
  }
  create() {
    document.getElementById("loading")?.remove();
    this.world = this.add.container(0, 0);
    this.image(this.world, "abyss-chart.webp", 0, 0, WIDTH, HEIGHT, false);
    this.weather = new SeaWeather(this);
    this.effects = new TableEffects(this);
    this.creatureEffects = new CreatureEffects(this);
    this.session = new VoyageSession();
    this.session.subscribe(() => {
      this.dirty = true;
    });
    this.input.dragDistanceThreshold = 7;
    const canvas = this.game.canvas;
    const portraitPrompt = matchMedia(
      "(orientation: portrait) and (max-width: 759px)",
    );
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Seventh Tide. Press F2 for the accessible ledger.",
    );
    canvas.focus();
    this.input.keyboard?.on("keydown-TAB", (e: KeyboardEvent) => {
      if (portraitPrompt.matches) return;
      e.preventDefault();
      const n = this.controls.length;
      if (!n) return;
      const previous = this.controls[this.focus];
      const step = e.shiftKey ? -1 : 1;
      let next =
        this.focus < 0 ? (step < 0 ? n - 1 : 0) : (this.focus + step + n) % n;
      for (let tries = 0; tries < n; tries++) {
        if (this.controls[next]?.enabled()) break;
        next = (next + step + n) % n;
      }
      if (!this.controls[next]?.enabled()) return;
      previous?.highlight(false);
      this.focus = next;
      this.controls[this.focus]?.highlight(true);
      this.focusedName = this.controls[this.focus]?.name ?? "";
      this.drawFocus();
    });
    const key = (e: KeyboardEvent) => {
      if (portraitPrompt.matches) return;
      e.preventDefault();
      if (!e.repeat) this.controls[this.focus]?.activate();
    };
    this.input.keyboard?.on("keydown-ENTER", key);
    this.input.keyboard?.on("keydown-SPACE", key);
    this.input.keyboard?.on("keyup-ESC", () => {
      if (this.cancelDrag) {
        this.cancelDrag();
        return;
      }
      if (this.modal) {
        this.close();
        return;
      }
      this.selected = "";
      this.selectedTool = false;
      if (this.courseDraft) {
        const course = this.view?.routes.find(
          ({ id }) => id === this.courseDraft?.id,
        );
        this.focusedName = course ? `Select ${course.name}` : "";
      }
      this.courseDraft = undefined;
      if (this.decisionDraft) {
        const move = this.view?.moves.find(
          ({ id }) => id === this.decisionDraft?.id,
        );
        this.focusedName = move ? `Select ${move.name}` : "";
      }
      this.decisionDraft = undefined;
      this.dirty = true;
    });
    this.input.keyboard?.on("keydown-F2", () => this.ledger());
    const cancel = () => {
      this.inputEpoch++;
      this.cancelDrag?.();
    };
    window.addEventListener("blur", cancel);
    canvas.addEventListener("pointercancel", cancel);
    canvas.addEventListener("touchcancel", cancel);
    this.scale.on("resize", cancel);
    window.addEventListener("orientationchange", cancel);
    portraitPrompt.addEventListener("change", cancel);
    this.events.once("shutdown", () => {
      this.session.dispose();
      window.removeEventListener("blur", cancel);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("touchcancel", cancel);
      this.scale.off("resize", cancel);
      window.removeEventListener("orientationchange", cancel);
      portraitPrompt.removeEventListener("change", cancel);
    });
    this.draw();
  }
  override update(t: number, dt: number) {
    if (this.dirty && !this.dragging && !this.locked) this.draw();
    this.weather.update(dt, this.view, motion());
    this.effects.update(
      dt,
      motion() && (!this.modal || this.modal === "settlement"),
    );
    this.creatureEffects.update(
      dt,
      motion() && (!this.modal || this.modal === "settlement"),
      this.modal === "settlement",
    );
    if (
      motion() &&
      this.selected &&
      !this.dragging &&
      !this.locked &&
      !this.dropHovered
    )
      this.dropGlow?.setAlpha(0.65 + 0.25 * Math.sin(t / 280));
  }
  private ledger() {
    if (this.session.practiceActive) this.session.endPractice();
    const url = new URL("ledger.html", location.href);
    url.search = location.search;
    url.hash = location.hash;
    url.searchParams.set("presentation", "ledger");
    location.assign(url);
  }
  private open(panel: Panel) {
    this.settlementSerial++;
    this.settlementAutomatic = false;
    if (panel === "entries" || panel === "rules" || panel === "chart")
      playCue("page");
    if (!this.modal) this.returnFocus = this.focusedName;
    this.modal = panel;
    if (panel === "signals")
      this.signalDraft = this.view?.crew[this.view.me]?.intention ?? undefined;
    this.journalEntry = undefined;
    this.page = panel === "rules" && this.view ? manualPage(this.view) : 0;
    this.focusedName = "";
    this.dirty = true;
  }
  private close() {
    this.settlementSerial++;
    this.settlementAutomatic = false;
    this.modal = undefined;
    this.pending = undefined;
    this.fatalCourse = "";
    this.focusedName = this.returnFocus;
    this.returnFocus = "";
    this.dirty = true;
    playCue("latch");
  }
  private refreshView() {
    const s = this.session;
    return projectGame({
      state: s.state,
      practiceActive: s.practiceActive,
      practiceScenario: s.practiceScenario,
      challengeId: s.challengeId,
      shared: s.shared,
      setup: s.setup,
      online: Boolean(s.room),
      resume: s.resumeAvailable,
      busy: s.busy,
      error: s.error,
      notice: s.notice,
    });
  }
  private draw() {
    this.dirty = false;
    const v = this.refreshView();
    const previousOrder = this.view?.order;
    const prior = animationPrior(this.view, v);
    if (this.view && !prior) {
      this.effects.reset();
      this.creatureEffects.reset();
    }
    this.view = v;
    const phase = `${v.mode}:${v.tide}`;
    const changed = phase !== this.lastPhase;
    this.lastPhase = phase;
    if (v.error || (changed && v.mode !== "event" && v.mode !== "cards"))
      this.playOrigin = undefined;
    if (changed) {
      this.selected = "";
      this.selectedTool = false;
      this.pending = undefined;
      this.fatalCourse = "";
      this.courseDraft = undefined;
      if (
        this.modal === "target" ||
        this.modal === "assist" ||
        this.modal === "signals" ||
        this.modal === "roster" ||
        this.modal === "fatal-course" ||
        this.modal === "watch-notes" ||
        this.modal === "crew-actions"
      ) {
        this.modal = undefined;
        this.returnFocus = "";
        this.focusedName = "";
      }
    }
    if (
      v.mode !== "cards" ||
      ![...v.hand, ...v.tools].some(
        (c) => c.key === this.selected && c.moves.length,
      )
    ) {
      this.selected = "";
      this.selectedTool = false;
    }
    this.courseDraft = retainCourse(v, this.courseDraft);
    this.decisionDraft = retainDecision(v, this.decisionDraft);
    if (this.modal === "fatal-course" && !this.courseDraft) {
      this.modal = undefined;
      this.fatalCourse = "";
      this.focusedName = "";
      this.returnFocus = "";
    }
    if (this.pending && previousOrder !== v.order) {
      this.pending = undefined;
      if (this.modal === "target") this.close();
    }
    if (this.pending) {
      const current = [...v.hand, ...v.tools].find(
        (card) => card.key === this.pending?.key,
      );
      if (!current?.moves.length) {
        this.pending = undefined;
        if (this.modal === "target") this.modal = undefined;
      } else this.pending = current;
    }
    const assistKey = handoffKey(v);
    if (assistKey !== this.assistKey) {
      this.assistKey = assistKey;
      if (this.modal === "assist") this.close();
    }
    const settled = newTideResult(prior, v);
    // A terminal result is its own event. Present the ending immediately;
    // the same exact receipt remains a deliberate control on that scene.
    if (
      settled &&
      v.receipt &&
      !this.modal &&
      !v.practice?.complete &&
      v.mode !== "won" &&
      v.mode !== "lost"
    ) {
      this.open("settlement");
      this.settlementAutomatic = true;
      this.dirty = false;
      this.focusedName = "Continue";
      const serial = this.settlementSerial;
      this.time.delayedCall(SETTLEMENT_HOLD_MS, () => {
        if (this.modal === "settlement" && this.settlementSerial === serial)
          this.close();
      });
    }
    if (this.stage) {
      this.stopTweens(this.stage);
      this.stage.destroy(true);
    }
    this.controls = [];
    this.focus = -1;
    this.cardSprites.clear();
    this.dropGlow = undefined;
    this.dropGuide = undefined;
    this.forecastMarks = undefined;
    this.renderPlaySlot = undefined;
    this.routePreview = "";
    this.dropHovered = false;
    this.playHeading = undefined;
    this.watchStrip = undefined;
    const p = this.add.container(0, 0);
    this.stage = p;
    this.header(p, v, prior);
    const content = this.add.container(0, 0);
    p.add(content);
    if (v.mode === "join" || v.mode === "setup" || v.mode === "lobby") {
      content.setScale(0.9).setPosition(80, 9);
      if (v.mode === "join") this.join(content, v);
      else this.muster(content, v);
    } else {
      const terminal =
        !v.practice?.complete && (v.mode === "won" || v.mode === "lost");
      if (!terminal) this.instruments(p, v, prior);
      this.forecastMarks = this.add.graphics();
      p.add(this.forecastMarks);
      if ((v.mode !== "won" && v.mode !== "lost") || v.practice?.complete)
        this.encounter(p, v, prior);

      if (v.practice?.complete) {
        content.setY(-TABLE_SHIFT);
        this.practiceFinish(content, v);
      } else {
        if (!terminal) content.setY(-TABLE_SHIFT);
        switch (v.mode) {
          case "salvage":
            this.salvage(content, v, changed);
            break;
          case "chart":
            this.navigation(content, v, changed);
            break;
          case "board":
            this.boarding(content, v, changed, prior);
            break;
          case "cards":
            this.playing(content, v, changed, prior);
            break;
          case "event":
            this.resolution(content, v, prior);
            break;
          case "recover":
            this.recovery(content, v, changed);
            break;
          case "won":
          case "lost":
            content.setX(-140);
            this.ending(content, v, prior);
            break;
        }
      }
    }
    if (v.error || v.message) {
      const message = v.error || v.message;
      this.rect(
        p,
        320,
        83,
        1230,
        44,
        0x271c1a,
        0.97,
        6,
        v.error ? 0xc56c50 : 0x927d50,
      );
      this.label(p, message, 935, 92, 1190, {
        center: true,
        size: 20,
        color: v.error ? red : ivory,
        maxHeight: 36,
      });
    }
    if (v.busy) {
      this.image(p, "marker-anchor.webp", 800, 25, 22, 22, false);
      this.tag(p, "Sending play…", 829, 30, 180, muted);
    }
    this.dialogLayer = undefined;
    if (this.modal) {
      this.dialogLayer = this.add.container(0, 0);
      p.add(this.dialogLayer);
      this.dialog(this.dialogLayer, v);
      if (motion() && this.drawnModal !== this.modal) {
        this.dialogLayer.setAlpha(0.45);
        this.tweens.add({
          targets: this.dialogLayer,
          alpha: 1,
          duration: 210,
          ease: "Sine.easeOut",
        });
      }
    }
    this.drawnModal = this.modal;
    this.focus = this.controls.findIndex(
      (c) => c.name === this.focusedName && c.enabled(),
    );
    if (this.modal && this.returnFocus && this.focus < 0) {
      this.focus = this.controls.findIndex((c) => c.enabled());
      this.focusedName = this.controls[this.focus]?.name ?? "";
    }
    if (this.focus >= 0) this.controls[this.focus]?.highlight(true);
    this.drawFocus();
    this.drawnSelection = this.selected;
    if (
      changed &&
      motion() &&
      v.mode !== "cards" &&
      v.mode !== "won" &&
      v.mode !== "lost"
    ) {
      const homeY = content.y;
      content.setAlpha(0.55).setY(homeY + 9);
      this.tweens.add({
        targets: content,
        alpha: 1,
        y: homeY,
        duration: 270,
        ease: "Cubic.easeOut",
      });
    }
    if (seaState(prior) !== seaState(v) || !prior) {
      setSeaAtmosphere(seaState(v));
    }
    if (
      changed ||
      prior?.pursuit !== v.pursuit ||
      prior?.sighting?.state !== v.sighting?.state
    ) {
      const pursuit = v.sighting
        ? v.sighting.state === "diverted"
          ? "drawn-off"
          : v.sighting.adverse
            ? "closing"
            : "following"
        : v.pursuit;
      setPursuitAmbiance(
        v.mode !== "won" &&
          v.mode !== "lost" &&
          (pursuit === "closing" ||
            pursuit === "following" ||
            pursuit === "drawn-off")
          ? pursuit
          : undefined,
        v.creature,
      );
    }
    if (motion() && prior) {
      const result = newTideResult(prior, v);
      if (result && !newEnding(prior, v)) {
        const index = prior.routes.findIndex((r) => r.name === result.choice);
        const locked = prior.requirements.filter(
          (r) =>
            r.route &&
            r.state === "locked" &&
            !prior.routes.some(({ id }) => id === r.id),
        ).length;
        const place = routePlaces(prior.routes.length, locked)[index];
        const source = {
          x: place?.x ?? BOARD_CENTER,
          y: tableY(place?.y ?? 500),
        };
        this.effects.burst(source.x, source.y, 0xd9bd7b, "stamp");

        this.effects.burst(
          source.x,
          source.y,
          result.raftCold === 1 ? 0x9cb8c4 : 0xd4bd83,
          "water",
        );
        settlementImpacts(prior, v).forEach((change, i) => {
          const impact = resourceImpact(change);
          if (!impact) return;
          const color =
            change.resource === "cold" && change.amount > 0
              ? 0xa1c6d4
              : impact.favorable
                ? 0xc2d8a7
                : 0xd28c69;
          const timing = settlementTiming(i);
          this.effects.flow(source, impact.destination, color, timing.flow);
          this.effects.burst(
            impact.destination.x,
            impact.destination.y,
            color,
            change.resource === "cold" && change.amount > 0 ? "frost" : "stamp",
            timing.impact,
          );
        });
        if (result.raftCold === -1)
          this.effects.burst(
            RAIL.brace.x,
            RAIL.brace.y,
            0xc4d6a1,
            "shelter",
            380,
          );
      }
    }
    const reaction = creatureReaction(prior, v);
    if (
      reaction &&
      motion() &&
      (this.modal !== "settlement" || creatureReceiptReading(v))
    )
      this.creatureEffects.start(reaction, this.modal === "settlement");
    playVoyageCues(voyageCues(prior, v));
  }
  private header(p: Layer, v: GameView, prior?: GameView) {
    this.rect(p, 0, 0, WIDTH, 82, 0x061719, 0.95, 0);
    this.rule(p, 0, 80, WIDTH, 0x9c845a, 0.8);
    if (v.mode === "setup") {
      this.tag(p, "North Atlantic · 1898", 34, 34, 270, bronze);
    } else {
      this.label(p, "SEVENTH TIDE", 29, 17, 295, {
        bold: true,
        size: 30,
        color: bronze,
      });
      this.tag(p, "North Atlantic · 1898", 32, 54, 270, muted);
    }
    if (v.mode !== "setup" && v.mode !== "lobby" && v.mode !== "join") {
      const g = this.add.graphics();
      p.add(g);
      const tide = v.practice
        ? v.practice.step
        : v.mode === "salvage" || v.mode === "chart"
          ? 0
          : Math.min(v.tide, 7);
      const seals = watchSeals(v);
      const stage = stormStage(v);
      const sealTint =
        stage === "open" || v.practice
          ? 0xc8a465
          : stage === "crossing"
            ? 0xe2c07a
            : 0x9fbdbb;
      const haloTint =
        stage === "open" || v.practice
          ? 0xf2cc84
          : stage === "crossing"
            ? 0xf6d49a
            : 0xcfdbd9;
      // Reserve a fixed span for all eight seals, even with six header tools.
      const firstSeal = 350,
        spacing = 48;
      const end = firstSeal + (seals.length - 1) * spacing;
      g.lineStyle(2, 0x6e674d, 0.8).lineBetween(firstSeal, 31, end, 31);
      if (tide > 1)
        g.lineStyle(3, 0xbb9251, 0.8).lineBetween(
          firstSeal,
          31,
          firstSeal +
            (Math.min(v.practice?.step ?? v.tide, seals.length) - 1) * spacing,
          31,
        );
      for (const { watch, label, crossing, current, done } of seals) {
        const x = firstSeal + (watch - 1) * spacing;
        g.fillStyle(0x061015, 0.9).fillCircle(x, 33, current ? 19 : 15);
        g.fillStyle(
          current ? sealTint : done ? 0x5d6247 : 0x173337,
          1,
        ).fillCircle(x, 31, current ? 17 : 13);
        g.lineStyle(
          current ? 2 : 1.3,
          current ? 0xf4d293 : 0x88734e,
          0.9,
        ).strokeCircle(x, 31, current ? 18 : 14);
        if (current) {
          const halo = this.add.graphics();
          p.add(halo);
          halo
            .setPosition(x, 31)
            .lineStyle(1, haloTint, 0.7)
            .strokeCircle(0, 0, 22);
          if (motion() && prior && prior.tide !== v.tide) {
            const pulse = this.add.graphics();
            p.add(pulse);
            pulse
              .setPosition(x, 31)
              .lineStyle(2, haloTint, 1)
              .strokeCircle(0, 0, 19);
            this.tweens.add({
              targets: pulse,
              scale: 1.7,
              alpha: 0,
              duration: 650,
              ease: "Cubic.easeOut",
              onComplete: () => pulse.destroy(),
            });
          }
        }
        if (done) this.image(p, "marker-check.webp", x - 9, 22, 18, 18, false);
        else if (crossing)
          this.image(p, "marker-anchor.webp", x - 10, 20, 20, 20, false);
        else
          this.label(p, label, x, 20, 30, {
            center: true,
            bold: true,
            color: current ? "#182a29" : muted,
            size: 18,
          });
      }
      const phaseLabel =
        v.mode === "cards"
          ? v.acted.includes(v.me)
            ? "WAIT FOR CREW"
            : "MAKE YOUR PLAY"
          : v.mode === "event"
            ? v.me === v.courseSeat
              ? "CHOOSE COURSE"
              : "RECOMMEND COURSE"
            : v.mode === "board"
              ? v.me === v.helm
                ? "CHOOSE SWIMMER"
                : "BOARDING"
              : v.mode === "recover"
                ? "EQUIPMENT DECISION"
                : v.mode === "won"
                  ? "SAFE ASHORE"
                  : v.mode === "lost"
                    ? "VOYAGE LOST"
                    : v.mode === "chart"
                      ? "CHART COURSE"
                      : "SALVAGE";
      const phaseText = this.tag(
        p,
        v.practice
          ? `PRACTICE · ${v.practice.step}/${v.practice.steps} · ${v.practice.label}`
          : `${tide ? (v.tide === 8 ? "VII · CROSSING" : v.tide === 7 && survivalRules(v) ? "VII · BREAKERS" : `TIDE ${tide} / VII`) : "PROLOGUE"} · ${phaseLabel}`,
        (firstSeal + end) / 2,
        54,
        470,
        ivory,
        true,
      );
      if (
        motion() &&
        prior &&
        (prior.mode !== v.mode || prior.tide !== v.tide)
      ) {
        phaseText.setAlpha(0.35);
        this.tweens.add({
          targets: phaseText,
          alpha: 1,
          duration: 350,
          ease: "Sine.easeOut",
        });
      }
    }
    if (
      v.receipt &&
      v.result &&
      !v.practice &&
      v.mode !== "won" &&
      v.mode !== "lost" &&
      v.mode !== "cards"
    ) {
      this.button(
        p,
        "Last watch",
        780,
        13,
        203,
        55,
        () => this.open("settlement"),
        { art: "mast-entries.webp", small: true },
      );
    }
    if (v.mode === "event" && (v.requirements.length || v.clue || v.forecast)) {
      this.button(
        p,
        "Watch notes",
        998,
        13,
        205,
        55,
        () => this.open("watch-notes"),
        { art: "marker-card.webp", small: true },
      );
    }
    const tools = [
      {
        label: "Exit drill",
        art: "mast-practice.webp",
        fn: () => this.session.endPractice(),
        show: Boolean(v.practice),
      },
      {
        label: "Signals",
        art: "mast-pennant.webp",
        fn: () => this.open("signals"),
        show: v.online && (v.mode === "board" || v.mode === "cards"),
      },
      {
        label: "Logbook",
        art: "mast-entries.webp",
        fn: () => this.open("logbook"),
        show: true,
      },
    ].filter((t) => t.show);
    const left = WIDTH - 22 - tools.length * 172;
    tools.forEach((tool, i) => {
      const x = left + i * 172;
      const plate = this.add.container(0, 0);
      p.add(plate);
      const medallion = this.add.graphics();
      plate.add(medallion);
      const draw = (hover: boolean) => {
        medallion.clear();
        medallion.fillStyle(0x010b0c, 0.7).fillCircle(x + 24, 43, 27);
        medallion
          .fillStyle(hover ? 0x51432d : 0x152d2c, 1)
          .fillCircle(x + 24, 39, 25);
        medallion
          .lineStyle(1.5, hover ? 0xe7c07c : 0x8c7851, 0.9)
          .strokeCircle(x + 24, 39, 25);
        medallion.lineStyle(1, 0x4d5a4b, 0.9).strokeCircle(x + 24, 39, 21);
      };
      draw(false);
      this.image(plate, tool.art, x + 5, 19, 38, 38, false);
      const t = this.label(plate, tool.label, x + 56, 26, 110, {
        size: 19,
        bold: true,
        color: ivory,
      });
      const underline = this.rule(
        plate,
        x + 55,
        52,
        68,
        0xc4a16a,
        0.9,
      ).setVisible(false);
      this.zone(plate, x - 4, 7, 168, 64, tool.label, tool.fn, (on) => {
        draw(on);
        t.setColor(on ? bronze : ivory);
        underline.setVisible(on);
      });
    });
  }
  private instruments(p: Layer, v: GameView, prior?: GameView) {
    this.metal(p, 24, 94, 270, 780);
    const charter = charterObjective(v.challengeId, v.course);
    this.tag(
      p,
      charter?.name.toUpperCase() ?? "RAFT INSTRUMENTS",
      159,
      charter ? 98 : 102,
      236,
      bronze,
      true,
    );
    if (charter) {
      this.label(
        p,
        charter.wrongBearing
          ? charter.short.replace("Rescue · ", "Wrong bearing · ")
          : charter.short,
        159,
        118,
        235,
        {
          center: true,
          bold: true,
          size: 18,
          maxHeight: 22,
          color: charter.wrongBearing ? red : ivory,
        },
      );
    }
    this.rule(p, 47, 141, 224, 0xa08a60, 0.7);
    // The hull gauge is a segmented brass instrument rather than a webpage meter.
    this.dial(
      p,
      159,
      RAIL.hull.y,
      49,
      v.hull,
      maxHull,
      v.hull <= 1 ? 0xcd6e50 : 0xc3a976,
      prior?.hull,
    );
    this.image(p, "marker-hull.webp", 148, 146, 22, 22, false);
    const hull = this.label(p, String(v.hull) + "/" + maxHull, 159, 164, 170, {
      center: true,
      bold: true,
      size: 34,
      color: v.hull <= 1 ? red : ivory,
    });
    this.tag(p, "HULL", 159, 205, 130, muted, true);
    if (v.hull <= 1 && v.mode !== "lost") {
      this.image(p, "marker-warning.webp", 55, 229, 20, 20, false);
      this.tag(
        p,
        v.watch?.hullNeeded ? "Repair before settlement" : "Hull critical",
        81,
        230,
        176,
        red,
      );
    }
    this.rect(p, 48, 255, 222, 61, 0x081719, 0.79, 6, 0x6b7a61);
    if (survivalRules(v)) {
      this.image(p, "marker-brace.webp", 65, 270, 28, 28, false);
      this.tag(p, "BRACE", 105, 275, 100, muted);
    } else {
      this.image(p, "marker-brace.webp", 61, 266, 38, 38, false);
      this.tag(p, "BRACE", 105, 275, 100, muted);
    }
    const brace = this.label(p, String(v.brace), 223, 260, 70, {
      center: true,
      bold: true,
      size: 44,
      color: teal,
    });
    if (v.rig) {
      this.image(p, "rig-" + v.rig + ".webp", 45, 324, 23, 23, true);
      this.tag(p, rigs[v.rig].name.toUpperCase(), 76, 326, 192, teal);
    } else this.rule(p, 44, 328, 230);
    this.tag(p, "THE CREW", 45, 348, 230);
    v.crew.forEach((s, i) => {
      const y = RAIL.crewY(i);
      const local = s.seat === v.me;
      this.rect(
        p,
        37,
        y - 8,
        244,
        137,
        local ? 0x1d3e3a : 0x091c1d,
        local ? 0.68 : 0.43,
        6,
        local ? 0x9a9c74 : undefined,
      );
      this.portrait(p, `${s.id}-badge.webp`, 43, y, 66);
      this.label(p, s.name, 121, y + 2, 147, {
        bold: true,
        size: 30,
        maxHeight: 35,
      });
      const status =
        v.mode === "won"
          ? local
            ? "YOU · ASHORE"
            : "ASHORE"
          : v.mode === "lost"
            ? "NOT RESCUED"
            : s.seat === v.swimmer
              ? s.seat === v.me
                ? "YOU · WATER"
                : "IN WATER"
              : s.seat === v.helm && v.online
                ? s.seat === v.me
                  ? "YOU · HELM"
                  : "HELM"
                : s.role;
      const statusMarker =
        v.mode === "won"
          ? "check"
          : v.mode === "lost"
            ? "warning"
            : s.seat === v.swimmer
              ? "water"
              : s.seat === v.helm && v.online
                ? "helm"
                : undefined;
      if (statusMarker)
        this.image(
          p,
          `marker-${statusMarker}.webp`,
          120,
          y + 36,
          20,
          20,
          false,
        );
      this.tag(
        p,
        status,
        statusMarker ? 144 : 121,
        y + 36,
        statusMarker ? 125 : 151,
        v.mode === "won"
          ? teal
          : v.mode === "lost" && s.cold >= coldLimit
            ? red
            : s.seat === v.swimmer
              ? teal
              : muted,
      );
      const before = prior?.crew[i];
      this.image(p, "marker-cold.webp", 46, y + 73, 22, 22, false);
      const rationIcon = this.image(
        p,
        "marker-ration.webp",
        171,
        y + 73,
        22,
        22,
        false,
      );
      if (before && before.ration !== s.ration && motion()) {
        const x = rationIcon.x,
          ry = rationIcon.y;
        rationIcon.setPosition(x - 4, ry - 4).setDisplaySize(30, 30);
        this.tweens.add({
          targets: rationIcon,
          x,
          y: ry,
          displayWidth: 22,
          displayHeight: 22,
          duration: 420,
          ease: "Back.easeOut",
        });
      }
      const cold = this.label(
        p,
        `${s.cold}/${coldLimit} cold`,
        72,
        y + 74,
        150,
        {
          size: 22,
          color: s.cold >= 4 ? red : ivory,
          bold: true,
        },
      );
      const ration = this.label(p, `${s.ration}`, 195, y + 74, 80, {
        size: 24,
        color: bronze,
        bold: true,
      });
      this.meter(
        p,
        46,
        y + 102,
        226,
        s.cold,
        coldLimit,
        s.cold >= 4 ? 0xd56a50 : s.cold === 3 ? 0xbba16d : 0x6e9a9e,
        before?.cold,
      );
      const warmth = v.watch?.warmthNeeded[i] ?? 0;
      if (warmth > 0) {
        this.tag(p, `NEEDS ${warmth} WARMTH`, 121, y + 57, 153, red);
      }
      if (before && motion()) {
        if (before.cold !== s.cold) {
          this.pulse(cold, before.cold - s.cold);
          this.resourceDelta(
            p,
            101,
            y + 55,
            s.cold - before.cold,
            s.cold < before.cold,
            18,
          );
        }
        if (before.ration !== s.ration)
          this.pulse(ration, s.ration - before.ration);
      }
      if (s.cold >= coldLimit - 1 && v.mode !== "lost" && v.mode !== "won") {
        this.image(p, "marker-warning.webp", 93, y + 45, 20, 20, false);
      }
      if (s.signal && !(v.mode === "cards" && s.botPlan)) {
        this.image(p, "marker-flag.webp", 46, y + 117, 19, 19, false);
        this.label(p, s.signal, 69, y + 118, 202, {
          size: 15,
          bold: true,
          color: bronze,
          maxHeight: 20,
        });
      }
    });
    if (this.assistKey)
      this.button(
        p,
        v.helmAway
          ? "Helm unattended"
          : v.mode === "event"
            ? "Course handoff"
            : "Crew handoff",
        40,
        817,
        238,
        50,
        () => this.open("assist"),
        { small: true, art: "marker-helm.webp" },
      );
    if (prior && motion()) {
      if (prior.hull !== v.hull) {
        const d = v.hull - prior.hull;
        this.pulse(hull, d);
        this.resourceDelta(p, 159, 222, d, d > 0, 25);
      }
      if (prior.brace !== v.brace) {
        const d = v.brace - prior.brace;
        this.pulse(brace, d);
        this.resourceDelta(p, 175, 273, d, d > 0, 20);
      }
    }
  }
  private showRouteForecast(
    v: GameView,
    route: GameView["routes"][number] | undefined,
  ) {
    const changes: ResourceChange[] = [];
    if (route) {
      changes.push(
        {
          sailor: null,
          resource: "hull",
          amount: route.forecast.hull - v.hull,
        },
        {
          sailor: null,
          resource: "brace",
          amount: -(route.breakdown.blocked + route.breakdown.braceSpent),
        },
      );
      v.crew.forEach((s, i) => {
        const next = route.forecast.cold[i];
        if (next !== undefined)
          changes.push({ sailor: i, resource: "cold", amount: next - s.cold });
        if (s.seat === v.swimmer)
          changes.push({
            sailor: i,
            resource: "ration",
            amount:
              route.forecast.ration -
              (route.forecast.pursuitRation ?? 0) -
              (route.forecast.rationSpent ?? 0),
          });
      });
    }
    this.showResourceForecast(v, changes);
  }
  private showResourceForecast(
    v: GameView,
    changes: readonly ResourceChange[],
  ) {
    const g = this.forecastMarks;
    if (!g) return;
    g.clear();
    const mark = (
      x: number,
      y: number,
      w: number,
      h: number,
      danger: boolean,
    ) => {
      const color = danger ? 0xe39b7b : 0xb9d0aa;
      g.lineStyle(2, color, 0.95).strokeRoundedRect(x, y, w, h, 5);
      g.fillStyle(color, 0.95).fillTriangle(
        x + w - 1,
        y + 5,
        x + w - 10,
        y + 5,
        x + w - 1,
        y + 14,
      );
    };
    for (const change of changes) {
      const impact = resourceImpact(change);
      if (!impact) continue;
      const danger = !impact.favorable;
      if (change.resource === "hull") {
        mark(...RAIL.hull.bounds, danger);
      } else if (change.resource === "brace") {
        mark(...RAIL.brace.bounds, danger);
      } else if (change.sailor !== null) {
        const i = change.sailor,
          s = v.crew[i];
        if (!s) continue;
        if (change.resource === "ration") {
          mark(170, RAIL.crewY(i) + 70, 100, 30, danger);
          continue;
        }
        mark(42, RAIL.crewY(i) + 70, 124, 30, danger);
        const next = s.cold + change.amount;
        const width = (226 - (coldLimit - 1) * 5) / coldLimit;
        for (
          let segment = Math.min(s.cold, next);
          segment < Math.min(coldLimit, Math.max(s.cold, next));
          segment++
        ) {
          const x = 46 + segment * (width + 5),
            y = RAIL.crewY(i) + 102;
          g.lineStyle(2, danger ? 0xe39b7b : 0xb3d7b5, 1)
            .strokeRoundedRect(x, y, width, 13, 2)
            .lineBetween(x + 4, y + 10, x + width - 4, y + 3);
        }
      }
    }
  }
  private showPlayForecast(v: GameView, card: Card | undefined) {
    const preview = playPreview(v, card);
    this.showResourceForecast(
      v,
      preview?.kind === "readings" ? preview.readings.map((r) => r.change) : [],
    );
  }
  private meter(
    p: Layer,
    x: number,
    y: number,
    w: number,
    num: number,
    max: number,
    color: number,
    previous?: number,
  ) {
    const gap = 5,
      bw = (w - (max - 1) * gap) / max;
    this.rect(p, x - 3, y - 3, w + 6, 19, 0x060f10, 0.85, 4, 0x425951);
    for (let i = 0; i < max; i++) {
      const left = x + i * (bw + gap);
      this.rect(p, left, y, bw, 13, i < num ? color : 0x173135, 1, 2, 0x536c65);
      if (i < num) this.rule(p, left + 2, y + 2, bw - 4, 0xf4e7b5, 0.27);
      if (previous !== undefined && i < num !== i < previous && motion()) {
        const flash = this.rect(
          p,
          left,
          y,
          bw,
          13,
          num > previous ? 0xeab08b : 0xb5ded2,
          0.92,
          2,
        );
        this.tweens.add({
          targets: flash,
          alpha: 0,
          delay: Math.abs(i - previous) * 55,
          duration: 650,
          ease: "Cubic.easeOut",
          onComplete: () => flash.destroy(),
        });
      }
    }
  }
  private dial(
    p: Layer,
    x: number,
    y: number,
    radius: number,
    value: number,
    max: number,
    color: number,
    previous?: number,
  ) {
    const g = this.add.graphics();
    p.add(g);
    g.fillStyle(0x081919, 0.93).fillCircle(x, y, radius + 9);
    g.lineStyle(2, 0x947a53, 0.95).strokeCircle(x, y, radius + 9);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12;
      const inner = radius + 4,
        outer = radius + 8;
      g.lineStyle(1, 0xceb581, i % 3 === 0 ? 0.9 : 0.35).lineBetween(
        x + Math.cos(a) * inner,
        y + Math.sin(a) * inner,
        x + Math.cos(a) * outer,
        y + Math.sin(a) * outer,
      );
    }
    g.lineStyle(1, 0x536c62, 0.9).strokeCircle(x, y, radius - 13);
    for (let i = 0; i < max; i++) {
      const from = -Math.PI * 0.98 + (i * Math.PI * 1.96) / max;
      const to = from + (Math.PI * 1.96) / max - 0.1;
      g.lineStyle(11, i < value ? color : 0x233d3d, 1);
      g.beginPath();
      g.arc(x, y, radius - 2, from, to);
      g.strokePath();
      if (previous !== undefined && motion() && i < value !== i < previous) {
        const change = this.add.graphics();
        p.add(change);
        change.lineStyle(12, value > previous ? 0xb5e3b8 : 0xe48a63, 0.98);
        change.beginPath();
        change.arc(x, y, radius - 2, from, to);
        change.strokePath();
        this.tweens.add({
          targets: change,
          alpha: 0,
          duration: 760,
          delay: Math.abs(i - previous) * 60,
          ease: "Sine.easeOut",
          onComplete: () => change.destroy(),
        });
      }
      if (i < value) {
        g.lineStyle(2, 0xf3d5a0, 0.58);
        g.beginPath();
        g.arc(x, y, radius + 2, from, to);
        g.strokePath();
      }
    }
  }
  private resourceDelta(
    p: Layer,
    x: number,
    y: number,
    amount: number,
    favorable: boolean,
    size = 22,
  ) {
    if (!motion() || !amount) return;
    const text = this.label(
      p,
      `${amount > 0 ? "+" : "−"}${Math.abs(amount)}`,
      x,
      y,
      64,
      {
        center: true,
        size,
        bold: true,
        color: favorable ? teal : red,
      },
    ).setAlpha(0.98);
    this.tweens.add({
      targets: text,
      y: y - 9,
      alpha: 0,
      delay: 440,
      duration: 460,
      ease: "Sine.easeIn",
      onComplete: () => text.destroy(),
    });
  }
  private pulse(label: GameObjects.Text, delta: number) {
    const color = label.style.color;
    label.setScale(1.14).setColor(delta > 0 ? teal : red);
    this.tweens.add({
      targets: label,
      scale: 1,
      duration: 380,
      ease: "Back.easeOut",
      onComplete: () => {
        if (label.active) label.setColor(color);
      },
    });
  }
  private encounter(p: Layer, v: GameView, prior?: GameView) {
    // One encounter stage. The scene is a painted cut-in, not a web page header.
    const x = 320,
      y = 91,
      w = 1235,
      h = 108;
    const artChanged = prior && prior.art !== v.art && prior.mode !== "join";
    const sighting = v.sighting;
    const reveal = newSighting(prior, v);
    if (artChanged && motion()) {
      const previousArt = this.fadedArt(
        p,
        prior.art,
        x + 470,
        y - 7,
        785,
        h + 20,
        true,
      );
      this.tweens.add({
        targets: previousArt,
        alpha: 0,
        x: previousArt.x - 14,
        duration: 480,
        ease: "Sine.easeInOut",
        onComplete: () => previousArt.destroy(),
      });
    }
    const art = this.fadedArt(p, v.art, x + 470, y - 7, 785, h + 20, true);
    if (artChanged && motion()) {
      art.setX(art.x + 17).setAlpha(0);
      this.tweens.add({
        targets: art,
        x: art.x - 17,
        alpha: 1,
        duration: 520,
        ease: "Sine.easeOut",
      });
    }
    this.rule(p, x + 4, y + h, w - 8, 0x8e8261, 0.53);
    const seaStage = stormStage(v);
    const outlook = weatherOutlook(v);
    const finale = ["board", "cards", "event"].includes(v.mode)
      ? finaleReading(v, v.requirements)
      : undefined;

    const phaseTitle = v.practice
      ? v.practice.scenario === "crossing"
        ? "IRONBOUND DRILL · RESCUE WITH 4+ HULL"
        : "SEAMANSHIP DRILL · " + v.practice.label.toUpperCase()
      : v.mode === "event"
        ? "THE ENCOUNTER"
        : v.mode === "board"
          ? "PREPARE THE CREW"
          : v.mode === "cards"
            ? "THE NEXT SWELL"
            : v.mode === "recover"
              ? "THE AFTERMATH"
              : v.mode === "salvage"
                ? "THE WRECK"
                : v.mode === "chart"
                  ? "NAVIGATION"
                  : "VOYAGE REPORT";
    this.label(
      p,
      [
        phaseTitle,
        ...(v.course ? [courseInfo(v.course)?.name ?? ""] : []),
        ...(!finale &&
        seaStage !== "open" &&
        ["board", "cards", "event"].includes(v.mode)
          ? [
              seaStage === "storm"
                ? (outlook?.short ?? "RISING STORM")
                : seaStage === "breakers"
                  ? "FINAL TIDE · 1 OF 2"
                  : "FINAL TIDE · 2 OF 2",
            ]
          : survivalRules(v) &&
              v.tide === stormWatch(v) - 1 &&
              ["board", "cards", "event"].includes(v.mode)
            ? [outlook?.short ?? "STORM NEXT WATCH"]
            : []),
        ...(finale
          ? [
              ...(finale.approach ? [finale.transition] : ["Final watch"]),
              ...(finale.approach && outlook && outlook.raftCold > 0
                ? ["Next raft +1 exposed"]
                : []),
              ...(v.channelMarked ? ["Channel marked"] : []),
            ]
          : outlook &&
              (seaStage === "breakers" || seaStage === "crossing") &&
              ["board", "cards", "event"].includes(v.mode)
            ? [outlook.short]
            : []),
      ]
        .join("  ·  ")
        .toUpperCase(),
      x + 24,
      y + 2,
      1050,
      { size: 18, sans: true, bold: true, color: bronze, maxHeight: 24 },
    );
    const title = this.label(p, v.title, x + 24, y + 24, 800, {
      size: finale ? 33 : 40,
      bold: true,
      maxHeight: 58,
    });
    if (prior && prior.title !== v.title && motion()) {
      const homeY = title.y;
      title.setY(homeY + 7).setAlpha(0.48);
      this.tweens.add({
        targets: title,
        y: homeY,
        alpha: 1,
        duration: 320,
        ease: "Cubic.easeOut",
      });
    }
    const forecastTop = y + 27 + title.height;
    const readingBottom = y + h - 2;
    if (finale)
      this.finaleMilestones(
        p,
        finale,
        crossingReadings(v, v.requirements).find(({ id }) => id === "finale"),
      );
    else if (!v.clue && !v.practice)
      this.label(p, v.forecast, x + 26, forecastTop, sighting ? 690 : 720, {
        size: 22,
        italic: true,
        color: ivory,
        maxHeight: Math.max(24, readingBottom - forecastTop),
      });
    if (sighting)
      this.sightingPlate(
        p,
        sighting,
        Boolean(reveal),
        v.rulesVersion,
        v.requirements.some(
          (r) =>
            ["counter", "pry", "echo-crossing"].includes(r.id) &&
            r.state === "locked",
        ),
      );
    if (v.practice) {
      this.image(p, "mast-practice.webp", x + 20, y + h - 32, 30, 30, false);
      this.label(p, v.practice.hint, x + 57, y + h - 29, sighting ? 685 : 820, {
        bold: true,
        size: 21,
        color: teal,
        maxHeight: 26,
      });
    } else if (v.clue && !finale) {
      const clueY = y + h - 27;
      const icon =
        !sighting && v.pursuit === "closing"
          ? "warning"
          : !sighting && v.pursuit === "following"
            ? "water"
            : v.clue === "Safe channel marked"
              ? "check"
              : "anchor";
      const stamp = this.image(
        p,
        `marker-${icon}.webp`,
        x + 23,
        clueY,
        24,
        24,
        false,
      );
      const clue = this.tag(
        p,
        v.clue,
        x + 55,
        clueY + 4,
        sighting ? 650 : 870,
        sighting ? teal : v.pursuit === "closing" ? red : teal,
      );
      const audible = buoyClueCue(v.clue);
      if (audible && (v.mode === "cards" || v.mode === "event")) {
        const left = clue.x + clue.width + 24;
        const bell = this.image(
          p,
          this.audioOn ? "mast-bell.webp" : "mast-bell-muted.webp",
          left,
          clueY - 3,
          31,
          31,
          false,
        );
        const replay = this.tag(
          p,
          "Hear clue",
          left + 36,
          clueY + 4,
          110,
          bronze,
        );
        this.zone(
          p,
          left - 4,
          clueY - 6,
          137,
          37,
          "Hear bell clue",
          () => {
            if (this.audioOn) {
              playCue(audible);
              this.effects.burst(left + 15, clueY + 12, 0xddb579);
            } else this.open("audio");
          },
          (on) => {
            bell.setAlpha(on ? 0.75 : 1);
            replay.setColor(on ? ivory : bronze);
          },
          null,
        );
      }
      if (prior && prior.clue !== v.clue && motion()) {
        stamp.setAlpha(0.25);
        clue.setAlpha(0.4);
        this.tweens.add({
          targets: [stamp, clue],
          alpha: 1,
          duration: 440,
          ease: "Sine.easeOut",
        });
      }
    }
  }
  private finaleMilestones(
    p: Layer,
    f: NonNullable<ReturnType<typeof finaleReading>>,
    crossing?: CrossingReading,
  ) {
    const x = 344,
      y = 153,
      width = 712,
      half = 356;
    this.rect(p, x, y, width, 45, 0x071a1a, 0.94, 4, 0x9d8559);
    this.rect(p, x + half, y + 5, 1, 35, 0xb59761, 0.65);
    const tone =
      f.missed || f.status === "REQUIREMENT MISSED"
        ? red
        : f.ready
          ? teal
          : bronze;
    this.label(p, "BREAKERS · " + f.status, x + 8, y + 2, half - 16, {
      size: 19,
      bold: true,
      sans: true,
      color: tone,
      maxHeight: 21,
    });
    this.label(p, f.condition, x + 8, y + 22, half - 16, {
      size: 19,
      color: ivory,
      maxHeight: 21,
    });
    const crossingTone =
      crossing?.state === "locked"
        ? red
        : crossing?.state === "ready"
          ? teal
          : bronze;
    this.label(
      p,
      (crossing?.state === "locked" ? "LOCKED · " : "") + f.crossing,
      x + half + 8,
      y + 2,
      half - 16,
      { size: 20, bold: true, color: crossingTone, maxHeight: 22 },
    );
    this.label(
      p,
      crossing?.compact ?? f.compactPayment + " · " + f.compactRelief,
      x + half + 8,
      y + 22,
      half - 16,
      { size: 19, color: ivory, maxHeight: 21 },
    );
  }

  private sightingPlate(
    p: Layer,
    sighting: NonNullable<GameView["sighting"]>,
    entering: boolean,
    version: number,
    counterMissed: boolean,
  ) {
    const x = 1070,
      y = 92,
      w = 478,
      h = 98;
    const c = this.add.container(x, y);
    p.add(c);
    this.metal(c, 0, 0, w, h);
    const accent = sightingAccent(sighting);
    // A narrow colored enamel groove identifies each creature without
    // replacing the persistent engraved resource readings.
    this.rect(c, 9, 10, 3, h - 20, accent.color, 0.85, 1);
    this.image(c, `marker-${sighting.marker}.webp`, 20, 11, 26, 26, false);
    this.label(c, sighting.name, 55, 7, w - 72, {
      bold: true,
      size: 27,
      color: ivory,
      maxHeight: 32,
    });
    this.label(c, sighting.detail, 22, 39, w - 42, {
      sans: true,
      bold: true,
      size: 20,
      color:
        sighting.tackle?.line && sighting.tackle.hook
          ? bronze
          : sighting.adverse
            ? red
            : teal,
      maxHeight: 24,
    });
    this.rule(c, 20, 64, w - 40, 0xb09863, 0.6);
    if (sighting.ward) {
      const { brace, required } = sighting.ward;
      this.image(c, "marker-brace.webp", 20, 71, 18, 18, false);
      this.tag(
        c,
        `BRACE ${brace}/${required}`,
        42,
        70,
        128,
        brace >= required ? teal : bronze,
      );
      this.label(
        c,
        counterMissed
          ? `Missed: ${sighting.counter}`
          : `Counter: ${sighting.counter} · raft`,
        167,
        69,
        w - 190,
        {
          sans: true,
          size: 19,
          color: ivory,
          maxHeight: 23,
        },
      );
    } else {
      const detail =
        sighting.state === "gripping"
          ? sighting.tackle?.line && sighting.tackle.hook
            ? "Commit Pry to release the grip"
            : counterMissed
              ? "Tackle not completed this watch"
              : version >= counterRulesVersion
                ? "Rig the water line and raft tackle"
                : "Sounding line · Boathook"
          : sighting.state === "diverted"
            ? "Counter used · wake falling away"
            : counterMissed
              ? `Missed: ${sighting.counter}`
              : `Counter: ${sighting.counter} · raft`;
      this.label(c, detail, 22, 69, w - 44, {
        sans: true,
        size: 20,
        color: ivory,
        maxHeight: 22,
      });
    }
    if (entering && motion()) {
      c.setX(x + 16).setAlpha(0.35);
      this.tweens.add({
        targets: c,
        x,
        alpha: 1,
        duration: 420,
        ease: "Cubic.easeOut",
      });
    }
  }
  private join(p: Layer, v: GameView) {
    this.image(p, "first-water.jpg", 400, 180, 800, 340);
    this.label(p, v.title, 800, 565, 900, {
      center: true,
      bold: true,
      size: 54,
    });
    this.label(p, v.error || "Waiting for the crew…", 800, 642, 900, {
      center: true,
      size: 28,
      color: muted,
    });
    if (v.error)
      this.button(p, "Return to harbour", 635, 740, 330, 60, () =>
        this.session.restart(),
      );
  }
  private muster(p: Layer, v: GameView) {
    this.fadedArt(p, "first-water.jpg", 290, 87, 1020, 205, true).setAlpha(
      0.38,
    );
    const objective = rescueObjective(v.rulesVersion);
    this.label(
      p,
      v.mode === "setup"
        ? "SEVENTH TIDE"
        : v.departureMode
          ? retryModeName(v.departureMode).toUpperCase()
          : "ASSEMBLE YOUR CREW",
      800,
      96,
      1150,
      {
        center: true,
        bold: true,
        size: v.mode === "setup" ? 67 : 56,
        color: ivory,
      },
    );
    this.label(p, objective.destination, 800, 178, 1420, {
      center: true,
      size: 27,
      bold: true,
      color: ivory,
      maxHeight: 33,
    });
    this.label(p, objective.failure, 800, 213, 1260, {
      center: true,
      size: 24,
      color: ivory,
      maxHeight: 31,
    });
    const contract = challengeInfo(v.challengeId);
    if (contract || v.mode === "lobby")
      this.label(
        p,
        [
          v.mode === "lobby" ? `Helm: ${v.crew[v.helm]?.name ?? "host"}` : "",
          v.departureMode === "retry"
            ? `Same crew · Rules ${v.rulesVersion} · Same deal`
            : v.departureMode === "fresh"
              ? "New deal · No charter"
              : "",
          contract ? `${contract.name} · ${contract.objective}` : "",
        ]
          .filter(Boolean)
          .join(" · "),
        800,
        245,
        1450,
        { center: true, size: 20, color: muted, maxHeight: 24 },
      );
    const centers = [410, 800, 1190];
    v.crew.forEach((s, i) => {
      const x = centers[i] ?? 800;
      this.tag(
        p,
        [s.signaturePosition, specialties(s.id, v.rulesVersion).join(" + ")]
          .join(" · ")
          .toUpperCase(),
        x,
        273,
        310,
        bronze,
        true,
      );
      this.crewCard(
        p,
        s,
        x,
        480,
        310,
        365,
        v.mode === "setup"
          ? () => {
              this.rosterSeat = i;
              this.open("roster");
            }
          : undefined,
      );
      if (v.mode === "lobby") {
        this.tag(
          p,
          i >= v.humans
            ? "BOT"
            : i === v.me
              ? i === v.helm
                ? "YOU · HELM"
                : "YOU · JOINED"
              : i === v.helm
                ? "HELM · JOINED"
                : v.joinedSeats.includes(i)
                  ? "JOINED"
                  : "OPEN SEAT",
          x,
          673,
          310,
          v.joinedSeats.includes(i) ? teal : bronze,
          true,
        );
        if (
          v.departureMode !== "retry" &&
          (i === v.me || (v.me === 0 && i >= v.humans))
        )
          this.button(
            p,
            "Change sailor",
            x - 132,
            704,
            264,
            46,
            () => {
              this.rosterSeat = i;
              this.open("roster");
            },
            { small: true, disabled: v.busy },
          );
        if (v.invites.includes(i))
          this.button(
            p,
            `Copy ${s.name}'s link`,
            x - 132,
            756,
            264,
            48,
            () => void this.session.invite(i),
            { small: true, art: "mast-invites.webp" },
          );
      } else
        this.tag(
          p,
          i === 0
            ? "YOUR SAILOR · SELECT TO CHANGE"
            : "CREWMATE · SELECT TO CHANGE",
          x,
          674,
          310,
          muted,
          true,
        );
    });
    if (v.mode === "setup") {
      this.label(p, objective.action, 800, 720, 1280, {
        center: true,
        size: 23,
        color: ivory,
        sans: true,
        maxHeight: 32,
      });
      this.button(
        p,
        "Solo voyage",
        280,
        790,
        330,
        71,
        () => this.session.solo(),
        { primary: true, disabled: v.busy },
      );
      this.button(
        p,
        "Invite one friend",
        635,
        790,
        330,
        71,
        () => void this.session.host(2),
        { disabled: v.busy },
      );
      this.button(
        p,
        "Invite two friends",
        990,
        790,
        330,
        71,
        () => void this.session.host(3),
        { disabled: v.busy },
      );
      this.tag(p, "YOU + TWO BOTS", 445, 876, 330, muted, true);
      this.tag(p, "YOU + FRIEND + BOT", 800, 876, 330, muted, true);
      this.tag(p, "YOU + TWO FRIENDS", 1155, 876, 330, muted, true);
      this.button(
        p,
        "Practice drills (optional)",
        v.resume ? 445 : 630,
        925,
        340,
        43,
        () => this.open("practice"),
        { small: true, art: "mast-practice.webp" },
      );
      if (v.resume)
        this.button(
          p,
          "Resume crew room",
          815,
          925,
          340,
          43,
          () => this.session.resume(),
          { small: true },
        );
    } else if (v.me === 0 || v.me === v.helm) {
      const waiting = v.joinedSeats.length < v.humans;
      this.button(
        p,
        waiting
          ? v.departureMode
            ? "Waiting for friends"
            : "Begin with open seats"
          : "Set sail",
        610,
        855,
        380,
        70,
        () => void this.session.launch(),
        {
          primary: true,
          disabled: v.busy || (Boolean(v.departureMode) && waiting),
        },
      );
    } else
      this.label(
        p,
        `Waiting for ${v.crew[v.helm]?.name ?? "the helm"} to set sail.`,
        800,
        864,
        1050,
        { center: true, size: 25, color: muted },
      );
    if (v.mode === "lobby") {
      this.label(
        p,
        v.departureMode && v.joinedSeats.length < v.humans
          ? "Your friends must choose to join the next voyage."
          : objective.action,
        800,
        815,
        1370,
        {
          center: true,
          size: 21,
          color: ivory,
          sans: true,
          maxHeight: 30,
        },
      );
      this.button(
        p,
        "Return to harbour",
        60,
        915,
        300,
        45,
        () => this.session.restart(),
        { small: true },
      );
    }
  }
  private retryDialog(p: Layer, v: GameView) {
    this.sheet(p, 300, 185, 1000, 630, "SAIL AGAIN");
    if (v.rematchPending) {
      this.label(
        p,
        `The crew prepared ${v.rematchMode ? retryModeName(v.rematchMode).toLowerCase() : "another voyage"}.`,
        800,
        325,
        875,
        { center: true, bold: true, size: 28 },
      );
      this.button(
        p,
        "Join next voyage",
        580,
        500,
        440,
        65,
        () => {
          this.close();
          void this.session.rematch();
        },
        { primary: true, art: "marker-helm.webp" },
      );
      return;
    }
    this.label(
      p,
      v.online
        ? "Choose the next deal. Friends join from their own reports."
        : "Choose another attempt or a different deal.",
      800,
      285,
      880,
      { center: true, size: 25, color: ivory, maxHeight: 34 },
    );
    const charter = challengeInfo(v.challengeId);
    const options = [
      {
        mode: "retry" as const,
        title: "Same deal",
        art: "marker-helm.webp",
        detail: "Same opening and deck · same sailors",
        charter: `Rules ${v.rulesVersion} · ${charter ? "Keep " + charter.name : "Keep the same conditions"}`,
        action: "Retry this deal",
      },
      {
        mode: "fresh" as const,
        title: "Fresh deal",
        art: "marker-card.webp",
        detail: "New shuffle · same sailors",
        charter: `Current rules · ${charter ? "Leave " + charter.name + " behind" : "No charter"}`,
        action: "Draw a fresh deal",
      },
    ];
    options.forEach((o, i) => {
      const x = 340 + i * 460;
      this.metal(p, x, 340, 440, 380);
      this.image(p, o.art, x + 182, 368, 76, 76, false);
      this.label(p, o.title, x + 220, 457, 400, {
        center: true,
        bold: true,
        size: 33,
        color: ivory,
      });
      this.rule(p, x + 30, 505, 380);
      this.label(p, o.detail, x + 220, 518, 390, {
        center: true,
        size: 23,
        maxHeight: 58,
      });
      this.label(p, o.charter, x + 220, 581, 390, {
        center: true,
        size: 22,
        bold: true,
        color: bronze,
        maxHeight: 50,
      });
      this.button(
        p,
        o.action,
        x + 25,
        643,
        390,
        56,
        () => {
          this.close();
          if (v.online) void this.session.rematch(o.mode);
          else this.session.retryDeal(o.mode);
        },
        { primary: o.mode === "retry", disabled: v.busy, art: o.art },
      );
    });
    this.label(p, "The last voyage remains in the journal.", 800, 747, 900, {
      center: true,
      size: 21,
      italic: true,
      color: muted,
    });
  }
  private practiceDialog(p: Layer) {
    this.sheet(p, 260, 185, 1080, 630, "PRACTICE DRILLS");
    this.label(
      p,
      "Learn the table without changing a saved voyage.",
      800,
      286,
      950,
      {
        center: true,
        size: 27,
        color: ivory,
      },
    );
    practiceScenarios.forEach((scenario, i) => {
      const x = 306 + i * 500;
      this.metal(p, x, 340, 488, 386);
      this.image(p, scenario.art, x + 15, 355, 458, 143, true);
      this.label(p, scenario.name, x + 244, 511, 446, {
        center: true,
        bold: true,
        size: 34,
        color: bronze,
      });
      this.label(p, scenario.description, x + 244, 560, 438, {
        center: true,
        size: 23,
        maxHeight: 65,
      });
      this.tag(p, scenario.note.toUpperCase(), x + 244, 634, 450, muted, true);
      this.button(
        p,
        `Begin ${scenario.name.toLowerCase()}`,
        x + 31,
        666,
        426,
        47,
        () => {
          this.close();
          this.session.beginPractice(scenario.id);
        },
        { small: true, primary: true, art: "mast-practice.webp" },
      );
    });
    this.button(p, "Skip practice", 650, 748, 300, 45, () => this.close(), {
      small: true,
    });
  }
  private practiceFinish(p: Layer, v: GameView) {
    const safe = v.mode !== "lost";
    this.metal(p, 438, 325, 1004, 577);
    this.image(p, "mast-practice.webp", 892, 344, 96, 96, false);
    this.label(
      p,
      v.practice?.verdict ?? (safe ? "Watch complete" : "A hard lesson"),
      BOARD_CENTER,
      450,
      900,
      { center: true, bold: true, size: 48, color: safe ? teal : bronze },
    );
    this.label(
      p,
      v.result
        ? v.result.event + " · " + v.result.choice
        : "The watch is settled",
      BOARD_CENTER,
      515,
      900,
      { center: true, bold: true, size: 26, maxHeight: 36 },
    );
    this.rule(p, 478, 570, 924);
    endingReadings(v).forEach((reading, i) => {
      const x = 478 + i * 231;
      this.image(
        p,
        "marker-" + reading.marker + ".webp",
        x + 4,
        600,
        32,
        32,
        false,
      );
      this.tag(p, reading.title, x + 42, 593, 183, bronze);
      this.label(p, reading.detail, x + 42, 621, 183, {
        size: 22,
        bold: true,
        color: reading.adverse ? red : ivory,
        maxHeight: 65,
      });
      if (i) this.rect(p, x - 10, 592, 1, 88, 0x9b8258, 0.55);
    });
    this.rule(p, 478, 703, 924);
    this.label(
      p,
      v.practice?.lesson ??
        (safe
          ? "Your crew survived the watch. Keep the hull above zero and each sailor below five cold."
          : "At zero hull or five cold after settlement, the voyage ends."),
      BOARD_CENTER,
      719,
      900,
      { center: true, size: 22, maxHeight: 42 },
    );
    this.label(
      p,
      "Practice does not save a voyage or change your crew.",
      BOARD_CENTER,
      774,
      900,
      { center: true, italic: true, size: 21, color: muted },
    );
    this.button(
      p,
      "Try again",
      560,
      824,
      280,
      55,
      () => this.session.retryPractice(),
      { small: true, art: "mast-practice.webp" },
    );
    this.button(
      p,
      "Return to harbour",
      867,
      824,
      425,
      55,
      () => this.session.endPractice(),
      { primary: true, art: "marker-anchor.webp" },
    );
  }
  private crewCard(
    p: Layer,
    s: Player,
    x: number,
    y: number,
    w: number,
    h: number,
    select?: () => void,
    subtitle = "",
  ) {
    const c = this.add.container(x, y);
    p.add(c);
    const l = -w / 2,
      t = -h / 2;
    this.rect(c, l + 5, t + 9, w, h, 0x020c0d, 0.8, 10);
    this.rect(c, l, t, w, h, 0x182c2d, 1, 10, select ? 0xe2be83 : 0x857454);
    this.image(c, "abyss-face.webp", l + 2, t + 2, w - 4, h - 4, false);
    if (s.professionLeft !== null) {
      this.image(c, `${s.id}.webp`, l + 15, t + 15, w - 30, h * 0.34, true);
      const top = t + h * 0.4;
      this.rule(c, l + 17, top, w - 34, 0x5e4b30, 0.9);
      this.label(c, s.name, 0, top + 3, w - 22, {
        center: true,
        size: 28,
        bold: true,
        color: ink,
        maxHeight: 33,
      });
      this.tag(c, s.job, 0, top + 34, w - 24, "#78502e", true);
      const sig = top + 54;
      this.label(
        c,
        `${s.signature} · ${s.signatureUsed ? "0/1" : "1/1"}`,
        0,
        sig,
        w - 26,
        {
          center: true,
          bold: true,
          size: 19,
          color: "#29594c",
          maxHeight: 25,
        },
      );
      this.label(
        c,
        s.signatureUsed
          ? "Signature spent"
          : `${s.signatureDetail} · ${s.signaturePosition}`,
        0,
        sig + 25,
        w - 30,
        { center: true, size: 16, color: ink, maxHeight: 36 },
      );
      this.rule(c, l + 18, sig + 61, w - 36, 0x5e4b30, 0.6);
      this.label(
        c,
        `${s.profession} · ${s.professionLeft}/2 · ${s.professionPosition}`,
        0,
        sig + 66,
        w - 26,
        { center: true, bold: true, color: "#78502e", size: 18, maxHeight: 24 },
      );
      this.label(c, s.professionDetail, 0, sig + 90, w - 30, {
        center: true,
        size: 15,
        color: ink,
        maxHeight: Math.max(25, h - (h * 0.4 + 152)),
      });
    } else {
      this.image(c, `${s.id}.webp`, l + 15, t + 15, w - 30, h * 0.47, true);
      this.rule(c, l + 17, t + h * 0.5, w - 34, 0x5e4b30, 0.9);
      this.label(c, s.name, 0, t + h * 0.5 + 8, w - 22, {
        center: true,
        size: 30,
        bold: true,
        color: ink,
        maxHeight: 38,
      });
      this.tag(c, s.job, 0, t + h * 0.5 + 45, w - 24, "#78502e", true);
      const top = t + h * 0.5 + 70;
      this.label(c, s.signature, 0, top, w - 26, {
        center: true,
        bold: true,
        size: 19,
        color: "#29594c",
        maxHeight: 32,
      });
      this.label(
        c,
        subtitle || `${s.signatureDetail} · ${s.signaturePosition}`,
        0,
        top + 32,
        w - 30,
        { center: true, size: 17, color: ink, maxHeight: h * 0.5 - 110 },
      );
    }
    if (select)
      this.zone(c, l, t, w, h, `Choose ${s.name}`, select, (on) => {
        this.tweens.killTweensOf(c);
        if (motion())
          this.tweens.add({
            targets: c,
            y: y - (on ? 10 : 0),
            scale: on ? 1.027 : 1,
            duration: 140,
            ease: "Cubic.easeOut",
          });
      });
    return c;
  }
  private salvage(p: Layer, v: GameView, animate: boolean) {
    const order = confirmDecision(v, this.decisionDraft);
    const sharesDeck = v.decisions.some((card) => Boolean(card.positions));
    this.tag(
      p,
      v.moves.length
        ? sharesDeck
          ? "CHOOSE A SUPPLY · ITS EQUIPMENT CAN GO TO ANY SAILOR"
          : "CHOOSE ONE SUPPLY"
        : "WAITING FOR THE HELM",
      BOARD_CENTER,
      309,
      940,
      bronze,
      true,
    );
    const places = spread(v.decisions.length, BOARD_CENTER, 625, 455, 540, 46);
    if (sharesDeck) {
      this.deckStack(p, 387, 861);
      this.tag(p, "SHARED DECK", 387, 925, 110, muted, true);
    }
    let selected: Layer | undefined;
    v.decisions.forEach((c, i) => {
      const place = places[i];
      if (!place) return;
      const active = order?.id === c.key;
      const layer = this.card(
        p,
        c,
        { ...place, y: place.y - (active ? 8 : 0) },
        { selected: active, disabled: v.busy },
      );
      if (active) selected = layer;
      if (c.moves.length && !v.busy) {
        const zone = this.zone(
          layer,
          -place.w / 2,
          -place.h / 2,
          place.w,
          place.h,
          `Select ${c.name}`,
          () => {
            if (this.locked || !this.session.acceptsOrder(v.order)) return;
            this.decisionDraft = active ? undefined : draftDecision(v, c.key);
            this.dirty = true;
            playCue("lift");
          },
          (on) => {
            if (!motion() || this.locked) return;
            this.tweens.killTweensOf(layer);
            this.tweens.add({
              targets: layer,
              y: place.y - (active || on ? 8 : 0),
              duration: 130,
              ease: "Sine.easeOut",
            });
          },
        );
        if (animate && motion()) {
          zone.disableInteractive();
          this.time.delayedCall(690 + i * 110, () => {
            if (zone.active) zone.setInteractive();
          });
        }
      }
      if (animate) this.deal(layer, place.w, place.h, i * 110);
    });
    if (!v.decisions.length) {
      this.label(
        p,
        `${v.crew[v.helm]?.name ?? "The helm"} is choosing salvage.`,
        BOARD_CENTER,
        520,
        1000,
        {
          center: true,
          size: 32,
          color: muted,
        },
      );
      return;
    }
    this.button(
      p,
      order ? `Take ${order.name}` : "Select a supply first",
      BOARD_CENTER - 235,
      922,
      470,
      57,
      () => {
        const move = confirmDecision(v, this.decisionDraft);
        if (!move || this.locked || !this.session.acceptsOrder(v.order)) return;
        const finish = () => {
          this.locked = false;
          this.decisionDraft = undefined;
          this.session.act(move.id, v.order);
          this.dirty = true;
        };
        playCue("stow");
        if (!motion() || !selected) {
          finish();
          return;
        }
        this.locked = true;
        const commit = this.onceAfter(380, finish);
        this.tweens.killTweensOf(selected);
        p.bringToTop(selected);
        this.tweens.add({
          targets: selected,
          x: sharesDeck ? 387 : BOARD_CENTER,
          y: sharesDeck ? 861 : 890,
          angle: -9,
          scale: 0.32,
          alpha: 0,
          duration: 285,
          ease: "Cubic.easeIn",
          onComplete: commit,
        });
      },
      {
        primary: true,
        disabled: !order || v.busy,
        art: sharesDeck ? "marker-card.webp" : "marker-anchor.webp",
      },
    );
  }
  private navigation(p: Layer, v: GameView, animate: boolean) {
    const choosing = v.mode === "chart" && !v.course;
    const draft = choosing ? confirmDecision(v, this.decisionDraft) : undefined;
    const title = v.course
      ? `${courseInfo(v.course)?.name ?? "Voyage"} · Watch ${v.tide} of 8`
      : v.moves.length
        ? "Compare bearings · select one to review"
        : `${v.crew[v.helm]?.name ?? "The helm"} is plotting a bearing`;
    const charter = challengeInfo(v.challengeId);
    this.tag(
      p,
      charter
        ? `${charter.name.toUpperCase()} · ${courseInfo(charter.course)?.name} · ${charter.objective}`
        : title,
      BOARD_CENTER,
      308,
      1190,
      bronze,
      true,
    );
    const chart = this.add.container(0, 0);
    p.add(chart);
    this.rect(chart, 332, 342, 1216, 572, 0x071114, 0.7, 5);
    this.image(chart, "voyage-chart.webp", 337, 336, 1206, 573, false);
    const traces = this.add.container(0, 0);
    chart.add(traces);
    const origin = { x: BOARD_CENTER, y: 900 };
    const destination = { x: BOARD_CENTER, y: 479 };
    const points = [
      { x: 560, y: 568 },
      { x: 940, y: 568 },
      { x: 1320, y: 568 },
    ];
    bearingReadings(v.rulesVersion).forEach((course, i) => {
      const point = points[i];
      if (!point) return;
      const w = 352;
      const x = point.x - w / 2;
      const y = 588;
      const committed = v.course === course.id;
      const selected = draft?.id === course.id;
      const active = committed || selected;
      const line = this.add.graphics();
      traces.add(line);
      const trace = (highlight: boolean) => {
        line
          .clear()
          .lineStyle(
            highlight ? 3 : 2,
            highlight ? 0x8d442c : 0x695b39,
            highlight ? 1 : 0.77,
          );
        for (const [from, to] of [
          [origin, point],
          [point, destination],
        ] as const) {
          for (let step = 0; step < 18; step += 2) {
            const f = step / 18,
              t = (step + 1) / 18;
            line.lineBetween(
              from.x + (to.x - from.x) * f,
              from.y + (to.y - from.y) * f,
              from.x + (to.x - from.x) * t,
              from.y + (to.y - from.y) * t,
            );
          }
        }
        line
          .fillStyle(highlight ? 0x984f31 : 0xdbc198, 1)
          .fillCircle(point.x, point.y, 12);
        line
          .lineStyle(3, highlight ? 0xf0d5a0 : 0x695b39)
          .strokeCircle(point.x, point.y, 12);
      };
      trace(active);
      if (v.course && !committed) line.setAlpha(0.4);
      if (committed) {
        // The pin marks public watch progress, not the hidden encounter order.
        const progress = Math.min(
          1,
          (v.tide - 1 + Number(v.mode === "won")) / 8,
        );
        const tokenX = point.x + (destination.x - point.x) * progress;
        const tokenY = point.y + (destination.y - point.y) * progress;
        const pin = this.add.graphics();
        traces.add(pin);
        pin.fillStyle(0x76402d, 1).fillCircle(tokenX, tokenY, 15);
        pin.lineStyle(2, 0xf3d8a1, 1).strokeCircle(tokenX, tokenY, 15);
        this.image(
          traces,
          "marker-anchor.webp",
          tokenX - 9,
          tokenY - 9,
          18,
          18,
          false,
        );
      }
      const layer = this.add.container(0, 0);
      chart.add(layer);
      this.rect(layer, x + 3, y + 5, w, 318, 0x302415, 0.47, 3);
      this.rect(
        layer,
        x,
        y,
        w,
        318,
        0xe7d0a9,
        1,
        3,
        active ? 0x91442b : 0x92734f,
      );
      this.image(layer, "abyss-face.webp", x + 5, y + 5, w - 10, 308, false);
      this.rect(layer, x + 9, y + 9, w - 18, 288, 0xe7d0a9, 0.4, 2);
      this.rect(
        layer,
        x + 5,
        y + 5,
        w - 10,
        308,
        0,
        0,
        1,
        active ? 0x91442b : 0xaa8c62,
      );
      this.tag(layer, course.bearing, point.x, y + 8, w - 16, "#684a32", true);
      this.label(layer, course.name, point.x, y + 29, w - 22, {
        center: true,
        bold: true,
        size: 27,
        color: ink,
        maxHeight: 32,
      });
      const left = x + 15;
      const width = w - 30;
      const read = (
        tag: string,
        reading: string,
        top: number,
        color = ink,
        height = 30,
      ) => {
        this.label(layer, tag, left, y + top, 76, {
          size: 16,
          bold: true,
          sans: true,
          color: "#6b4931",
        });
        this.label(layer, reading, left + 80, y + top - 1, width - 80, {
          size: 20,
          color,
          maxHeight: height,
        });
      };
      this.rule(layer, left, y + 64, width, 0x94764f);
      read("BENEFIT", course.benefit, 70, "#28564b", 38);
      read("RISK", course.risk, 110, "#75402c", 28);
      this.rule(layer, left, y + 136, width, 0x94764f);
      const threat = course.creature;
      read(
        "PURSUIT",
        threat ? threat.name.replace(/^The /, "") : "The creature",
        141,
        "#75402c",
        26,
      );
      this.label(
        layer,
        threat ? threat.threat : "Extra swimmer cold when closing.",
        left,
        y + 166,
        width,
        {
          size: 18,
          color: "#75402c",
          maxHeight: 37,
        },
      );
      if (active) {
        read("COUNTER", course.counter, 203, ink, 26);
        if (course.preparation && course.payment) {
          this.rule(layer, left, y + 230, width, 0x94764f);
          read("VII PREP", course.preparation, 234, ink, 26);
          read("VIII COST", course.payment, 260, "#28564b", 28);
          if (course.relief)
            this.label(layer, course.relief, left + 80, y + 282, width - 80, {
              size: 18,
              color: "#28564b",
              maxHeight: 22,
            });
        } else {
          this.label(
            layer,
            "Brace to hold it back.",
            point.x,
            y + 240,
            w - 20,
            {
              center: true,
              size: 20,
              color: ink,
              italic: true,
            },
          );
        }
      } else {
        this.rule(layer, left, y + 208, width, 0x94764f);
        this.label(
          layer,
          choosing ? "Select to inspect this bearing" : "Other bearing",
          point.x,
          y + 242,
          w - 28,
          {
            center: true,
            size: 22,
            bold: true,
            color: "#684a32",
            maxHeight: 50,
          },
        );
      }
      const permitted =
        choosing && v.moves.some((move) => move.id === course.id) && !v.busy;
      if (permitted) {
        this.zone(
          layer,
          x,
          530,
          w,
          y + 318 - 530,
          `Select ${course.name}`,
          () => {
            if (this.locked || !this.session.acceptsOrder(v.order)) return;
            this.decisionDraft = selected
              ? undefined
              : draftDecision(v, course.id);
            playCue("lift");
            this.dirty = true;
          },
          (on) => trace(active || on),
        );
      }
      if (active) {
        this.rect(
          chart,
          point.x - 93,
          y - 52,
          186,
          27,
          0x64371f,
          0.95,
          3,
          0xc49b61,
        );
        this.tag(
          chart,
          committed ? "BEARING SET" : "SELECTED",
          point.x,
          y - 49,
          180,
          "#f4d8a0",
          true,
        );
      }
    });
    this.tag(chart, "RESCUE CUTTER", destination.x, 387, 250, ink, true);
    if (v.rulesVersion >= finaleRulesVersion)
      this.label(
        chart,
        "Prepare in VII to unlock an optional crossing in VIII",
        destination.x,
        358,
        620,
        { center: true, bold: true, size: 21, color: ink },
      );
    if (choosing) {
      const warning = bearingCharterWarning(v, draft?.id);
      const instruction =
        warning ??
        (draft
          ? "This bearing cannot be changed after setting it."
          : v.moves.length
            ? "Select a bearing. Then set the course."
            : title);
      this.label(p, instruction, BOARD_CENTER, 909, 1170, {
        center: true,
        size: 20,
        bold: true,
        color: warning ? red : ivory,
        maxHeight: 28,
      });
      if (v.moves.length)
        this.button(
          p,
          draft ? `Set bearing · ${draft.name}` : "Select a bearing first",
          BOARD_CENTER - 235,
          939,
          470,
          53,
          () => {
            const move = confirmDecision(v, this.decisionDraft);
            if (!move || this.locked || !this.session.acceptsOrder(v.order))
              return;
            this.decisionDraft = undefined;
            this.session.act(move.id, v.order);
            this.dirty = true;
          },
          {
            primary: true,
            disabled: !draft || v.busy,
            art: "marker-anchor.webp",
          },
        );
    } else {
      this.tag(chart, "BEARING FIXED", origin.x, 931, 400, bronze, true);
    }
    if (animate && motion()) {
      chart.setAlpha(0).setY(18);
      this.tweens.add({
        targets: chart,
        alpha: 1,
        y: 0,
        duration: 440,
        ease: "Sine.easeOut",
      });
    }
  }
  private boarding(p: Layer, v: GameView, changed: boolean, prior?: GameView) {
    if (v.watch) {
      const readings = watchReadings(v.watch);
      readings.forEach((reading, i) => {
        const left = 345 + i * 409;
        this.image(p, `marker-${reading.icon}.webp`, left, 318, 24, 24, false);
        this.label(
          p,
          i === 1
            ? reading.text.replace("before course", "baseline")
            : reading.text,
          left + 31,
          317,
          365,
          {
            size: 22,
            bold: true,
            color: reading.danger ? bronze : ivory,
            maxHeight: 30,
          },
        );
        if (i < 2) this.rect(p, left + 395, 316, 1, 29, 0xa58e63, 0.55);
      });
    }
    v.crew.forEach((s, i) => {
      const x = PLAY_CENTERS[i] ?? 940;
      const tile = this.add.container(0, 0);
      p.add(tile);
      const move = v.moves.find((m) => m.id === `swim-${i}`);
      const canOffer =
        v.offerSeats.includes(i) && (!move || v.volunteers.includes(i));
      const what = v.volunteers.includes(i)
        ? "VOLUNTEERED"
        : v.channelScouts.includes(i)
          ? "CAN MARK CHANNEL"
          : "";
      this.metal(tile, x - 155, 352, 310, 299);
      this.image(tile, `${s.id}.webp`, x - 142, 365, 284, 218, true);
      this.label(tile, s.name, x, 588, 282, {
        center: true,
        size: 34,
        bold: true,
      });
      this.tag(
        tile,
        s.seat === v.me ? "YOU" : s.role,
        x,
        626,
        282,
        muted,
        true,
      );
      const {
        projected: exposure,
        warmth,
        margin,
      } = boardingForecast(v, s.cold);
      this.rect(
        tile,
        x - 138,
        660,
        276,
        49,
        0x091b1c,
        0.87,
        5,
        warmth > 0 ? 0xaa674a : 0x657467,
      );
      this.image(tile, "marker-cold.webp", x - 127, 666, 23, 23, false);
      this.label(tile, `Base cold ${s.cold} → ${exposure}`, x - 99, 664, 224, {
        size: 20,
        bold: true,
        color: warmth > 0 ? red : ivory,
      });
      this.tag(
        tile,
        warmth
          ? `NEED ${warmth} WARMTH TO 4/5`
          : margin
            ? `NO WARMTH NEEDED · ${margin} MARGIN`
            : "AT 4/5 BASELINE · 0 MARGIN",
        x,
        688,
        260,
        warmth ? red : teal,
        true,
      );
      if (s.botRoles) {
        this.label(
          tile,
          `Water plan · ${botPlanLabel(s.botRoles.water, v.crew)}`,
          x,
          711,
          290,
          { center: true, size: 18, bold: true, color: teal, maxHeight: 22 },
        );
      } else if (s.intention) {
        this.image(tile, "marker-flag.webp", x - 133, 719, 22, 22, false);
        this.label(
          tile,
          intentLabel(s.intention, v.crew, true),
          x + 10,
          718,
          255,
          { center: true, size: 19, bold: true, color: bronze, maxHeight: 30 },
        );
      } else if (v.online && s.seat < v.humans) {
        this.tag(tile, "NO INTENT FLAG", x, 722, 275, muted, true);
      }
      if (what) {
        this.rect(tile, x - 132, 369, 264, 30, 0x0b1a1b, 0.92, 4, 0x7e8e71);
        this.image(
          tile,
          what === "VOLUNTEERED" ? "marker-flag.webp" : "marker-helm.webp",
          x - 118,
          374,
          19,
          19,
          false,
        );
        this.tag(tile, what, x + 10, 373, 224, teal, true);
      }
      if (motion() && changed) {
        tile.setAlpha(0).setY(18);
        this.tweens.add({
          targets: tile,
          alpha: 1,
          y: 0,
          delay: i * 65,
          duration: 260,
          ease: "Cubic.easeOut",
        });
      }
      if (
        motion() &&
        prior?.mode === "board" &&
        what === "VOLUNTEERED" &&
        !prior.volunteers.includes(i)
      )
        this.effects.burst(x, tableY(383), 0x9dc6a6, "water");
      const send = () => {
        if (move) this.session.act(move.id, v.order);
        this.effects.burst(x, tableY(730), 0x9dc6b5, "water");
      };
      const action = move
        ? send
        : canOffer
          ? () => void this.session.volunteer(i, v.order)
          : undefined;
      const title = move
        ? `Send ${s.name}`
        : v.volunteers.includes(i)
          ? "Withdraw offer"
          : canOffer
            ? "Volunteer"
            : `Awaiting ${v.crew[v.helm]?.name ?? "helm"}`;

      if (action && !v.busy && !(move && canOffer)) {
        const foot = this.rect(
          tile,
          x - 138,
          752,
          276,
          48,
          0x263831,
          0.92,
          5,
          0xb39563,
        );
        this.image(tile, "marker-water.webp", x - 124, 761, 29, 29, false);
        this.label(tile, title, x + 10, 760, 226, {
          center: true,
          size: 25,
          bold: true,
          color: bronze,
        });
        this.zone(tile, x - 155, 351, 310, 449, title, action, (on) => {
          foot.setAlpha(on ? 1 : 0.86);
          this.tweens.killTweensOf(tile);
          // Hover can interrupt the arrival tween; never leave a tile translucent.
          tile.setAlpha(1);
          if (motion())
            this.tweens.add({
              targets: tile,
              y: on ? -5 : 0,
              duration: 130,
              ease: "Sine.easeOut",
            });
        });
      } else if (move && canOffer) {
        this.button(tile, title, x - 138, 752, 135, 45, send, {
          primary: true,
          disabled: v.busy,
        });
        this.button(
          tile,
          v.volunteers.includes(i) ? "Withdraw offer" : "Volunteer",
          x + 4,
          752,
          134,
          45,
          () => void this.session.volunteer(i, v.order),
          { disabled: v.busy },
        );
      } else {
        this.tag(tile, title, x, 765, 276, muted, true);
      }
    });
    const conditional = v.requirements.filter((r) => r.route);
    if (conditional.length)
      this.tag(
        p,
        conditional.map((r) => r.name + " · " + r.state).join("   /   "),
        BOARD_CENTER,
        827,
        1160,
        bronze,
        true,
      );
    this.button(
      p,
      "Inspect equipment & watch",
      BOARD_CENTER - 236,
      870,
      472,
      67,
      () => this.open("watch-notes"),
      { art: "marker-card.webp" },
    );
  }
  private renderWatchStrip(v: GameView, candidate?: Card) {
    const layer = this.watchStrip;
    if (!layer) return;
    layer.removeAll(true);
    const play = playPreview(v, candidate);
    const payment =
      play?.kind === "readings"
        ? crossingPaymentPreview(
            v,
            play.readings.map((r) => r.change),
          )
        : undefined;
    if (payment) {
      this.image(layer, "marker-anchor.webp", 346, 488, 20, 20, false);
      this.label(layer, "CROSSING IF PLAYED · " + payment.text, 346, 515, 170, {
        size: 20,
        bold: true,
        color: payment.met ? teal : bronze,
        maxHeight: 83,
      });
    }
    const table = tableWatch(v, candidate);
    if (!table) return;
    const { watch, projected, readings, warning } = table;
    readings.forEach((reading, i) => {
      const left = 345 + i * 409;
      this.image(
        layer,
        `marker-${reading.icon}.webp`,
        left,
        302,
        23,
        23,
        false,
      );
      this.label(layer, reading.text, left + 29, 301, 366, {
        size: 20,
        bold: true,
        color: reading.danger ? bronze : ivory,
        maxHeight: 26,
      });
    });
    const left = 346;
    this.tag(
      layer,
      projected ? "IF PLAYED" : "CURRENT WATCH",
      left,
      365,
      170,
      projected ? teal : bronze,
    );
    this.label(layer, watchStatus(watch), left, 391, 170, {
      size: 22,
      color: ivory,
      maxHeight: 54,
    });
    const shelter = shelterTargetReading(watch);
    if (shelter)
      this.label(layer, shelter, left, 440, 170, { size: 21, color: bronze });
    if (warning) {
      this.metal(layer, left - 4, 678, 242, 132);
      this.image(layer, "marker-warning.webp", left + 5, 688, 24, 24, false);
      this.label(layer, warning.title, left + 34, 687, 193, {
        size: 22,
        bold: true,
        color: red,
        maxHeight: 49,
      });
      this.label(layer, warning.detail, left + 7, 736, 218, {
        size: 19,
        color: ivory,
        maxHeight: 37,
      });
      if (warning.alternative)
        this.label(layer, warning.alternative, left + 7, 768, 218, {
          size: 18,
          color: teal,
          maxHeight: 39,
        });
    }
  }

  private requirementsNote(p: Layer, v: GameView) {
    const readings = v.requirements.filter(
      ({ id }) => id !== "prepare" && id !== "finale",
    );
    if (!readings.length) return;
    const x = 1380;
    this.tag(p, "CONDITIONAL COURSES", x, 340, 180, bronze);
    readings.forEach((r, i) => {
      const y = 369 + 67 * i;
      this.image(
        p,
        `marker-${r.state === "ready" ? "check" : r.state === "locked" ? "warning" : "anchor"}.webp`,
        x,
        y,
        22,
        22,
        false,
      );
      this.label(p, r.name, x + 25, y, 158, {
        size: 20,
        bold: true,
        maxHeight: 37,
      });
      this.tag(
        p,
        r.state === "ready"
          ? "READY"
          : r.state === "pending"
            ? "THIS WATCH"
            : "LOCKED",
        x + 25,
        y + 39,
        154,
        r.state === "ready" ? teal : r.state === "locked" ? red : bronze,
      );
    });
  }
  private playing(p: Layer, v: GameView, animate: boolean, prior?: GameView) {
    this.watchStrip = this.add.container(0, 0);
    p.add(this.watchStrip);
    this.renderWatchStrip(v);
    this.button(
      p,
      "Watch notes",
      342,
      836,
      242,
      67,
      () => this.open("watch-notes"),
      { art: "mast-entries.webp" },
    );
    this.playHeading = this.tag(
      p,
      v.swimmer === v.me ? "YOU · IN THE WATER" : "YOU · ON THE RAFT",
      355,
      631,
      300,
      bronze,
    );
    this.tableau(p, v, TIDE_ROW, prior, false);
    this.requirementsNote(p, v);
    this.rule(p, 332, 616, 1210, 0x9d8861, 0.75);
    if (!v.moves.length) {
      const played =
        v.acted.includes(v.me) || v.plays.some((play) => play.actor === v.me);
      const waiting = waitingHumans(v);
      const covered = v.coveredSeats.includes(v.me);
      this.image(
        p,
        played ? "marker-check.webp" : "marker-anchor.webp",
        BOARD_CENTER - 22,
        666,
        44,
        44,
        false,
      );
      this.label(
        p,
        covered && played
          ? "A bot covered your play"
          : played
            ? "Your play is on the table"
            : "Waiting for the crew",
        BOARD_CENTER,
        717,
        850,
        { center: true, size: 32, bold: true },
      );
      this.label(
        p,
        covered && played
          ? "You keep your seat. Wait for your next decision."
          : waiting.length
            ? `Waiting for ${waiting.join(" and ")}`
            : "The next decision will follow.",
        BOARD_CENTER,
        757,
        850,
        { center: true, size: 23, color: muted },
      );
      const stowed = spread(v.hand.length, BOARD_CENTER, 879, 122, 153, 18);
      stowed.forEach((place, i) => {
        const card = v.hand[i];
        if (card) this.card(p, card, place, { back: true }).setAlpha(0.7);
      });
      if (stowed.length)
        this.tag(p, "EQUIPMENT STOWED", BOARD_CENTER, 963, 480, muted, true);
      return;
    }
    const places = handPlaces(v.hand.length);
    v.hand.forEach((c, i) => {
      const place = places[i];
      if (!place) return;
      this.handCard(p, c, place, animate, i);
    });
    if (v.tools.length) {
      const chosen = this.selectedTool
        ? v.tools.find((c) => c.key === this.selected)
        : undefined;
      const available = v.tools.filter((t) => t.moves.length && !t.restriction);
      this.metal(p, 1281, 691, 270, 203);
      this.tag(p, "CREW ACTIONS", 1416, 707, 245, bronze, true);
      v.tools.slice(0, 4).forEach((tool, i, arr) => {
        const x = 1416 + (i - (arr.length - 1) / 2) * 54;
        this.portrait(p, tool.art, x - 24, 750, 48).setAlpha(
          tool.moves.length ? 1 : 0.4,
        );
      });
      this.button(
        p,
        chosen?.name ?? `Choose action · ${available.length}`,
        1294,
        817,
        244,
        62,
        () => this.open("crew-actions"),
        { art: "marker-brace.webp", small: true },
      );
      this.label(p, "Use your turn. Keep equipment.", 1416, 905, 270, {
        center: true,
        size: 20,
        italic: true,
        color: muted,
        maxHeight: 46,
      });
    }
  }

  private deckStack(p: Layer, x: number, y: number) {
    this.rect(p, x - 45, y - 60, 94, 124, 0x00090a, 0.46, 8);
    for (let i = 0; i < 4; i++) {
      const left = x - 38 + i * 3,
        top = y - 55 - i * 3;
      this.rect(p, left - 1, top - 1, 78, 108, 0x574d35, 0.9, 5, 0x857553);
      this.image(p, "abyss-back.webp", left, top, 76, 106, false);
    }
    this.rule(p, x - 28, y + 70, 56, 0x927e58, 0.5);
  }
  private tool(
    p: Layer,
    tool: Card,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const active = this.selectedTool && this.selected === tool.key;
    const plate = this.add.container(0, 0);
    p.add(plate);
    const sheen = this.rect(
      plate,
      x + 1,
      y,
      w - 2,
      h,
      0xe4b36c,
      0.17,
      10,
      active ? 0xe1b77a : undefined,
    ).setAlpha(active ? 1 : 0);
    const g = this.add.graphics();
    const radius = Math.min(48, Math.floor(h / 2) - 8);
    const cx = x + 57,
      cy = y + h / 2;
    g.fillStyle(0x041010, 0.85).fillCircle(cx + 2, cy + 3, radius + 1);
    g.fillStyle(active ? 0x967b4d : 0x4c5b4e, 1).fillCircle(cx, cy, radius);
    g.lineStyle(2, active ? 0xf6cf83 : 0xb09b70, 0.96).strokeCircle(
      cx,
      cy,
      radius,
    );
    g.lineStyle(1, 0x342b1b, 1).strokeCircle(cx, cy, radius - 3);
    plate.add(g);
    this.portrait(
      plate,
      tool.art,
      cx - radius + 3,
      cy - radius + 3,
      (radius - 3) * 2,
    );
    if (active && motion() && this.drawnSelection !== this.selected)
      this.effects.burst(cx, cy, 0xd8b77b);
    const profession = professionCharacter(tool.moves[0]?.id ?? tool.key);
    const trade = profession ? professions[profession] : undefined;
    const badgeOffset = 24;
    const badgeSize = 31;
    if (active || tool.art.endsWith("-badge.webp")) {
      this.rect(
        plate,
        cx + badgeOffset,
        cy + badgeOffset,
        badgeSize,
        badgeSize,
        0x122f2c,
        1,
        5,
        0xb69b63,
      );
      this.image(
        plate,
        active
          ? "marker-check.webp"
          : trade
            ? trade.hull && trade.hull > 0
              ? "marker-hull.webp"
              : trade.brace && trade.brace > 0
                ? "marker-brace.webp"
                : trade.food && trade.food > 0
                  ? "marker-ration.webp"
                  : "marker-cold.webp"
            : "marker-anchor.webp",
        cx + badgeOffset + 3,
        cy + badgeOffset + 3,
        badgeSize - 6,
        badgeSize - 6,
        false,
      );
    }
    const name = profession
      ? `${tool.name} · ${this.view?.crew[this.view.me]?.professionLeft ?? 0}/2`
      : tool.name;
    this.label(plate, name, x + 120, y + 5, w - 128, {
      size: 29,
      bold: true,
      color: active ? "#ffdb97" : profession ? teal : bronze,
      maxHeight: 37,
    });
    const locked = tool.restriction;
    this.label(plate, locked || tool.effect, x + 120, y + 45, w - 130, {
      size: 23,
      color: locked ? red : ivory,
      maxHeight: Math.max(30, h - (tool.cost ? 81 : 51)),
      bold: Boolean(locked),
    });
    if (tool.cost && !locked) {
      this.image(
        plate,
        "marker-ration.webp",
        x + 120,
        y + h - 23,
        21,
        21,
        false,
      );
      this.label(plate, tool.cost, x + 145, y + h - 24, w - 155, {
        size: 20,
        color: bronze,
        italic: true,
        maxHeight: 24,
      });
    }

    if (locked || !tool.moves.length) {
      this.image(
        plate,
        "marker-warning.webp",
        cx + badgeOffset,
        cy + badgeOffset,
        badgeSize - 4,
        badgeSize - 4,
        false,
      );
      plate.setAlpha(0.72);
      return;
    }
    this.zone(
      plate,
      x,
      y,
      w,
      h,
      tool.name,
      () => {
        this.selectedTool = !active;
        this.selected = active ? "" : tool.key;
        playCue(active ? "reject" : "medallion");
        if (this.modal === "crew-actions") {
          this.close();
          if (!active) this.focusedName = "Commit selected play";
        }
        this.dirty = true;
      },
      (on) => {
        sheen.setAlpha(on ? 0.8 : active ? 1 : 0);
        g.setAlpha(on ? 1 : 0.9);
        if (motion()) {
          this.tweens.killTweensOf(plate);
          this.tweens.add({
            targets: plate,
            x: on ? -5 : 0,
            duration: 130,
            ease: "Sine.easeOut",
          });
        }
      },
    );
  }
  private handCard(
    p: Layer,
    card: Card,
    place: Place,
    animate: boolean,
    index: number,
  ) {
    const active = !this.selectedTool && this.selected === card.key;
    const home = { ...place, y: place.y - (active ? 14 : 0) };
    const c = this.card(p, card, home, {
      selected: active,
      disabled: !card.moves.length,
      decision: true,
    });
    this.cardSprites.set(card.key, c);
    const rim = this.rect(
      c,
      -place.w / 2 - 2,
      -place.h / 2 - 2,
      place.w + 4,
      place.h + 4,
      0,
      0,
      8,
      0xe6c58a,
    ).setVisible(active);
    const glint = this.add.graphics().setAlpha(0);
    c.add(glint);
    glint
      .lineStyle(2, 0xffdfa0, 0.72)
      .lineBetween(
        -place.w / 2 + 12,
        -place.h / 2 + 8,
        place.w / 2 - 12,
        -place.h / 2 + 8,
      );
    glint
      .lineStyle(1, 0xffdfa0, 0.42)
      .lineBetween(
        -place.w / 2 + 8,
        -place.h / 2 + 15,
        -place.w / 2 + 8,
        -place.h / 2 + 85,
      );
    if (active) {
      this.rect(
        c,
        -place.w / 2 + 10,
        -place.h / 2 + 53,
        35,
        35,
        0x213e37,
        0.94,
        5,
        0xa48854,
      );
      this.image(
        c,
        "marker-check.webp",
        -place.w / 2 + 15,
        -place.h / 2 + 58,
        25,
        25,
        false,
      );
    }
    if (
      active &&
      !animate &&
      motion() &&
      this.drawnSelection !== this.selected
    ) {
      c.setY(place.y);
      this.tweens.add({
        targets: c,
        y: home.y,
        duration: 140,
        ease: "Back.easeOut",
      });
    }
    if (!card.moves.length) {
      const blockedRefit = card.refit?.reason;
      this.rect(
        c,
        -place.w / 2 + 10,
        -place.h / 2 + 71,
        place.w - 20,
        blockedRefit ? 50 : 32,
        0x4b241b,
        0.93,
        4,
        0xb97351,
      );
      this.image(
        c,
        "marker-warning.webp",
        -place.w / 2 + 19,
        -place.h / 2 + 76,
        21,
        21,
        false,
      );
      this.tag(
        c,
        (card.restriction ?? "Unavailable").toUpperCase(),
        13,
        -place.h / 2 + 75,
        place.w - 45,
        "#ffe0b6",
        true,
      );
      if (blockedRefit)
        this.tag(
          c,
          `REFIT · ${blockedRefit.toUpperCase()}`,
          13,
          -place.h / 2 + 96,
          place.w - 45,
          "#e1b68c",
          true,
        );
      return;
    }
    const select = () => {
      this.selected = active ? "" : card.key;
      this.selectedTool = false;
      playCue(active ? "stow" : "lift");
      this.dirty = true;
    };
    const z = this.zone(
      c,
      -place.w / 2,
      -place.h / 2,
      place.w,
      place.h,
      card.name,
      select,
      (on) => {
        if (this.dragging || this.locked) return;
        rim.setVisible(on || active);
        glint.setAlpha(on ? 1 : 0);
        if (!motion()) return;
        this.tweens.killTweensOf(c);
        this.tweens.add({
          targets: c,
          y: home.y - (on ? 13 : 0),
          angle: on ? 0 : home.angle,
          scale: on ? 1.065 : 1,
          duration: 120,
          ease: "Cubic.easeOut",
        });
      },
      null,
    );
    this.input.setDraggable(z, true);
    let cancelled = false;
    let lastTrail = { x: c.x, y: c.y };
    let grip = { x: 0, y: 0 };
    let overSlot = false;
    z.on("dragstart", (pointer: Phaser.Input.Pointer) => {
      if (this.locked) return;
      playCue("lift");
      this.dragging = true;
      cancelled = false;
      this.tweens.killTweensOf(c);
      p.bringToTop(c);
      grip = dragGrip(c, { x: pointer.worldX, y: decisionY(pointer.worldY) });
      c.setScale(motion() ? 1.05 : 1).setAngle(0);
      overSlot = false;
      lastTrail = { x: c.x, y: c.y };
      this.dropGlow?.setVisible(true).setAlpha(0.38);
      this.dropGuide?.setVisible(true).setAlpha(0.58);
      this.playHeading?.setText("DRAG TO THE CENTER").setColor(bronze);
      this.renderPlaySlot?.(card);
      this.cancelDrag = () => {
        cancelled = true;
        this.dragging = false;
        this.cancelDrag = undefined;
        this.dropGlow?.setVisible(false);
        this.returnCard(c, home);
      };
    });
    z.on("drag", (pointer: Phaser.Input.Pointer) => {
      if (!cancelled && this.dragging) {
        if (
          motion() &&
          Math.hypot(
            pointer.worldX - lastTrail.x,
            decisionY(pointer.worldY) - lastTrail.y,
          ) > 66
        ) {
          this.effects.burst(
            lastTrail.x,
            tableY(lastTrail.y + 100),
            0xc8aa72,
            "dust",
          );
          lastTrail = { x: pointer.worldX, y: decisionY(pointer.worldY) };
        }
        const {
          x: targetX,
          y: targetY,
          over,
          snap,
        } = dragPosition(
          { x: pointer.worldX, y: decisionY(pointer.worldY) },
          grip,
        );
        if (motion()) {
          c.setAngle(
            Math.max(-5, Math.min(5, (targetX - c.x) * 0.12)) * (1 - snap),
          );
          c.setScale(1.05 + (TABLEAU_HEIGHT / HAND_HEIGHT - 1.05) * snap);
        }
        c.setPosition(targetX, targetY);
        if (over !== overSlot) {
          overSlot = over;
          this.dropGuide?.setAlpha(over ? 1 : 0.58);
          if (over) playCue("latch");
        }
        this.dropGlow?.setAlpha(over ? 1 : 0.38);
        this.playHeading
          ?.setText(over ? "RELEASE TO PLAY" : "DRAG TO THE CENTER")
          .setColor(over ? teal : bronze);
      }
    });
    z.on("dragend", (pointer: Phaser.Input.Pointer) => {
      if (cancelled || !this.dragging) return;
      this.dragging = false;
      this.dropGlow?.setVisible(false);
      this.dropGuide?.setVisible(false);
      this.cancelDrag = undefined;
      if (insidePlayArea(pointer.worldX, decisionY(pointer.worldY))) {
        this.selected = card.key;
        this.selectedTool = false;
        this.commit(card, { x: c.x, y: c.y });
      } else this.returnCard(c, home);
    });
    if (animate) {
      this.deal(c, place.w, place.h, index * 100);
      z.disableInteractive();
      this.time.delayedCall(650 + index * 100, () => {
        if (z.active) z.setInteractive();
      });
    }
  }
  private returnCard(c: Layer, home: Place) {
    playCue("reject");
    this.playHeading
      ?.setText(
        this.view?.swimmer === this.view?.me
          ? "YOU · IN THE WATER"
          : "YOU · ON THE RAFT",
      )
      .setColor(bronze);
    if (this.view) {
      const selected = (
        this.selectedTool ? this.view.tools : this.view.hand
      ).find((card) => card.key === this.selected);
      this.renderPlaySlot?.(selected);
    }
    this.dropGlow?.setVisible(Boolean(this.selected)).setAlpha(1);
    this.dropGuide?.setVisible(Boolean(this.selected)).setAlpha(0.62);
    this.tweens.killTweensOf(c);
    if (motion())
      this.tweens.add({
        targets: c,
        x: home.x,
        y: home.y,
        angle: home.angle,
        scale: 1,
        duration: 210,
        ease: "Back.easeOut",
      });
    else c.setPosition(home.x, home.y).setAngle(home.angle).setScale(1);
  }
  private commit(card: Card, origin?: { x: number; y: number }) {
    if (!card.moves.length || this.session.busy || this.locked) return;
    if (card.moves.length > 1 || card.refit) {
      this.pending = card;
      this.open("target");
      return;
    }
    const move = card.moves[0];
    if (!move) return;
    this.playMove(move, card, origin);
  }
  private playMove(move: Move, card: Card, origin?: { x: number; y: number }) {
    const v = this.view;
    if (
      !v ||
      this.locked ||
      this.session.busy ||
      !v.moves.some((m) => m.id === move.id) ||
      !this.session.acceptsOrder(v.order)
    )
      return;
    this.modal = undefined;
    this.pending = undefined;
    if (v.mode !== "cards" || !motion() || !this.stage) {
      if (v.mode === "cards")
        playCue(
          v.tools.some((tool) => tool.key === card.key) ? "medallion" : "drop",
        );
      this.session.act(move.id, v.order);
      this.dirty = true;
      return;
    }
    const x = playSeatX(v.me, v.me);
    const sprite = this.cardSprites.get(card.key);
    const index = v.tools.findIndex((tool) => tool.key === card.key);
    const src =
      origin ??
      (sprite
        ? { x: sprite.x, y: sprite.y }
        : {
            x:
              index >= 0 && index < 4
                ? 1416 + (index - (Math.min(4, v.tools.length) - 1) / 2) * 54
                : 1416,
            y: index >= 0 && index < 4 ? 774 : 848,
          });
    sprite?.setVisible(false);
    this.locked = true;
    if (this.dialogLayer) {
      this.stopTweens(this.dialogLayer);
      this.dialogLayer.destroy(true);
      this.dialogLayer = undefined;
      this.controls = [];
    }
    this.playOrigin = { x, y: TIDE_ROW, key: move.id };
    const flying =
      index >= 0
        ? this.actionToken(this.stage, card, src.x, tableY(src.y), 245, 275)
        : this.card(
            this.stage,
            card,
            {
              x: src.x,
              y: tableY(src.y),
              w: HAND_WIDTH,
              h: HAND_HEIGHT,
              angle: sprite?.angle ?? 0,
            },
            { decision: true },
          ).setScale(sprite?.scaleX ?? 1);
    this.stage.bringToTop(flying);
    playCue(index >= 0 ? "latch" : "lift");
    const startAngle = flying.angle,
      startScale = flying.scaleX;
    const targetScale = index >= 0 ? 0.78 : TABLEAU_HEIGHT / HAND_HEIGHT;
    const finish = this.onceAfter(420, () => {
      this.locked = false;
      if (!this.session.acceptsOrder(v.order)) {
        this.playOrigin = undefined;
        this.dirty = true;
        return;
      }
      playCue(index >= 0 ? "medallion" : "drop");
      this.session.act(move.id, v.order);
      this.effects.burst(
        x,
        tableY(TIDE_ROW),
        0xd2b47b,
        index >= 0 ? "stamp" : "dust",
      );
      this.dirty = true;
    });
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 300,
      ease: "Cubic.easeInOut",
      onUpdate: (tween) => {
        if (!flying.active) return;
        const t = tween.getValue() ?? 0;
        flying.setPosition(
          src.x + (x - src.x) * t,
          tableY(src.y + (TIDE_ROW - src.y) * t - Math.sin(t * Math.PI) * 36),
        );
        flying.setAngle(startAngle * (1 - t));
        flying.setScale(startScale + (targetScale - startScale) * t);
      },
      onComplete: finish,
    });
  }
  /** A presentation tween cannot own the only path to a legal move. */
  private onceAfter(timeout: number, fn: () => void) {
    let committed = false;
    const finish = () => {
      if (committed) return;
      committed = true;
      fn();
    };
    this.time.delayedCall(timeout, finish);
    return finish;
  }
  private tableau(
    p: Layer,
    v: GameView,
    y: number,
    prior: GameView | undefined,
    compact: boolean,
  ) {
    v.crew.forEach((s, i) => {
      const x = playSeatX(v.me, i);
      const played = v.plays.find((play) => play.actor === i);
      const h = compact ? 165 : TABLEAU_HEIGHT,
        w = compact ? 150 : TABLEAU_WIDTH;
      if (!played) {
        const local = i === v.me;
        const selected = (this.selectedTool ? v.tools : v.hand).find(
          (c) => c.key === this.selected,
        );
        this.rect(p, x - w / 2 + 3, y - h / 2 + 8, w, h, 0x01090a, 0.53, 9);
        this.rect(
          p,
          x - w / 2,
          y - h / 2,
          w,
          h,
          0x091c1d,
          0.78,
          9,
          local ? 0xab8c5d : 0x485e57,
        );
        if (!local) {
          this.image(
            p,
            "abyss-back.webp",
            x - w / 2 + 8,
            y - h / 2 + 8,
            w - 16,
            h - 16,
            false,
          ).setAlpha(0.64);
          this.rect(
            p,
            x - w / 2 + 12,
            y + h / 2 - 37,
            w - 24,
            27,
            0x071617,
            0.9,
            3,
          );
          this.image(
            p,
            s.intention
              ? `marker-${signalMarkers[s.intention.signal]}.webp`
              : s.plan
                ? `marker-${signalMarkers[s.plan]}.webp`
                : s.role === "BOT" || v.joinedSeats.includes(i)
                  ? "marker-anchor.webp"
                  : "marker-flag.webp",
            x - 70,
            y + h / 2 - 33,
            20,
            20,
            false,
          );
          this.label(
            p,
            s.botPlan
              ? botPlanLabel(s.botPlan, v.crew).toUpperCase()
              : s.intention
                ? shortIntent(s.intention, v.crew).toUpperCase()
                : s.plan
                  ? signalLabels[s.plan].toUpperCase()
                  : s.role === "BOT"
                    ? "BOT READY"
                    : v.joinedSeats.includes(i)
                      ? "CHOOSING"
                      : "OPEN SEAT",
            x + 13,
            y + h / 2 - 33,
            w - 50,
            {
              center: true,
              bold: true,
              sans: true,
              color: s.plan || s.botPlan || s.intention ? teal : ivory,
              size: 17,
              maxHeight: 22,
            },
          );
        } else {
          const engraving = this.add.graphics();
          p.add(engraving);
          engraving.lineStyle(1.5, 0x786945, 0.65).strokeCircle(x, y - 45, 24);
          engraving
            .lineStyle(1, 0xb19763, 0.65)
            .lineBetween(x, y - 76, x, y - 14)
            .lineBetween(x - 31, y - 45, x + 31, y - 45);
          engraving
            .fillStyle(0xb19763, 0.8)
            .fillTriangle(x, y - 67, x - 7, y - 44, x + 7, y - 44);
          const active = Boolean(selected) && !v.busy;
          this.dropGuide = this.add
            .graphics()
            .setVisible(active)
            .setAlpha(0.62);
          p.add(this.dropGuide);
          // Corners mark the full accepted drop area, even when not using click-to-commit.
          for (const sx of [-1, 1])
            for (const sy of [-1, 1]) {
              const gx = x + sx * (w / 2 + DROP_MARGIN),
                gy = y + sy * (h / 2 + DROP_MARGIN);
              this.dropGuide
                .lineStyle(2.5, 0xd2b47b, 1)
                .lineBetween(gx, gy, gx - sx * 21, gy)
                .lineBetween(gx, gy, gx, gy - sy * 21);
            }
          this.dropGlow = this.rect(
            p,
            x - w / 2 - 4,
            y - h / 2 - 4,
            w + 8,
            h + 8,
            0xdab566,
            0.16,
            10,
            0xf6d58f,
          ).setVisible(active);
          const reading = this.add.container(0, 0);
          p.add(reading);
          // The dragged card may differ from the selected play. Keep its
          // slot reading and marked instruments together, without changing
          // the saved selection until the player releases it.
          this.renderPlaySlot = (candidate) => {
            reading.removeAll(true);
            const legal = candidate && !v.busy;
            engraving.setVisible(!legal);
            if (legal) {
              this.image(
                reading,
                "abyss-verdigris.webp",
                x - w / 2 + 5,
                y - h / 2 + 5,
                w - 10,
                h - 10,
                false,
              ).setAlpha(0.24);
              this.playSlotReading(reading, v, candidate, x, y, w, h);
            } else {
              this.label(reading, "YOUR PLAY", x, y - 5, w - 12, {
                center: true,
                size: 24,
                color: bronze,
                bold: true,
              });
              this.label(reading, "Tap or drag a card", x, y + 33, w - 24, {
                center: true,
                size: 19,
                color: muted,
              });
            }
            this.showPlayForecast(v, legal ? candidate : undefined);
            this.renderWatchStrip(v, legal ? candidate : undefined);
          };
          this.renderPlaySlot(selected);
          if (selected && !v.busy)
            this.zone(
              p,
              x - w / 2,
              y - h / 2,
              w,
              h,
              "Commit selected play",
              () => this.commit(selected),
              (on) => {
                this.dropHovered = on;
                this.dropGlow?.setAlpha(on ? 1 : 0.65);
              },
            );
        }
      } else this.publicPlay(p, v, played, x, y, w, h, prior);
      this.portrait(p, `${s.id}-badge.webp`, x - 97, y + h / 2 + 11, 42);
      this.label(p, s.name, x - 42, y + h / 2 + 12, 145, {
        size: 22,
        bold: true,
        color: ivory,
      });
      this.tag(p, crewPlayStatus(v, i), x - 42, y + h / 2 + 39, 145, muted);
    });
  }
  private playSlotReading(
    p: Layer,
    v: GameView,
    card: Card,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const top = y - h / 2,
      left = x - w / 2 + 11;
    const preview = playPreview(v, card);
    this.tag(p, "IF PLAYED", x, top + 10, w - 16, teal, true);
    this.label(p, card.name, x, top + 31, w - 18, {
      center: true,
      bold: true,
      size: 23,
      maxHeight: 49,
      color: ivory,
    });
    this.rule(p, left, top + 80, w - 22, 0xb59b69, 0.6);
    if (preview?.kind === "readings" && preview.readings.length) {
      const step = Math.min(25, 95 / preview.readings.length);
      preview.readings.forEach((reading, i) => {
        const row = top + 86 + i * step;
        this.image(
          p,
          `marker-${reading.change.resource}.webp`,
          left,
          row + 2,
          18,
          18,
          false,
        );
        this.label(p, reading.label, left + 22, row, w - 91, {
          sans: true,
          size: Math.min(19, step - 3),
          color: ivory,
          maxHeight: 21,
        });
        this.label(
          p,
          `${reading.before} → ${reading.after}`,
          x + w / 2 - 37,
          row,
          65,
          {
            center: true,
            sans: true,
            size: Math.min(20, step - 2),
            bold: true,
            color: reading.favorable ? teal : red,
          },
        );
      });
    } else {
      this.label(
        p,
        preview?.kind === "choice"
          ? preview.prompt
          : preview
            ? "No immediate resource change"
            : "Resolve the printed effect",
        x,
        top + 103,
        w - 28,
        { center: true, size: 20, color: muted, maxHeight: 70 },
      );
    }
    this.rule(p, left, y + h / 2 - 39, w - 22, 0xb59b69, 0.6);
    this.tag(
      p,
      preview?.kind === "choice"
        ? "CHOOSE  ›"
        : card.refit
          ? "CHOOSE USE  ›"
          : "COMMIT PLAY  ›",
      x,
      y + h / 2 - 32,
      w - 16,
      bronze,
      true,
    );
  }
  private actionToken(
    p: Layer,
    card: Card,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const c = this.add.container(x, y);
    p.add(c);
    const heading = this.label(c, card.name, 0, 0, w - 20, {
      center: true,
      bold: true,
      size: 21,
      color: bronze,
      maxHeight: 36,
    });
    const description = this.label(c, card.effect, 0, 0, w - 20, {
      center: true,
      size: 17,
      color: ivory,
    });
    // A signature can change several resources. Give its actual printed
    // result priority over the medallion size, including on compact tableaux.
    const disk = Math.max(
      40,
      Math.min(
        w * 0.57,
        h * 0.43,
        h - heading.height - description.height - 47,
      ),
    );
    const cy = -h / 2 + disk / 2 + 8;
    const bezel = this.add.graphics();
    c.add(bezel);
    bezel.fillStyle(0x000b0b, 0.8).fillCircle(3, cy + 4, disk / 2 + 8);
    bezel.fillStyle(0x665a3b, 1).fillCircle(0, cy, disk / 2 + 7);
    bezel.lineStyle(2, 0xcaa66c, 0.9).strokeCircle(0, cy, disk / 2 + 7);
    this.portrait(c, card.art, -disk / 2, cy - disk / 2, disk);
    const plaqueY = cy + disk / 2 + 10;
    const plaqueH = h / 2 - plaqueY - 3;
    this.metal(c, -w / 2 + 4, plaqueY, w - 8, plaqueH);
    heading.setY(plaqueY + 7);
    const effectY = plaqueY + heading.height + 13;
    this.rule(c, -w / 2 + 15, effectY - 3, w - 30, 0xa18b5e, 0.4);
    let font = 17;
    while (description.height > h / 2 - effectY - 8 && font > 14)
      description.setFontSize(--font);
    description.setY(effectY);
    c.bringToTop(heading);
    c.bringToTop(description);
    return c;
  }
  private publicPlay(
    p: Layer,
    v: GameView,
    played: CrewPlay,
    x: number,
    y: number,
    w: number,
    h: number,
    prior: GameView | undefined,
  ) {
    const name = played.id.startsWith("feed-") ? "Share a ration" : played.name;
    const effect =
      [
        ...played.changes.map((change) => changeText(v, change)),
        ...(played.markedChannel ? ["Channel marked"] : []),
        ...(played.luredCreature ? ["Creature drawn off"] : []),
        ...(played.swimmerSheltered ? ["Swimmer sheltered"] : []),
        ...(played.retained ? ["Tool retained"] : []),
        ...(played.pair
          ? [played.pair === "guided-line" ? "Guided line" : "Salvage rig"]
          : []),
      ].join("\n") || "No resource change";
    const card: Card = {
      ...blankCard,
      key: played.id,
      name,
      art: played.card
        ? equipmentKey(played.card, played.actor === v.swimmer)
        : toolKey(played.id),
      effect,
    };
    let c: Layer;
    if (played.card) {
      c = this.card(p, card, { x, y, w, h, angle: 0 }, { compact: true });
      this.rect(
        c,
        -w / 2 + 8,
        -h / 2 + 45,
        24,
        24,
        0x203d34,
        0.93,
        4,
        0x957844,
      );
      this.image(
        c,
        "marker-check.webp",
        -w / 2 + 11,
        -h / 2 + 48,
        18,
        18,
        false,
      );
    } else c = this.actionToken(p, card, x, y, w, h);
    if (motion() && newPublicPlay(prior, v, played)) {
      const localFlight =
        this.playOrigin?.key === played.id && played.actor === v.me;
      if (localFlight) this.playOrigin = undefined;
      const remote = v.plays.filter(
        (a) => a.actor !== v.me && newPublicPlay(prior, v, a),
      );
      const timing = publicPlayTiming(
        Math.max(
          0,
          remote.findIndex((a) => a.actor === played.actor),
        ),
        played.actor === v.me,
        Boolean(played.card),
      );
      const { delay } = timing;
      if (played.actor === v.me && !localFlight) {
        c.setScale(0.94);
        this.tweens.add({
          targets: c,
          scale: 1,
          duration: 160,
          ease: "Back.easeOut",
        });
      } else if (!localFlight && played.card) {
        const back = this.image(
          c,
          "abyss-back.webp",
          -w / 2,
          -h / 2,
          w,
          h,
          false,
        );
        c.setY(y - 55)
          .setScale(0.86)
          .setAlpha(0.25);
        this.tweens.add({
          targets: c,
          y,
          scale: 1,
          alpha: 1,
          duration: timing.approach,
          delay,
          ease: "Cubic.easeOut",
          onComplete: () => {
            if (!c.active) return;
            this.tweens.add({
              targets: c,
              scaleX: 0.04,
              duration: timing.fold,
              onComplete: () => {
                if (!c.active) return;
                back.destroy();
                this.tweens.add({
                  targets: c,
                  scaleX: 1,
                  duration: timing.reveal,
                  ease: "Back.easeOut",
                });
                this.effects.burst(x, tableY(y + h / 2 - 7), 0xd1b47e, "dust");
              },
            });
          },
        });
      } else if (!localFlight) {
        c.setY(y - 22)
          .setScale(1.13)
          .setAlpha(0.25);
        this.tweens.add({
          targets: c,
          y,
          scale: 1,
          alpha: 1,
          duration: timing.approach,
          delay,
          ease: "Back.easeOut",
        });
        this.effects.burst(
          x,
          tableY(y - h / 4),
          0xd0ab69,
          "stamp",
          timing.contact - 20,
        );
      }
      if (played.pair) {
        this.effects.burst(
          x,
          tableY(y - h / 3),
          0xe4bd77,
          "stamp",
          timing.flow,
        );
      }
      played.changes.forEach((change, i) => {
        const impact = resourceImpact(change);
        if (!impact) return;
        const color =
          change.resource === "cold" && change.amount > 0
            ? 0xa1c6d4
            : impact.favorable
              ? 0xb5d9b7
              : 0xd28c69;
        this.effects.flow(
          { x, y: tableY(y) },
          impact.destination,
          color,
          timing.flow + i * RESOURCE_IMPACT_STAGGER_MS,
        );
        this.effects.burst(
          impact.destination.x,
          impact.destination.y,
          color,
          change.resource === "cold"
            ? impact.favorable
              ? "shelter"
              : "frost"
            : "stamp",
          timing.impact + i * RESOURCE_IMPACT_STAGGER_MS,
        );
      });
    }
  }
  private lockedCourse(
    p: Layer,
    v: GameView,
    requirement: EncounterRequirement,
    place: Place,
  ) {
    const x = place.x - place.w / 2,
      y = place.y - place.h / 2;
    const plate = this.add.container(0, 0);
    p.add(plate);
    this.metal(plate, x, y, place.w, place.h);
    const reading = crossingReadings(v, v.requirements).find(
      ({ id }) => id === requirement.id,
    );
    if (reading) {
      this.rect(
        plate,
        x + 4,
        y + 4,
        place.w - 8,
        place.h - 8,
        0x101d1c,
        0.91,
        4,
        0x7b6d54,
      );
      const compact = place.h < 130;
      const titleTop = y + 8;
      this.image(
        plate,
        `marker-${reading.marker}.webp`,
        x + 10,
        titleTop + 1,
        20,
        20,
        false,
      );
      this.label(plate, reading.name, x + 35, titleTop, place.w - 46, {
        size: 20,
        bold: true,
        color: muted,
        maxHeight: compact ? 36 : 49,
      });
      this.label(
        plate,
        reading.detail,
        x + 12,
        y + (compact ? 43 : 64),
        place.w - 24,
        { size: 19, bold: true, color: bronze, maxHeight: compact ? 35 : 48 },
      );
      this.rule(plate, x + 11, y + place.h - 29, place.w - 22, 0xb59761, 0.38);
      this.label(
        plate,
        reading.status,
        place.x,
        y + place.h - 24,
        place.w - 16,
        {
          size: 16,
          bold: true,
          sans: true,
          color: red,
          center: true,
          maxHeight: 21,
        },
      );
      return;
    }
    const compact = place.h < 130;
    if (!compact) {
      this.image(
        plate,
        routeArt(requirement.id, v.title),
        x + 7,
        y + 7,
        53,
        53,
        true,
      ).setAlpha(0.46);
      this.rect(plate, x + 7, y + 7, 53, 53, 0x0a1918, 0.35, 4, 0x7c6a50);
    }
    this.image(
      plate,
      "marker-warning.webp",
      compact ? x + 8 : x + 24,
      compact ? y + 8 : y + 24,
      20,
      20,
      false,
    );
    this.label(
      plate,
      requirement.name,
      x + (compact ? 32 : 68),
      y + 7,
      place.w - (compact ? 42 : 78),
      {
        size: compact ? 19 : 21,
        bold: true,
        maxHeight: compact ? 34 : 46,
        color: muted,
      },
    );
    this.label(
      plate,
      requirement.detail,
      x + 11,
      y + (compact ? 40 : 60),
      place.w - 22,
      {
        size: compact ? 17 : 19,
        bold: true,
        maxHeight: compact ? 33 : place.h - 88,
        color: bronze,
      },
    );
    this.tag(
      plate,
      requirement.timing.toUpperCase(),
      place.x,
      y + place.h - 26,
      place.w - 18,
      red,
      true,
    );
  }
  private resolution(p: Layer, v: GameView, prior?: GameView) {
    const owner = v.crew[v.courseSeat]?.name ?? "The helm";
    const action = courseAction(v, this.courseDraft);
    const selected = action?.route;
    const allFatal = noSurvivingCourse(v.routes);
    const prefix = allFatal ? "NO COURSE SAVES ALL THREE · " : "";
    const selectionHeading = selected
      ? `${v.me === v.courseSeat ? "SELECTED" : "FLAG FOR " + owner.toUpperCase()} · ${selected.name.toUpperCase()}`
      : "";
    const courseHeading =
      v.me === v.courseSeat
        ? v.courseSeat === v.helm
          ? "CHOOSE THE CREW'S COURSE"
          : "YOU HOLD THE LINE · CHOOSE THE COURSE"
        : `RECOMMEND A COURSE TO ${owner.toUpperCase()}`;
    const heading = this.tag(
      p,
      prefix + (selectionHeading || courseHeading),
      BOARD_CENTER,
      299,
      1100,
      allFatal ? red : bronze,
      true,
    );
    const locked = v.requirements.filter(
      (requirement) =>
        requirement.route &&
        requirement.state === "locked" &&
        !v.routes.some(({ id }) => id === requirement.id),
    );
    const places = routePlaces(v.routes.length, locked.length);
    const lockedPlaces = lockedCoursePlaces(locked.length);
    if (locked.length)
      this.tag(p, "LOCKED COURSES", 1431, 328, 230, muted, true);
    const readingGlows = new Map<string, GameObjects.Graphics>();
    const readingPlates = new Map<string, Layer>();
    const preview = (route: GameView["routes"][number] | undefined) => {
      for (const [id, glow] of readingGlows) glow.setVisible(id === route?.id);
      for (const [id, plate] of readingPlates)
        plate.setVisible(id === route?.id);
      this.showRouteForecast(v, route);
    };
    v.routes.forEach((r, i) => {
      const place = places[i];
      if (!place) return;
      const c = this.add.container(0, 0);
      p.add(c);
      const x = place.x - place.w / 2,
        y = place.y - place.h / 2;
      const isSelected = selected?.id === r.id;
      const danger = routeDanger(v, r),
        supporters = v.crew
          .filter((s) => v.recommendations[s.seat] === r.id)
          .map((s) => s.name);
      this.metal(c, x, y, place.w, place.h);
      if (danger)
        this.rect(
          c,
          x + 3,
          y + 3,
          place.w - 6,
          place.h - 6,
          0x7b291a,
          0.23,
          8,
          0xc77557,
        );
      const compactRows = place.w < 300;
      const hasShelter = r.forecast.raftCold !== undefined;
      const artHeight = hasShelter ? 103 : 121;
      this.image(
        c,
        routeArt(r.id, v.title, v.plays, v.swimmer, v.rulesVersion),
        x + 10,
        y + 10,
        place.w - 20,
        artHeight,
        true,
      );
      this.rect(c, x + 10, y + 10, place.w - 20, artHeight, 0, 0, 0, 0x9d855e);
      this.label(
        c,
        r.name,
        place.x,
        y + (hasShelter ? 120 : 140),
        place.w - 28,
        {
          center: true,
          bold: true,
          size: compactRows ? 28 : 34,
          maxHeight: 66,
        },
      );
      const lineY = y + (hasShelter ? 188 : 211);
      this.rule(c, x + 18, lineY, place.w - 36, danger ? 0xba6f55 : 0x9b8b62);
      const swimmer = v.swimmer === null ? undefined : v.crew[v.swimmer];
      const raft = raftForecast(v, r);
      const rows = [
        {
          label: r.forecast.pursuitHull
            ? compactRows
              ? "MAW −1"
              : "HULL · MAW −1"
            : r.forecast.rigUsed === "ribs"
              ? compactRows
                ? "RIBS +1"
                : "HULL · RIBS +1"
              : "HULL",
          marker: "hull",
          value:
            r.forecast.hull === v.hull
              ? compactRows
                ? `${v.hull}/${maxHull}`
                : `${v.hull} / ${maxHull} · holds`
              : `${v.hull} → ${r.forecast.hull}/${maxHull}`,
          color: r.forecast.hull < v.hull ? red : ivory,
        },
        ...(swimmer
          ? [
              {
                label: compactRows
                  ? "COLD"
                  : `${swimmer.name.toUpperCase()} · COLD`,
                marker: "cold",
                value: `${swimmer.cold} → ${r.forecast.cold[swimmer.seat]}/${coldLimit}`,
                color:
                  (r.forecast.cold[swimmer.seat] ?? 0) >= coldLimit
                    ? red
                    : ivory,
              },
              ...(raft
                ? [
                    {
                      label: compactRows
                        ? r.forecast.rigUsed === "screen"
                          ? "SCREEN"
                          : r.forecast.raftCold === 1
                            ? "RAFT +1"
                            : r.forecast.raftCold === -1
                              ? "RAFT −1"
                              : "RAFT HOLDS"
                        : raft.label,
                      marker: raft.marker,
                      value: raft.sailors
                        .map((s) =>
                          compactRows
                            ? `${s.name.slice(0, 2)} ${s.after}`
                            : `${s.name} ${s.after}`,
                        )
                        .join(" · "),
                      color:
                        r.forecast.raftCold === 1
                          ? red
                          : r.forecast.raftCold === -1
                            ? teal
                            : muted,
                    },
                  ]
                : []),
              {
                label: r.forecast.rationSpent
                  ? compactRows
                    ? "SPEND 1"
                    : "RATION · SPEND 1"
                  : r.forecast.pursuitRation
                    ? compactRows
                      ? "MIMIC −1"
                      : "RATION · MIMIC −1"
                    : r.forecast.rigUsed === "basket"
                      ? compactRows
                        ? "CRADLE +1"
                        : "RATION · CRADLE +1"
                      : compactRows
                        ? "RATION"
                        : `${swimmer.name.toUpperCase()} · RATION`,
                marker: "ration",
                value: r.forecast.rationSpent
                  ? `${swimmer.ration} → ${swimmer.ration - r.forecast.rationSpent}`
                  : r.forecast.pursuitRation
                    ? `${swimmer.ration} → ${swimmer.ration + r.forecast.ration - 1}`
                    : r.forecast.ration
                      ? `${swimmer.ration} → ${swimmer.ration + r.forecast.ration}`
                      : "No gain",
                color: r.forecast.rationSpent
                  ? red
                  : r.forecast.pursuitRation
                    ? red
                    : r.forecast.ration
                      ? teal
                      : muted,
              },
            ]
          : []),
      ];
      const forecastGlow = this.rect(
        c,
        x + 12,
        lineY + 5,
        place.w - 24,
        rows.length * 29 + 5,
        0xc3aa72,
        0.095,
        4,
      ).setVisible(isSelected);
      readingGlows.set(r.id, forecastGlow);
      rows.forEach((row, j) => {
        const ry = lineY + 10 + j * 29;
        this.image(
          c,
          `marker-${row.marker}.webp`,
          x + 18,
          ry + 2,
          21,
          21,
          false,
        );
        this.label(c, row.label + " · " + row.value, x + 47, ry, place.w - 61, {
          color: row.color,
          size: compactRows ? 24 : 26,
          bold: true,
          sans: true,
          maxHeight: 29,
        });
      });
      const recommended =
        v.me !== v.courseSeat && v.recommendations[v.me] === r.id;
      const lostCount = v.crew.filter(
        (s) => (r.forecast.cold[s.seat] ?? 0) >= coldLimit,
      ).length;
      const shortDanger =
        r.forecast.hull === 0
          ? lostCount
            ? "Raft & crew lost"
            : "Raft lost"
          : lostCount === 1
            ? (v.crew.find((s) => (r.forecast.cold[s.seat] ?? 0) >= coldLimit)
                ?.name ?? "Sailor") + " lost"
            : lostCount + " sailors lost";
      const charter = charterRouteReading(v.challengeId, v, r);
      const note =
        (charter
          ? `${danger ? (compactRows ? "Loss" : shortDanger) : "Rescue"} · ${charter.met ? "Charter met" : "Charter missed"}`
          : "") ||
        (danger ? (compactRows ? shortDanger : danger) : "") ||
        (r.forecast.channelMarked ? "Mark safe channel" : "") ||
        (r.forecast.outcome === "recover"
          ? r.id === "cut-gear"
            ? cutSlotReading(v.pursuit)
            : "Equipment decision follows"
          : r.id === "keep-gear"
            ? "Keep your equipment slots"
            : r.forecast.outcome === "won"
              ? r.forecast.braceUsed
                ? compactRows
                  ? `${r.forecast.braceUsed} brace · Rescue`
                  : `Spend ${r.forecast.braceUsed} brace · Rescue`
                : compactRows
                  ? "Reach cutter"
                  : "Reach the rescue vessel"
              : v.tide === 7 &&
                  survivalRules(v) &&
                  r.forecast.outcome === "board"
                ? (approachCourseReading(v, r) ?? "Final crossing follows")
                : "");
      if (note) {
        this.rect(
          c,
          x + 13,
          y + place.h - 39,
          place.w - 26,
          29,
          danger ? 0x5d281d : 0x132c2b,
          0.92,
          4,
        );
        this.image(
          c,
          danger
            ? "marker-warning.webp"
            : r.forecast.outcome === "recover"
              ? "marker-card.webp"
              : r.forecast.outcome === "won"
                ? "marker-check.webp"
                : "marker-anchor.webp",
          x + 21,
          y + place.h - 35,
          20,
          20,
          false,
        );
        this.label(c, note, place.x + 10, y + place.h - 36, place.w - 66, {
          size: 18,
          bold: true,
          color: danger ? red : charter?.met ? teal : bronze,
          center: true,
          maxHeight: 26,
        });
      } else
        this.tag(
          c,
          isSelected
            ? "SELECTED"
            : recommended
              ? "FLAG RAISED"
              : "SELECT COURSE",
          place.x,
          y + place.h - 31,
          place.w - 40,
          bronze,
          true,
        );
      if (supporters.length) {
        if (
          motion() &&
          prior?.mode === "event" &&
          prior.tide === v.tide &&
          v.recommendations.some(
            (recommendation, seat) =>
              recommendation === r.id && prior.recommendations[seat] !== r.id,
          )
        )
          this.effects.burst(x + 32, tableY(y + 24), 0xd1b47c);
        this.rect(
          c,
          x + 15,
          y + 13,
          place.w - 30,
          27,
          0x101e1e,
          0.92,
          4,
          0x968153,
        );
        this.image(c, "marker-flag.webp", x + 21, y + 16, 20, 20, false);
        this.tag(
          c,
          supporters
            .map((name) =>
              name === v.crew[v.me]?.name && recommended ? "Your flag" : name,
            )
            .join(" · "),
          place.x + 12,
          y + 15,
          place.w - 68,
          bronze,
          true,
        );
      }
      // On a preview, the upper face becomes an engraved cost reading.
      // Keep the title, exact totals, danger seal and live rail visible.
      const readingPlate = this.add.container(0, 0);
      c.add(readingPlate);
      this.rect(
        readingPlate,
        x + 10,
        y + 10,
        place.w - 20,
        lineY - y - 17,
        0x091a1a,
        1,
        0,
        0x9d855e,
      );
      this.image(
        readingPlate,
        "abyss-verdigris.webp",
        x + 11,
        y + 11,
        place.w - 22,
        lineY - y - 19,
        false,
      ).setAlpha(0.18);
      this.label(readingPlate, r.name, place.x, y + 15, place.w - 38, {
        center: true,
        bold: true,
        size: compactRows ? 25 : 29,
        maxHeight: 52,
      });
      this.rule(readingPlate, x + 20, y + 69, place.w - 40, 0x9b8b62, 0.65);
      const readings = courseReadings(r.breakdown, compactRows, false);
      const readingStep = (lineY - y - 84) / readings.length;
      readings.forEach((reading, j) => {
        const ry = y + 76 + j * readingStep;
        this.image(
          readingPlate,
          `marker-${reading.marker}.webp`,
          x + 17,
          ry + 2,
          17,
          17,
          false,
        );
        this.label(readingPlate, reading.text, x + 39, ry, place.w - 53, {
          sans: true,
          size: compactRows ? 19 : 21,
          maxHeight: readingStep,
          color: ivory,
        });
      });
      readingPlates.set(r.id, readingPlate.setVisible(isSelected));
      const courseGlow = this.rect(
        c,
        x + 2,
        y + 2,
        place.w - 4,
        place.h - 4,
        0,
        0,
        8,
        isSelected ? 0xffd68b : 0xe2be7b,
      ).setVisible(isSelected);
      if (isSelected) {
        // The seal stays on the selected plate while another is previewed.
        const seal = this.add.graphics();
        seal
          .fillStyle(0x0d2525, 0.98)
          .fillCircle(x + place.w - 33, y + artHeight - 9, 21);
        seal
          .lineStyle(2, 0xe0bd79, 1)
          .strokeCircle(x + place.w - 33, y + artHeight - 9, 20);
        c.add(seal);
        this.image(
          c,
          v.me === v.courseSeat ? "marker-helm.webp" : "marker-flag.webp",
          x + place.w - 48,
          y + artHeight - 24,
          30,
          30,
          false,
        );
      }
      c.bringToTop(readingPlate);
      if (!v.busy && availableCourse(v, r.id))
        this.zone(
          c,
          x,
          y,
          place.w,
          place.h,
          `Select ${r.name}`,
          () => {
            const current = this.refreshView();
            this.courseDraft = draftCourse(current, r.id);
            const next = courseAction(current, this.courseDraft);
            this.focusedName = next ? "Course order" : "";
            this.dirty = true;
          },
          (on) => {
            courseGlow.setVisible(on || isSelected);
            if (on) {
              this.routePreview = r.id;
              preview(r);
              heading.setText(
                prefix +
                  (isSelected
                    ? selectionHeading
                    : `PREVIEW · ${r.name.toUpperCase()}`),
              );
            } else if (this.routePreview === r.id) {
              this.routePreview = "";
              preview(selected);
              heading.setText(prefix + (selectionHeading || courseHeading));
            }
            this.tweens.killTweensOf(c);
            if (motion())
              this.tweens.add({
                targets: c,
                y: on ? -8 : 0,
                duration: 120,
                ease: "Cubic.easeOut",
              });
          },
          "click",
        );
    });
    locked.forEach((requirement, i) => {
      const place = lockedPlaces[i];
      if (place) this.lockedCourse(p, v, requirement, place);
    });
    preview(selected);
    // The brass order sits between the fate plates and the completed plays.
    // Selecting a plate never advances the voyage or sends a flag.
    if (action) {
      this.button(
        p,
        `${action.label} · ${action.route.name}`,
        BOARD_CENTER - 255,
        704,
        510,
        54,
        () => {
          if (!this.session.acceptsOrder(v.order)) return;
          const current = this.refreshView();
          const next = courseAction(current, this.courseDraft);
          if (!next || next.disabled) return;
          if (next.kind === "review") {
            this.fatalCourse = next.route.id;
            this.open("fatal-course");
            this.focusedName = next.inevitable
              ? "Return to courses"
              : "Reconsider";
          } else if (next.kind === "commit") {
            this.session.act(next.route.id, v.order);
          } else {
            void this.session.recommend(next.route.id, v.order);
          }
        },
        {
          primary: true,
          small: true,
          disabled: action.disabled,
          controlName: "Course order",
          art:
            action.kind === "review"
              ? "marker-warning.webp"
              : v.me === v.courseSeat
                ? "marker-helm.webp"
                : "marker-flag.webp",
        },
      );
    } else {
      this.tag(
        p,
        v.busy
          ? "SENDING ORDER…"
          : v.me === v.courseSeat
            ? "SELECT A PLATE TO SET COURSE"
            : "SELECT A PLATE TO RAISE A FLAG",
        BOARD_CENTER,
        715,
        600,
        bronze,
        true,
      );
    }
    this.tag(p, "PLAYED THIS TIDE", 350, 715, 350, muted);
    this.tableau(p, v, 844, prior, true);
  }
  private recovery(p: Layer, v: GameView, animate: boolean) {
    const r = recoveryReading(v);
    if (!r) return;
    const draft = confirmDecision(v, this.decisionDraft);
    const order = recoveryOrder(v, draft);
    if (!r.active) {
      this.recoveryWaiting(p, r);
      return;
    }

    this.tag(
      p,
      r.cut
        ? "PERMANENT SACRIFICE · TWO SLOTS BECOME ONE · NO REPLACEMENT"
        : (order?.consequence ??
            "RECOVERED EQUIPMENT · SWAP, FIT TO THE RAFT, OR LEAVE"),
      BOARD_CENTER,
      309,
      1190,
      r.cut ? red : bronze,
      true,
    );
    const choose = (id: string) => {
      if (this.locked || !this.session.acceptsOrder(v.order)) return;
      this.decisionDraft = draft?.id === id ? undefined : draftDecision(v, id);
      this.dirty = true;
      playCue("lift");
    };
    const reveal = (layer: Layer, delay = 0) => {
      if (!animate || !motion()) return;
      const y = layer.y;
      layer.setAlpha(0).setY(y + 18);
      this.tweens.add({
        targets: layer,
        alpha: 1,
        y,
        delay,
        duration: 270,
        ease: "Cubic.easeOut",
      });
    };
    let selectedLayer: Layer | undefined;
    let foundLayer: Layer | undefined;
    if (r.found) {
      this.tag(p, "THE FIND · NOT IN YOUR HAND YET", 534, 330, 390, teal, true);
      foundLayer = this.card(p, r.found, {
        x: 534,
        y: 532,
        w: 250,
        h: 340,
        angle: -2,
      });
      reveal(foundLayer);
      this.rect(p, 735, 352, 1, 365, 0xa58e63, 0.55);
    }
    const handCenter = r.cut ? BOARD_CENTER : 1120;
    this.tag(
      p,
      `YOUR CURRENT HAND · ${r.hand.length} SLOT${r.hand.length === 1 ? "" : "S"}`,
      handCenter,
      330,
      r.cut ? 860 : 700,
      bronze,
      true,
    );
    const places = spread(
      r.hand.length,
      handCenter,
      r.cut ? 568 : 532,
      r.cut ? 310 : 250,
      r.cut ? 403 : 340,
      r.cut ? 44 : 34,
    );
    r.hand.forEach((card, i) => {
      const place = places[i];
      if (!place) return;
      const move = recoveryCardMove(r.hand, i);
      const active = Boolean(move && draft?.id === move.id);
      const layer = this.card(
        p,
        card,
        { ...place, y: place.y - (active ? 7 : 0) },
        { selected: active },
      );
      if (active) selectedLayer = layer;
      this.tag(
        p,
        active
          ? r.cut
            ? "SELECTED TO CUT"
            : "SELECTED TO REPLACE"
          : move
            ? r.cut
              ? "SELECT TO CUT"
              : "SELECT TO REPLACE"
            : card.moves.length
              ? "IDENTICAL COPY"
              : "ALREADY IN HAND",
        place.x,
        place.y + place.h / 2 + 9,
        place.w + 30,
        active ? (r.cut ? red : teal) : move ? bronze : muted,
        true,
      );
      if (move && !v.busy) {
        const zone = this.zone(
          layer,
          -place.w / 2,
          -place.h / 2,
          place.w,
          place.h,
          `Select ${move.name}`,
          () => choose(move.id),
          (on) => {
            if (!motion() || this.locked) return;
            this.tweens.killTweensOf(layer);
            this.tweens.add({
              targets: layer,
              y: place.y - (active || on ? 7 : 0),
              duration: 130,
              ease: "Sine.easeOut",
            });
          },
        );
        if (animate && motion()) {
          zone.disableInteractive();
          this.time.delayedCall(300 + i * 70, () => {
            if (zone.active) zone.setInteractive();
          });
        }
      }
      reveal(layer, i * 70);
    });
    this.recoveryFittings(p, v, r, draft?.id, choose);
    this.recoveryPreview(p, r, order);
    const commit = (move: Move, layer?: Layer) => {
      if (this.locked || !this.session.acceptsOrder(v.order)) return;
      const finish = () => {
        this.locked = false;
        this.decisionDraft = undefined;
        this.session.act(move.id, v.order);
        this.dirty = true;
      };
      playCue(r.cut ? "cut" : "stow");
      if (!layer || !motion()) {
        finish();
        return;
      }
      this.locked = true;
      const done = this.onceAfter(380, finish);
      this.tweens.killTweensOf(layer);
      p.bringToTop(layer);
      const fitting = rigIds.findIndex((id) => move.id === `rig-${id}`);
      const swap = !r.cut && Boolean(move.card) && foundLayer && selectedLayer;
      const destination = swap ? { x: layer.x, y: layer.y + 7 } : undefined;
      if (swap && foundLayer && destination) {
        this.tweens.killTweensOf(foundLayer);
        p.bringToTop(foundLayer);
        this.tweens.add({
          targets: foundLayer,
          ...destination,
          angle: 0,
          duration: 285,
          ease: "Cubic.easeInOut",
        });
      }
      this.tweens.add({
        targets: layer,
        x:
          fitting >= 0
            ? 418 + fitting * 382
            : r.cut
              ? layer.x + 95
              : swap
                ? layer.x - 70
                : layer.x - 85,
        y: fitting >= 0 ? 813 : layer.y + (r.cut ? 175 : 95),
        angle: r.cut ? 16 : -9,
        scale: fitting >= 0 ? 0.2 : r.cut ? 0.84 : 0.62,
        alpha: 0,
        duration: 285,
        ease: "Cubic.easeIn",
        onComplete: done,
      });
    };
    if (r.cut) {
      this.label(
        p,
        order?.consequence ??
          "The cut cannot be undone. Select the item to lose.",
        BOARD_CENTER,
        889,
        1135,
        { center: true, size: 24, color: red, bold: true },
      );
    }
    const keep = v.moves.find((m) => m.id === "keep-hand");
    if (keep)
      this.button(
        p,
        "Leave the find · Keep hand",
        447,
        940,
        400,
        50,
        () => commit(keep, foundLayer),
        { disabled: v.busy, art: "marker-anchor.webp" },
      );
    this.button(
      p,
      order?.name ??
        (r.cut ? "Select an item to cut" : "Select a change first"),
      r.cut ? 705 : 870,
      940,
      r.cut ? 470 : 560,
      50,
      () => {
        const move = confirmDecision(v, this.decisionDraft);
        if (!move || !order) return;
        commit(
          move,
          selectedLayer ??
            (move.id.startsWith("rig-") ? foundLayer : undefined),
        );
      },
      {
        primary: true,
        disabled: !draft || !order || v.busy,
        art: r.cut ? "marker-warning.webp" : "marker-card.webp",
      },
    );
  }
  private recoveryWaiting(p: Layer, r: RecoveryReading) {
    this.tag(
      p,
      `${r.owner.name.toUpperCase()} · EQUIPMENT DECISION`,
      BOARD_CENTER,
      330,
      1000,
      bronze,
      true,
    );
    this.metal(p, 618, 405, 644, 126);
    this.portrait(p, `${r.owner.id}-badge.webp`, 640, 423, 85);
    this.label(
      p,
      r.cut
        ? `${r.owner.name} chooses what to cut loose.`
        : `${r.owner.name} decides what to do with the find.`,
      748,
      426,
      482,
      { size: 27, bold: true, maxHeight: 62 },
    );
    this.label(p, "Their equipment remains private.", 748, 492, 480, {
      size: 22,
      color: muted,
    });
    if (r.found) {
      this.tag(
        p,
        "RECOVERED FROM THE LOCKER",
        BOARD_CENTER,
        564,
        500,
        teal,
        true,
      );
      this.card(p, r.found, {
        x: BOARD_CENTER,
        y: 774,
        w: 255,
        h: 356,
        angle: 0,
      });
    } else if (r.cut) {
      this.fadedArt(p, "undertow.webp", 580, 540, 720, 360, true).setAlpha(
        0.92,
      );
      this.tag(
        p,
        "ONE SLOT LOST FOR THE VOYAGE",
        BOARD_CENTER,
        867,
        620,
        red,
        true,
      );
    }
  }
  private recoveryFittings(
    p: Layer,
    v: GameView,
    r: RecoveryReading,
    draftId: string | undefined,
    choose: (id: string) => void,
  ) {
    if (!r.cut && v.rulesVersion >= rigRulesVersion) {
      this.rule(p, 365, 738, 1140);
      this.tag(
        p,
        r.fittingReason ??
          `FIT TO THE RAFT · SPEND 1 HELD RATION · ${r.owner.ration} → ${r.owner.ration - 1}`,
        BOARD_CENTER,
        744,
        1120,
        r.fittingReason ? muted : bronze,
        true,
      );
      if (v.rig) {
        this.metal(p, 646, 774, 588, 74);
        this.image(p, `rig-${v.rig}.webp`, 657, 782, 58, 58, true);
        this.label(p, rigs[v.rig].name, 730, 783, 485, {
          bold: true,
          size: 24,
        });
        this.label(p, "The raft can carry only one fitting.", 730, 812, 485, {
          size: 20,
          color: muted,
        });
      } else {
        rigIds.forEach((id, i) => {
          const move = v.rigMoves.find((m) => m.id === `rig-${id}`);
          const active = Boolean(move && draftId === move.id);
          const x = 372 + i * 382;
          const tile = this.add.container(0, 0);
          p.add(tile);
          this.metal(tile, x, 767, 365, 91);
          if (active)
            this.rect(tile, x + 3, 770, 359, 85, 0x705432, 0.22, 5, 0xe5bb73);
          this.image(tile, `rig-${id}.webp`, x + 9, 775, 74, 74, true).setAlpha(
            move ? 1 : 0.6,
          );
          this.label(tile, rigs[id].name, x + 93, 774, 263, {
            size: 23,
            bold: true,
            color: move ? ivory : muted,
            maxHeight: 28,
          });
          this.label(tile, rigs[id].detail, x + 93, 803, 263, {
            size: 17,
            color: move ? teal : muted,
            maxHeight: 47,
          });
          if (move && !v.busy)
            this.zone(tile, x, 767, 365, 91, `Select ${rigs[id].name}`, () =>
              choose(move.id),
            );
        });
      }
    }
  }
  private recoveryPreview(
    p: Layer,
    r: RecoveryReading,
    order: RecoveryOrder | undefined,
  ) {
    const readingY = r.cut ? 812 : 865;
    this.metal(p, 365, readingY, 1140, 64);
    const before = r.hand.map((c) => c.name).join(" · ");
    this.tag(p, "HAND NOW", 386, readingY + 5, 350, bronze);
    this.label(p, before, 386, readingY + 29, 410, {
      size: 22,
      bold: true,
      maxHeight: 30,
    });
    this.image(p, "marker-card.webp", 797, readingY + 18, 31, 31, false);
    this.tag(p, "HAND AFTER", 843, readingY + 5, 427, bronze);
    this.label(
      p,
      order?.after.join(" · ") ?? "Select a choice",
      843,
      readingY + 29,
      421,
      {
        size: 22,
        bold: true,
        color: order ? (r.cut ? red : teal) : muted,
        maxHeight: 30,
      },
    );
    this.rect(p, 1272, readingY + 8, 1, 46, 0xa58e63, 0.55);
    this.tag(p, "HELD RATIONS", 1300, readingY + 5, 192, bronze);
    this.label(
      p,
      order
        ? `${order.rationBefore} → ${order.rationAfter}${order.cost ? " · spend 1" : " · no cost"}`
        : String(r.owner.ration),
      1300,
      readingY + 29,
      193,
      { size: 22, bold: true, color: order?.cost ? red : teal, maxHeight: 30 },
    );
  }
  private ending(p: Layer, v: GameView, prior?: GameView) {
    const won = v.mode === "won";
    const account = debrief(v.watchHistory, v.crew, v.hull, won);
    const plan = endingPlan(
      won,
      v.hull,
      v.crew.map((s) => s.cold),
    );
    const reveal = motion() && newEnding(prior, v);
    // The outcome owns the entire sea stage. The last encounter is retained
    // as a journal entry, not reused as a misleading backdrop.
    const scene = this.fadedArt(p, plan.art, 140, 78, 1600, 700, true).setAlpha(
      0.96,
    );
    if (reveal) {
      scene.setAlpha(0.22);
      this.tweens.add({
        targets: scene,
        alpha: 0.96,
        duration: plan.duration,
        ease: "Sine.easeOut",
      });
    }
    const header = this.add.container(0, 0);
    p.add(header);
    const top = 93;
    this.image(
      header,
      won ? "marker-check.webp" : "marker-warning.webp",
      344,
      top + 1,
      37,
      37,
      false,
    );
    this.tag(
      header,
      won ? "All three rescued" : "Voyage ended",
      394,
      top + 7,
      590,
      plan.color,
    );
    const title = this.label(header, plan.title, 344, top + 42, 770, {
      size: 62,
      bold: true,
      color: plan.color,
      maxHeight: 80,
    });
    title.setShadow(2, 3, "#051317", 4, true, true);
    const story = this.label(header, plan.subtitle, 348, top + 113, 650, {
      size: 27,
      italic: true,
      maxHeight: 74,
    });
    story.setShadow(1, 2, "#061317", 3, true, true);
    this.rule(header, 348, top + 158, 665, 0xb19a70, 0.6);
    this.tag(header, "Final entry", 348, top + 169, 580, bronze);
    const lastEvent =
      account?.title ??
      (v.result
        ? `${tideName(v.result.tide)} · ${v.result.event}`
        : "Last watch");
    const lastCourse = account?.course ?? v.result?.choice ?? "Voyage settled";
    this.label(header, lastEvent, 348, top + 192, 630, {
      size: 21,
      color: ivory,
      maxHeight: 25,
    }).setShadow(1, 2, "#061317", 3, true, true);
    this.label(header, lastCourse, 348, top + 216, 630, {
      size: 26,
      bold: true,
      maxHeight: 29,
    }).setShadow(1, 2, "#061317", 3, true, true);
    if (v.receipt && v.result)
      this.button(
        header,
        "Review final watch",
        348,
        top + 239,
        324,
        46,
        () => this.open("settlement"),
        { small: true, art: "mast-entries.webp" },
      );
    v.crew.forEach((s, i) => {
      const x = PLAY_CENTERS[i] ?? 940;
      const c = this.add.container(x, 512);
      p.add(c);
      const lost = s.cold >= coldLimit;
      this.rect(c, -144, -120, 288, 267, 0x041010, 0.7, 8);
      this.image(c, "abyss-face.webp", -140, -124, 280, 266, false);
      const portrait = this.image(
        c,
        `${s.id}.webp`,
        -124,
        -109,
        248,
        144,
        true,
      );
      if (!won) portrait.setTint(lost ? 0x919c9d : 0xb6b7b0);
      const emblem = this.add.graphics();
      c.add(emblem);
      emblem
        .fillStyle(won ? 0x304e3e : 0x3d3931, 0.97)
        .fillCircle(107, -91, 17);
      emblem.lineStyle(1.5, 0xc1a76e, 0.94).strokeCircle(107, -91, 17);
      this.image(
        c,
        won
          ? "marker-check.webp"
          : lost
            ? "marker-warning.webp"
            : "marker-anchor.webp",
        95,
        -103,
        24,
        24,
        false,
      );
      this.label(c, s.name, 0, 39, 240, {
        center: true,
        size: 32,
        bold: true,
        color: ink,
      });
      this.tag(
        c,
        sailorEnding(won, s.cold).status.toUpperCase(),
        0,
        76,
        242,
        won ? "#34564a" : lost ? "#8d382c" : "#5e5240",
        true,
      );
      this.rule(c, -116, 99, 232, 0x81643d, 0.55);
      if (!won) {
        this.rect(c, -122, 4, 244, 30, lost ? 0x3b211b : 0x304144, 0.94, 2);
        this.label(c, lost ? "FATAL COLD" : "BELOW COLD LIMIT", 0, 8, 230, {
          center: true,
          size: 20,
          bold: true,
          color: lost ? "#f2c6a9" : "#d6dcd5",
          maxHeight: 22,
        });
      }

      this.image(c, "marker-ink-cold.webp", -110, 106, 20, 20, false);
      const coldReading = `${s.cold}/${coldLimit}`;
      this.label(c, coldReading, -85, 105, 110, {
        size: 18,
        color: lost ? "#8d382c" : ink,
        bold: true,
      });
      this.image(c, "marker-ink-ration.webp", 18, 106, 20, 20, false);
      this.label(c, `Ration ${s.ration}`, 43, 105, 93, {
        size: 18,
        color: ink,
        bold: true,
      });
      if (reveal) {
        c.setAlpha(0.38)
          .setY(512 + plan.lift)
          .setScale(won ? 0.98 : 1);
        this.tweens.add({
          targets: c,
          y: 512,
          alpha: 1,
          scale: 1,
          delay: i * plan.stagger,
          duration: 360,
          ease: "Sine.easeOut",
        });
      }
    });
    const charter = v.report && charterSettlement(v.report, v.crew);
    if (charter) {
      this.rect(p, 400, 663, 1080, 34, 0x0a1b1b, 0.9, 4, 0x8c7753);
      this.label(
        p,
        `${charter.status.toUpperCase()} · ${charter.name} · ${charter.detail}`,
        BOARD_CENTER,
        667,
        1050,
        {
          center: true,
          bold: true,
          size: 24,
          maxHeight: 27,
          color: charter.met ? teal : bronze,
        },
      );
    }
    const detailY = charter ? 703 : 668;
    if (account) {
      this.rule(p, 434, detailY - 3, 1012, 0x9b875c, 0.48);
      const reading = won
        ? account.margin
        : v.receipt
          ? `Hull ${v.receipt.opening.hull} → ${v.receipt.before.hull} → ${v.receipt.after.hull} · Cold limit ${coldLimit}`
          : account.thresholds.join(" · ");
      this.label(p, reading, BOARD_CENTER, detailY + 6, 1090, {
        center: true,
        size: 24,
        bold: true,
        color: won ? teal : red,
        maxHeight: 34,
      });
      const detail = won
        ? (account.related.at(-1) ??
          "The crew kept hull and cold within the survival limits.")
        : account.alternative;
      this.label(p, detail, BOARD_CENTER, detailY + 42, 1060, {
        center: true,
        size: 22,
        color: ivory,
        maxHeight: 42,
      });
    }
    const rematch = v.online && v.rematch;
    const actions = [
      {
        name: "Review voyage",
        art: "mast-entries.webp",
        run: () => {
          this.open("entries");
          this.page = 0;
        },
        primary: false,
      },
      ...(!v.online || rematch
        ? [
            {
              name: v.rematchPending
                ? v.rematchMode
                  ? `Join ${retryModeName(v.rematchMode).toLowerCase()}`
                  : "Join next voyage"
                : "Sail again",
              art: "marker-helm.webp",
              run: () =>
                v.rematchPending
                  ? void this.session.rematch()
                  : this.open("retry"),
              primary: true,
            },
          ]
        : []),
      {
        name: v.online ? "Return to harbour" : "Choose your crew",
        art: "marker-anchor.webp",
        run: () => this.session.restart(),
        primary: false,
      },
    ];
    actions.forEach((action, i) => {
      const w = actions.length === 3 ? 330 : 355;
      const x =
        BOARD_CENTER + (i - (actions.length - 1) / 2) * (w + 25) - w / 2;
      this.button(p, action.name, x, 794, w, 65, action.run, {
        art: action.art,
        primary: action.primary,
        disabled: v.busy,
      });
    });
    if (v.online && (v.rematchMode || !rematch))
      this.label(
        p,
        v.rematchMode
          ? retryJoinDetail(v.rematchMode)
          : "The helm can offer another voyage. You choose whether to join.",
        BOARD_CENTER,
        863,
        1050,
        {
          center: true,
          size: 21,
          color: muted,
          maxHeight: 28,
        },
      );
  }
  private dialog(p: Layer, v: GameView) {
    this.controls = [];
    this.focus = -1;
    this.rect(
      p,
      0,
      0,
      WIDTH,
      HEIGHT,
      0x020a0c,
      this.modal === "settlement" ? 0.42 : 0.78,
      0,
    );
    p.add(this.add.zone(0, 0, WIDTH, HEIGHT).setOrigin(0).setInteractive());
    const surface = this.add
      .container((WIDTH - (WIDTH * HEIGHT) / DESIGN_HEIGHT) / 2, 0)
      .setScale(HEIGHT / DESIGN_HEIGHT);
    p.add(surface);
    p = surface;
    const modal = this.modal;
    if (modal === "logbook") {
      this.logbookDialog(p, v);
      return;
    }
    if (modal === "crew-actions") {
      this.crewActionsDialog(p, v);
      return;
    }
    if (modal === "watch-notes") {
      this.watchNotesDialog(p, v);
      return;
    }
    if (modal === "retry") {
      this.retryDialog(p, v);
      return;
    }
    if (modal === "practice") {
      this.practiceDialog(p);
      return;
    }
    if (modal === "contracts") {
      this.contractDialog(p, v);
      return;
    }
    if (modal === "journal") {
      this.journalDialog(p, v);
      return;
    }
    if (modal === "chart") {
      const map = this.add.container(-140, -138);
      p.add(map);
      this.navigation(map, v, false);
      this.button(p, "Close chart", 1240, 142, 185, 50, () => this.close(), {
        small: true,
      });
      return;
    }
    if (modal === "settlement") {
      this.settlementDialog(p, v);
      return;
    }
    if (modal === "fatal-course") {
      this.fatalCourseDialog(p, v);
      return;
    }
    if (modal === "audio") {
      this.audioDialog(p);
      return;
    }
    if (modal === "target") {
      this.targetDialog(p, v);
      return;
    }
    if (modal === "assist") {
      this.assistDialog(p, v);
      return;
    }
    if (modal === "roster") {
      this.rosterDialog(p, v);
      return;
    }
    if (modal === "signals") {
      this.signalDialog(p, v);
      return;
    }
    if (modal === "invites") {
      this.sheet(p, 360, 270, 880, 460, "PRIVATE CREW INVITES");
      this.label(
        p,
        "Share each seat link only with the sailor who will use it.",
        800,
        380,
        790,
        { center: true, size: 25 },
      );
      v.invites.forEach((seat, i) =>
        this.button(
          p,
          `Copy ${v.crew[seat]?.name ?? "friend"}'s link`,
          510,
          455 + i * 75,
          580,
          57,
          () => void this.session.invite(seat),
          { art: "mast-invites.webp" },
        ),
      );
      this.button(
        p,
        "Manual copy · Ledger",
        600,
        654,
        400,
        52,
        () => this.ledger(),
        { small: true },
      );
      if (v.message)
        this.label(p, v.message, 800, 615, 750, {
          center: true,
          size: 18,
          color: bronze,
          maxHeight: 38,
        });
      return;
    }
    this.book(p, v, modal === "entries");
  }
  private crewActionsDialog(p: Layer, v: GameView) {
    this.sheet(p, 260, 152, 1080, 696, "CREW ACTIONS");
    this.label(
      p,
      "Choose an action instead of using equipment.",
      800,
      255,
      985,
      { center: true, size: 29, italic: true },
    );
    crewActionPlaces(v.tools.length).forEach(({ x, y, w, h }, i) => {
      const tool = v.tools[i];
      if (!tool) return;
      this.metal(p, x, y, w, h);
      this.tool(p, tool, x + 10, y + 12, w - 20, h - 24);
    });
  }
  private logbookDialog(p: Layer, v: GameView) {
    this.sheet(p, 370, 173, 860, 654, "SHIP'S LOG");
    const tools = tableTools(v, this.audioOn);
    const items = [
      ...tools.map((t) => ({ ...t, act: () => this.open(t.panel) })),
      {
        label: "Accessible ledger",
        art: "mast-rules.webp",
        act: () => this.ledger(),
      },
    ];
    items.forEach((t, i) => {
      const row = Math.floor(i / 3),
        col = i % 3;
      const columns = Math.min(3, items.length - row * 3);
      const x = 800 + (col - (columns - 1) / 2) * 252,
        y = 351 + row * 169;
      const plate = this.add.container(0, 0);
      p.add(plate);
      const brass = this.add.graphics();
      plate.add(brass);
      const draw = (hover: boolean) => {
        brass.clear();
        brass.fillStyle(0x020c0d, 0.75).fillCircle(x + 3, y + 5, 62);
        brass.fillStyle(hover ? 0x655039 : 0x193431, 1).fillCircle(x, y, 59);
        brass
          .lineStyle(2, hover ? 0xf3d298 : 0xab905d, 0.92)
          .strokeCircle(x, y, 59);
        brass.lineStyle(1, 0x695a3c, 0.8).strokeCircle(x, y, 52);
      };
      draw(false);
      this.image(plate, t.art, x - 40, y - 40, 80, 80, false);
      const label = this.label(plate, t.label, x, y + 70, 238, {
        center: true,
        size: 27,
        bold: true,
        color: bronze,
        maxHeight: 38,
      });
      this.zone(plate, x - 115, y - 67, 230, 174, t.label, t.act, (on) => {
        draw(on);
        label.setColor(on ? ivory : bronze);
      });
    });
  }
  private watchNotesDialog(p: Layer, v: GameView) {
    this.image(p, "voyage-book.webp", 162, 83, 1276, 850, false);
    const candidate = (this.selectedTool ? v.tools : v.hand).find(
      (c) => c.key === this.selected,
    );
    const table = tableWatch(v, candidate);
    const pages: { title: string; lines: string[]; card?: Card }[] = [];
    if (table) {
      const { watch, projected, readings, warning } = table;
      pages.push({
        title: projected ? "If selected play is made" : "Current forecast",
        lines: [
          watchStatus(watch),
          ...readings.map((r) => r.text),
          shelterTargetReading(watch),
          ...(watch.hullAfter !== null && watch.coldAfter
            ? [
                `${watch.pressure?.braceable ? "Hull course" : "Cut timber"} · Hull ${watch.hullAfter}/${maxHull}`,
                ...v.crew.map(
                  (s, i) =>
                    `${s.name}: ${watch.coldAfter?.[i] ?? s.cold}/${coldLimit} cold`,
                ),
              ]
            : []),
          ...(warning
            ? [warning.title + " · " + warning.detail, warning.alternative]
            : []),
        ].filter(Boolean),
      });
    }
    const final = finaleReading(v, v.requirements);
    if (final)
      pages.push({
        title: "Final crossing",
        lines: [
          final.status,
          final.preparation,
          final.condition,
          final.transition,
          final.crossing + " · " + final.crossingStatus,
          final.payment + " · " + final.relief,
        ],
      });
    if (v.forecast || v.clue || v.practice)
      pages.push({
        title: v.title,
        lines: [v.forecast, v.clue ?? "", v.practice?.hint ?? ""].filter(
          Boolean,
        ),
      });
    const reqs = v.requirements.filter((r) => r.id !== "prepare");
    if (reqs.length)
      pages.push({
        title: "Conditional courses",
        lines: reqs.flatMap((r) =>
          [r.name + " · " + r.state.toUpperCase(), r.detail, r.timing].filter(
            Boolean,
          ),
        ),
      });
    if (v.mode === "board") {
      pages.unshift(
        ...v.hand.map((card) => ({ title: "Your equipment", lines: [], card })),
      );
      pages.push({
        title: "Crew plans and skills",
        lines: v.crew.flatMap((s) =>
          [
            s.name + " · " + s.job,
            s.signatureUsed
              ? "Signature spent"
              : s.signature +
                " · " +
                s.signatureDetail +
                " · " +
                s.signaturePosition,
            s.professionLeft !== null
              ? s.profession +
                " · " +
                s.professionLeft +
                "/2 · " +
                s.professionDetail
              : "",
            s.botRoles
              ? "Water · " +
                botPlanLabel(s.botRoles.water, v.crew) +
                " / Raft · " +
                botPlanLabel(s.botRoles.raft, v.crew)
              : s.intention
                ? intentLabel(s.intention, v.crew, true)
                : "",
          ].filter(Boolean),
        ),
      });
    }
    const maxRows = 6;
    const leaves = pages.flatMap(({ title, lines, card }) =>
      Array.from(
        { length: Math.max(1, Math.ceil(lines.length / maxRows)) },
        (_, i) => ({
          title: i ? title + " · Continued" : title,
          lines: lines.slice(i * maxRows, (i + 1) * maxRows),
          card,
        }),
      ),
    );
    const count = pageCount(leaves.length, 2);
    this.page = Math.min(this.page, count - 1);
    for (let leaf = 0; leaf < 2; leaf++) {
      const x = leaf ? 843 : 268,
        w = 484;
      const page = leaves[this.page * 2 + leaf];
      this.tag(p, "NORTH ATLANTIC · WATCH NOTES", x, 139, w, "#795137");
      if (!page) continue;
      this.label(p, page.title, x, 165, w, {
        size: 32,
        bold: true,
        color: ink,
        maxHeight: 59,
      });
      this.rule(p, x, 227, w, 0x785b38, 0.7);
      if (page.card) {
        this.card(p, page.card, {
          x: x + w / 2,
          y: 510,
          w: 425,
          h: 500,
          angle: leaf ? 2 : -2,
        });
        continue;
      }
      page.lines.forEach((line, i) => {
        const y = 250 + i * 90;
        this.label(p, line, x, y, w, { color: ink, size: 29, maxHeight: 81 });
        this.rule(p, x, y + 85, w, 0x785b38, 0.45);
      });
    }
    if (this.page > 0)
      this.bookTab(p, "‹ Previous", 270, 824, () => {
        this.page--;
        this.dirty = true;
        playCue("page");
      });
    if (this.page + 1 < count)
      this.bookTab(p, "Next ›", 1170, 824, () => {
        this.page++;
        this.dirty = true;
        playCue("page");
      });
    this.tag(
      p,
      `SPREAD ${this.page + 1} OF ${count}`,
      800,
      943,
      600,
      bronze,
      true,
    );
    this.button(p, "Close book", 1280, 50, 165, 46, () => this.close(), {
      small: true,
    });
  }

  private contractDialog(p: Layer, v: GameView) {
    this.sheet(p, 220, 120, 1160, 760, "SEALED CONTRACTS");
    this.label(
      p,
      "Fixed deals · Choose a bearing and fulfil the charter. Rescue remains the first duty.",
      800,
      215,
      1020,
      { center: true, size: 25, italic: true, color: ivory },
    );
    const art = [
      "finale-tow-cable.webp",
      "finale-cutter-signal.webp",
      "finale-current.webp",
    ];
    challenges.forEach((contract, i) => {
      const x = 270 + i * 360,
        y = 280,
        w = 340;
      const selected = v.challengeId === contract.id;
      const charter = this.image(p, "abyss-face.webp", x, y, w, 457, false);
      this.label(p, contract.name, x + w / 2, y + 22, w - 30, {
        center: true,
        bold: true,
        color: ink,
        size: 31,
        maxHeight: 40,
      });
      this.image(
        p,
        art[i] ?? "first-water.jpg",
        x + 20,
        y + 78,
        w - 40,
        171,
        true,
      );
      this.tag(
        p,
        courseInfo(contract.course)?.name ?? "",
        x + w / 2,
        y + 265,
        w - 30,
        "#795137",
        true,
      );
      this.label(p, contract.objective, x + 25, y + 305, w - 50, {
        size: 27,
        bold: true,
        color: ink,
        maxHeight: 86,
      });
      this.rule(p, x + 25, y + 398, w - 50, 0x795137, 0.7);
      this.tag(
        p,
        selected ? "CHARTER ACCEPTED" : "ACCEPT CHARTER",
        x + w / 2,
        y + 416,
        w - 40,
        selected ? "#34564a" : "#795137",
        true,
      );
      this.zone(
        p,
        x,
        y,
        w,
        457,
        contract.name,
        () => {
          this.session.selectChallenge(contract.id);
          this.close();
        },
        (on) => charter.setTint(on ? 0xffe5b5 : 0xffffff),
      );
    });
    this.button(
      p,
      "Uncharted voyage",
      647,
      770,
      305,
      58,
      () => {
        this.session.selectChallenge(undefined);
        this.close();
      },
      { art: "marker-anchor.webp" },
    );
  }
  private journalDialog(p: Layer, v: GameView) {
    if (this.journalEntry) {
      this.book(p, v, true);
      return;
    }
    const entries = this.session.journal;
    const pages = pageCount(entries.length, 2);
    this.page = Math.min(this.page, pages - 1);
    this.image(p, "voyage-book.webp", 162, 83, 1276, 850, false);
    for (let leaf = 0; leaf < 2; leaf++) {
      const x = leaf === 0 ? 268 : 843,
        w = 484;
      const entry = entries[this.page * 2 + leaf];
      this.tag(p, "NORTH ATLANTIC · VOYAGE JOURNAL", x, 139, w, "#795137");
      this.label(p, entry ? reportTitle(entry) : "Voyage journal", x, 166, w, {
        size: 38,
        bold: true,
        color: ink,
        maxHeight: 57,
      });
      this.rule(p, x, 227, w, 0x785b38, 0.7);
      if (!entry) {
        this.label(
          p,
          entries.length
            ? "The next voyage awaits. Return to the sea to start a new entry."
            : "Your completed voyages will be written here.",
          x,
          265,
          w,
          { size: 27, italic: true, color: ink },
        );
        continue;
      }
      const result = entry.outcome === "rescued";
      this.tag(
        p,
        `${entry.mode.toUpperCase()} · ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(entry.time)} · RULES ${entry.rulesVersion}`,
        x,
        246,
        w,
        "#795137",
      );
      entry.roster.forEach((id, i) => {
        const cx = x + i * 162;
        this.image(p, `${id}.webp`, cx, 284, 147, 123, true);
        this.label(p, characters[id].name, cx + 73, 416, 147, {
          center: true,
          bold: true,
          size: 23,
          color: ink,
        });
        this.tag(
          p,
          `${entry.cold[i]}/5 COLD · ${entry.ration[i]} RATION`,
          cx + 73,
          448,
          147,
          "#795137",
          true,
        );
      });
      this.rule(p, x, 483, w, 0x785b38, 0.7);
      this.label(
        p,
        `${courseInfo(entry.course)?.name ?? "Uncharted waters"} · Watch ${entry.watch}/8`,
        x,
        501,
        w,
        { size: 25, bold: true, color: ink },
      );
      this.label(
        p,
        `Hull ${entry.hull}/5 · ${entry.rig ? rigs[entry.rig].name : "No fitting"}`,
        x,
        547,
        w,
        { size: 24, color: ink },
      );
      this.label(
        p,
        `${entry.channel ? "Channel marked" : "Channel unmarked"} · ${entry.prepared ? "Crossing prepared" : "No preparation"}`,
        x,
        583,
        w,
        { size: 20, color: ink },
      );
      this.label(p, `${entry.event} · ${entry.choice}`, x, 624, w, {
        size: 24,
        italic: true,
        color: ink,
        maxHeight: 70,
      });
      const charter = charterSettlement(
        entry,
        entry.roster.map((id) => characters[id]),
      );
      if (charter) {
        this.tag(
          p,
          `${charter.name} · ${charter.status}`,
          x,
          691,
          w,
          charter.met ? "#34564a" : "#943e2b",
        );
        this.label(p, charter.detail, x, 715, w, {
          size: 19,
          color: ink,
          maxHeight: 32,
        });
      }
      this.bookTab(p, "Read entries", x, 755, () => {
        this.journalEntry = entry;
        this.page = 0;
        this.dirty = true;
        playCue("page");
      });
      this.image(
        p,
        result ? "marker-check.webp" : "marker-warning.webp",
        x + w - 38,
        747,
        40,
        40,
        false,
      );
    }
    if (this.page > 0)
      this.bookTab(p, "‹ Previous", 270, 824, () => {
        this.page--;
        this.dirty = true;
        playCue("page");
      });
    if (this.page + 1 < pages)
      this.bookTab(p, "Next ›", 1170, 824, () => {
        this.page++;
        this.dirty = true;
        playCue("page");
      });
    this.tag(
      p,
      `SPREAD ${this.page + 1} OF ${pages} · ${entries.length} ${entries.length === 1 ? "VOYAGE" : "VOYAGES"}`,
      800,
      943,
      600,
      bronze,
      true,
    );
    this.button(p, "Close book", 1280, 50, 165, 46, () => this.close(), {
      small: true,
    });
  }
  private settlementDialog(p: Layer, v: GameView) {
    const receipt = v.receipt,
      result = v.result;
    if (!receipt || !result || receipt.tide !== result.tide) {
      this.close();
      return;
    }
    const reading = watchReceiptReadings(receipt, result, v.crew);
    this.sheet(p, 350, 130, 1120, 745, "WATCH SETTLED");
    const creature = creatureReceiptReading(v);
    if (creature) {
      const art = this.fadedArt(
        p,
        `creature-${creature.id}.webp`,
        1065,
        201,
        350,
        114,
        true,
      );
      art.setAlpha(creature.kind === "attack" ? 0.94 : 0.68);
      this.rect(p, 1065, 286, 350, 30, 0x051416, 0.84, 3);
      this.image(p, `marker-${creature.marker}.webp`, 1071, 290, 22, 22, false);
      this.label(p, creature.caption, 1102, 290, 306, {
        size: 19,
        bold: true,
        color: creature.kind === "attack" ? red : teal,
        maxHeight: 24,
      });
    }
    this.label(p, reading.title, 390, 221, creature ? 650 : 1010, {
      size: 28,
      bold: true,
      color: bronze,
      maxHeight: 37,
    });
    this.label(p, reading.course, 390, 265, creature ? 650 : 1010, {
      size: 38,
      bold: true,
      maxHeight: 54,
    });
    this.rule(p, 390, 323, 1034, 0xb39460, 0.7);
    this.tag(p, "FROM BOARDING TO SETTLEMENT", 400, 341, 450, bronze);
    this.label(p, reading.hull, 400, 371, 430, { size: 23, bold: true });
    this.label(p, reading.hullSettlement, 400, 410, 430, {
      size: 20,
      color: muted,
    });
    this.label(p, reading.brace, 400, 441, 430, { size: 20, color: muted });
    reading.rows.forEach((row, index) => {
      const y = 492 + 72 * index;
      const sailor = v.crew[row.seat];
      this.portrait(p, `${sailor?.id ?? "mara"}-badge.webp`, 400, y, 54);
      this.label(p, row.name, 468, y, 155, { size: 22, bold: true });
      this.label(
        p,
        `Cold ${row.openingCold} → ${row.afterCold} · ${signedDelta(row.cold)}`,
        468,
        y + 27,
        200,
        { size: 19, color: row.cold > 0 ? red : teal },
      );
      this.label(
        p,
        `Rations ${row.openingRation} → ${row.afterRation} · ${signedDelta(row.ration)}`,
        671,
        y + 27,
        190,
        { size: 19, color: row.ration < 0 ? red : ivory },
      );
      this.label(
        p,
        `Settlement: ${signedDelta(row.settlementCold)} cold · ${signedDelta(row.settlementRation)} ration`,
        468,
        y + 48,
        390,
        { size: 16, color: muted, maxHeight: 24 },
      );
    });
    this.rect(p, 880, 342, 1, 360, 0xb39460, 0.55);
    this.tag(p, "COURSE ACCOUNT", 903, 341, 505, bronze);
    reading.details.forEach((row, i) => {
      const y = 380 + i * 50;
      this.image(p, `marker-${row.marker}.webp`, 905, y, 26, 26, false);
      this.label(p, row.text, 943, y, 460, { size: 22, maxHeight: 47 });
    });
    const next =
      v.mode === "board"
        ? `${tideName(v.tide)} begins. ${weatherOutlook(v)?.detail ?? "Choose the swimmer."}`
        : v.mode === "recover"
          ? result.route.kind === "cut-gear"
            ? "One equipment slot must now be sacrificed for the voyage. No replacement draw."
            : "The swimmer must choose whether to swap, fit, or leave the find."
          : v.mode === "won"
            ? "All three reached the rescue vessel."
            : v.mode === "lost"
              ? "The voyage has ended."
              : "The confirmed watch is recorded.";
    this.rule(p, 390, 718, 1034, 0xb39460, 0.7);
    this.label(
      p,
      [reading.preparation, next].filter(Boolean).join(". "),
      400,
      730,
      1000,
      {
        size: 23,
        color: bronze,
        maxHeight: 46,
        italic: true,
      },
    );
    const charter = v.report && charterSettlement(v.report, v.crew);
    if (charter)
      this.label(
        p,
        `${charter.status} · ${charter.name} · ${charter.detail}`,
        400,
        760,
        1000,
        {
          size: 20,
          bold: true,
          color: charter.met ? teal : bronze,
          maxHeight: 32,
        },
      );
    if (this.settlementAutomatic)
      this.button(
        p,
        "Keep receipt open",
        400,
        799,
        278,
        50,
        () => {
          this.settlementSerial++;
          this.settlementAutomatic = false;
          this.dirty = true;
        },
        { small: true, art: "mast-entries.webp" },
      );
    this.button(p, "Continue", 1100, 799, 318, 50, () => this.close(), {
      primary: true,
      art: "marker-helm.webp",
    });
  }
  private fatalCourseDialog(p: Layer, v: GameView) {
    const route = v.routes.find((r) => r.id === this.fatalCourse);
    const danger = route ? routeDanger(v, route) : "";
    const inevitable = noSurvivingCourse(v.routes);
    const legal = confirmFatalCourse(
      v,
      this.courseDraft,
      this.fatalCourse,
      inevitable,
    );
    this.sheet(
      p,
      390,
      265,
      820,
      470,
      inevitable ? "NO SAFE PASSAGE" : "A FATAL COURSE",
    );
    this.image(p, "marker-warning.webp", 763, 370, 74, 74, false);
    this.label(p, route?.name ?? "The course has changed", 800, 453, 728, {
      center: true,
      size: 34,
      bold: true,
      maxHeight: 52,
    });
    this.label(
      p,
      legal ? danger : "This choice is no longer available.",
      800,
      519,
      730,
      {
        center: true,
        size: 26,
        color: red,
        bold: true,
        maxHeight: 40,
      },
    );
    this.label(
      p,
      inevitable
        ? "No remaining course saves all three. Choose how the voyage ends."
        : "The voyage ends if you commit this course.",
      800,
      563,
      720,
      {
        center: true,
        size: 23,
        color: muted,
        italic: true,
        maxHeight: 52,
      },
    );
    this.button(
      p,
      inevitable ? "Return to courses" : "Reconsider",
      435,
      630,
      334,
      61,
      () => this.close(),
      {
        primary: !inevitable,
        art: "marker-helm.webp",
      },
    );
    this.button(
      p,
      inevitable ? "Accept the loss" : "Commit fatal course",
      830,
      630,
      334,
      61,
      () => {
        const confirmed = confirmFatalCourse(
          this.refreshView(),
          this.courseDraft,
          this.fatalCourse,
          inevitable,
        );
        if (!confirmed) {
          this.dirty = true;
          return;
        }
        this.close();
        this.session.act(confirmed.id, v.order);
      },
      {
        primary: inevitable,
        disabled: !legal || v.busy,
        art: "marker-warning.webp",
      },
    );
  }
  private audioDialog(p: Layer) {
    const settings = audioSettings();
    this.sheet(p, 345, 144, 910, 734, "SOUND & MOTION");
    this.image(
      p,
      settings.enabled ? "mast-bell.webp" : "mast-bell-muted.webp",
      387,
      242,
      65,
      65,
      false,
    );
    this.label(
      p,
      settings.enabled ? "Sound is enabled" : "Sound is muted",
      468,
      241,
      420,
      { size: 30, bold: true },
    );
    this.label(p, "The mix is saved on this device.", 468, 279, 440, {
      size: 18,
      italic: true,
      color: muted,
    });
    this.button(
      p,
      settings.enabled ? "Mute" : "Enable sound",
      1000,
      244,
      207,
      58,
      () => {
        this.audioOn = toggleAudio("wake-bell");
        this.dirty = true;
      },
      { primary: !settings.enabled },
    );
    const buses = [
      {
        key: "effects" as const,
        title: "Foley",
        caption: "Cards, brass and encounters",
      },
      {
        key: "atmosphere" as const,
        title: "Sea",
        caption: "Surf, gale and the creature",
      },
      {
        key: "music" as const,
        title: "Score",
        caption: "Low strings and distant tones",
      },
    ];
    buses.forEach((bus, i) => {
      const y = 332 + i * 118;
      const level = settings[bus.key];
      this.rule(p, 387, y - 12, 822);
      this.label(p, bus.title, 398, y + 4, 310, {
        size: 27,
        bold: true,
        color: bronze,
      });
      this.label(p, bus.caption, 398, y + 36, 350, { size: 18, color: muted });
      if (bus.key === "effects") {
        const canHear = settings.enabled && level > 0;
        const samples = [
          { marker: "shelter", title: "Shelter", cue: "shelter" as const },
          { marker: "exposed", title: "Surge", cue: "breaker-swell" as const },
        ];
        samples.forEach((sample, index) => {
          const x = 398 + index * 158;
          const badge = this.image(
            p,
            `marker-${sample.marker}.webp`,
            x,
            y + 70,
            22,
            22,
            false,
          );
          const name = this.tag(
            p,
            `Hear ${sample.title}`,
            x + 27,
            y + 71,
            125,
            canHear ? bronze : muted,
          );
          if (canHear)
            this.zone(
              p,
              x,
              y + 64,
              150,
              36,
              `Hear ${sample.title}`,
              () => {
                playCue(sample.cue);
                if (motion()) {
                  this.tweens.killTweensOf(badge);
                  badge.setAlpha(0.5);
                  this.tweens.add({
                    targets: badge,
                    alpha: 1,
                    duration: 440,
                    ease: "Sine.easeOut",
                  });
                }
              },
              (on) => {
                badge.setAlpha(on ? 0.7 : 1);
                name.setColor(on ? ivory : bronze);
              },
              null,
            );
          else badge.setAlpha(0.45);
        });
      }
      this.label(p, `${Math.round(level * 100)}%`, 1201, y + 3, 100, {
        size: 26,
        bold: true,
      }).setOrigin(1, 0);
      // Brass instrument scale: an etched track, filled notch marks and a distinct current knob.
      const track = this.add.graphics();
      p.add(track);
      track.lineStyle(3, 0x786749, 0.8).lineBetween(776, y + 55, 1176, y + 55);
      track
        .lineStyle(3, 0xc4a06a, 0.95)
        .lineBetween(776, y + 55, 776 + 400 * level, y + 55);
      for (let j = 0; j <= 5; j++) {
        const x = 776 + j * 80,
          value = j / 5;
        const selected = Math.abs(value - level) < 0.01;
        const g = this.add.graphics();
        p.add(g);
        g.fillStyle(0x071515, 0.96).fillCircle(x, y + 55, selected ? 19 : 12);
        g.lineStyle(selected ? 2 : 1, 0xae8f5e, 0.94).strokeCircle(
          x,
          y + 55,
          selected ? 19 : 12,
        );
        g.fillStyle(
          selected ? 0xe1b77c : value <= level ? 0xa18457 : 0x53625b,
          1,
        ).fillCircle(x, y + 55, selected ? 12 : 5);
        if (selected)
          g.lineStyle(1.5, 0x5b432b, 0.95).lineBetween(x, y + 47, x, y + 63);
        this.tag(
          p,
          `${j * 20}%`,
          x,
          y + 78,
          74,
          selected ? ivory : muted,
          true,
        );
        this.zone(
          p,
          x - 34,
          y + 30,
          68,
          66,
          `${bus.title} ${j * 20}%`,
          () => {
            setAudioLevel(bus.key, value);
            if (bus.key === "effects") playCue("medallion");
            this.dirty = true;
          },
          (on) => g.setAlpha(on ? 0.6 : 1),
          null,
        );
      }
      if (Math.abs(level * 5 - Math.round(level * 5)) > 0.01) {
        const x = 776 + 400 * level;
        const knob = this.add.graphics();
        p.add(knob);
        knob.fillStyle(0x071515, 0.98).fillCircle(x, y + 55, 19);
        knob.lineStyle(2, 0xae8f5e, 0.94).strokeCircle(x, y + 55, 19);
        knob.fillStyle(0xe1b77c, 1).fillCircle(x, y + 55, 12);
        knob.lineStyle(1.5, 0x5b432b, 0.95).lineBetween(x, y + 47, x, y + 63);
      }
    });
    this.rule(p, 387, 686, 822);
    this.label(p, "Motion", 398, 704, 230, {
      size: 27,
      bold: true,
      color: bronze,
    });
    this.label(
      p,
      motionPreference() ? "Reduced effects" : "Follows your system preference",
      398,
      742,
      350,
      { size: 18, color: muted },
    );
    this.button(
      p,
      motionPreference() ? "Use system preference" : "Reduce motion",
      777,
      711,
      430,
      58,
      () => {
        setReducedMotion(!motionPreference());
        this.dirty = true;
      },
      { art: "marker-water.webp", small: true },
    );
    this.button(
      p,
      "Restore sound levels",
      646,
      798,
      308,
      48,
      () => {
        resetAudioLevels();
        playCue("latch");
        this.dirty = true;
      },
      { small: true },
    );
  }
  private book(p: Layer, v: GameView, entries: boolean) {
    const sections = entries ? journalSections(this.journalEntry ?? v) : [];
    const entryLeaves = sections.flatMap(({ title, notes }, section) => {
      const pages = Math.max(1, Math.ceil(notes.length / 12)) * 2;
      return Array.from({ length: pages }, (_, index) => ({
        section,
        numberOffset: index * 6,
        title: index ? title + " · Continued" : title,
        notes: notes.slice(index * 6, index * 6 + 6),
      }));
    });
    const rulePages = entries ? [] : playingGuide(v);
    const pages = entries ? pageCount(entryLeaves.length, 2) : rulePages.length;
    this.page = Math.min(this.page, pages - 1);
    const ruleSpread = rulePages[this.page];
    this.image(p, "voyage-book.webp", 162, 83, 1276, 850, false);
    const leaves = this.add.container(0, 0);
    p.add(leaves);
    const left = [268, 843];
    const width = 484;
    for (let leaf = 0; leaf < 2; leaf++) {
      const x = left[leaf] ?? 268;
      const chapter = leaf === 0 ? ruleSpread?.left : ruleSpread?.right;
      this.tag(
        leaves,
        entries
          ? "NORTH ATLANTIC · 1898"
          : "FIELD MANUAL · " + manualVersion(v.rulesVersion).toUpperCase(),
        x,
        139,
        width,
        entries ? "#795137" : "#493421",
      );
      this.label(
        leaves,
        entries
          ? (entryLeaves[this.page * 2 + leaf]?.title ?? "End of entries")
          : (chapter?.title ?? "Field manual"),
        x,
        166,
        width,
        { size: 40, bold: true, color: ink, maxHeight: 57 },
      );
      this.rule(leaves, x, 227, width, 0x785b38, 0.7);
      const lines = entries
        ? (entryLeaves[this.page * 2 + leaf]?.notes ?? [])
        : (chapter?.notes ?? []);
      if (!lines.length)
        this.label(
          leaves,
          entries ? "End of this entry." : "End of this spread.",
          x + 45,
          265,
          width - 80,
          { size: 25, color: "#765e3e", italic: true },
        );
      lines.forEach((note, i) => {
        const line = entries
          ? i + 1 + (entryLeaves[this.page * 2 + leaf]?.numberOffset ?? 0)
          : i + leaf * 2 + this.page * 4 + 1;
        const y = 251 + i * (entries ? 89 : 242);
        this.tag(
          leaves,
          String(line).padStart(2, "0"),
          x,
          y + 1,
          42,
          "#8b5839",
        );
        this.label(leaves, note, x + 45, y, width - 48, {
          size: entries ? 25 : 29,
          color: ink,
          maxHeight: entries ? 81 : 218,
        });
        if (entries) this.rule(leaves, x, y + 82, width, 0xa08254, 0.35);
      });
      this.label(
        leaves,
        `— ${this.page * 2 + leaf + 1} —`,
        x + width / 2,
        828,
        140,
        { center: true, size: 22, color: "#725032", italic: true },
      );
    }
    if (this.bookTurn && motion()) {
      leaves.setAlpha(0.52).setX(this.bookTurn * 12);
      const fold = this.add.graphics();
      p.add(fold);
      for (let i = 0; i < 12; i++)
        fold
          .fillStyle(0x3e291b, (12 - i) * 0.014)
          .fillRect(800 + this.bookTurn * i * 7, 124, 7, 750);
      this.tweens.add({
        targets: fold,
        alpha: 0,
        x: this.bookTurn * 45,
        duration: 280,
        ease: "Sine.easeOut",
        onComplete: () => fold.destroy(),
      });
      this.tweens.add({
        targets: leaves,
        x: 0,
        alpha: 1,
        duration: 180,
        ease: "Sine.easeOut",
      });
    }
    this.bookTurn = 0;
    if (this.page > 0)
      this.bookTab(p, "‹ Previous", 270, 824, () => {
        this.page--;
        this.bookTurn = -1;
        playCue("page");
        this.dirty = true;
      });
    if (this.page + 1 < pages)
      this.bookTab(p, "Next ›", 1170, 824, () => {
        this.page++;
        this.bookTurn = 1;
        playCue("page");
        this.dirty = true;
      });
    if (entries) {
      const current = entryLeaves[this.page * 2]?.section;
      const tabs = sections.flatMap(({ title }, index) => {
        const watch = /^Tide (\d+)$/.exec(title);
        const caption = watch
          ? (["I", "II", "III", "IV", "V", "VI", "VII"][Number(watch[1]) - 1] ??
            title)
          : title === "Tide VII · Crossing"
            ? "Crossing"
            : title === "Departure"
              ? "Departure"
              : "Overview";
        const page = Math.floor(
          entryLeaves.findIndex((leaf) => leaf.section === index) / 2,
        );
        return page >= 0 ? [{ caption, page, index }] : [];
      });
      const step = Math.min(119, 1200 / Math.max(1, tabs.length));
      tabs.forEach(({ caption, page, index }, i) => {
        this.button(
          p,
          caption,
          800 - (tabs.length * step) / 2 + i * step,
          938,
          step - 5,
          44,
          () => {
            this.bookTurn = page < this.page ? -1 : 1;
            this.page = page;
            playCue("page");
            this.dirty = true;
          },
          {
            small: true,
            primary: index === current,
            controlName: "Journal " + caption,
          },
        );
      });
    } else {
      const step = Math.min(150, 1200 / rulePages.length);
      rulePages.forEach(({ tab }, page) => {
        this.button(
          p,
          tab,
          800 - (rulePages.length * step) / 2 + page * step,
          938,
          step - 5,
          44,
          () => {
            if (page === this.page) return;
            this.bookTurn = page < this.page ? -1 : 1;
            this.page = page;
            playCue("page");
            this.dirty = true;
          },
          {
            small: true,
            primary: this.page === page,
            controlName: "Rules " + tab,
          },
        );
      });
    }
    if (this.journalEntry)
      this.button(
        p,
        "Journal index",
        162,
        50,
        190,
        46,
        () => {
          this.journalEntry = undefined;
          this.page = 0;
          this.dirty = true;
        },
        { small: true },
      );
    if (entries && !this.journalEntry && v.receipt)
      this.button(
        p,
        "Last watch receipt",
        162,
        50,
        240,
        46,
        () => this.open("settlement"),
        { small: true, art: "mast-entries.webp" },
      );
    this.button(p, "Close book", 1280, 50, 165, 46, () => this.close(), {
      small: true,
    });
  }
  private bookTab(
    p: Layer,
    name: string,
    x: number,
    y: number,
    fn: () => void,
  ) {
    const tab = this.add.container(0, 0);
    p.add(tab);
    this.rect(tab, x - 5, y + 3, 172, 46, 0xa07b4a, 0.8, 3);
    this.image(tab, "abyss-face.webp", x - 4, y, 170, 43, false);
    this.rect(tab, x - 4, y, 170, 43, 0, 0, 3, 0x856840);
    const fold = this.add
      .graphics()
      .fillStyle(0xb18b58, 0.85)
      .fillTriangle(x + 144, y, x + 166, y, x + 166, y + 22);
    tab.add(fold);
    const label = this.label(tab, name, x + 79, y + 8, 145, {
      center: true,
      size: 23,
      bold: true,
      color: "#76492a",
    });
    this.zone(
      tab,
      x - 7,
      y,
      174,
      48,
      name,
      fn,
      (on) => {
        label.setColor(on ? "#203b35" : "#76492a");
        tab.setY(on ? -3 : 0);
      },
      null,
    );
  }
  private sheet(
    p: Layer,
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
  ) {
    this.rect(p, x + 8, y + 10, w, h, 0x000a0c, 0.88, 13);
    this.metal(p, x, y, w, h);
    this.label(p, title, x + 32, y + 22, w - 180, {
      bold: true,
      size: 33,
      color: bronze,
    });
    this.rule(p, x + 30, y + 88, w - 60);
    const cx = x + w - 54,
      cy = y + 48;
    const close = this.add.graphics();
    p.add(close);
    close.fillStyle(0x071819, 0.95).fillCircle(cx, cy, 24);
    close.lineStyle(2, 0xa28b5f, 0.9).strokeCircle(cx, cy, 24);
    this.image(p, "marker-close.webp", cx - 15, cy - 15, 30, 30, false);
    const closeLabel = this.label(p, "Close", cx - 34, cy - 10, 76, {
      size: 20,
      bold: true,
      color: bronze,
    }).setOrigin(1, 0);
    this.zone(
      p,
      cx - 108,
      cy - 27,
      137,
      54,
      "Close",
      () => this.close(),
      (on) => {
        closeLabel.setColor(on ? ivory : bronze);
        close.setAlpha(on ? 0.6 : 1);
      },
    );
  }
  private pager(p: Layer, pages: number, y: number) {
    if (pages < 2) return;
    this.button(
      p,
      "‹ Previous",
      527,
      y,
      180,
      51,
      () => {
        this.page--;
        playCue("page");
        this.dirty = true;
      },
      { small: true, disabled: this.page === 0 },
    );
    this.label(p, `${this.page + 1} / ${pages}`, 800, y + 15, 160, {
      center: true,
      bold: true,
      size: 23,
      color: bronze,
    });
    this.button(
      p,
      "Next ›",
      893,
      y,
      180,
      51,
      () => {
        this.page++;
        playCue("page");
        this.dirty = true;
      },
      { small: true, disabled: this.page + 1 >= pages },
    );
  }
  private rosterDialog(p: Layer, v: GameView) {
    this.sheet(
      p,
      120,
      66,
      1360,
      866,
      `CHOOSE A SAILOR · SEAT ${this.rosterSeat + 1}`,
    );
    const ids = characterIds;
    const pages = pageCount(ids.length, 6);
    this.page = Math.min(this.page, pages - 1);
    ids.slice(this.page * 6, (this.page + 1) * 6).forEach((id, i) => {
      const char = characters[id],
        x = 350 + (i % 3) * 450,
        y = 311 + Math.floor(i / 3) * 333;
      const occupied = v.roster.includes(id);
      const current = v.roster[this.rosterSeat] === id;
      const allowed = !current && (!v.online || !occupied);
      const showTrade = v.rulesVersion >= professionRulesVersion;
      const w = 385,
        h = showTrade ? 300 : 272;
      const left = x - w / 2,
        top = y - h / 2;
      const tile = this.add.container(0, 0);
      p.add(tile);
      this.rect(tile, left + 5, top + 8, w, h, 0x020909, 0.65, 9);
      this.rect(
        tile,
        left - 3,
        top - 3,
        w + 6,
        h + 6,
        current ? 0xd6af70 : 0x5f5d41,
        1,
        8,
        current ? 0xf8d695 : 0x8e7750,
      );
      this.image(tile, "abyss-face.webp", left, top, w, h, false);
      this.image(tile, `${id}.webp`, left + 15, top + 17, 155, 155, true);
      this.rect(tile, left + 15, top + 17, 155, 155, 0, 0, 0, 0x775a37);
      this.label(tile, char.name, left + 184, top + 14, 184, {
        bold: true,
        size: 32,
        color: ink,
        maxHeight: 40,
      });
      this.tag(tile, char.job, left + 184, top + 53, 184, "#795033");
      this.label(tile, char.signature.name, left + 184, top + 80, 184, {
        bold: true,
        color: "#34584c",
        size: 21,
        maxHeight: 43,
      });
      this.label(tile, char.signature.detail, left + 184, top + 126, 183, {
        color: ink,
        size: 17,
        maxHeight: 81,
      });
      this.tag(
        tile,
        showTrade
          ? `1 USE · ${char.signature.position}`
          : char.signature.position,
        left + 15,
        top + 182,
        155,
        "#795033",
      );
      if (showTrade) {
        const trade = professions[id];
        this.rule(tile, left + 16, top + 200, w - 32, 0x785e40, 0.65);
        this.label(
          tile,
          `${trade.name} · 2 uses · ${trade.position}`,
          left + 16,
          top + 207,
          w - 32,
          { bold: true, color: "#78502e", size: 19, maxHeight: 25 },
        );
        this.label(tile, trade.detail, left + 16, top + 231, w - 32, {
          color: ink,
          size: 16,
          maxHeight: 30,
        });
      }
      this.rule(
        tile,
        left + 16,
        top + (showTrade ? 262 : 217),
        w - 32,
        0x785e40,
        0.65,
      );
      const prompt = current
        ? "ASSIGNED"
        : occupied && !v.online
          ? "SWAP SEATS  ›"
          : occupied
            ? "ALREADY ABOARD"
            : "ASSIGN SAILOR  ›";
      this.tag(
        tile,
        prompt,
        x,
        top + (showTrade ? 269 : 229),
        w - 36,
        current ? "#37584f" : allowed ? "#795033" : "#665e4e",
        true,
      );
      if (allowed && !v.busy)
        this.zone(
          tile,
          left,
          top,
          w,
          h,
          `${prompt} ${char.name}`,
          () => {
            void this.session.chooseCharacter(this.rosterSeat, id);
            this.close();
          },
          (on) => {
            if (motion()) {
              this.tweens.killTweensOf(tile);
              this.tweens.add({
                targets: tile,
                y: on ? -6 : 0,
                duration: 120,
                ease: "Sine.easeOut",
              });
            }
          },
        );
    });
    this.pager(p, pages, 867);
  }
  private targetDialog(p: Layer, v: GameView) {
    const card = this.pending;
    if (!card) {
      this.close();
      return;
    }
    if (card.refit) {
      this.refitDialog(p, v, card);
      return;
    }
    this.sheet(p, 350, 260, 900, 512, card.name.toUpperCase());
    this.label(
      p,
      card.key === "ration" ? "Who needs warmth?" : "Choose a sailor",
      800,
      364,
      800,
      { center: true, size: 33, bold: true },
    );
    card.moves.forEach((move, i) => {
      const seat = Number(move.id.split("-").at(-1));
      const sailor = v.crew[seat];
      const x = 800 + (i - (card.moves.length - 1) / 2) * 280;
      const cardLayer = this.add.container(0, 0);
      p.add(cardLayer);
      const frame = this.rect(
        cardLayer,
        x - 119,
        426,
        238,
        279,
        0x101d1c,
        0.55,
        7,
        0x8d7651,
      );
      this.portrait(
        cardLayer,
        `${sailor?.id ?? "mara"}-badge.webp`,
        x - 59,
        442,
        118,
      );
      this.label(cardLayer, sailor?.name ?? move.name, x, 565, 215, {
        center: true,
        size: 31,
        bold: true,
      });
      const projected = v.actionPreviews[move.id] ?? [];
      const delta =
        projected.find(
          (change) => change.sailor === seat && change.resource === "cold",
        )?.amount ?? 0;
      if (sailor)
        this.image(cardLayer, "marker-cold.webp", x - 102, 609, 24, 24, false);
      if (sailor)
        this.label(
          cardLayer,
          `Cold ${sailor.cold} → ${sailor.cold + delta}/${coldLimit}`,
          x,
          607,
          215,
          {
            center: true,
            size: 21,
            color: delta < 0 ? teal : muted,
          },
        );
      const sideEffects = projected
        .filter(
          (change) => !(change.sailor === seat && change.resource === "cold"),
        )
        .map((change) => changeText(v, change));
      this.label(
        cardLayer,
        sideEffects.join(" · ") || "No other resource change",
        x,
        638,
        216,
        {
          center: true,
          size: 17,
          maxHeight: 32,
          color: sideEffects.length ? bronze : muted,
        },
      );
      const danger = v.watchActions[move.id];
      const caution = danger && watchDangerReading(danger, true);
      this.tag(
        cardLayer,
        caution
          ? danger.pending.length
            ? "NO SAFE COURSE YET"
            : "ALL COURSES FATAL"
          : delta === 0
            ? "CHOOSE · NO NET WARMTH"
            : "CHOOSE  ›",
        x,
        675,
        215,
        caution ? red : delta === 0 ? muted : bronze,
        true,
      );
      if (!v.busy)
        this.zone(
          cardLayer,
          x - 119,
          426,
          238,
          279,
          sailor?.name ?? move.name,
          () => this.playMove(move, card),
          (on) => frame.setAlpha(on ? 1 : 0.75),
        );
    });
  }
  private refitDialog(p: Layer, v: GameView, card: Card) {
    this.sheet(p, 260, 163, 1080, 674, "USE OR RETAIN THE TOOL");
    const food = v.crew[v.me]?.ration ?? 0;
    this.card(p, card, { x: 485, y: 508, w: 280, h: 364, angle: -3 });
    this.label(p, "Both choices use your play for this watch.", 485, 710, 370, {
      center: true,
      size: 22,
      color: muted,
      maxHeight: 58,
    });
    this.image(p, "marker-ration.webp", 710, 266, 31, 31, false);
    this.label(p, `Held rations: ${food}`, 752, 266, 500, {
      size: 27,
      bold: true,
      color: bronze,
    });
    refitOptions(card).forEach((option, i) => {
      const x = 693,
        y = 318 + i * 228;
      this.metal(p, x, y, 600, 210);
      this.image(
        p,
        option.retain ? "marker-ration.webp" : "marker-card.webp",
        x + 20,
        y + 18,
        44,
        44,
        false,
      );
      this.label(
        p,
        option.retain ? "Refit and retain" : "Use and replace",
        x + 80,
        y + 13,
        502,
        { size: 30, bold: true, color: option.move ? ivory : muted },
      );
      this.label(
        p,
        option.retain
          ? "Keep this tool. No replacement draw."
          : "Discard this tool. Draw one from the shared deck.",
        x + 80,
        y + 51,
        502,
        { size: 22, maxHeight: 54 },
      );
      this.rule(p, x + 22, y + 107, 556);
      const spend = option.cost
        ? `Spend ${option.cost} held ration${option.cost === 1 ? "" : "s"}`
        : "No held ration cost";
      this.label(p, spend, x + 25, y + 117, 270, {
        size: 22,
        bold: true,
        color: bronze,
        maxHeight: 30,
      });
      this.label(
        p,
        option.after === undefined
          ? (option.reason ?? "Unavailable")
          : `After play: ${food} → ${option.after}`,
        x + 307,
        y + 117,
        270,
        {
          size: 22,
          bold: true,
          color: option.move ? teal : red,
          maxHeight: 30,
        },
      );
      const move = option.move;
      const danger = move && v.watchActions[move.id];
      const caution = danger && watchDangerReading(danger, true);
      this.button(
        p,
        !move
          ? "Retention unavailable"
          : caution
            ? danger.pending.length
              ? "Play · no safe course yet"
              : "Play · all courses fatal"
            : option.retain
              ? "Play and retain"
              : "Play and draw",
        x + 25,
        y + 157,
        550,
        41,
        () => {
          if (move) this.playMove(move, card);
        },
        {
          small: true,
          primary: Boolean(move),
          disabled: !move || v.busy,
          art: caution
            ? "marker-warning.webp"
            : option.retain
              ? "marker-ration.webp"
              : "marker-card.webp",
        },
      );
    });
  }
  private signalDialog(p: Layer, v: GameView) {
    const plans =
      v.rulesVersion >= 26 && (v.mode === "board" || !v.acted.includes(v.me));
    const active = v.crew[v.me]?.intention;
    const draft =
      !plans && this.signalDraft && isPlanSignal(this.signalDraft.signal)
        ? undefined
        : this.signalDraft;
    this.sheet(p, 170, 128, 1260, 755, "SIGNAL THE CREW");
    this.label(
      p,
      "Raise an intention; no resource is reserved and no play is committed.",
      800,
      230,
      1120,
      { center: true, italic: true, size: 23, color: muted },
    );
    this.tag(p, "REQUESTS & OFFERS", 360, 283, 290, bronze, true);
    if (plans) this.tag(p, "TENTATIVE PLANS", 655, 283, 290, teal, true);
    const setDraft = (signal: CrewIntent["signal"]) => {
      const position =
        v.mode === "board" ? "either" : v.swimmer === v.me ? "water" : "raft";
      this.signalDraft =
        active?.signal === signal ? active : { signal, position, target: null };
      this.dirty = true;
    };
    const drawFlag = (signal: CrewIntent["signal"], x: number, y: number) => {
      this.button(
        p,
        signalLabels[signal],
        x,
        y,
        270,
        78,
        () => setDraft(signal),
        {
          art: `marker-${signalMarkers[signal]}.webp`,
          primary: draft?.signal === signal,
          disabled: v.busy,
        },
      );
    };
    needSignals.forEach((signal, i) => drawFlag(signal, 225, 315 + i * 98));
    if (plans)
      crewSignals
        .filter(isPlanSignal)
        .forEach((signal, i) => drawFlag(signal, 520, 315 + i * 98));
    this.rect(p, 821, 284, 1, 468, 0x9b835f, 0.55);
    if (!draft) {
      this.image(p, "mast-pennant.webp", 1044, 338, 90, 90, false);
      this.label(p, "Choose a signal", 1090, 448, 480, {
        center: true,
        size: 32,
        bold: true,
        color: bronze,
      });
      this.label(
        p,
        "Tell the crew what you need or what you may be able to do before the next play.",
        1090,
        510,
        460,
        { center: true, size: 23, color: ivory, maxHeight: 110 },
      );
    } else {
      this.label(p, signalLabels[draft.signal], 1090, 295, 470, {
        center: true,
        size: 29,
        bold: true,
        color: bronze,
      });
      this.tag(p, "POSITION", 1090, 350, 460, muted, true);
      const positions =
        v.mode === "board"
          ? intentPositions
          : ([v.swimmer === v.me ? "water" : "raft"] as const);
      positions.forEach((position, i) => {
        const w = positions.length === 1 ? 450 : 145;
        this.button(
          p,
          position === "either"
            ? "Either"
            : position === "raft"
              ? "Raft"
              : "Water",
          865 + i * (w + 7),
          380,
          w,
          55,
          () => {
            this.signalDraft = { ...draft, position };
            this.dirty = true;
          },
          { small: true, primary: draft.position === position },
        );
      });
      if (canTarget(draft.signal)) {
        this.tag(p, "WARMTH TARGET", 1090, 458, 460, muted, true);
        const targets = [
          { name: "Any sailor", seat: null },
          ...v.crew.map(({ name, seat }) => ({ name, seat })),
        ];
        targets.forEach(({ name, seat }, i) => {
          this.button(
            p,
            name,
            865 + (i % 2) * 229,
            489 + Math.floor(i / 2) * 58,
            222,
            52,
            () => {
              this.signalDraft = { ...draft, target: seat };
              this.dirty = true;
            },
            {
              small: true,
              primary: draft.target === seat,
              art:
                seat === null
                  ? "marker-flag.webp"
                  : `${v.crew[seat]?.id}-badge.webp`,
            },
          );
        });
      } else {
        this.label(
          p,
          draft.signal === "counter"
            ? "Check the public encounter requirements for the required position. This flag does not prove the counter is available."
            : "The crew can still change the plan after assignment.",
          1090,
          470,
          460,
          { center: true, size: 23, color: ivory, maxHeight: 110 },
        );
      }
      this.label(p, intentLabel(draft, v.crew), 1090, 631, 470, {
        center: true,
        size: 22,
        bold: true,
        color: teal,
        maxHeight: 44,
      });
      this.button(
        p,
        active && sameIntent(active, draft)
          ? "Flag already raised"
          : "Raise flag",
        865,
        685,
        450,
        60,
        () => {
          void this.session.signal(draft, v.tide, v.mode);
          this.close();
        },
        {
          primary: true,
          art: "marker-flag.webp",
          disabled: v.busy || sameIntent(active, draft),
        },
      );
    }
    if (active)
      this.button(
        p,
        "Lower my flag",
        225,
        765,
        270,
        56,
        () => {
          void this.session.signal(null, v.tide, v.mode);
          this.close();
        },
        { small: true, art: "marker-flag.webp", disabled: v.busy },
      );
    this.button(p, "Close", 520, 765, 270, 56, () => this.close(), {
      small: true,
    });
  }
  private assistDialog(p: Layer, v: GameView) {
    this.sheet(
      p,
      350,
      280,
      900,
      450,
      v.helmAway ? "THE HELM IS UNATTENDED" : "THE CREW IS WAITING",
    );
    this.label(
      p,
      v.helmAway
        ? `${v.crew[v.helm]?.name ?? "The helm"} has not checked in. Take the helm?`
        : v.mode === "event"
          ? `Let a bot choose the course for ${v.crew[v.courseSeat]?.name}, or wait for your friend.`
          : "Let a bot cover a waiting sailor, or wait for your friend.",
      800,
      392,
      820,
      { center: true, size: 28, bold: true, maxHeight: 65 },
    );
    this.label(
      p,
      v.helmAway
        ? "The helm passes to you. The former helm keeps their own sailor and equipment."
        : "A bot makes one decision for the named sailor. They keep their seat and may return for the next decision.",
      800,
      450,
      770,
      { center: true, size: 21, color: muted, maxHeight: 52 },
    );
    this.button(p, "Keep waiting", 610, 650, 380, 52, () => this.close());
    if (v.helmAway)
      this.button(
        p,
        "Take the helm",
        550,
        535,
        500,
        64,
        () => {
          void this.session.takeHelm(v.order);
          this.close();
        },
        { primary: true, disabled: v.busy },
      );
    else
      v.assistSeats.forEach((seat, i) =>
        this.button(
          p,
          `Cover ${v.crew[seat]?.name ?? "sailor"}`,
          v.assistSeats.length === 1 ? 630 : 450 + i * 355,
          535,
          340,
          64,
          () => {
            void this.session.assist(seat, v.order);
            this.close();
          },
          { primary: true, disabled: v.busy },
        ),
      );
  }
}
