import { GameObjects } from "phaser";
import {
  characterIds,
  characters,
  maxHull,
  coldLimit,
  swimmerCold,
  swimmerRation,
  type Move,
  type CrewPlay,
} from "@seventh-tide/rules";
import { crewSignals } from "../../shared/crew-signals.ts";
import { playCue, setPursuitAmbiance, toggleAudio } from "../sound.ts";
import { VoyageSession } from "./session.ts";
import {
  projectGame,
  routeDanger,
  routeArt,
  changeText,
  equipmentKey,
  toolKey,
  recap,
  signalLabels,
  type GameView,
  type Card,
  type Player,
} from "./model.ts";
import {
  WIDTH,
  HEIGHT,
  BOARD_CENTER,
  PLAY_CENTERS,
  TIDE_ROW,
  HAND_WIDTH,
  HAND_HEIGHT,
  TABLEAU_HEIGHT,
  playSeatX,
  handPlaces,
  spread,
  routePlaces,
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
} from "./surface.ts";

type Panel =
  "rules" | "entries" | "invites" | "roster" | "signals" | "target" | "assist";
const blankCard: Card = {
  key: "",
  name: "",
  art: "abyss-back.webp",
  flavor: "",
  effect: "",
  cost: "",
  moves: [],
};
const help = [
  "Survive seven tides with all three sailors. Losing every hull point or reaching five cold on any sailor ends the voyage.",
  "Salvage one supply as a crew. The helm chooses a swimmer each tide. The swimmer recovers a ration and normally takes two cold; the others recover one cold.",
  "Play one equipment card or one crew action per sailor each tide. Select a card and commit it, or drag it to the crew's play area. Equipment effects depend on your position.",
  "Crew actions keep your equipment. A signature can be used once per voyage in its stated position. A ration can warm any sailor.",
  "Brace protects the raft. Route cards show the resulting hull, swimmer cold, rations and dangerous outcomes. The helm decides; friends can recommend a route.",
  "The bell buoy's sequence matters. In a grip, the swimmer sets the Sounding line and a sailor on the raft sets the Boathook to pry free.",
  "The creature may follow the raft between tides. Brace holds it back; the Wreck bell from the raft or sacrificed equipment can draw it away.",
  "During the sixth tide, a swimmer with the Sounding line can mark the landing channel. Use the route forecasts to choose a safe landing.",
  "In a shared voyage, the helm can let bots cover waiting sailors. If the helm is away, a joined friend can take the helm. Your own hand remains private.",
  "Tab or Shift+Tab moves between controls. Enter or Space activates a control. Escape cancels a prompt or selected card. F2 opens the alternate ledger presentation.",
];

