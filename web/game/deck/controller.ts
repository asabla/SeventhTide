import { defaultRoster } from "@seventh-tide/rules";
import { coursePicture, gripPrints } from "../raft/course-reading.ts";
import { preparePicture } from "./ink.ts";
import { manualPage } from "../../playing-guide.ts";

import { Director } from "./direction.ts";
import type { CrewIntent } from "../../../shared/crew-signals.ts";
import { VoyageSession } from "../session.ts";
import { projectGame, type GameView } from "../model.ts";
import { animationPrior } from "../motion-plan.ts";
import { seaState } from "../weather-plan.ts";
import { selectionCue, voyageCues } from "../audio-plan.ts";
import {
  playCue,
  toggleAudio,
  type Cue,
  playVoyageCues,
  setSeaAtmosphere,
  setPursuitAmbiance,
} from "../../sound.ts";
import type { Stage } from "../world/stage.ts";
import { Table } from "./table.ts";

function prepareRaft(crew: readonly string[]) {
  for (const name of [
    ...crew,
    "passages",
    "currents",
    "prints",
    "marker-cold",
    "marker-ration",
    "abyss-back",
    "abyss-face",
  ])
    preparePicture(name + ".webp");
}

// A deal initially paints only the backs. Start the face artwork before
// the turn so even a cold cache can use the time spent choosing a crew.
function prepareScene(v: GameView) {
  if (["setup", "join", "lobby", "salvage"].includes(v.mode)) {
    for (const name of ["abyss-back", "harbour", "storm-salvage", "passages"])
      preparePicture(name + ".webp");
  }
  if (v.mode === "salvage") {
    for (const name of [
      "prints",
      ...v.crew.map((s) => s.id + "-badge"),
      "mast-rules",
    ])
      preparePicture(name + ".webp");
  }
  if (["chart", "board", "cards", "event"].includes(v.mode))
    preparePicture("marker-close.webp");
  if (v.mode === "chart") {
    for (const id of ["choir", "mimic", "maw"])
      preparePicture("creature-" + id + ".webp");
  }
  if (v.mode === "board" && v.sighting?.state === "gripping")
    preparePicture("watch.webp");
  if (v.mode === "event" || v.mode === "won" || v.mode === "lost")
    preparePicture("settlement.webp");
  if (v.mode === "event") {
    for (const route of v.routes) preparePicture(coursePicture(v, route));
  }
  if (v.mode === "chart" || v.mode === "board" || v.mode === "cards")
    prepareRaft(v.crew.map((sailor) => sailor.id));
}

type Panel =
  | "friends"
  | "crew"
  | "skills"
  | "breakdown"
  | "log"
  | "sound"
  | "practice"
  | "contracts"
  | "equipment"
  | "fittings"
  | "signals"
  | "orders"
  | "choices"
  | "fatal"
  | "watch"
  | "restart"
  | "endCrew"
  | "handoff"
  | "assist"
  | "rules"
  | "history"
  | "archive"
  | "chart"
  | "notes";
export class Controller {
  readonly s = new VoyageSession();
  readonly t: Table;
  readonly director: Director;
  v: GameView;
  selected = "";
  panel: Panel | undefined;
  seat = 0;
  page = 0;
  intent: CrewIntent = { signal: "warmth", position: "either", target: null };
  motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  quiet = false;
  private stage: Stage;
  private render: (c: Controller) => void;
  constructor(stage: Stage, render: (c: Controller) => void) {
    this.stage = stage;
    this.render = render;
    this.t = new Table(stage, () => this.toggleSound());
    this.director = new Director(this.t);
    this.v = this.project();
    try {
      this.quiet = localStorage.getItem("seventh-tide-still") === "1";
    } catch {
      /* No storage */
    }
    this.s.subscribe(() => this.update());
    this.update();
    prepareScene(this.v);
    // Register the shared controls before the player can leave the harbour.
    for (const name of [
      "marker-anchor",
      "abyss-copper",
      "mast-bell",
      "mast-bell-muted",
      "voyage-clasp",
      "watch-order",
    ])
      preparePicture(name + ".webp");
    stage.run((dt) => this.t.tick(dt, this.quiet || this.motion.matches));
  }
  dispose() {
    this.s.dispose();
    this.t.dispose();
    this.stage.dispose();
  }
  project() {
    const s = this.s;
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
  update() {
    const v = this.project(),
      prior = animationPrior(this.v, v);
    if (
      !prior ||
      v.order !== prior.order ||
      v.mode !== prior.mode ||
      v.helm !== prior.helm ||
      v.courseSeat !== prior.courseSeat
    )
      this.t.cancelGrip();
    if (
      !prior ||
      prior.tide !== v.tide ||
      prior.mode !== v.mode ||
      prior.helm !== v.helm ||
      prior.courseSeat !== v.courseSeat
    ) {
      this.selected = "";
      this.panel = undefined;
    } else if (v.order !== prior.order) {
      if (
        v.mode !== "cards" ||
        !v.hand
          .concat(v.tools)
          .some((c) => c.key === this.selected && c.moves.length)
      )
        this.selected = "";
      if (
        this.panel === "fatal" ||
        this.panel === "choices" ||
        this.panel === "breakdown" ||
        this.panel === "fittings"
      )
        this.panel = undefined;
    }
    if (!prior || prior.mode !== v.mode) prepareScene(v);
    if (v.creature === "mimic" && prior?.creature !== "mimic")
      preparePicture("watch-mimic.webp");
    if (
      v.sighting?.state === "gripping" &&
      (prior?.sighting?.state !== "gripping" || prior.tide !== v.tide)
    ) {
      const prints = gripPrints(v.sighting.id);
      preparePicture(prints.cut);
      preparePicture(prints.haul);
      if (prints.pry) preparePicture(prints.pry);
      if (v.sighting.id === "maw") preparePicture("mast-rope.webp");
    }
    this.v = v;
    this.director.sync(prior, v);
    setSeaAtmosphere(seaState(v));
    setPursuitAmbiance(
      v.pursuit === "following" || v.pursuit === "closing"
        ? v.pursuit
        : undefined,
      v.creature,
    );
    playVoyageCues(voyageCues(prior, v));
    this.draw();
  }
  draw() {
    this.t.begin();
    this.render(this);
    this.t.end();
  }
  toggleSound(cue?: Cue) {
    toggleAudio(cue);
    this.draw();
  }
  select(id: string) {
    const sound = selectionCue(this.v, this.selected, id);
    this.selected = id;
    if (sound) playCue(sound.cue, sound.delay, sound.pan);
    this.draw();
  }
  rejectDrop() {
    this.selected = "";
    playCue("reject");
    this.draw();
  }
  open(panel: Panel, seat = 0) {
    // The crossing drill skips the chart and uses the training crew.
    if (panel === "practice") prepareRaft(defaultRoster);
    if (panel === "signals")
      this.intent = this.v.crew[this.v.me]?.intention ?? {
        position: "either",
        signal: "warmth",
        target: null,
      };
    if (panel === "signals" && this.v.mode === "cards")
      this.intent = {
        ...this.intent,
        position: this.v.swimmer === this.v.me ? "water" : "raft",
      };
    if (panel === "handoff") this.s.transferStatus = "";
    this.panel = panel;
    this.seat = seat;
    this.page = panel === "rules" ? manualPage(this.v) : 0;
    playCue("page");
    this.draw();
  }
  close() {
    this.panel = undefined;
    this.draw();
  }
  act(id: string) {
    if (this.v.busy || !this.v.moves.some((m) => m.id === id)) return;
    this.panel = undefined;
    this.s.act(id, this.v.order);
  }
}
