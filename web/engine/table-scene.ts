import { GameObjects, Geom } from "phaser";
import { textures } from "./assets.ts";
import { selectedDrop, type Command } from "./commands.ts";
import {
  TABLE_WIDTH,
  TABLE_HEIGHT,
  handLayout,
  assistLayout,
  bookPages,
  routeLayout,
  modalRows,
  type Box,
} from "./layout.ts";
import { playCue } from "../sound.ts";
import {
  TableSurface,
  ink,
  ivory,
  gold,
  muted,
  serif,
  sans,
  type Layer,
} from "./surface.ts";
import {
  readGameView,
  type Choice,
  type Face,
  type GameView,
  type Modal,
  type Sailor,
} from "./view.ts";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const motion = () => !reducedMotion.matches;

export class TableScene extends TableSurface {
  private world?: Layer;
  private board?: Layer;
  private weather?: GameObjects.Graphics;
  private model?: GameView;
  private commands = new Map<string, Command>();
  private fingerprint = "";
  private dirty = true;
  private modalPage = 0;
  private modalKey = "";
  private playedNames = "";
  private wave = 0;
  private sea?: GameObjects.Image;
  private seaKey = "";
  private dragActive = false;
  private cancelDrag: (() => void) | undefined;
  private trayBox: Box | undefined;
  private trayOutline: GameObjects.Graphics | undefined;
  private observer?: MutationObserver;
  private focusables: { control: Choice; outline: GameObjects.Graphics }[] = [];
  private focusIndex = -1;
  private focusKey = "";
  private focusScope = "table";
  private focusMemory = new Map<string, string>();

  constructor() {
    super("raft-table");
  }

  preload() {
    for (const asset of textures) this.load.image(asset.key, asset.url);
    const label = this.add
      .text(
        TABLE_WIDTH / 2,
        TABLE_HEIGHT / 2,
        "Seventh Tide · Preparing the raft…",
        { fontFamily: serif, fontSize: "28px", color: ivory },
      )
      .setOrigin(0.5);
    this.load.once("complete", () => label.destroy());
  }