export class VoyageScene extends VoyageSurface {
  private session!: VoyageSession;
  private world!: Layer;
  private stage: Layer | undefined;
  private dialogLayer: Layer | undefined;
  private weather!: GameObjects.Graphics;
  private view: GameView | undefined;
  private selected = "";
  private selectedTool = false;
  private modal: Panel | undefined;
  private page = 0;
  private rosterSeat = 0;
  private pending: Card | undefined;
  private dirty = true;
  private dragging = false;
  private cancelDrag: (() => void) | undefined;
  private drift = 0;
  private audioOn = false;
  private waitingKey = "";
  private assistKey = "";
  private lastPhase = "";
  private lastEnding = "";
  private playOrigin: { x: number; y: number; key: string } | undefined;
  private focusedName = "";
  private drawnSelection = "";
  private cardSprites = new Map<string, Layer>();
  private dropGlow: GameObjects.Graphics | undefined;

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
    this.weather = this.add.graphics();
    this.session = new VoyageSession();
    this.session.subscribe(() => {
      this.dirty = true;
    });
    this.input.dragDistanceThreshold = 7;
    const canvas = this.game.canvas;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Seventh Tide. Press F2 for the accessible ledger.",
    );
    canvas.focus();
    this.input.keyboard?.on("keydown-TAB", (e: KeyboardEvent) => {
      e.preventDefault();
      const n = this.controls.length;
      if (!n) return;
      this.focus =
        this.focus < 0
          ? e.shiftKey
            ? n - 1
            : 0
          : (this.focus + (e.shiftKey ? -1 : 1) + n) % n;
      this.focusedName = this.controls[this.focus]?.name ?? "";
      this.drawFocus();
    });
    const key = (e: KeyboardEvent) => {
      e.preventDefault();
      if (!e.repeat) this.controls[this.focus]?.activate();
    };
    this.input.keyboard?.on("keydown-ENTER", key);
    this.input.keyboard?.on("keydown-SPACE", key);
    this.input.keyboard?.on("keydown-ESC", () => {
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
      this.dirty = true;
    });
    this.input.keyboard?.on("keydown-F2", () => this.ledger());
    const cancel = () => this.cancelDrag?.();
    window.addEventListener("blur", cancel);
    canvas.addEventListener("pointercancel", cancel);
    this.events.once("shutdown", () => {
      this.session.dispose();
      window.removeEventListener("blur", cancel);
      canvas.removeEventListener("pointercancel", cancel);
    });
    this.draw();
  }
  override update(_t: number, dt: number) {
    if (this.dirty && !this.dragging && !this.locked) this.draw();
    this.weather.clear();
    if (!motion()) return;
    this.drift += Math.min(dt, 50) / 1000;
    const closing = this.view?.pursuit === "closing";
    for (let i = 0; i < (closing ? 54 : 32); i++) {
      const x =
        (((i * 137.9 - this.drift * 15 + 6400) % WIDTH) + WIDTH) % WIDTH;
      const y = (i * 89.7 + this.drift * (closing ? 95 : 47)) % HEIGHT;
      this.weather
        .lineStyle(1, 0xb1dac8, 0.055 + (i % 3) * 0.025)
        .lineBetween(x, y, x - 9, y + 19);
    }
    // Spray stays at the perimeter so the etched chart remains still and legible.
    const spray = this.weather;
    for (let i = 0; i < 20; i++) {
      const phase = (this.drift * 0.18 + i * 0.143) % 1;
      const x = i % 2 ? 30 + phase * 126 : WIDTH - 30 - phase * 126;
      const y = (i * 83.1 + this.drift * 28) % HEIGHT;
      spray
        .fillStyle(0xaadad0, Math.sin(phase * Math.PI) * 0.12)
        .fillCircle(x, y, 1.5 + phase * 1.9);
    }
  }
  private ledger() {
    const url = new URL("ledger.html", location.href);
    url.search = location.search;
    url.hash = location.hash;
    url.searchParams.set("presentation", "ledger");
    location.assign(url);
  }
  private open(panel: Panel) {
    this.modal = panel;
    this.page = 0;
    this.focusedName = "";
    this.dirty = true;
  }
  private close() {
    if (this.modal === "assist") this.waitingKey = this.assistKey;
    this.modal = undefined;
    this.pending = undefined;
    this.focusedName = "";
    this.dirty = true;
  }
  private refreshView() {
    const s = this.session;
    return projectGame({
      state: s.state,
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
    const prior = this.view;
    const v = this.refreshView();
    this.view = v;
    const phase = `${v.mode}:${v.tide}`;
    const changed = phase !== this.lastPhase;
    this.lastPhase = phase;
    if (changed) {
      if (v.mode !== "won" && v.mode !== "lost") this.lastEnding = "";
      this.selected = "";
      this.selectedTool = false;
      this.pending = undefined;
      if (
        this.modal === "target" ||
        this.modal === "assist" ||
        this.modal === "signals" ||
        this.modal === "roster"
      )
        this.modal = undefined;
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
    if (this.pending) {
      const current = [...v.hand, ...v.tools].find(
        (card) => card.key === this.pending?.key,
      );
      if (!current?.moves.length) {
        this.pending = undefined;
        if (this.modal === "target") this.modal = undefined;
      } else this.pending = current;
    }
    const assistKey = v.helmAway
      ? `helm:${v.helm}`
      : v.assistSeats.length && (!v.moves.length || v.mode === "recover")
        ? `${v.mode}:${v.tide}:${v.assistSeats.join()}`
        : "";
    if (assistKey !== this.assistKey) {
      this.assistKey = assistKey;
      if (assistKey && assistKey !== this.waitingKey && !this.modal)
        this.modal = "assist";
      else if (!assistKey && this.modal === "assist") this.modal = undefined;
    }
    if (this.stage) {
      this.stopTweens(this.stage);
      this.stage.destroy(true);
    }
    this.controls = [];
    this.focus = -1;
    this.cardSprites.clear();
    this.dropGlow = undefined;
    const p = this.add.container(0, 0);
    this.stage = p;
    this.header(p, v);
    const content = this.add.container(0, 0);
    p.add(content);
    if (v.mode === "join") this.join(content, v);
    else if (v.mode === "setup" || v.mode === "lobby") this.muster(content, v);
    else {
      this.instruments(p, v, prior);
      this.encounter(p, v);
      switch (v.mode) {
        case "salvage":
          this.salvage(content, v, changed);
          break;
        case "board":
          this.boarding(content, v);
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
          this.ending(content, v);
          break;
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
    if (v.busy) this.tag(p, "Sending…", 1542, 965, 200, muted, true);
    this.dialogLayer = undefined;
    if (this.modal) {
      this.dialogLayer = this.add.container(0, 0);
      p.add(this.dialogLayer);
      this.dialog(this.dialogLayer, v);
    }
    this.focus = this.controls.findIndex((c) => c.name === this.focusedName);
    this.drawFocus();
    this.drawnSelection = this.selected;
    if (changed && motion() && v.mode !== "cards") {
      content.setAlpha(0.55).setY(9);
      this.tweens.add({
        targets: content,
        alpha: 1,
        y: 0,
        duration: 270,
        ease: "Cubic.easeOut",
      });
    }
    if (prior?.pursuit !== v.pursuit) {
      setPursuitAmbiance(
        v.pursuit === "closing" ||
          v.pursuit === "following" ||
          v.pursuit === "drawn-off"
          ? v.pursuit
          : undefined,
      );
      if (v.pursuit === "closing") playCue("undertow");
      else if (v.pursuit === "following") playCue("wake");
      else if (v.pursuit === "drawn-off") playCue("wake-bell");
    }
    if (changed && v.mode === "event" && v.title === "The bell buoy")
      playCue(v.clue.startsWith("Two") ? "buoy-chain" : "buoy-echo");
    if (changed && v.mode === "cards") playCue("rope");
    if (changed && v.mode === "board" && v.tide === 6) playCue("approach");
    if (changed && v.mode === "event" && v.tide === 7) playCue("reef");
    if (v.clue === "Safe channel marked" && prior?.clue !== v.clue)
      playCue("channel");
  }
  private header(p: Layer, v: GameView) {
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
      g.lineStyle(2, 0x8a7955, 0.65).lineBetween(385, 32, 697, 32);
      for (let i = 0; i < 7; i++) {
        const x = 385 + i * 52;
        g.fillStyle(i + 1 <= v.tide ? 0xb18b50 : 0x244246, 1).fillCircle(
          x,
          32,
          i + 1 === v.tide ? 15 : 10,
        );
        g.lineStyle(1.7, 0xc2a575, 0.9).strokeCircle(
          x,
          32,
          i + 1 === v.tide ? 15 : 10,
        );
        if (i + 1 === v.tide)
          this.label(p, String(i + 1), x, 21, 26, {
            center: true,
            bold: true,
            color: "#152829",
            size: 18,
          });
      }
      this.tag(
        p,
        `${v.mode === "salvage" ? "PROLOGUE" : `TIDE ${v.tide} / VII`} · ${v.mode === "cards" ? "MAKE YOUR PLAY" : v.mode === "event" ? "CHOOSE COURSE" : v.mode === "board" ? "CHOOSE SWIMMER" : v.mode === "recover" ? "RECOVER EQUIPMENT" : v.mode.toUpperCase()}`,
        530,
        54,
        360,
        ivory,
        true,
      );
    }
    const tools = [
      {
        label: "Entries",
        art: "mast-entries.webp",
        fn: () => this.open("entries"),
        show: v.mode !== "setup" && v.mode !== "join",
      },
      {
        label: "Rules",
        art: "mast-rules.webp",
        fn: () => this.open("rules"),
        show: true,
      },
      {
        label: "Invites",
        art: "mast-invites.webp",
        fn: () => this.open("invites"),
        show: v.invites.length > 0,
      },
      {
        label: "Signals",
        art: "mast-pennant.webp",
        fn: () => this.open("signals"),
        show: v.online && v.mode === "cards",
      },
      {
        label: this.audioOn ? "Sound on" : "Sound off",
        art: this.audioOn ? "mast-bell.webp" : "mast-bell-muted.webp",
        fn: () => {
          this.audioOn = toggleAudio("card");
          this.dirty = true;
        },
        show: true,
      },
    ].filter((t) => t.show);
    const left = WIDTH - 20 - tools.length * 132;
    tools.forEach((tool, i) => {
      const x = left + i * 132;
      this.image(p, tool.art, x, 15, 43, 43, false);
      const t = this.label(p, tool.label, x + 48, 28, 83, {
        size: 17,
        bold: true,
        color: ivory,
      });
      this.zone(p, x, 6, 132, 65, tool.label, tool.fn, (on) =>
        t.setColor(on ? bronze : ivory),
      );
    });
    this.label(p, "Ledger · F2", 1485, 979, 110, {
      size: 14,
      color: muted,
      center: true,
    });
    this.zone(p, 1418, 965, 178, 35, "Ledger view", () => this.ledger());
  }
  private instruments(p: Layer, v: GameView, prior?: GameView) {
    this.metal(p, 24, 103, 270, 862);
    this.tag(p, "RAFT INSTRUMENTS", 159, 124, 236, bronze, true);
    this.rule(p, 47, 153, 224, 0xa08a60, 0.7);
    // The hull gauge is a segmented brass instrument rather than a webpage meter.
    this.dial(p, 159, 239, 65, v.hull, maxHull, 0xc3a976);
    const hull = this.label(p, String(v.hull), 159, 202, 170, {
      center: true,
      bold: true,
      size: 58,
      color: v.hull <= 1 ? red : ivory,
    });
    this.tag(p, `HULL / ${maxHull}`, 159, 254, 110, muted, true);
    this.rect(p, 48, 318, 222, 65, 0x081719, 0.79, 6, 0x6b7a61);
    this.tag(p, "BRACE", 63, 338, 100, muted);
    const brace = this.label(p, String(v.brace), 223, 325, 70, {
      center: true,
      bold: true,
      size: 44,
      color: teal,
    });
    this.rule(p, 44, 396, 230);
    this.tag(p, "THE CREW", 45, 416, 230);
    v.crew.forEach((s, i) => {
      const y = 451 + i * 149;
      const local = s.seat === v.me;
      this.rect(
        p,
        37,
        y - 8,
        244,
        139,
        local ? 0x1d3e3a : 0x091c1d,
        local ? 0.68 : 0.43,
        6,
        local ? 0x9a9c74 : undefined,
      );
      this.portrait(p, `${s.id}-badge.webp`, 43, y, 66);
      this.label(p, s.name, 121, y + 2, 147, {
        bold: true,
        size: 26,
        maxHeight: 31,
      });
      const status =
        v.mode === "won"
          ? local
            ? "YOU · ASHORE"
            : "ASHORE"
          : v.mode === "lost"
            ? s.cold >= coldLimit
              ? "LOST TO COLD"
              : "AT SEA"
            : s.seat === v.swimmer
              ? s.seat === v.me
                ? "YOU · WATER"
                : "IN WATER"
              : s.seat === v.helm && v.online
                ? s.seat === v.me
                  ? "YOU · HELM"
                  : "HELM"
                : s.role;
      this.tag(
        p,
        status,
        121,
        y + 36,
        151,
        v.mode === "won"
          ? teal
          : v.mode === "lost" && s.cold >= coldLimit
            ? red
            : s.seat === v.swimmer
              ? teal
              : muted,
      );
      const cold = this.label(
        p,
        `Cold  ${s.cold}/${coldLimit}`,
        45,
        y + 74,
        150,
        {
          size: 18,
          color: s.cold >= 4 ? red : ivory,
          bold: true,
        },
      );
      const ration = this.label(p, `Ration ${s.ration}`, 181, y + 74, 100, {
        size: 18,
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
        s.cold >= 4 ? 0xd56a50 : 0x6e9a9e,
      );
      const before = prior?.crew[i];
      if (before && motion()) {
        if (before.cold !== s.cold) this.pulse(cold, before.cold - s.cold);
        if (before.ration !== s.ration)
          this.pulse(ration, s.ration - before.ration);
      }
      if (s.signal)
        this.label(p, "⚑ " + s.signal, 46, y + 123, 228, {
          size: 15,
          bold: true,
          color: red,
          maxHeight: 20,
        });
    });
    if (this.assistKey && this.waitingKey === this.assistKey)
      this.button(
        p,
        v.helmAway ? "Take the helm?" : "Cover a sailor?",
        40,
        910,
        238,
        44,
        () => this.open("assist"),
        { small: true },
      );
    if (prior && motion()) {
      if (prior.hull !== v.hull) this.pulse(hull, v.hull - prior.hull);
      if (prior.brace !== v.brace) this.pulse(brace, v.brace - prior.brace);
    }
  }
  private meter(
    p: Layer,
    x: number,
    y: number,
    w: number,
    num: number,
    max: number,
    color: number,
  ) {
    const gap = 5,
      bw = (w - (max - 1) * gap) / max;
    this.rect(p, x - 3, y - 3, w + 6, 19, 0x060f10, 0.85, 4, 0x425951);
    for (let i = 0; i < max; i++) {
      const left = x + i * (bw + gap);
      this.rect(p, left, y, bw, 13, i < num ? color : 0x173135, 1, 2, 0x536c65);
      if (i < num) this.rule(p, left + 2, y + 2, bw - 4, 0xf4e7b5, 0.27);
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
  ) {
    const g = this.add.graphics();
    p.add(g);
    g.fillStyle(0x081919, 0.93).fillCircle(x, y, radius + 9);
    g.lineStyle(2, 0x947a53, 0.95).strokeCircle(x, y, radius + 9);
    g.lineStyle(1, 0x536c62, 0.9).strokeCircle(x, y, radius - 13);
    for (let i = 0; i < max; i++) {
      const from = -Math.PI * 0.98 + (i * Math.PI * 1.96) / max;
      const to = from + (Math.PI * 1.96) / max - 0.1;
      g.lineStyle(11, i < value ? color : 0x233d3d, 1);
      g.beginPath();
      g.arc(x, y, radius - 2, from, to);
      g.strokePath();
      if (i < value) {
        g.lineStyle(2, 0xf3d5a0, 0.58);
        g.beginPath();
        g.arc(x, y, radius + 2, from, to);
        g.strokePath();
      }
    }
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
  private encounter(p: Layer, v: GameView) {
    // One encounter stage. The scene is a painted cut-in, not a web page header.
    const x = 320,
      y = 103,
      w = 1235,
      h = 194;
    this.fadedArt(p, v.art, x + 470, y - 7, 785, h + 20, true);
    this.rule(p, x + 4, y + h, w - 8, 0x8e8261, 0.53);
    this.tag(
      p,
      v.mode === "event"
        ? "THE ENCOUNTER"
        : v.mode === "board"
          ? "PREPARE THE CREW"
          : v.mode === "cards"
            ? "THE NEXT SWELL"
            : v.mode === "recover"
              ? "THE AFTERMATH"
              : v.mode === "salvage"
                ? "THE WRECK"
                : "VOYAGE REPORT",
      x + 24,
      y + 18,
      700,
      bronze,
    );
    const title = this.label(p, v.title, x + 24, y + 43, 800, {
      size: 43,
      bold: true,
      maxHeight: 58,
    });
    this.label(p, v.forecast, x + 26, y + 49 + title.height, 720, {
      size: 21,
      italic: true,
      color: ivory,
      maxHeight: 68,
    });
    if (v.clue)
      this.tag(
        p,
        v.clue,
        x + 25,
        y + h - 29,
        900,
        v.pursuit === "closing" ? red : teal,
      );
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
      0.67,
    );
    this.label(
      p,
      v.mode === "setup" ? "SEVENTH TIDE" : "ASSEMBLE YOUR CREW",
      800,
      108,
      1150,
      {
        center: true,
        bold: true,
        size: v.mode === "setup" ? 80 : 61,
        color: ivory,
      },
    );
    this.label(
      p,
      v.mode === "setup"
        ? "Three souls. Seven tides. One raft."
        : `The helm belongs to ${v.crew[v.helm]?.name ?? "the host"}.`,
      800,
      208,
      1000,
      { center: true, italic: true, size: 28, color: bronze },
    );
    const centers = [410, 800, 1190];
    v.crew.forEach((s, i) => {
      const x = centers[i] ?? 800;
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
            : v.joinedSeats.includes(i)
              ? "JOINED"
              : "INVITE PENDING",
          x,
          673,
          310,
          v.joinedSeats.includes(i) ? teal : bronze,
          true,
        );
        if (i === v.me || (v.me === 0 && i >= v.humans))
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
      this.button(
        p,
        "Play solo",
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
      this.tag(p, "TWO BOTS", 445, 876, 330, muted, true);
      this.tag(p, "ONE BOT", 800, 876, 330, muted, true);
      this.tag(p, "THREE HUMAN SAILORS", 1155, 876, 330, muted, true);
      if (v.resume)
        this.button(
          p,
          "Resume crew room",
          630,
          925,
          340,
          43,
          () => this.session.resume(),
          { small: true },
        );
    } else if (v.me === 0 || v.me === v.helm)
      this.button(
        p,
        v.joinedSeats.length < v.humans ? "Begin with open seats" : "Set sail",
        610,
        855,
        380,
        70,
        () => void this.session.launch(),
        { primary: true, disabled: v.busy },
      );
    else
      this.label(
        p,
        "Waiting for the helm to launch the voyage.",
        800,
        864,
        1050,
        { center: true, size: 25, color: muted },
      );
    if (v.mode === "lobby")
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
    this.tag(
      p,
      v.moves.length ? "CHOOSE ONE SALVAGE CARD" : "WAITING FOR THE HELM",
      BOARD_CENTER,
      327,
      900,
      bronze,
      true,
    );
    const places = spread(v.decisions.length, BOARD_CENTER, 625, 455, 540, 46);
    this.deckStack(p, 387, 861);
    v.decisions.forEach((c, i) => {
      const place = places[i];
      if (!place) return;
      this.choiceCard(p, c, place, () => this.commit(c), animate, i);
    });
    if (!v.decisions.length)
      this.label(
        p,
        `${v.crew[v.helm]?.name ?? "The helm"} is choosing salvage.`,
        BOARD_CENTER,
        520,
        1000,
        { center: true, size: 32, color: muted },
      );
  }
  private boarding(p: Layer, v: GameView) {
    this.label(
      p,
      `Swimmer: +${swimmerCold} cold, +${swimmerRation} ration. Other sailors recover warmth.`,
      BOARD_CENTER,
      321,
      1100,
      { center: true, size: 23, color: ivory },
    );
    v.crew.forEach((s, i) => {
      const x = PLAY_CENTERS[i] ?? 940;
      const move = v.moves.find((m) => m.id === `swim-${i}`);
      const canOffer =
        v.offerSeats.includes(i) && (!move || v.volunteers.includes(i));
      const what = v.volunteers.includes(i)
        ? "VOLUNTEERED"
        : v.channelScouts.includes(i)
          ? "CAN MARK CHANNEL"
          : "";
      this.crewCard(
        p,
        s,
        x,
        516,
        310,
        320,
        undefined,
        s.signatureUsed
          ? "Signature spent"
          : `${s.signatureDetail} · ${s.signaturePosition}`,
      );
      const exposure = s.cold + swimmerCold;
      this.rect(
        p,
        x - 138,
        686,
        276,
        43,
        0x091b1c,
        0.87,
        5,
        exposure >= coldLimit ? 0xaa674a : 0x657467,
      );
      this.label(
        p,
        `${s.cold} → ${exposure}/${coldLimit} cold`,
        x - 124,
        694,
        176,
        { size: 20, bold: true, color: exposure >= coldLimit ? red : ivory },
      );
      this.label(p, `+${swimmerRation} ration`, x + 53, 695, 80, {
        size: 17,
        color: bronze,
        bold: true,
      });
      if (what) {
        this.rect(p, x - 132, 369, 264, 30, 0x0b1a1b, 0.92, 4, 0x7e8e71);
        this.tag(p, what, x, 373, 250, teal, true);
      }
      if (move)
        this.button(
          p,
          `Send ${s.name}`,
          x - 138,
          741,
          canOffer ? 135 : 276,
          54,
          () => this.session.act(move.id),
          { primary: true, disabled: v.busy },
        );
      if (canOffer)
        this.button(
          p,
          v.volunteers.includes(i) ? "Withdraw offer" : "Volunteer",
          move ? x + 4 : x - 138,
          741,
          move ? 134 : 276,
          54,
          () => void this.session.volunteer(i),
          { primary: true, disabled: v.busy },
        );
    });
    this.tag(
      p,
      "YOUR EQUIPMENT · RAFT / WATER",
      BOARD_CENTER,
      816,
      1000,
      muted,
      true,
    );
    const cards = spread(v.hand.length, BOARD_CENTER, 907, 520, 124, 26);
    v.hand.forEach((c, i) => {
      const box = cards[i];
      if (!box) return;
      const x = box.x - box.w / 2,
        y = box.y - box.h / 2;
      this.metal(p, x, y, box.w, box.h);
      this.image(p, c.art, x + 10, y + 10, 110, 104, true);
      this.label(p, c.name, x + 131, y + 11, box.w - 144, {
        bold: true,
        size: 23,
        color: bronze,
        maxHeight: 29,
      });
      if (c.positions) {
        this.label(p, "RAFT", x + 131, y + 42, 64, {
          size: 15,
          bold: true,
          sans: true,
          color: bronze,
        });
        this.label(p, c.positions.raft, x + 198, y + 40, box.w - 210, {
          size: 16,
          maxHeight: 37,
        });
        this.label(p, "WATER", x + 131, y + 81, 64, {
          size: 15,
          bold: true,
          sans: true,
          color: teal,
        });
        this.label(p, c.positions.water, x + 198, y + 79, box.w - 210, {
          size: 16,
          maxHeight: 37,
        });
      }
    });
  }
  private choiceCard(
    p: Layer,
    c: Card,
    place: Place,
    fn: () => void,
    animate = false,
    i = 0,
  ) {
    const layer = this.card(p, c, place);
    if (c.moves.length && !this.view?.busy) {
      const zone = this.zone(
        layer,
        -place.w / 2,
        -place.h / 2,
        place.w,
        place.h,
        c.name,
        fn,
        (on) => {
          if (motion())
            this.tweens.add({
              targets: layer,
              y: place.y - (on ? 12 : 0),
              scale: on ? 1.03 : 1,
              duration: 150,
              ease: "Cubic.easeOut",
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
    return layer;
  }
  private playing(p: Layer, v: GameView, animate: boolean, prior?: GameView) {
    this.tag(p, "THE CREW'S PLAY", BOARD_CENTER, 302, 900, bronze, true);
    this.tableau(p, v, TIDE_ROW, prior, false);
    this.rule(p, 332, 616, 1210, 0x9d8861, 0.75);
    this.tag(
      p,
      `${v.crew[v.me]?.name ?? "Your"} · ${v.swimmer === v.me ? "IN THE WATER" : "ON THE RAFT"}`,
      355,
      631,
      700,
      bronze,
    );
    if (!v.moves.length) {
      this.label(p, "Your play is complete", 750, 718, 720, {
        center: true,
        size: 34,
        bold: true,
      });
      this.label(
        p,
        "The crew is still working. Wait for the next decision.",
        750,
        771,
        720,
        { center: true, size: 23, color: muted },
      );
      return;
    }
    const places = handPlaces(v.hand.length);
    v.hand.forEach((c, i) => {
      const place = places[i];
      if (!place) return;
      this.handCard(p, c, place, animate, i);
    });
    this.deckStack(p, 387, 861);
    this.tag(p, "DECK", 387, 925, 110, muted, true);
    if (v.tools.length) {
      this.tag(p, "CREW ACTIONS", 1282, 634, 270, bronze);
      this.label(p, "Keep your equipment", 1282, 657, 270, {
        size: 17,
        color: muted,
        italic: true,
      });
      v.tools.forEach((tool, i) =>
        this.tool(p, tool, 1264, 685 + i * 86, 291, 78),
      );
    }
  }
  private deckStack(p: Layer, x: number, y: number) {
    for (let i = 0; i < 3; i++)
      this.image(
        p,
        "abyss-back.webp",
        x - 38 + i * 4,
        y - 55 - i * 4,
        76,
        106,
        false,
      );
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
    const cx = x + 35,
      cy = y + h / 2;
    g.fillStyle(0x041010, 0.85).fillCircle(cx + 2, cy + 4, 33);
    g.fillStyle(active ? 0x967b4d : 0x4c5b4e, 1).fillCircle(cx, cy, 32);
    g.lineStyle(2, active ? 0xf6cf83 : 0xb09b70, 0.96).strokeCircle(cx, cy, 32);
    g.lineStyle(1, 0x342b1b, 1).strokeCircle(cx, cy, 29);
    plate.add(g);
    this.portrait(plate, tool.art, cx - 29, cy - 29, 58);
    this.label(plate, tool.name, x + 76, y + 5, w - 84, {
      size: 23,
      bold: true,
      color: active ? "#ffdb97" : bronze,
      maxHeight: 30,
    });
    this.label(
      plate,
      [tool.effect, tool.cost].filter(Boolean).join(" "),
      x + 76,
      y + 34,
      w - 85,
      { size: 17, color: ivory, maxHeight: 39 },
    );
    this.rule(plate, x + 74, y + h - 1, w - 84, 0x82714c, 0.45);
    this.zone(
      plate,
      x,
      y,
      w,
      h,
      tool.name,
      () => {
        this.selectedTool = true;
        this.selected = tool.key;
        playCue("card");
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
    });
    this.cardSprites.set(card.key, c);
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
      this.tag(
        p,
        "REQUIRES A RATION",
        place.x,
        place.y + place.h / 2 + 9,
        place.w,
        red,
        true,
      );
      return;
    }
    const select = () => {
      this.selected = active ? "" : card.key;
      this.selectedTool = false;
      playCue("card");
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
        if (this.dragging || this.locked || !motion()) return;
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
    );
    this.input.setDraggable(z, true);
    let cancelled = false;
    z.on("dragstart", () => {
      if (this.locked) return;
      this.dragging = true;
      cancelled = false;
      this.tweens.killTweensOf(c);
      p.bringToTop(c);
      c.setScale(1.05).setAngle(0);
      this.dropGlow?.setVisible(true).setAlpha(0.38);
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
        c.setPosition(pointer.worldX, pointer.worldY);
        this.dropGlow?.setAlpha(
          insidePlayArea(pointer.worldX, pointer.worldY) ? 1 : 0.38,
        );
      }
    });
    z.on("dragend", (pointer: Phaser.Input.Pointer) => {
      if (cancelled || !this.dragging) return;
      this.dragging = false;
      this.dropGlow?.setVisible(false);
      this.cancelDrag = undefined;
      if (insidePlayArea(pointer.worldX, pointer.worldY)) {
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
    this.dropGlow?.setVisible(Boolean(this.selected)).setAlpha(1);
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
    if (card.moves.length > 1) {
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
      !v.moves.some((m) => m.id === move.id)
    )
      return;
    this.modal = undefined;
    this.pending = undefined;
    if (v.mode !== "cards" || !motion() || !this.stage) {
      this.session.act(move.id);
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
        : { x: 1299, y: 724 + Math.max(0, index) * 86 });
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
        ? this.actionToken(this.stage, card, src.x, src.y, 245, 275)
        : this.card(this.stage, card, {
            x: src.x,
            y: src.y,
            w: HAND_WIDTH,
            h: HAND_HEIGHT,
            angle: 0,
          });
    this.stage.bringToTop(flying);
    playCue("card");
    this.tweens.add({
      targets: flying,
      x,
      y: TIDE_ROW,
      angle: 0,
      scale: index >= 0 ? 0.78 : TABLEAU_HEIGHT / HAND_HEIGHT,
      duration: 275,
      ease: "Cubic.easeInOut",
      onComplete: () => {
        this.locked = false;
        this.session.act(move.id);
        this.dirty = true;
      },
    });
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
      const h = compact ? 205 : TABLEAU_HEIGHT,
        w = compact ? 168 : 191;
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
          this.tag(
            p,
            s.role === "BOT" ? "BOT READY" : "WAITING",
            x,
            y + h / 2 - 33,
            w - 24,
            ivory,
            true,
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
          this.label(
            p,
            active ? "COMMIT PLAY" : "YOUR PLAY",
            x,
            y - 5,
            w - 12,
            {
              center: true,
              size: 24,
              color: active ? "#ffdf97" : bronze,
              bold: true,
            },
          );
          this.label(
            p,
            selected?.name ?? "Drag a card here",
            x,
            y + 33,
            w - 24,
            {
              center: true,
              size: 19,
              color: active ? ivory : muted,
              maxHeight: 64,
            },
          );
          if (selected && !v.busy)
            this.zone(
              p,
              x - w / 2,
              y - h / 2,
              w,
              h,
              "Commit selected play",
              () => this.commit(selected),
              (on) => this.dropGlow?.setAlpha(on ? 1 : 0.65),
            );
        }
      } else this.publicPlay(p, v, played, x, y, w, h, prior, compact);
      this.portrait(p, `${s.id}-badge.webp`, x - 97, y + h / 2 + 11, 42);
      this.label(p, s.name, x - 42, y + h / 2 + 12, 145, {
        size: 22,
        bold: true,
        color: ivory,
      });
      this.tag(
        p,
        s.seat === v.me ? "YOU" : s.role,
        x - 42,
        y + h / 2 + 39,
        145,
        muted,
      );
    });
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
    this.metal(c, -w / 2, -h / 2, w, h);
    this.portrait(c, card.art, -39, -h / 2 + 13, 78);
    this.label(c, card.name, 0, -h / 2 + 98, w - 18, {
      center: true,
      bold: true,
      size: 19,
      color: bronze,
      maxHeight: 42,
    });
    this.label(c, card.effect, 0, -h / 2 + 144, w - 18, {
      center: true,
      size: 16,
      color: ivory,
      maxHeight: h - 151,
    });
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
    compact: boolean,
  ) {
    const name = played.id.startsWith("feed-") ? "Share a ration" : played.name;
    const effect =
      [
        ...played.changes.map((change) => changeText(v, change)),
        ...(played.markedChannel ? ["Channel marked"] : []),
        ...(played.luredCreature ? ["Creature drawn off"] : []),
        ...(played.swimmerSheltered ? ["Swimmer sheltered"] : []),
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
    if (played.card)
      c = this.card(p, card, { x, y, w, h, angle: 0 }, { compact: true });
    else c = this.actionToken(p, card, x, y, w, h);
    if (
      motion() &&
      !prior?.plays.some(
        (a) =>
          a.id === played.id &&
          a.actor === played.actor &&
          prior.tide === v.tide,
      )
    ) {
      const origin =
        this.playOrigin?.key === played.id ? this.playOrigin : undefined;
      c.setPosition(
        origin?.x ?? x + (played.actor === v.me ? 0 : 40),
        origin?.y ?? (compact ? y + 75 : y - 75),
      )
        .setScale(0.68)
        .setAlpha(0);
      this.tweens.add({
        targets: c,
        x,
        y,
        scale: 1,
        alpha: 1,
        duration: 260,
        delay: played.actor * 125,
        ease: "Back.easeOut",
      });
      if (effect && !compact) {
        const tip = this.label(
          p,
          effect.split("\n")[0] ?? "",
          x,
          y - h / 2 - 29,
          w + 80,
          { center: true, size: 19, color: teal, bold: true },
        );
        this.tweens.add({
          targets: tip,
          y: tip.y - 25,
          alpha: 0,
          duration: 950,
          delay: played.actor * 125 + 200,
          onComplete: () => tip.destroy(),
        });
      }
    }
  }
  private resolution(p: Layer, v: GameView, prior?: GameView) {
    this.tag(
      p,
      v.me === v.helm ? "CHOOSE THE CREW'S COURSE" : "RECOMMEND A COURSE",
      BOARD_CENTER,
      299,
      1000,
      bronze,
      true,
    );
    const places = routePlaces(v.routes.length);
    v.routes.forEach((r, i) => {
      const place = places[i];
      if (!place) return;
      const c = this.add.container(0, 0);
      p.add(c);
      const x = place.x - place.w / 2,
        y = place.y - place.h / 2;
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
      this.image(
        c,
        routeArt(r.id, v.title),
        x + 10,
        y + 10,
        place.w - 20,
        121,
        true,
      );
      this.rect(c, x + 10, y + 10, place.w - 20, 121, 0, 0, 0, 0x9d855e);
      this.label(c, r.name, place.x, y + 140, place.w - 28, {
        center: true,
        bold: true,
        size: 30,
        maxHeight: 66,
      });
      const lineY = y + 211;
      this.rule(c, x + 18, lineY, place.w - 36, danger ? 0xba6f55 : 0x9b8b62);
      const swimmer = v.swimmer === null ? undefined : v.crew[v.swimmer];
      const rows = [
        {
          label: "HULL",
          value:
            r.forecast.hull === v.hull
              ? `${v.hull} / ${maxHull} · holds`
              : `${v.hull} → ${r.forecast.hull}/${maxHull}`,
          color: r.forecast.hull < v.hull ? red : ivory,
        },
        ...(swimmer
          ? [
              {
                label: `${swimmer.name.toUpperCase()} · COLD`,
                value: `${swimmer.cold} → ${r.forecast.cold[swimmer.seat]}/${coldLimit}`,
                color:
                  (r.forecast.cold[swimmer.seat] ?? 0) >= coldLimit
                    ? red
                    : ivory,
              },
              { label: "RATIONS", value: `+${r.forecast.ration}`, color: teal },
            ]
          : []),
      ];
      rows.forEach((row, j) => {
        const ry = lineY + 10 + j * 29;
        this.tag(c, row.label, x + 22, ry + 2, place.w * 0.46, muted);
        const value = this.label(
          c,
          row.value,
          x + place.w - 22,
          ry,
          place.w * 0.48,
          { size: 22, bold: true, color: row.color, maxHeight: 29 },
        );
        value.setOrigin(1, 0);
      });
      const note =
        danger ||
        (r.forecast.outcome === "recover"
          ? "Equipment decision follows"
          : r.forecast.outcome === "won"
            ? "Reach the rescue vessel"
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
        this.label(c, note, place.x, y + place.h - 36, place.w - 40, {
          size: 18,
          bold: true,
          color: danger ? red : bronze,
          center: true,
          maxHeight: 26,
        });
      } else
        this.tag(
          c,
          v.me === v.helm ? "CHOOSE COURSE  ›" : "RECOMMEND  ›",
          place.x,
          y + place.h - 31,
          place.w - 40,
          bronze,
          true,
        );
      if (supporters.length) {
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
        this.tag(
          c,
          `⚑ ${supporters.join(" · ")}`,
          place.x,
          y + 15,
          place.w - 38,
          bronze,
          true,
        );
      }
      if (!v.busy && (v.me !== v.helm || v.moves.some((m) => m.id === r.id)))
        this.zone(
          c,
          x,
          y,
          place.w,
          place.h,
          r.name,
          () => {
            playCue("rope");
            if (v.me === v.helm) this.session.act(r.id);
            else void this.session.recommend(r.id);
          },
          (on) => {
            this.tweens.killTweensOf(c);
            if (motion())
              this.tweens.add({
                targets: c,
                y: on ? -10 : 0,
                duration: 120,
                ease: "Cubic.easeOut",
              });
          },
        );
    });
    this.tag(p, "PLAYED THIS TIDE", BOARD_CENTER, 693, 830, muted, true);
    this.tableau(p, v, 824, prior, true);
  }
  private recovery(p: Layer, v: GameView, animate: boolean) {
    const keep = v.moves.find((m) => m.id === "keep-hand");
    this.label(
      p,
      v.moves.length
        ? v.title === "Stow the find"
          ? "Choose which equipment to replace, or keep your hand."
          : "Choose one card to sacrifice for the voyage."
        : `${v.crew[v.swimmer ?? -1]?.name ?? "The swimmer"} is making the equipment decision.`,
      BOARD_CENTER,
      326,
      1100,
      { center: true, size: 24 },
    );
    const places = spread(v.decisions.length, BOARD_CENTER, 615, 310, 435, 32);
    this.deckStack(p, 387, 861);
    v.decisions.forEach((c, i) => {
      const place = places[i];
      if (!place) return;
      this.choiceCard(p, c, place, () => this.commit(c), animate, i);
      this.tag(
        p,
        c.moves.length
          ? v.title === "Stow the find"
            ? "SWAP"
            : "CUT LOOSE"
          : "RECOVERED",
        place.x,
        place.y - place.h / 2 - 30,
        place.w,
        c.moves.length ? bronze : teal,
        true,
      );
    });
    if (keep)
      this.button(
        p,
        "Keep your equipment",
        760,
        864,
        360,
        63,
        () => this.session.act(keep.id),
        { primary: true, disabled: v.busy },
      );
  }
  private ending(p: Layer, v: GameView) {
    const won = v.mode === "won";
    const accent = won ? teal : red;
    this.label(
      p,
      won ? "All three survived" : "The voyage is lost",
      BOARD_CENTER,
      316,
      1100,
      { center: true, size: 56, bold: true, color: accent },
    );
    this.rule(p, 530, 384, 820, won ? 0x98ae84 : 0x9d5e46, 0.65);
    v.crew.forEach((s, i) => {
      const x = PLAY_CENTERS[i] ?? 940;
      const c = this.add.container(x, 525);
      p.add(c);
      const lost = s.cold >= coldLimit;
      this.rect(c, -144, -120, 288, 247, 0x041010, 0.7, 8);
      this.image(c, "abyss-face.webp", -140, -124, 280, 246, false);
      const portrait = this.image(
        c,
        `${s.id}.webp`,
        -124,
        -109,
        248,
        144,
        true,
      );
      if (!won && lost) portrait.setTint(0x969b91);
      this.label(c, s.name, 0, 39, 240, {
        center: true,
        size: 32,
        bold: true,
        color: ink,
      });
      this.tag(
        c,
        won ? "ASHORE" : lost ? "LOST TO COLD" : "AT SEA",
        0,
        82,
        242,
        won ? "#34564a" : lost ? "#8d382c" : "#5e5240",
        true,
      );
      if (motion() && this.lastEnding !== v.mode) {
        c.setAlpha(0).setY(541);
        this.tweens.add({
          targets: c,
          y: 525,
          alpha: 1,
          delay: i * 120,
          duration: 330,
          ease: "Cubic.easeOut",
        });
      }
    });
    this.lastEnding = v.mode;
    this.tag(p, "FINAL ENTRY", BOARD_CENTER, 668, 960, bronze, true);
    const details = recap(v.result, v.crew);
    const headline = details.slice(0, 2).join("  ·  ");
    this.label(p, headline || (v.log.at(-1) ?? ""), BOARD_CENTER, 694, 1050, {
      center: true,
      size: 25,
      bold: true,
      maxHeight: 40,
    });
    this.label(p, details.slice(2).join("  ·  "), BOARD_CENTER, 734, 1020, {
      center: true,
      size: 23,
      color: ivory,
      maxHeight: 84,
    });
    if (v.online && v.rematch)
      this.button(
        p,
        "Sail again with this crew",
        763,
        844,
        355,
        66,
        () => void this.session.rematch(),
        { primary: true, disabled: v.busy },
      );
    this.button(
      p,
      v.online ? "Return to harbour" : "Choose your crew",
      v.online && v.rematch ? 379 : 755,
      844,
      365,
      66,
      () => this.session.restart(),
      { primary: !v.online, disabled: v.busy },
    );
  }
  private dialog(p: Layer, v: GameView) {
    this.controls = [];
    this.focus = -1;
    this.rect(p, 0, 0, WIDTH, HEIGHT, 0x020a0c, 0.78, 0);
    p.add(this.add.zone(0, 0, WIDTH, HEIGHT).setOrigin(0).setInteractive());
    const modal = this.modal;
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
      this.sheet(p, 390, 270, 820, 450, "SIGNAL THE CREW");
      crewSignals.forEach((signal, i) =>
        this.button(
          p,
          signalLabels[signal],
          510,
          390 + i * 84,
          580,
          64,
          () => {
            void this.session.signal(signal);
            this.close();
          },
          {
            art: "mast-pennant.webp",
            primary: v.crew[v.me]?.signal === signalLabels[signal],
            disabled: v.busy,
          },
        ),
      );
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
  private book(p: Layer, v: GameView, entries: boolean) {
    const notes = entries ? [...v.log, ...recap(v.result, v.crew)] : help;
    const perLeaf = entries ? 6 : 2;
    const limit = perLeaf * 2;
    const pages = pageCount(notes.length, limit);
    this.page = Math.min(this.page, pages - 1);
    const items = notes.slice(this.page * limit, (this.page + 1) * limit);
    this.image(p, "voyage-book.webp", 162, 83, 1276, 850, false);
    const left = [268, 843];
    const width = 484;
    const heading = entries ? "Voyage entries" : "The voyage rules";
    for (let leaf = 0; leaf < 2; leaf++) {
      const x = left[leaf] ?? 268;
      this.tag(
        p,
        entries ? "NORTH ATLANTIC · 1898" : "SEVENTH TIDE · FIELD MANUAL",
        x,
        139,
        width,
        "#795137",
      );
      this.label(
        p,
        leaf === 0 ? heading : entries ? "Continued" : "Seamanship",
        x,
        166,
        width,
        { size: 40, bold: true, color: ink, maxHeight: 57 },
      );
      this.rule(p, x, 227, width, 0x785b38, 0.7);
      items.slice(leaf * perLeaf, (leaf + 1) * perLeaf).forEach((note, i) => {
        const line = i + leaf * perLeaf + this.page * limit + 1;
        const y = 251 + i * (entries ? 89 : 242);
        this.tag(p, String(line).padStart(2, "0"), x, y + 1, 42, "#8b5839");
        this.label(p, note, x + 45, y, width - 48, {
          size: entries ? 25 : 29,
          color: ink,
          maxHeight: entries ? 81 : 218,
        });
        if (entries) this.rule(p, x, y + 82, width, 0xa08254, 0.35);
      });
      this.label(
        p,
        `— ${this.page * 2 + leaf + 1} —`,
        x + width / 2,
        828,
        140,
        { center: true, size: 22, color: "#725032", italic: true },
      );
    }
    if (this.page > 0)
      this.bookTab(p, "‹ Previous", 270, 824, () => {
        this.page--;
        this.dirty = true;
      });
    if (this.page + 1 < pages)
      this.bookTab(p, "Next ›", 1170, 824, () => {
        this.page++;
        this.dirty = true;
      });
    this.label(p, `Spread ${this.page + 1} of ${pages}`, 800, 943, 300, {
      center: true,
      size: 18,
      italic: true,
      color: bronze,
    });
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
    const label = this.label(p, name, x, y + 8, 160, {
      size: 22,
      bold: true,
      color: "#76492a",
    });
    this.zone(p, x - 7, y, 168, 49, name, fn, (on) =>
      label.setColor(on ? "#203b35" : "#76492a"),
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
    this.button(p, "Close", x + w - 138, y + 25, 108, 46, () => this.close(), {
      small: true,
    });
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
        y = 320 + Math.floor(i / 3) * 315;
      const occupied = v.roster.includes(id);
      const current = v.roster[this.rosterSeat] === id;
      const allowed = !current && (!v.online || !occupied);
      const w = 385,
        h = 272;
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
        char.signature.position,
        left + 15,
        top + 182,
        155,
        "#795033",
      );
      this.rule(tile, left + 16, top + 217, w - 32, 0x785e40, 0.65);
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
        top + 229,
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
    this.sheet(p, 350, 260, 900, 472, card.name.toUpperCase());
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
        245,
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
      if (sailor)
        this.label(
          cardLayer,
          card.key === "ration"
            ? `Cold ${sailor.cold} → ${Math.max(0, sailor.cold - 2)}/${coldLimit}`
            : `Cold ${sailor.cold}/${coldLimit} · ${sailor.ration} ration`,
          x,
          607,
          215,
          { center: true, size: 21, color: sailor.cold >= 4 ? red : teal },
        );
      this.tag(cardLayer, "CHOOSE  ›", x, 643, 215, bronze, true);
      if (!v.busy)
        this.zone(
          cardLayer,
          x - 119,
          426,
          238,
          245,
          sailor?.name ?? move.name,
          () => this.playMove(move, card),
          (on) => frame.setAlpha(on ? 1 : 0.75),
        );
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
        ? `${v.crew[v.helm]?.name ?? "The helm"} is away. Take over the voyage?`
        : "Let a bot cover a waiting sailor, or wait for your friend.",
      800,
      392,
      820,
      { center: true, size: 28, bold: true, maxHeight: 65 },
    );
    this.button(p, "Keep waiting", 610, 650, 380, 52, () => this.close());
    if (v.helmAway)
      this.button(
        p,
        "Take the helm",
        550,
        505,
        500,
        64,
        () => {
          void this.session.takeHelm();
          this.close();
        },
        { primary: true, disabled: v.busy },
      );
    else
      v.assistSeats.forEach((seat, i) =>
        this.button(
          p,
          `Cover ${v.crew[seat]?.name ?? "sailor"}`,
          450 + i * 355,
          505,
          340,
          64,
          () => {
            void this.session.assist(seat);
            this.close();
          },
          { primary: true, disabled: v.busy },
        ),
      );
  }
}
