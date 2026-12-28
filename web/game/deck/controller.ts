import { practiceScenarios } from "../practice.ts";
import { manualPage } from "../../playing-guide.ts";
import { preparePicture } from "./ink.ts";
import { Director } from "./direction.ts";
import type { CrewIntent } from "../../../shared/crew-signals.ts";
import { VoyageSession } from "../session.ts";
import { projectGame, toolKey, type GameView } from "../model.ts";
import { animationPrior } from "../motion-plan.ts";
import { seaState } from "../weather-plan.ts";
import { voyageCues } from "../audio-plan.ts";
import {
  playCue,
  playVoyageCues,
  setSeaAtmosphere,
  setPursuitAmbiance,
} from "../../sound.ts";
import type { Stage } from "../world/stage.ts";
import { Table } from "./table.ts";

type Panel =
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
    for (const art of ["storm-card.webp", "binnacle.webp", "abyss-back.webp"])
      preparePicture(art);
    this.stage = stage;
    this.render = render;
    this.t = new Table(stage);
    this.director = new Director(this.t);
    this.v = this.project();
    try {
      this.quiet = localStorage.getItem("seventh-tide-still") === "1";
    } catch {
      /* No storage */
    }
    this.s.subscribe(() => this.update());
    this.update();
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
    if (!prior || prior.mode !== v.mode) {
      if (v.mode === "setup" || v.mode === "lobby")
        for (const art of [
          "storm-salvage.webp",
          ...practiceScenarios.map((scenario) => scenario.art),
          "voyage-book.webp",
          "abyss-copper.webp",
          "abyss-verdigris.webp",
        ])
          preparePicture(art);
      if (v.mode === "salvage") {
        preparePicture("voyage-chart.webp");
        for (const resource of ["hull", "cold", "ration"])
          preparePicture("marker-ink-" + resource + ".webp");
      }
      if (v.mode === "recover")
        for (const rig of v.rigMoves) preparePicture(rig.id + ".webp");
      if (v.mode === "chart" || v.mode === "board")
        for (const marker of ["ink-cold", "ink-ration", "ink-warning", "water"])
          preparePicture("marker-" + marker + ".webp");
      if (v.mode === "board" || v.mode === "cards") {
        // The swimmer is undecided. Warm both faces of the local hand only.
        if (v.mode === "board") {
          for (const { art } of v.hand) {
            if (art.startsWith("salvage:"))
              preparePicture("storm-salvage.webp");
            else {
              preparePicture(art.replace("-water.", "-raft."));
              preparePicture(art.replace("-raft.", "-water."));
            }
          }
          for (const action of ["float", "lash", "feed", "haul", "sound"])
            preparePicture(toolKey(action));
        }
        for (const sailor of v.crew) {
          preparePicture(sailor.id + "-badge.webp");
          preparePicture(sailor.id + ".webp");
        }
        for (const art of [
          "abyss-back.webp",
          "marker-cold.webp",
          "marker-ration.webp",
        ])
          preparePicture(art);
      }
    }
    this.v = v;
    this.stage.sync(v);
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
  select(id: string) {
    this.selected = id;
    playCue("lift");
    this.draw();
  }
  open(panel: Panel, seat = 0) {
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