  create() {
    this.world = this.add.container(0, 0);
    this.art(
      this.world,
      "raft-table.webp",
      0,
      0,
      TABLE_WIDTH,
      TABLE_HEIGHT,
      true,
    );
    this.sea = this.art(
      this.world,
      "first-water.jpg",
      0,
      0,
      TABLE_WIDTH,
      315,
      true,
    ).setAlpha(0);
    const shade = this.add.graphics();
    for (let i = 0; i < 24; i++)
      shade
        .fillStyle(0x071310, 0.012 + i * 0.002)
        .fillRect(0, 200 + i * 5, TABLE_WIDTH, 115 - i * 4.7);
    this.world.add(shade);
    this.weather = this.add.graphics();
    this.board = this.add.container(0, 0);
    this.input.dragDistanceThreshold = 7;
    this.observer = new MutationObserver((changes) => {
      if (
        changes.some(
          ({ target }) =>
            !(
              target instanceof Node &&
              document.getElementById("game-root")?.contains(target)
            ),
        )
      )
        this.dirty = true;
    });
    this.observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "hidden",
        "disabled",
        "aria-pressed",
        "aria-current",
        "open",
        "inert",
        "data-signal",
        "data-sea-pursuit",
        "data-volunteer",
        "class",
        "style",
      ],
    });
    const cancelPointer = () => this.cancelDrag?.();
    window.addEventListener("blur", cancelPointer);
    this.game.canvas.addEventListener("pointercancel", cancelPointer);
    this.events.once("shutdown", () => {
      this.observer?.disconnect();
      window.removeEventListener("blur", cancelPointer);
      this.game.canvas.removeEventListener("pointercancel", cancelPointer);
    });
    this.game.canvas.tabIndex = 0;
    this.game.canvas.setAttribute(
      "aria-label",
      "Seventh Tide game table. Press F2 for the semantic ledger.",
    );
    this.game.canvas.focus({ preventScroll: true });
    this.input.keyboard?.on("keydown-TAB", (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (!this.focusables.length) return;
      const length = this.focusables.length;
      this.focusIndex =
        this.focusIndex < 0
          ? event.shiftKey
            ? length - 1
            : 0
          : (this.focusIndex + (event.shiftKey ? -1 : 1) + length) % length;
      this.focusKey = this.focusables[this.focusIndex]?.control.key ?? "";
      this.updateFocus();
    });
    const activateFocused = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      if (this.focusIndex >= 0)
        this.activate(this.focusables[this.focusIndex]?.control);
    };
    this.input.keyboard?.on("keydown-ENTER", activateFocused);
    this.input.keyboard?.on("keydown-SPACE", activateFocused);
    this.input.keyboard?.on("keydown-ESC", (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (this.cancelDrag) this.cancelDrag();
      else if (this.model?.modal)
        this.activate(
          this.model.modal.controls.find(
            (control) => control.label === "Close",
          ),
        );
      else if (this.model?.targets.length)
        this.commands.get("cancel-target")?.();
      else if (this.model?.assist.length && !this.model.assistDeferred)
        this.activate(
          this.model.assist.find((control) => control.label === "Keep waiting"),
        );
      else if (this.model?.signalChoices.length)
        this.activate(
          this.model.tools.find((control) =>
            control.key.includes("signal-flag"),
          ),
        );
      else if (this.model?.faces.some(({ control }) => control?.selected))
        window.dispatchEvent(new Event("clear-card-selection"));
      this.dirty = true;
    });
    document.body.classList.add("engine-active");
    document.body.classList.remove("engine-loading");
    this.refresh();
  }

  override update(_time: number, delta: number) {
    if (this.dirty && !this.dragActive) this.refresh();
    if (!this.weather) return;
    if (!motion()) {
      if (this.wave) this.weather.clear();
      this.wave = 0;
      return;
    }
    this.wave += Math.min(delta, 50) / 1000;
    const closing = this.model?.pursuit === "closing";
    const pursuing = closing || this.model?.pursuit === "following";
    this.weather.clear();
    // Thin, slow sheets of rain are drawn in world coordinates, independent
    // of card sprites. The water is deliberately quiet when the threat leaves.
    for (let i = 0; i < (closing ? 42 : 24); i++) {
      const x = (((i * 101.7 - this.wave * 23 + 3200) % 1600) + 1600) % 1600;
      const y = (i * 47.3 + this.wave * (closing ? 129 : 81)) % 288;
      this.weather.lineStyle(1, 0xc8e5d6, 0.07 + (i % 3) * 0.025);
      this.weather.lineBetween(x, y, x - 6, y + 18);
    }
    if (pursuing) {
      const pulse = 0.5 + 0.5 * Math.sin(this.wave * (closing ? 2.6 : 1.1));
      this.weather.fillStyle(0xa7d5b6, 0.045 + pulse * 0.045);
      this.weather.fillEllipse(1190 + 30 * pulse, 185, 420 + 75 * pulse, 22);
    }
  }

  private updateFocus() {
    for (const [index, item] of this.focusables.entries())
      item.outline.setVisible(index === this.focusIndex);
  }

  private activate(control?: Choice) {
    if (!control || control.disabled) return false;
    const command = this.commands.get(control.key);
    if (!command || command() === false) return false;
    if (
      control.key.startsWith("card:") ||
      control.key.startsWith("tray:") ||
      control.key.startsWith("route:")
    )
      playCue("card");
    this.game.canvas.focus({ preventScroll: true });
    this.dirty = true;
    return true;
  }

  private refresh(force = false) {
    this.dirty = false;
    const { view, actions } = readGameView();
    this.commands = actions;
    const next = JSON.stringify(view);
    if (!force && next === this.fingerprint) return;
    const prior = this.model;
    this.fingerprint = next;
    this.model = view;
    const modalKey = view.modal
      ? view.modal.id +
        view.modal.title +
        view.modal.crew.map(({ name }) => name).join()
      : "";
    if (this.modalKey !== modalKey) this.modalPage = 0;
    this.modalKey = modalKey;
    this.drawSea(view.scene);
    if (this.board) {
      // A network update can replace a scene mid-tween. Stop tweens before
      // disposing their targets so callbacks never address destroyed sprites.
      this.stopLayerTweens(this.board);
      this.board.destroy(true);
    }
    this.focusables = [];
    this.focusIndex = -1;
    this.board = this.add.container(0, 0);
    this.trayBox = undefined;
    this.trayOutline = undefined;
    const board = this.board;
    this.header(board, view);
    this.forecast(board, view);
    if (view.mode !== "setup" && view.mode !== "lobby" && view.mode !== "join")
      this.log(board, view, prior);
    switch (view.mode) {
      case "setup":
      case "lobby":
        this.muster(board, view);
        break;
      case "join":
        this.centerNote(
          board,
          view.messages.join(" ") || "Waiting for the voyage…",
          800,
          445,
          850,
        );
        break;
      case "salvage":
        this.salvage(board, view, prior);
        break;
      case "board":
        this.boarding(board, view);
        break;
      case "cards":
        this.hand(board, view, prior);
        break;
      case "event":
        this.event(board, view, prior);
        break;
      case "recover":
        this.recovery(board, view, prior);
        break;
      case "end":
        this.ending(board, view);
        break;
    }
    this.playedNames = view.played
      .map(({ name, owner }) => name + owner)
      .join("|");
    if (view.signalChoices.length && !view.modal) this.signals(board, view);
    this.assist(board, view);
    this.targets(board, view);
    if (view.modal) this.dialog(board, view);
    const scope = view.modal
      ? `modal:${view.modal.id}`
      : view.targets.length
        ? "targets"
        : view.assist.length && !view.assistDeferred
          ? "assist"
          : "table";
    if (scope !== this.focusScope) {
      const hadFocus = Boolean(this.focusKey);
      this.focusMemory.set(this.focusScope, this.focusKey);
      this.focusScope = scope;
      this.focusKey = this.focusMemory.get(scope) ?? "";
      if (!this.focusKey && hadFocus)
        this.focusKey = this.focusables[0]?.control.key ?? "";
    }
    this.focusIndex = this.focusables.findIndex(
      ({ control }) => control.key === this.focusKey,
    );
    if (this.focusIndex < 0) this.focusKey = "";
    this.updateFocus();
  }

  private stopLayerTweens(layer: Layer) {
    this.tweens.killTweensOf(layer);
    for (const child of layer.list) {
      if (child instanceof GameObjects.Container) this.stopLayerTweens(child);
      else this.tweens.killTweensOf(child);
    }
  }

  private drawSea(name: string) {
    if (!this.sea || !this.world || name === this.seaKey) return;
    this.seaKey = name;
    this.tweens.killTweensOf(this.sea);
    this.sea.destroy();
    this.sea = this.seaBanner(
      this.world,
      name || "first-water.jpg",
      TABLE_WIDTH,
      315,
    );
    this.world.sendToBack(this.sea);
    // The table beneath the sea would obscure it if placed behind the wood.
    this.world.moveTo(this.sea, 1);
    const target = name ? 1 : 0;
    this.sea.setAlpha(motion() ? 0 : target);
    if (motion())
      this.tweens.add({
        targets: this.sea,
        alpha: target,
        duration: 500,
        ease: "Sine.easeOut",
      });
  }

  private zone(
    parent: Layer,
    box: Box,
    choice: Choice,
    hover?: (active: boolean) => void,
    dragCard?: { layer: Layer; x: number; y: number; angle: number },
  ) {
    if (choice.disabled) return undefined;
    const area = this.add
      .zone(box.x, box.y, box.w, box.h)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });
    parent.add(area);
    const outline = this.box(
      parent,
      box.x + 2,
      box.y + 2,
      box.w - 4,
      box.h - 4,
      0x000000,
      0,
      4,
      0xffdf91,
    ).setVisible(false);
    this.focusables.push({ control: choice, outline });
    let pressed: number | undefined;
    let moved = false;
    area.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.button !== 0) return;
      pressed = pointer.id;
      moved = false;
    });
    area.on("pointerover", () => hover?.(true));
    area.on("pointerout", () => hover?.(false));
    area.on("pointerupoutside", () => {
      pressed = undefined;
    });
    area.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      if (pressed === pointer.id && !moved && !this.dragActive)
        this.activate(choice);
      pressed = undefined;
    });
    if (dragCard) {
      const draggable = dragCard.layer;
      this.input.setDraggable(area, true);
      let cancelled = false;
      let original = { x: 0, y: 0, angle: 0, scale: 1, index: 0 };
      const restore = () => {
        this.trayOutline?.setVisible(
          Boolean(this.model?.tray && !this.model.tray.disabled),
        );
        if (!draggable.active) return;
        this.tweens.killTweensOf(draggable);
        const finish = () => {
          if (draggable.active) this.board?.moveTo(draggable, original.index);
        };
        const { x, y, angle, scale } = original;
        if (motion())
          this.tweens.add({
            targets: draggable,
            x,
            y,
            angle,
            scale,
            duration: 200,
            ease: "Cubic.easeOut",
            onComplete: finish,
          });
        else {
          draggable.setPosition(x, y).setAngle(angle).setScale(scale);
          finish();
        }
      };
      area.on("dragstart", (pointer: Phaser.Input.Pointer) => {
        if (pressed !== pointer.id || this.dragActive) return;
        this.dragActive = true;
        moved = true;
        cancelled = false;
        original = {
          x: dragCard.x,
          y: dragCard.y,
          angle: dragCard.angle,
          scale: 1,
          index: this.board?.getIndex(draggable) ?? 0,
        };
        this.board?.bringToTop(draggable);
        this.tweens.killTweensOf(draggable);
        draggable.setScale(1.05).setAngle(0);
        this.trayOutline?.setVisible(true);
        this.cancelDrag = () => {
          cancelled = true;
          pressed = undefined;
          this.dragActive = false;
          this.cancelDrag = undefined;
          restore();
        };
      });
      area.on("drag", (pointer: Phaser.Input.Pointer) => {
        if (cancelled || !moved || !this.dragActive) return;
        draggable.setPosition(
          pointer.worldX - box.w / 2,
          pointer.worldY - box.h / 2,
        );
      });
      area.on("dragend", (pointer: Phaser.Input.Pointer) => {
        if (cancelled || !moved || !this.dragActive) return;
        this.dragActive = false;
        this.cancelDrag = undefined;
        this.trayOutline?.setVisible(false);
        const target = this.trayBox;
        if (
          target &&
          Geom.Rectangle.Contains(
            new Geom.Rectangle(target.x, target.y, target.w, target.h),
            pointer.worldX,
            pointer.worldY,
          ) &&
          this.activate(choice)
        ) {
          // Re-read after selecting. Never commit a different selected card or
          // a tray which disappeared while a friend acted.
          const { view, actions } = readGameView();
          const commit = selectedDrop(view, choice.key);
          const command = commit ? actions.get(commit) : undefined;
          if (command && command() !== false) {
            this.dirty = true;
            return;
          }
        }
        restore();
      });
    }
    return area;
  }

  private clasp(
    parent: Layer,
    c: Choice,
    x: number,
    y: number,
    w: number,
    h = 60,
    paper = false,
  ) {
    const layer = this.add.container(x, y);
    parent.add(layer);
    if (paper) {
      this.line(layer, 3, 2, w - 6, 0x715835, 0.55);
      if (c.selected) this.box(layer, 0, 0, w, h, 0x674f2d, 0.14, 3, 0xa68a59);
    } else {
      this.art(layer, "wet-tray.webp", 0, 0, w, h);
      this.box(
        layer,
        7,
        7,
        w - 14,
        h - 14,
        0x121f16,
        0.32,
        3,
        c.selected ? 0xf8cc79 : 0xa68a59,
      );
    }
    if (c.art) this.art(layer, c.art, 8, 7, h - 14, h - 14, true);
    const left = c.art ? h + 2 : 8;
    const label = this.fittingText(
      layer,
      (paper && !c.art ? "›  " : "") + c.label,
      (left + w) / 2,
      12,
      w - left - 8,
      h - 10,
      { center: true, bold: true, color: paper ? ink : gold, size: 22 },
    );
    label.setY((h - label.height) / 2);
    if (c.disabled) layer.setAlpha(0.57);
    this.zone(layer, { x: 0, y: 0, w, h }, c, (on) => {
      if (motion()) {
        this.tweens.killTweensOf(layer);
        this.tweens.add({
          targets: layer,
          y: y - (on ? 4 : 0),
          duration: 120,
          ease: "Sine.easeOut",
        });
      }
      layer.setAlpha(on ? 1 : 0.91);
    });
  }

  private card(
    parent: Layer,
    face: Face,
    x: number,
    y: number,
    w: number,
    h: number,
    opt: {
      angle?: number;
      drag?: boolean;
      animate?: boolean;
      compact?: boolean;
      delay?: number;
    } = {},
  ) {
    const layer = this.add.container(x, y);
    parent.add(layer);
    this.paper(layer, 0, 0, w, h, face.control?.selected);
    const inset = opt.compact ? 15 : 23;
    const contentW = w - inset * 2;
    const titleSize = opt.compact ? Math.min(21, w / 7) : Math.min(30, w / 7);
    const title = this.fittingText(
      layer,
      face.name,
      inset,
      inset - 3,
      contentW,
      63,
      {
        color: ink,
        bold: true,
        size: titleSize,
      },
    );
    const artY = Math.max(inset + 31, inset + title.height + 4);
    const hasArt = Boolean(face.art);
    const artH = hasArt
      ? Math.min(h * (opt.compact ? 0.38 : 0.43), contentW * 0.82)
      : 0;
    if (hasArt) {
      this.box(layer, inset - 1, artY - 1, contentW + 2, artH + 2, 0x554c38);
      this.art(layer, face.art, inset, artY, contentW, artH, true);
    }
    const costY = h - (opt.compact ? 36 : 53);
    const warningH = face.warnings.length ? (opt.compact ? 25 : 30) : 0;
    const bottom = (face.cost ? costY - 4 : h - inset) - warningH;
    let bodyY = artY + artH + 9;
    if (face.flavor) {
      const flavor = this.fittingText(
        layer,
        face.flavor,
        inset,
        bodyY,
        contentW,
        Math.min(60, Math.max(25, (bottom - bodyY) * 0.38)),
        { color: "#534232", italic: true, size: opt.compact ? 15 : 21 },
      );
      bodyY += flavor.height + 5;
    }
    this.fittingText(
      layer,
      face.lines.join("\n"),
      inset,
      bodyY,
      contentW,
      Math.max(20, bottom - bodyY),
      {
        color: ink,
        size: opt.compact ? 17 : 23,
        bold: Boolean(face.flavor),
        family: face.flavor ? sans : serif,
      },
    );
    if (face.warnings.length)
      this.fittingText(
        layer,
        face.warnings.join(" · "),
        inset,
        bottom,
        contentW,
        warningH,
        { color: "#8f3829", bold: true, size: opt.compact ? 15 : 18 },
      );
    if (face.cost) {
      this.line(layer, inset, costY, contentW, 0x786541);
      this.fittingText(
        layer,
        face.cost.toUpperCase(),
        inset,
        costY + 6,
        contentW,
        h - inset - costY - 3,
        { color: "#683e2e", size: 16, bold: true, family: sans },
      );
    }
    if (face.owner)
      this.fittingText(layer, face.owner, w / 2, h + 13, w + 16, 35, {
        center: true,
        bold: true,
        color: ivory,
        size: 19,
      });
    if (face.control?.disabled) layer.setAlpha(0.62);
    const angle = opt.angle ?? 0;
    layer.setAngle(angle);
    const selected = face.control?.selected ?? false;
    if (selected) layer.y -= 13;
    const homeY = layer.y;
    let entering = false;
    let hit: GameObjects.Zone | undefined;
    if (opt.animate && motion()) {
      entering = true;
      const delay = opt.delay ?? 0;
      layer
        .setPosition(x, homeY + 50)
        .setAlpha(0)
        .setAngle(angle - 6);
      if (face.control) {
        const back = this.art(layer, "card-back.webp", 0, 0, w, h);
        this.tweens.add({
          targets: layer,
          y: homeY,
          x: x + w * 0.48,
          alpha: face.control?.disabled ? 0.62 : 1,
          angle,
          scaleX: 0.04,
          duration: 210,
          delay,
          ease: "Sine.easeIn",
          onComplete: () => {
            if (!layer.active) return;
            back.destroy();
            this.tweens.add({
              targets: layer,
              x,
              scaleX: 1,
              duration: 180,
              ease: "Back.easeOut",
              onComplete: () => {
                entering = false;
                hit?.setInteractive();
              },
            });
          },
        });
      } else
        this.tweens.add({
          targets: layer,
          y: homeY,
          alpha: 1,
          angle,
          duration: 330,
          delay,
          ease: "Cubic.easeOut",
          onComplete: () => {
            entering = false;
            hit?.setInteractive();
          },
        });
    }
    if (face.control)
      hit = this.zone(
        layer,
        { x: 0, y: 0, w, h },
        face.control,
        (on) => {
          if (this.dragActive || entering || !motion()) return;
          this.tweens.killTweensOf(layer);
          this.tweens.add({
            targets: layer,
            y: homeY - (on ? 12 : 0),
            angle: on ? 0 : angle,
            scale: on ? 1.035 : 1,
            duration: 125,
            ease: "Cubic.easeOut",
          });
        },
        opt.drag ? { layer, x, y: homeY, angle } : undefined,
      );
    if (entering) hit?.disableInteractive();
    return layer;
  }

  private header(parent: Layer, view: GameView) {
    this.box(parent, 0, 0, TABLE_WIDTH, 78, 0x0a1614, 0.97, 0);
    this.line(parent, 0, 77, TABLE_WIDTH, 0xac9568);
    this.text(parent, "Seventh Tide", 30, 20, 310, { size: 32 });
    const stepWidth = Math.min(152, 540 / Math.max(1, view.phaseSteps.length));
    const stepsLeft = 350;
    view.phaseSteps.forEach((step, i) => {
      const x = stepsLeft + i * stepWidth;
      this.art(
        parent,
        step.current ? "mast-rope-current.webp" : "mast-rope.webp",
        x,
        8,
        stepWidth,
        37,
      );
      this.text(parent, step.label, x + stepWidth / 2, 46, stepWidth - 3, {
        center: true,
        size: 17,
        color: step.current ? gold : muted,
        bold: step.current,
      });
    });
    const toolW = 125;
    const left = TABLE_WIDTH - 24 - view.tools.length * toolW;
    for (const [i, tool] of view.tools.entries()) {
      const x = left + i * toolW;
      const icon = tool.art;
      if (icon) this.art(parent, icon, x + 2, 10, 52, 52);
      this.fittingText(
        parent,
        tool.label.replace(/^Voyage /, "").replace(/^Crew /, ""),
        x + 55,
        25,
        toolW - 56,
        40,
        { size: 18, bold: true, color: gold },
      );
      this.zone(parent, { x, y: 0, w: toolW, h: 76 }, tool, (on) => {
        if (on) this.game.canvas.style.cursor = "pointer";
      });
    }
    // Accessible ledger is a separate presentation of the same voyage.
    const fallback: Choice = {
      key: "ledger-view",
      label: "Ledger view · F2",
      art: "",
      selected: false,
      disabled: false,
    };
    this.commands.set(fallback.key, () =>
      window.dispatchEvent(new Event("ledger-view")),
    );
    this.text(parent, fallback.label, TABLE_WIDTH - 160, 975, 150, {
      size: 16,
      color: muted,
      center: false,
    });
    this.zone(
      parent,
      { x: TABLE_WIDTH - 166, y: 962, w: 166, h: 36 },
      fallback,
    );
  }

  private forecast(parent: Layer, view: GameView) {
    const large = view.mode === "setup" || view.mode === "lobby";
    const x = large ? TABLE_WIDTH / 2 : 45;
    const w = large ? 1350 : 950;
    if (large) {
      this.text(parent, "1898  ·  THE NORTH ATLANTIC", x, 98, w, {
        center: true,
        size: 19,
        color: gold,
        family: sans,
        bold: true,
      });
      this.text(parent, view.title, x, 131, w, { center: true, size: 60 });
      this.centerNote(
        parent,
        view.messages.join(" "),
        x,
        207,
        Math.min(1180, w),
        24,
      );
      return;
    }
    this.forecastShade(parent, 32, 99, 970, view.forecast ? 174 : 120);
    this.box(parent, 32, 99, 3, view.forecast ? 174 : 120, 0xc99a56, 1, 0);
    this.text(parent, view.step.toUpperCase(), x + 12, 111, w, {
      size: 18,
      color: gold,
      bold: true,
      family: sans,
    });
    this.fittingText(parent, view.title, x + 12, 141, w, 67, { size: 55 });
    if (view.forecast)
      this.fittingText(parent, view.forecast, x + 12, 207, w, 60, {
        size: 24,
        italic: true,
      });
  }

  private log(parent: Layer, view: GameView, prior?: GameView) {
    const x = 35,
      y = 313,
      w = 310,
      h = 610;
    this.paper(parent, x, y, w, h);
    this.text(parent, "Ship’s log", x + 22, y + 25, w - 44, {
      color: ink,
      size: 39,
      italic: true,
    });
    this.line(parent, x + 23, y + 78, w - 46, 0x5f5b3d);
    for (const [i, [title, value]] of [
      ["Hull", view.hull],
      ["Brace", view.brace],
    ].entries()) {
      this.text(parent, title ?? "", x + 22, y + 100 + 72 * i, 150, {
        color: ink,
        bold: true,
        size: 26,
      });
      const label = this.text(
        parent,
        value ?? "",
        x + w - 67,
        y + 94 + 72 * i,
        95,
        { color: ink, bold: true, size: 31, center: true },
      );
      const before = i === 0 ? prior?.hull : prior?.brace;
      if (before !== undefined && before !== value && motion()) {
        label.setScale(1.28).setColor("#97502c");
        this.tweens.add({
          targets: label,
          scale: 1,
          duration: 420,
          ease: "Back.easeOut",
          onComplete: () => label.setColor(ink),
        });
      }
      this.line(parent, x + 23, y + 158 + 72 * i, w - 46, 0x5f5b3d, 0.55);
    }
    this.text(parent, "Crew", x + 22, y + 253, 145, {
      color: ink,
      size: 19,
      bold: true,
      family: sans,
    });
    this.text(parent, "Cold", x + 183, y + 253, 65, {
      color: ink,
      size: 19,
      center: true,
      bold: true,
      family: sans,
    });
    this.text(parent, "Rations", x + 261, y + 253, 90, {
      color: ink,
      size: 17,
      center: true,
      bold: true,
      family: sans,
    });
    this.line(parent, x + 23, y + 278, w - 46, 0x5f5b3d);
    for (const [i, sailor] of view.crew.entries()) {
      const row = y + 287 + i * 102;
      this.fittingText(parent, sailor.name, x + 22, row, 148, 40, {
        size: 23,
        bold: true,
        color: ink,
      });
      this.text(parent, sailor.position, x + 22, row + 30, 154, {
        size: 16,
        color: "#53503a",
      });
      this.text(parent, sailor.cold, x + 196, row + 4, 83, {
        size: 23,
        bold: true,
        color: ink,
        center: true,
      });
      this.text(parent, sailor.ration, x + 267, row + 4, 52, {
        size: 23,
        bold: true,
        color: ink,
        center: true,
      });
      if (sailor.signal)
        this.fittingText(
          parent,
          "⚑ " + sailor.signal,
          x + 22,
          row + 62,
          w - 45,
          25,
          { size: 18, bold: true, color: "#81462e" },
        );
      this.line(parent, x + 23, row + 96, w - 46, 0x5f5b3d, 0.45);
    }
  }

  private sailor(
    parent: Layer,
    sailor: Sailor,
    x: number,
    y: number,
    w: number,
    h: number,
    small = false,
  ) {
    this.paper(parent, x, y, w, h);
    if (small) {
      const imageW = 168;
      const right = x + imageW + 28;
      const textW = w - imageW - 40;
      // These landscape portrait plates already have composition-safe crops.
      this.art(parent, sailor.portrait, x + 12, y + 14, imageW, 106);
      this.fittingText(
        parent,
        sailor.name,
        x + 12 + imageW / 2,
        y + 131,
        imageW,
        42,
        { color: ink, bold: true, size: 29, center: true },
      );
      this.fittingText(
        parent,
        sailor.role,
        x + 12 + imageW / 2,
        y + 178,
        imageW,
        56,
        { color: "#5b5037", bold: true, size: 19, center: true },
      );
      this.text(parent, "SIGNATURE", right, y + 16, textW, {
        color: "#7a5632",
        bold: true,
        size: 15,
        family: sans,
      });
      this.line(parent, right, y + 42, textW, 0x80683e);
      this.fittingText(
        parent,
        sailor.notes.join("\n"),
        right,
        y + 54,
        textW,
        h - 115,
        { color: ink, size: 21 },
      );
      sailor.controls.forEach((c, i) =>
        this.clasp(
          parent,
          c,
          right - 4,
          y + h - 54 + i * 42,
          textW + 4,
          42,
          true,
        ),
      );
      return;
    }
    const portraitH = Math.min(210, h * 0.4);
    this.art(parent, sailor.portrait, x + 10, y + 10, w - 20, portraitH, true);
    this.fittingText(
      parent,
      sailor.name,
      x + w / 2,
      y + portraitH + 18,
      w - 20,
      42,
      { color: ink, bold: true, center: true, size: small ? 26 : 34 },
    );
    let top = y + portraitH + (small ? 46 : 60);
    const role = this.fittingText(
      parent,
      sailor.role,
      x + w / 2,
      top,
      w - 22,
      39,
      { center: true, color: "#5b5037", size: small ? 16 : 20, bold: true },
    );
    top += role.height + 6;
    const reserved = sailor.controls.length * 44 + 12;
    const notes = sailor.notes.join("\n");
    if (notes)
      this.fittingText(
        parent,
        notes,
        x + w / 2,
        top,
        w - 22,
        Math.max(30, y + h - reserved - top),
        { center: true, color: ink, size: small ? 16 : 20 },
      );
    for (const [i, control] of sailor.controls.entries())
      this.clasp(
        parent,
        control,
        x + 12,
        y + h - reserved + i * 44,
        w - 24,
        39,
        true,
      );
  }

  private muster(parent: Layer, view: GameView) {
    const w = 285,
      h = 430,
      gap = 36,
      total = view.sailors.length * w + (view.sailors.length - 1) * gap;
    for (const [i, sailor] of view.sailors.entries())
      this.sailor(
        parent,
        sailor,
        (TABLE_WIDTH - total) / 2 + i * (w + gap),
        279,
        w,
        h,
      );
    const controls = view.launch;
    const primary = controls.slice(0, 3);
    const cw = 300;
    for (const [i, control] of primary.entries()) {
      const x = TABLE_WIDTH / 2 - (primary.length * cw) / 2 + i * cw + 8;
      this.clasp(parent, control, x, 766, cw - 16, 72);
      if (view.mode === "setup" && i < 3)
        this.text(
          parent,
          ["Two bots", "One friend · One bot", "Three human sailors"][i] ?? "",
          x + (cw - 16) / 2,
          852,
          cw - 20,
          { center: true, size: 20, color: muted, italic: true },
        );
    }
    for (const [i, control] of controls.slice(3).entries())
      this.clasp(parent, control, 600, 905 + i * 48, 400, 43);
  }

  private salvage(parent: Layer, view: GameView, prior?: GameView) {
    this.centerNote(parent, view.messages.join(" "), 965, 295, 1150);
    const count = view.faces.length;
    const w = 346,
      h = 545,
      gap = 46,
      total = count * w + (count - 1) * gap;
    for (const [i, face] of view.faces.entries())
      this.card(parent, face, 965 - total / 2 + i * (w + gap), 380, w, h, {
        angle: i % 2 ? -2 : 2,
        animate: prior?.mode !== "salvage",
        delay: i * 90,
      });
  }

  private boarding(parent: Layer, view: GameView) {
    this.centerNote(parent, view.messages.join(" "), 968, 291, 1140, 21);
    const width = 254,
      gap = 25,
      total = view.sailors.length * width + (view.sailors.length - 1) * gap;
    for (const [i, sailor] of view.sailors.entries())
      this.sailor(
        parent,
        sailor,
        965 - total / 2 + i * (width + gap),
        342,
        width,
        385,
      );
    // Equipment previews show both locations. They sit at the bottom edge,
    // below the swimmer portraits, without blocking selection.
    const h = 225,
      w = 320,
      totalCards = view.faces.length * (w + 18) - 18;
    for (const [i, face] of view.faces.entries()) {
      const x = 965 - totalCards / 2 + i * (w + 18),
        y = 744;
      this.paper(parent, x, y, w, h);
      this.fittingText(parent, face.name, x + 12, y + 10, w - 24, 35, {
        color: ink,
        size: 23,
        bold: true,
      });
      if (face.art) this.art(parent, face.art, x + 12, y + 49, 106, 148, true);
      this.fittingText(
        parent,
        face.lines.join("\n\n"),
        x + 128,
        y + 49,
        w - 140,
        h - 57,
        { color: ink, size: 18 },
      );
    }
  }

  private playedFace(
    parent: Layer,
    face: Face,
    x: number,
    y: number,
    w: number,
    h: number,
    delay: number,
  ) {
    if (face.tool) {
      // The token is a crew action, not an equipment card. Give its ink and
      // costs a dark physical surface so they remain readable on wet wood.
      this.art(parent, "wet-tray.webp", x, y, w, h);
      this.box(parent, x + 7, y + 7, w - 14, h - 14, 0x06110c, 0.58, 3);
      const icon = Math.min(80, h * 0.32);
      if (face.art)
        this.badge(parent, face.art, x + w / 2 - icon / 2, y + 8, icon);
      const title = this.fittingText(
        parent,
        face.name,
        x + w / 2,
        y + icon + 17,
        w - 20,
        48,
        { size: 19, bold: true, center: true, color: gold },
      );
      this.fittingText(
        parent,
        [face.flavor, ...face.lines].filter(Boolean).join("\n"),
        x + w / 2,
        y + icon + title.height + 22,
        w - 20,
        Math.max(35, h - icon - title.height - 43),
        { center: true, size: 17 },
      );
      this.text(parent, face.owner, x + w / 2, y + h + 12, w, {
        center: true,
        bold: true,
        size: 16,
      });
    } else
      this.card(parent, face, x, y, w, h, {
        compact: true,
        animate: !this.playedNames.includes(face.name + face.owner),
        delay,
      });
  }

  private played(
    parent: Layer,
    view: GameView,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    if (!view.played.length) return;
    this.text(parent, "Played this tide", x + w / 2, y, w, {
      center: true,
      color: gold,
      size: 24,
      italic: true,
    });
    const count = view.played.length;
    const cw = Math.min(206, (w - (count - 1) * 16) / count);
    const ch = Math.min(h - 65, cw * 1.34);
    const sx = x + (w - count * cw - (count - 1) * 16) / 2;
    for (const [i, face] of view.played.entries())
      this.playedFace(parent, face, sx + i * (cw + 16), y + 42, cw, ch, i * 90);
  }

  private playedColumn(parent: Layer, view: GameView) {
    this.text(parent, "Played this tide", 495, 326, 255, {
      center: true,
      color: gold,
      size: 22,
      italic: true,
    });
    const width = 201,
      height = 225;
    for (const [i, face] of view.played.entries())
      this.playedFace(
        parent,
        face,
        495 - width / 2,
        369 + i * 282,
        width,
        height,
        i * 90,
      );
  }

  private actionRail(parent: Layer, view: GameView) {
    if (!view.toolsOfCrew.length) return;
    const x = 1270,
      y = 328,
      w = 297;
    const h = 145 * view.toolsOfCrew.length + 80;
    this.art(parent, "wet-tray.webp", x, y, w, h);
    this.box(parent, x + 10, y + 10, w - 20, h - 20, 0x06110c, 0.48, 2);
    this.text(parent, "Crew actions", x + 20, y + 19, w - 38, {
      color: gold,
      size: 27,
      bold: true,
    });
    this.text(parent, "Keep your equipment", x + 20, y + 52, w - 38, {
      italic: true,
      size: 18,
    });
    for (const [i, tool] of view.toolsOfCrew.entries()) {
      const top = y + 82 + i * 142;
      this.line(parent, x + 17, top, w - 34);
      if (tool.art) this.badge(parent, tool.art, x + 17, top + 16, 67);
      this.fittingText(parent, tool.name, x + 94, top + 10, w - 107, 55, {
        color: gold,
        size: 22,
        bold: true,
      });
      this.fittingText(
        parent,
        tool.lines.join("\n"),
        x + 94,
        top + 65,
        w - 104,
        71,
        { size: 18 },
      );
      if (tool.control) {
        if (tool.control.selected)
          this.box(
            parent,
            x + 13,
            top + 3,
            w - 26,
            136,
            0xd9b471,
            0.12,
            3,
            0xcda55c,
          );
        this.zone(
          parent,
          { x: x + 12, y: top + 4, w: w - 24, h: 134 },
          tool.control,
        );
      }
    }
  }

  private targets(parent: Layer, view: GameView) {
    if (!view.targets.length) return;
    this.focusables = [];
    const width = Math.min(800, view.targets.length * 230 + 52),
      x = (TABLE_WIDTH - width) / 2,
      y = 383;
    this.box(parent, 0, 78, TABLE_WIDTH, TABLE_HEIGHT - 78, 0x030c08, 0.58, 0);
    parent.add(
      this.add
        .zone(0, 78, TABLE_WIDTH, TABLE_HEIGHT - 78)
        .setOrigin(0)
        .setInteractive(),
    );
    // A prompt is a physical sheet laid over the table, never a row of web controls.
    this.paper(parent, x, y, width, 295);
    this.text(parent, view.targetPrompt, x + width / 2, y + 21, width - 30, {
      center: true,
      color: ink,
      bold: true,
      size: 29,
    });
    const cw = (width - 48) / view.targets.length;
    for (const [i, control] of view.targets.entries()) {
      const left = x + 24 + i * cw;
      if (!control.art) {
        this.clasp(parent, control, left, y + 92, cw - 12, 95, true);
        continue;
      }
      const center = left + (cw - 12) / 2;
      this.line(parent, left + 9, y + 76, cw - 30, 0x715835);
      this.badge(parent, control.art, center - 44, y + 90, 88);
      const name = this.fittingText(
        parent,
        control.label,
        center,
        y + 184,
        cw - 22,
        35,
        { center: true, bold: true, color: ink, size: 25 },
      );
      this.zone(
        parent,
        { x: left, y: y + 78, w: cw - 12, h: 140 },
        control,
        (on) => name.setColor(on ? "#995731" : ink),
      );
    }
    const close: Choice = {
      key: "cancel-target",
      label: "Cancel",
      disabled: false,
      selected: false,
      art: "",
    };
    this.commands.set(close.key, () => {
      const selected = view.toolsOfCrew.find(
        (t) => t.control?.selected,
      )?.control;
      if (selected) this.activate(selected);
      else window.dispatchEvent(new Event("clear-card-selection"));
      this.dirty = true;
    });
    this.clasp(parent, close, x + width / 2 - 85, y + 229, 170, 46, true);
  }

  private assist(parent: Layer, view: GameView) {
    if (!view.assist.length) return;
    if (view.assistDeferred) {
      // An explicit decision to wait leaves the table playable. The helm or
      // cover prompt can be reopened beside the log in every tide phase.
      view.assist.forEach((control, i) =>
        this.clasp(parent, control, 38, 930 + i * 44, 305, 42),
      );
      return;
    }
    this.focusables = [];
    this.box(parent, 0, 78, TABLE_WIDTH, TABLE_HEIGHT - 78, 0x030c08, 0.68, 0);
    parent.add(
      this.add
        .zone(0, 78, TABLE_WIDTH, TABLE_HEIGHT - 78)
        .setOrigin(0)
        .setInteractive(),
    );
    const {
      sheet: { x, y, w, h },
      controls,
    } = assistLayout(view.assist.length);
    this.paper(parent, x, y, w, h);
    this.art(parent, "mast-pennant.webp", x + 24, y + 23, 67, 67);
    this.fittingText(
      parent,
      view.assistMessage,
      x + w / 2 + 22,
      y + 29,
      w - 165,
      75,
      { center: true, bold: true, color: ink, size: 30 },
    );
    this.line(parent, x + 30, y + 110, w - 60, 0x80683e);
    controls.forEach((box, i) => {
      const choice = view.assist[i];
      if (choice) this.clasp(parent, choice, box.x, box.y, box.w, box.h, true);
    });
  }

  private hand(parent: Layer, view: GameView, prior?: GameView) {
    if (view.tray && view.messages.length)
      this.centerNote(parent, view.messages.join(" "), 960, 275, 850, 18);
    const trayY = 306;
    if (view.tray) {
      const x = 608,
        y = trayY,
        w = 600,
        h = 115;
      this.art(parent, "wet-tray.webp", x, y, w, h);
      this.box(parent, x + 24, y + 20, 64, h - 40, 0x07120d, 0.4, 4, 0xac9465);
      this.text(parent, "Make your play", x + 112, y + 17, w - 135, {
        color: gold,
        size: 30,
        bold: true,
      });
      this.fittingText(parent, view.trayNote, x + 114, y + 55, w - 134, 57, {
        color: ivory,
        size: 22,
      });
      this.trayBox = { x, y, w, h };
      this.trayOutline = this.box(
        parent,
        x + 5,
        y + 5,
        w - 10,
        h - 10,
        0xdeb478,
        0.1,
        8,
        0xffda88,
      ).setVisible(!view.tray.disabled);
      this.zone(parent, this.trayBox, view.tray);
    } else this.centerNote(parent, view.messages.join(" "), 965, 324, 880);
    for (const [i, box] of handLayout(view.faces.length).entries()) {
      const face = view.faces[i];
      if (face)
        this.card(parent, face, box.x, box.y, box.w, box.h, {
          angle:
            view.faces.length > 1 ? (i - (view.faces.length - 1) / 2) * 5 : 0,
          drag: Boolean(view.tray),
          animate: prior?.mode !== "cards",
          delay: i * 70,
        });
    }
    this.actionRail(parent, view);
    if (view.played.length) {
      if (view.faces.length) this.playedColumn(parent, view);
      else this.played(parent, view, 380, 420, 850, 440);
    }
  }

  private event(parent: Layer, view: GameView, prior?: GameView) {
    this.centerNote(parent, view.messages.join(" "), 970, 292, 1150, 21);
    const locker = view.faces[0];
    const boxes = routeLayout(view.routes.length, Boolean(locker));
    if (locker && view.routes.length <= 2) {
      this.text(parent, "In the locker", 508, 335, 245, {
        center: true,
        italic: true,
        color: gold,
        size: 20,
      });
      this.card(parent, locker, 393, 366, 230, 340, { compact: true });
    }
    const first = boxes[0],
      last = boxes.at(-1);
    if (first && last)
      this.art(
        parent,
        "mast-rope.webp",
        first.x,
        401,
        last.x + last.w - first.x,
        53,
      );
    for (const [i, route] of view.routes.entries()) {
      const box = boxes[i];
      if (!box) continue;
      const { x, y, w } = box;
      if (route.art) {
        this.badge(parent, route.art, x + w / 2 - 56, y - 3, 112);
      }
      const title = this.fittingText(
        parent,
        route.name,
        x + w / 2,
        y + 121,
        w - 12,
        60,
        { center: true, bold: true, color: gold, size: 29 },
      );
      const forecastTop = y + title.height + 137;
      const forecastBottom = y + (route.supporters.length ? 290 : 315);
      this.box(
        parent,
        x + 5,
        forecastTop - 7,
        w - 10,
        forecastBottom - forecastTop + 10,
        0x081711,
        0.66,
        2,
      );
      const warningH = route.warnings.length ? 42 : 0;
      this.fittingText(
        parent,
        route.lines.join("\n"),
        x + w / 2,
        forecastTop,
        w - 24,
        Math.max(26, forecastBottom - forecastTop - warningH),
        { center: true, size: 21 },
      );
      if (warningH)
        this.fittingText(
          parent,
          route.warnings.join(" "),
          x + w / 2,
          forecastBottom - warningH,
          w - 24,
          warningH,
          { center: true, color: "#ffd5ae", bold: true, size: 19 },
        );
      if (route.control)
        this.zone(parent, { x, y, w, h: 320 }, route.control, (on) =>
          title.setColor(on ? "#fff2c9" : gold),
        );
      if (route.supporters.length) {
        const label =
          (route.control?.selected ? "Your recommendation · " : "") +
          route.supporters.join(" · ");
        this.art(parent, "mast-pennant.webp", x + w / 2 - 100, y + 293, 37, 37);
        this.fittingText(parent, label, x + w / 2 + 13, y + 300, w - 88, 31, {
          center: true,
          color: gold,
          bold: true,
          size: 19,
        });
      }
    }
    this.played(parent, view, 440, 680, 1090, 290);
    if (prior?.mode !== "event" && motion()) {
      parent.setAlpha(0.5);
      this.tweens.add({
        targets: parent,
        alpha: 1,
        duration: 230,
        ease: "Sine.easeOut",
      });
    }
  }

  private recovery(parent: Layer, view: GameView, prior?: GameView) {
    this.centerNote(parent, view.messages.join(" "), 965, 291, 1100);
    const count = view.faces.length,
      w = Math.min(310, 1120 / Math.max(1, count) - 28),
      gap = 25,
      total = count * w + (count - 1) * gap;
    for (const [i, face] of view.faces.entries()) {
      const x = 965 - total / 2 + i * (w + gap),
        y = 350;
      if (!face.control)
        this.text(parent, "In the locker", x + w / 2, y - 26, w, {
          center: true,
          italic: true,
          color: gold,
          size: 19,
        });
      this.card(parent, face, x, y, w, 500, {
        animate: prior?.mode !== "recover",
        delay: i * 80,
      });
    }
    for (const [i, c] of view.misc.entries())
      this.clasp(parent, c, 805, 885 + i * 48, 320, 54);
  }

  private ending(parent: Layer, view: GameView) {
    const x = 470,
      y = 305,
      w = 1050,
      h = 610;
    this.paper(parent, x, y, w, h);
    this.art(parent, "mast-entries.webp", x + 30, y + 30, 90, 90);
    this.text(parent, "Final voyage entry", x + 151, y + 39, w - 185, {
      size: 50,
      color: ink,
      bold: true,
    });
    this.line(parent, x + 65, y + 135, w - 130, 0x675237);
    const outcome = this.fittingText(
      parent,
      view.messages.join(" "),
      x + 65,
      y + 153,
      w - 130,
      61,
      { color: ink, size: 31, bold: true },
    );
    const detailTop = y + 165 + (view.messages.length ? outcome.height : 0);
    this.fittingText(
      parent,
      view.ending.join("\n"),
      x + 65,
      detailTop,
      w - 130,
      y + h - 111 - detailTop,
      { color: ink, size: 25 },
    );
    const count = view.misc.length,
      cw = Math.min(300, (w - 80) / Math.max(count, 1) - 12),
      left = x + w / 2 - (count * (cw + 12)) / 2;
    view.misc.forEach((c, i) =>
      this.clasp(parent, c, left + i * (cw + 12), y + h - 93, cw, 65, true),
    );
  }

  private signals(parent: Layer, view: GameView) {
    const w = 355,
      x = TABLE_WIDTH - w - 24,
      y = 86;
    this.paper(parent, x, y, w, 245);
    this.text(parent, "Signal your crew", x + 18, y + 20, w - 36, {
      color: ink,
      bold: true,
      size: 25,
    });
    view.signalChoices.forEach((c, i) =>
      this.clasp(parent, c, x + 20, y + 65 + i * 55, w - 40, 48, true),
    );
  }

  private inviteSheet(parent: Layer, modal: Modal) {
    const copies = modal.controls.filter(
      (control) => control.label !== "Close",
    );
    const w = 850,
      h = 270 + copies.length * 78;
    const x = (TABLE_WIDTH - w) / 2,
      y = (TABLE_HEIGHT - h) / 2;
    this.paper(parent, x, y, w, h);
    this.art(parent, "mast-invites.webp", x + 45, y + 24, 78, 78);
    this.text(parent, modal.title, x + 143, y + 39, w - 300, {
      color: ink,
      size: 35,
      bold: true,
    });
    const close = modal.controls.find((control) => control.label === "Close");
    if (close) this.clasp(parent, close, x + w - 152, y + 31, 110, 50, true);
    this.line(parent, x + 45, y + 105, w - 90, 0x77613e);
    this.fittingText(
      parent,
      modal.notes[0] ?? "Send a private link to each friend.",
      x + 45,
      y + 120,
      w - 90,
      59,
      { size: 23, color: ink },
    );
    copies.forEach((control, i) =>
      this.clasp(
        parent,
        { ...control, art: "mast-invites.webp" },
        x + 65,
        y + 183 + 78 * i,
        w - 130,
        58,
        true,
      ),
    );
    const manualCopy: Choice = {
      key: "manual-copy",
      label: "Copy manually in Ledger view",
      disabled: false,
      selected: false,
      art: "",
    };
    this.commands.set(manualCopy.key, () =>
      window.dispatchEvent(new Event("ledger-view")),
    );
    this.clasp(parent, manualCopy, x + w / 2 - 185, y + h - 58, 370, 45, true);
    if (modal.notes.length > 1)
      this.fittingText(
        parent,
        modal.notes.slice(1).join(" "),
        x + w / 2,
        y + h - 96,
        w - 100,
        36,
        { center: true, size: 18, color: "#655031", italic: true },
      );
  }

  private dialog(parent: Layer, view: GameView) {
    const modal = view.modal;
    if (!modal) return;
    this.focusables = [];
    // Canvas input is intercepted beneath the modal. Only its own sprites
    // can be activated until the player closes the book or roster.
    this.box(parent, 0, 0, TABLE_WIDTH, TABLE_HEIGHT, 0x030b09, 0.88, 0);
    const blocker = this.add
      .zone(0, 0, TABLE_WIDTH, TABLE_HEIGHT)
      .setOrigin(0)
      .setInteractive();
    parent.add(blocker);
    if (modal.id === "crew-invites") {
      this.inviteSheet(parent, modal);
      return;
    }
    const x = 135,
      y = 83,
      w = 1330,
      h = 850;
    this.paper(parent, x, y, w, h);
    this.text(parent, modal.title, x + 61, y + 31, w - 220, {
      color: ink,
      size: 39,
      bold: true,
    });
    this.line(parent, x + 35, y + 98, w - 70, 0x77613e);
    const close = modal.controls.find((c) => c.label === "Close");
    if (close) this.clasp(parent, close, x + w - 150, y + 24, 115, 50, true);
    if (modal.id === "crew-roster") {
      const tabs = modal.controls.filter((c) => c.label !== "Close");
      tabs.forEach((c, i) =>
        this.clasp(parent, c, x + 35 + i * 246, y + 118, 230, 48, true),
      );
      this.text(parent, modal.notes.join(" "), x + 540, y + 130, w - 570, {
        color: ink,
        italic: true,
        size: 19,
      });
      const page = modalRows(modal.crew.length, this.modalPage);
      this.modalPage = page.current;
      const visible = modal.crew.slice(page.start, page.end);
      const columns = Math.min(3, visible.length),
        cw = 385,
        ch = 284;
      visible.forEach((s, i) =>
        this.sailor(
          parent,
          s,
          x + 59 + (i % columns) * 407,
          y + 192 + Math.floor(i / columns) * 300,
          cw,
          ch,
          true,
        ),
      );
      if (modal.crew.length > 6)
        this.pager(parent, x + w / 2, y + h - 53, page.pages);
      return;
    }
    // Render each paragraph at one consistent reading size, with measured
    // line wraps and explicit paragraph spacing. A long log gains pages.
    const textWidth = w - 150;
    const pageHeight = 595;
    const margin = 12;
    const notes = modal.notes.map((note) => {
      const value = modal.id === "voyage-entries" ? "•  " + note : note;
      const measure = this.add
        .text(0, 0, value, {
          fontFamily: serif,
          fontSize: "25px",
          wordWrap: { width: textWidth, useAdvancedWrap: true },
          lineSpacing: 3,
        })
        .setVisible(false);
      const height = Math.min(measure.height, pageHeight - margin);
      measure.destroy();
      return { value, height };
    });
    const pages = bookPages(notes, (note) => note.height + margin, pageHeight);
    const page = Math.min(this.modalPage, pages.length - 1);
    this.modalPage = page;
    let top = y + 130;
    for (const note of pages[page] ?? []) {
      const label = this.fittingText(
        parent,
        note.value,
        x + 75,
        top,
        textWidth,
        note.height,
        { color: ink, size: 25 },
      );
      top += label.height + margin;
    }
    const controls = modal.controls.filter(
      (c) => c.label !== "Close" && !c.key.includes("Tide "),
    );
    controls.forEach((c, i) =>
      this.clasp(parent, c, x + 50 + i * 310, y + h - 105, 290, 55, true),
    );
    if (pages.length > 1)
      this.pager(parent, x + w / 2, y + h - 53, pages.length);
  }

  private pager(parent: Layer, x: number, y: number, count: number) {
    this.text(parent, `Page ${this.modalPage + 1} / ${count}`, x, y + 5, 230, {
      center: true,
      color: ink,
      size: 20,
      bold: true,
    });
    for (const [label, direction, dx] of [
      ["‹ Previous", -1, -308],
      ["Next ›", 1, 150],
    ] as const) {
      const c: Choice = {
        key: "page:" + direction,
        label,
        disabled:
          this.modalPage + direction < 0 || this.modalPage + direction >= count,
        selected: false,
        art: "",
      };
      this.commands.set(c.key, () => {
        this.modalPage += direction;
        this.refresh(true);
      });
      this.clasp(parent, c, x + dx, y - 5, 158, 40, true);
    }
  }
}
