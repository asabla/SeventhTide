import { Scene, GameObjects } from "phaser";
import { playCue, type Cue } from "../sound.ts";
import { assets } from "./art.ts";
import type { Card } from "./model.ts";
import { BOARD_CENTER, type Place } from "./layout.ts";
export type Layer = GameObjects.Container;
export const ivory = "#f4e5c5";
export const bronze = "#e5bb78";
export const muted = "#9aaea8";
export const red = "#ff9b80";
export const teal = "#91d0b8";
export const ink = "#242c28";
const serif = "Alegreya, Georgia, serif";
const sans = "Barlow Condensed, Arial, sans-serif";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const motionKey = "seventh-tide-motion";
let quietMotion = false;
try {
  quietMotion = localStorage.getItem(motionKey) === "reduced";
} catch {
  /* Storage is optional. */
}
export const motion = () => !reduced.matches && !quietMotion;
export const motionPreference = () => quietMotion;
export function setReducedMotion(value: boolean) {
  quietMotion = value;
  try {
    localStorage.setItem(motionKey, value ? "reduced" : "system");
  } catch {
    /* Storage is optional. */
  }
}

interface TextOptions {
  size?: number;
  color?: string;
  center?: boolean;
  bold?: boolean;
  italic?: boolean;
  sans?: boolean;
  maxHeight?: number;
}
export class VoyageSurface extends Scene {
  protected controls: {
    name: string;
    activate: () => void;
    outline: GameObjects.Graphics;
    enabled: () => boolean;
    highlight: (on: boolean) => void;
  }[] = [];
  protected focus = -1;
  protected locked = false;
  protected inputEpoch = 0;
  protected loadArt() {
    for (const { name, url } of assets) this.load.image(name, url);
  }
  protected rect(
    p: Layer,
    x: number,
    y: number,
    w: number,
    h: number,
    fill = 0x0c292d,
    alpha = 1,
    radius = 8,
    stroke?: number,
  ) {
    const g = this.add
      .graphics()
      .fillStyle(fill, alpha)
      .fillRoundedRect(x, y, w, h, radius);
    if (stroke !== undefined)
      g.lineStyle(2, stroke, 0.88).strokeRoundedRect(x, y, w, h, radius);
    p.add(g);
    return g;
  }
  protected rule(
    p: Layer,
    x: number,
    y: number,
    w: number,
    color = 0x8e8261,
    alpha = 0.55,
  ) {
    const g = this.add
      .graphics()
      .lineStyle(1.3, color, alpha)
      .lineBetween(x, y, x + w, y);
    p.add(g);
    return g;
  }
  protected label(
    p: Layer,
    value: string,
    x: number,
    y: number,
    w: number,
    opt: TextOptions = {},
  ) {
    const t = this.add.text(x, y, value, {
      fontFamily: opt.sans ? sans : serif,
      fontSize: `${opt.size ?? 22}px`,
      fontStyle:
        [opt.bold ? "bold" : "", opt.italic ? "italic" : ""]
          .filter(Boolean)
          .join(" ") || "normal",
      color: opt.color ?? ivory,
      align: opt.center ? "center" : "left",
      wordWrap: { width: w, useAdvancedWrap: true },
      lineSpacing: 3,
    });
    if (opt.center) t.setOrigin(0.5, 0);
    if (opt.maxHeight) {
      let size = opt.size ?? 22;
      while (t.height > opt.maxHeight && size > 15) t.setFontSize(--size);
    }
    p.add(t);
    return t;
  }
  protected tag(
    p: Layer,
    value: string,
    x: number,
    y: number,
    w: number,
    color = bronze,
    center = false,
  ) {
    return this.label(p, value.toUpperCase(), x, y, w, {
      color,
      size: 18,
      bold: true,
      sans: true,
      center,
    });
  }
  protected image(
    p: Layer,
    art: string,
    x: number,
    y: number,
    w: number,
    h: number,
    crop = true,
  ) {
    const salvage = art.startsWith("salvage:");
    const key = salvage
      ? "salvage.jpg"
      : this.textures.exists(art)
        ? art
        : "abyss-back.webp";
    const texture = this.textures.get(key);
    let frame: string | undefined;
    if (crop || salvage) {
      const src = texture.getSourceImage();
      const sw = src.width,
        sh = src.height;
      const bw = salvage ? Math.floor(sw / 3) : sw;
      const off = salvage
        ? (art.endsWith("canvas") ? 1 : art.endsWith("spar") ? 2 : 0) * bw
        : 0;
      const ratio = w / h,
        cw = Math.floor(Math.min(bw, sh * ratio)),
        ch = Math.floor(Math.min(sh, bw / ratio));
      const cx = Math.floor(off + (bw - cw) / 2),
        cy = Math.floor((sh - ch) / 2);
      frame = `${cx}:${cy}:${cw}:${ch}`;
      if (!texture.has(frame)) texture.add(frame, 0, cx, cy, cw, ch);
    }
    const img = this.add
      .image(x, y, key, frame)
      .setOrigin(0)
      .setDisplaySize(w, h);
    p.add(img);
    return img;
  }
  protected fadedArt(
    p: Layer,
    art: string,
    x: number,
    y: number,
    w: number,
    h: number,
    both = false,
  ) {
    const key = `fade:${art}:${w}:${h}:${both}`;
    if (!this.textures.exists(key)) {
      const source = this.textures.get(art).getSourceImage();
      const tex = this.textures.createCanvas(key, w, h);
      if (
        tex &&
        (source instanceof HTMLImageElement ||
          source instanceof HTMLCanvasElement)
      ) {
        const ctx = tex.getContext(),
          ratio = w / h;
        const cw = Math.min(source.width, source.height * ratio),
          ch = Math.min(source.height, source.width / ratio);
        ctx.drawImage(
          source,
          (source.width - cw) / 2,
          (source.height - ch) * 0.5,
          cw,
          ch,
          0,
          0,
          w,
          h,
        );
        ctx.globalCompositeOperation = "destination-in";
        const fade = ctx.createLinearGradient(0, 0, w, 0);
        fade.addColorStop(0, "transparent");
        fade.addColorStop(0.33, "white");
        fade.addColorStop(0.84, "white");
        fade.addColorStop(1, both ? "transparent" : "white");
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, w, h);
        const vertical = ctx.createLinearGradient(0, 0, 0, h);
        vertical.addColorStop(0, "transparent");
        vertical.addColorStop(0.16, "white");
        vertical.addColorStop(0.76, "white");
        vertical.addColorStop(1, "transparent");
        ctx.fillStyle = vertical;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
        tex.refresh();
      }
    }
    return this.image(p, key, x, y, w, h, false);
  }
  protected metal(p: Layer, x: number, y: number, w: number, h: number) {
    this.rect(p, x + 4, y + 5, w, h, 0x02090a, 0.85, 10);
    this.rect(p, x, y, w, h, 0x74654a, 1, 9, 0xb19a66);
    this.image(p, "abyss-verdigris.webp", x + 4, y + 4, w - 8, h - 8, false);
    this.rect(p, x + 8, y + 8, w - 16, h - 16, 0x06191b, 0.42, 5, 0x4d655c);
    const g = this.add.graphics();
    for (const rx of [x + 10, x + w - 10])
      for (const ry of [y + 10, y + h - 10])
        g.fillStyle(0x32291c, 0.9)
          .fillCircle(rx, ry, 4)
          .fillStyle(0xb18e58, 1)
          .fillCircle(rx - 1, ry - 1, 2.5);
    p.add(g);
  }
  protected portrait(
    p: Layer,
    art: string,
    x: number,
    y: number,
    size: number,
  ) {
    // The crop is baked into a circular texture, so particles and masks are
    // independent of the frame and both Canvas and WebGL can render it.
    const key = "round:" + art;
    if (!this.textures.exists(key)) {
      const source = this.textures
        .get(this.textures.exists(art) ? art : "abyss-back.webp")
        .getSourceImage();
      const tex = this.textures.createCanvas(key, 192, 192);
      if (
        tex &&
        (source instanceof HTMLImageElement ||
          source instanceof HTMLCanvasElement)
      ) {
        const ctx = tex.getContext(),
          s = Math.min(source.width, source.height);
        ctx.beginPath();
        ctx.arc(96, 96, 91, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(
          source,
          (source.width - s) / 2,
          (source.height - s) / 2,
          s,
          s,
          0,
          0,
          192,
          192,
        );
        ctx.strokeStyle = "#c49f6c";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(96, 96, 89, 0, Math.PI * 2);
        ctx.stroke();
        tex.refresh();
      }
    }
    return this.image(p, key, x, y, size, size, false);
  }
  protected zone(
    p: Layer,
    x: number,
    y: number,
    w: number,
    h: number,
    name: string,
    fn: () => void,
    over?: (on: boolean) => void,
    cue: Cue | null = "click",
  ) {
    const z = this.add
      .zone(x, y, w, h)
      .setOrigin(0)
      .setInteractive({ useHandCursor: true });
    p.add(z);
    const outline = this.rect(
      p,
      x + 2,
      y + 2,
      w - 4,
      h - 4,
      0,
      0,
      6,
      0xffdc91,
    ).setVisible(false);
    const enabled = () => Boolean(z.active && z.input?.enabled);
    const activate = () => {
      if (!this.locked && enabled()) {
        if (cue) playCue(cue);
        fn();
      }
    };
    const press = this.rect(
      p,
      x + 4,
      y + 4,
      w - 8,
      h - 8,
      0xead3a2,
      0.085,
      5,
      0xb79a60,
    ).setVisible(false);
    this.controls.push({
      name,
      activate,
      outline,
      enabled,
      highlight: (on) => over?.(on),
    });
    let down = -1,
      epoch = -1,
      moved = false;
    z.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.wasTouch || pointer.button === 0) {
        epoch = this.inputEpoch;
        down = pointer.id;
        moved = false;
        if (!this.locked) press.setVisible(true);
      }
    });
    z.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      const clicked =
        down === pointer.id &&
        !moved &&
        epoch === this.inputEpoch &&
        !["touchcancel", "pointercancel"].includes(pointer.event?.type ?? "");
      down = -1;
      press.setVisible(false);
      if (clicked) activate();
    });
    z.on("pointerupoutside", () => {
      down = -1;
      press.setVisible(false);
    });
    z.on("dragstart", () => {
      moved = true;
      press.setVisible(false);
    });
    z.on("pointerover", () => over?.(true));
    z.on("pointerout", () => {
      press.setVisible(false);
      over?.(false);
    });
    return z;
  }
  protected button(
    p: Layer,
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    fn: () => void,
    opts: {
      disabled?: boolean;
      primary?: boolean;
      art?: string;
      small?: boolean;
      controlName?: string;
    } = {},
  ) {
    // Riveted brass-edged game control. Shape and material differ from the
    // equipment cards. No browser buttons are overlaid on the scene.
    const c = this.add.container(x, y);
    p.add(c);
    this.rect(c, 5, 11, w, h, 0x02090a, 0.3, 8);
    this.rect(c, 3, 6, w, h, 0x02090a, 0.83, 6);
    this.rect(
      c,
      0,
      0,
      w,
      h,
      opts.primary ? 0x8f643e : 0x435b52,
      1,
      6,
      opts.primary ? 0xc2a06b : 0x8b7956,
    );
    this.image(
      c,
      opts.primary ? "abyss-copper.webp" : "abyss-verdigris.webp",
      5,
      5,
      w - 10,
      h - 10,
      false,
    );
    this.rect(
      c,
      6,
      6,
      w - 12,
      h - 12,
      0x091414,
      opts.primary ? 0.13 : 0.26,
      4,
      0x746148,
    );
    this.rule(c, 10, 7, w - 20, 0xf4d8a0, 0.32);
    const rivets = this.add.graphics();
    for (const rx of [8, w - 8])
      for (const ry of [8, h - 8]) {
        rivets
          .fillStyle(0x37281b, 0.9)
          .fillCircle(rx, ry, 4)
          .fillStyle(0xc49c62, 0.9)
          .fillCircle(rx - 1, ry - 1, 2.4);
      }
    c.add(rivets);
    if (opts.art) this.image(c, opts.art, 10, (h - 39) / 2, 39, 39, true);
    const left = opts.art ? 55 : 15;
    const text = this.label(
      c,
      name,
      left + (w - left - 10) / 2,
      10,
      w - left - 10,
      {
        size: opts.small ? 19 : 23,
        center: true,
        bold: true,
        color: opts.primary ? "#fff5d8" : bronze,
        maxHeight: h - 13,
      },
    );
    text.setY((h - text.height) / 2);
    if (opts.disabled) {
      c.setAlpha(0.42);
      return c;
    }
    this.zone(c, 0, 0, w, h, opts.controlName ?? name, fn, (on) => {
      this.tweens.killTweensOf(c);
      if (motion())
        this.tweens.add({
          targets: c,
          y: y + (on ? -4 : 0),
          duration: 105,
          ease: "Sine.easeOut",
        });
      c.setAlpha(on ? 1 : 0.94);
    });
    return c;
  }
  protected card(
    p: Layer,
    card: Card,
    place: Place,
    opts: {
      selected?: boolean;
      disabled?: boolean;
      compact?: boolean;
      back?: boolean;
      decision?: boolean;
    } = {},
  ) {
    const { x, y, w, h, angle } = place;
    const c = this.add.container(x, y).setAngle(angle);
    p.add(c);
    const l = -w / 2,
      t = -h / 2,
      inset = Math.max(12, w * 0.065);
    this.rect(c, l + 10, t + 14, w, h, 0x000909, 0.24, 11);
    this.rect(c, l + 6, t + 8, w, h, 0x000909, 0.66, 8);
    this.rect(
      c,
      l - 3,
      t - 3,
      w + 6,
      h + 6,
      opts.selected ? 0xeac875 : 0x29433f,
      1,
      7,
      opts.selected ? 0xffe2a4 : 0x9b835f,
    );
    if (opts.back) this.image(c, "abyss-back.webp", l, t, w, h, false);
    else {
      this.image(c, "abyss-face.webp", l, t, w, h, false);
      if (card.flavor === "Salvage" || card.positions) {
        if (card.flavor === "Salvage")
          this.salvageFace(c, card, w, h, opts.selected);
        else this.roleFace(c, card, w, h);
        if (opts.disabled) c.setAlpha(0.73);
        return c;
      }
      const title = this.label(c, card.name, 0, t + inset, w - 2 * inset, {
        center: true,
        color: ink,
        bold: true,
        size: opts.compact ? 22 : 31,
        maxHeight: opts.compact ? 40 : 53,
      });
      let at = t + inset + title.height + 7;
      if (
        (card.tool || card.moves.some((move) => move.card)) &&
        !opts.compact &&
        !card.restriction
      ) {
        const tool = this.tag(
          c,
          card.refit?.reason
            ? `REFIT · ${card.refit.reason.toUpperCase()}`
            : card.moves.some((move) => move.retain)
              ? "REFIT · SPEND 1 EXTRA RATION"
              : "PLAY · DRAW REPLACEMENT",
          0,
          at - 2,
          w - 2 * inset,
          "#526b55",
          true,
        );
        at += tool.height + 1;
      }
      const width = w - 2 * inset;
      const flavor =
        card.flavor && !opts.decision
          ? this.label(c, card.flavor, l + inset, 0, width, {
              color: "#65503a",
              italic: true,
              size: opts.compact ? 16 : 20,
            })
          : undefined;
      const effect = this.label(c, card.effect, l + inset, 0, width, {
        color: ink,
        bold: true,
        sans: true,
        size: opts.decision ? 28 : opts.compact ? 19 : 24,
      });
      const link =
        card.pairHint && !opts.compact
          ? this.label(c, card.pairHint, l + inset, 0, width, {
              color: "#48614b",
              size: 16,
              sans: true,
              bold: true,
              maxHeight: 25,
            })
          : undefined;
      const costMarker =
        card.cost === "Card only"
          ? "card"
          : /ration/i.test(card.cost)
            ? "ration"
            : /cold/i.test(card.cost)
              ? "cold"
              : /hull/i.test(card.cost)
                ? "hull"
                : "warning";
      const costInset = opts.compact ? 20 : 28;
      const cost = card.cost
        ? this.label(
            c,
            card.cost,
            l + inset + costInset,
            0,
            width - costInset,
            {
              size: opts.decision ? 21 : opts.compact ? 15 : 18,
              color: "#76442e",
              bold: true,
              sans: true,
            },
          )
        : undefined;
      const bottom = t + h - inset;
      const room = bottom - at - 12;
      const bodyHeight = () =>
        effect.height +
        (flavor ? flavor.height + 4 : 0) +
        (link ? link.height + 3 : 0) +
        (cost ? cost.height + 11 : 0) +
        9;
      // Keep the illustration and the printed move readable. Long acquired
      // card descriptions claim more paper instead of overlapping the cost.
      let effectSize = opts.decision ? 28 : opts.compact ? 19 : 24,
        flavorSize = opts.compact ? 16 : 20,
        costSize = opts.decision ? 21 : opts.compact ? 15 : 18;
      while (
        bodyHeight() > room - 44 &&
        (effectSize > 14 || flavorSize > 13 || costSize > 13)
      ) {
        if (effectSize > 14) effect.setFontSize(--effectSize);
        if (flavor && flavorSize > 13) flavor.setFontSize(--flavorSize);
        else flavorSize = 13;
        if (cost && costSize > 13) cost.setFontSize(--costSize);
        else costSize = 13;
      }
      const artH = Math.max(
        34,
        Math.min(
          h * (opts.compact ? 0.37 : 0.44),
          w * 0.76,
          room - bodyHeight(),
        ),
      );
      this.rect(c, l + inset - 1, at - 1, width + 2, artH + 2, 0x302d20, 1, 0);
      this.image(c, card.art, l + inset, at, width, artH, true);
      let bodyY = at + artH + 8;
      if (flavor) {
        flavor.setY(bodyY);
        bodyY += flavor.height + 4;
      }
      effect.setY(bodyY);
      if (link) link.setY(bodyY + effect.height + 3);
      if (cost) {
        const costY = bottom - cost.height;
        const free = card.cost === "Card only";
        this.rect(
          c,
          l + inset - 3,
          costY - 5,
          width + 6,
          cost.height + 10,
          free ? 0x49644a : 0x75432f,
          0.1,
          2,
        );
        this.rule(c, l + inset, costY - 5, width, 0x736248, 0.85);
        const markSize = opts.compact ? 16 : 23;
        this.image(
          c,
          `marker-ink-${costMarker}.webp`,
          l + inset,
          costY + (cost.height - markSize) / 2,
          markSize,
          markSize,
          false,
        );
        cost.setY(costY).setColor(free ? "#34564a" : "#76442e");
        c.bringToTop(cost);
      }
    }
    if (opts.disabled) c.setAlpha(0.73);
    return c;
  }
  private roleFace(c: Layer, card: Card, w: number, h: number) {
    const scale = Math.min(1, h / 435);
    const left = -w / 2 + 20 * scale,
      top = -h / 2 + 16 * scale,
      width = w - 40 * scale;
    this.label(c, card.name, 0, top, width, {
      center: true,
      size: Math.round(31 * scale),
      color: ink,
      bold: true,
      maxHeight: 55 * scale,
    });
    this.image(c, card.art, left, top + 54 * scale, width, 110 * scale, true);
    const grant = card.positions;
    if (!grant) return;
    const rows = [
      ["ON THE RAFT", grant.raft],
      ["IN THE WATER", grant.water],
    ] as const;
    rows.forEach(([heading, detail], i) => {
      const y = top + (175 + i * 106) * scale;
      this.label(c, heading, left, y, width, {
        size: Math.round(16 * scale),
        sans: true,
        bold: true,
        color: i ? "#34584c" : "#795033",
      });
      this.label(c, detail, left, y + 25 * scale, width, {
        size: Math.round(20 * scale),
        color: ink,
        maxHeight: 73 * scale,
      });
      this.rule(c, left, y + 99 * scale, width, 0x967c55, 0.55);
    });
  }
  private salvageFace(
    c: Layer,
    card: Card,
    w: number,
    h: number,
    selected = false,
  ) {
    const left = -w / 2 + 24,
      top = -h / 2 + 18,
      width = w - 48;
    this.label(c, card.name, 0, top, width, {
      center: true,
      size: 36,
      bold: true,
      color: ink,
      maxHeight: 44,
    });
    const artTop = top + 53;
    this.image(c, card.art, left, artTop, width, 134, true);
    this.rect(c, left, artTop, width, 134, 0, 0, 0, 0x625037);
    const readingTop = artTop + 142;
    if (card.salvageReadings) {
      this.tag(c, "NOW · RAFT & CREW", 0, readingTop, width, "#795033", true);
      const cell = width / 3;
      card.salvageReadings.forEach((r, i) => {
        const x = left + i * cell;
        const good =
          r.resource === "cold" ? r.after < r.before : r.after > r.before;
        const color = r.after === r.before ? ink : good ? "#34584c" : "#87402c";
        if (i) this.rect(c, x, readingTop + 29, 1, 57, 0x92734b, 0.55, 0);
        this.image(
          c,
          `marker-ink-${r.resource}.webp`,
          x + cell / 2 - 9,
          readingTop + 26,
          18,
          18,
          false,
        );
        this.tag(
          c,
          r.label,
          x + cell / 2,
          readingTop + 43,
          cell - 6,
          "#795033",
          true,
        );
        this.label(
          c,
          `${r.before} → ${r.after}`,
          x + cell / 2,
          readingTop + 64,
          cell - 10,
          { center: true, size: 30, bold: true, color },
        );
      });
    } else {
      this.label(c, card.effect, left, readingTop, width, {
        size: 23,
        bold: true,
        color: ink,
        maxHeight: 99,
      });
    }
    const grant = card.positions;
    const grantTop = readingTop + 106;
    this.rule(c, left, grantTop - 5, width, 0x745c3e, 0.9);
    if (grant) {
      this.tag(
        c,
        "FUTURE PLAYS · 2 COPIES IN THE SHARED DECK",
        0,
        grantTop,
        width,
        "#795033",
        true,
      );
      this.label(c, grant.name, 0, grantTop + 21, width, {
        center: true,
        size: 28,
        bold: true,
        color: "#37584f",
        maxHeight: 35,
      });
      const roles = [
        {
          heading: "ON RAFT",
          description: grant.raft,
          marker: "marker-anchor.webp",
        },
        {
          heading: "IN WATER",
          description: grant.water,
          marker: "marker-water.webp",
        },
      ];
      roles.forEach((role, i) => {
        const y = grantTop + 57 + i * 57;
        this.image(c, role.marker, left + 2, y + 2, 22, 22, false);
        this.tag(c, role.heading, left + 30, y + 3, 91, "#795033");
        this.label(c, role.description, left + 126, y, width - 126, {
          size: 20,
          color: ink,
          maxHeight: 51,
        });
        if (!i) this.rule(c, left, y + 54, width, 0x967c55, 0.55);
      });
    } else
      this.label(
        c,
        "The choice affects the raft and all three sailors.",
        0,
        grantTop + 28,
        width,
        { size: 24, color: ink, center: true, italic: true },
      );
    // The lower engraving is part of the card, not a separate web button.
    const footer = h / 2 - 51;
    this.rule(c, left, footer, width, 0x967c55, 0.6);
    this.label(
      c,
      selected ? "SELECTED · CONFIRM BELOW" : "Select this supply  ›",
      0,
      footer + 4,
      width,
      {
        center: true,
        size: 23,
        bold: true,
        color: "#69462c",
      },
    );
  }
  protected deal(c: Layer, w: number, h: number, delay = 0) {
    if (!motion()) {
      playCue("deal");
      return;
    }
    const destX = c.x,
      destY = c.y,
      angle = c.angle;
    const back = this.image(c, "abyss-back.webp", -w / 2, -h / 2, w, h, false);
    c.setPosition(385, 860).setAngle(-12).setAlpha(0).setScale(0.65);
    // Lift off the deck, then settle and turn the card on its long edge.
    this.tweens.add({
      targets: c,
      x: (385 + destX) / 2,
      y: Math.min(860, destY) - 78,
      angle: angle - 9,
      alpha: 1,
      scale: 1.04,
      duration: 160,
      delay,
      ease: "Sine.easeOut",
      onStart: () => playCue("lift", 0, -0.58),
      onComplete: () => {
        if (!c.active) return;
        this.tweens.add({
          targets: c,
          x: destX,
          y: destY,
          angle,
          scale: 1,
          duration: 140,
          ease: "Sine.easeIn",
          onComplete: () => {
            if (!c.active) return;
            playCue("deal");
            this.tweens.add({
              targets: c,
              scaleX: 0.03,
              duration: 95,
              ease: "Sine.easeIn",
              onComplete: () => {
                if (!c.active) return;
                back.destroy();
                playCue(
                  "flip",
                  0,
                  Math.max(-0.65, Math.min(0.65, (destX - BOARD_CENTER) / 630)),
                );
                this.tweens.add({
                  targets: c,
                  scaleX: 1,
                  duration: 140,
                  ease: "Back.easeOut",
                });
              },
            });
          },
        });
      },
    });
  }

  protected stopTweens(layer: Layer) {
    this.tweens.killTweensOf(layer);
    for (const item of layer.list) {
      if (item instanceof GameObjects.Container) this.stopTweens(item);
      else this.tweens.killTweensOf(item);
    }
  }
  protected drawFocus() {
    this.controls.forEach(({ outline }, i) =>
      outline.setVisible(i === this.focus),
    );
  }
}
