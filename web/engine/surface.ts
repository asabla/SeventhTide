import { GameObjects, Scene } from "phaser";
import { textureKey } from "./assets.ts";

export const ink = "#29271e";
export const ivory = "#f3e6c6";
export const gold = "#d8b77e";
export const muted = "#b7b2a0";
export const serif = "Georgia, Times New Roman, serif";
export const sans = "Arial, sans-serif";
export type Layer = GameObjects.Container;
type TextOptions = {
  color?: string;
  size?: number;
  bold?: boolean;
  italic?: boolean;
  center?: boolean;
  family?: string;
};

// Physical materials, type, and texture crops for every engine scene.
export class TableSurface extends Scene {
  protected box(
    parent: Layer,
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    alpha = 1,
    radius = 4,
    stroke?: number,
  ) {
    const graphics = this.add.graphics();
    graphics.fillStyle(color, alpha).fillRoundedRect(x, y, w, h, radius);
    if (stroke !== undefined)
      graphics
        .lineStyle(1.6, stroke, 0.9)
        .strokeRoundedRect(x, y, w, h, radius);
    parent.add(graphics);
    return graphics;
  }

  protected line(
    parent: Layer,
    x: number,
    y: number,
    w: number,
    color = 0xad9465,
    alpha = 0.65,
  ) {
    const g = this.add
      .graphics()
      .lineStyle(1.25, color, alpha)
      .lineBetween(x, y, x + w, y);
    parent.add(g);
  }

  protected art(
    parent: Layer,
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    crop = false,
  ) {
    const salvage = name.startsWith("salvage:");
    const key = textureKey(salvage ? "salvage.jpg" : name);
    const selected = this.textures.exists(key)
      ? key
      : textureKey("log-paper.webp");
    const texture = this.textures.get(selected);
    const source = texture.getSourceImage();
    const sw = source.width;
    const sh = source.height;
    let frame: string | undefined;
    if (crop || salvage) {
      const bounds = salvage
        ? {
            x:
              (name.endsWith("canvas") ? 1 : name.endsWith("spar") ? 2 : 0) *
              Math.floor(sw / 3),
            w: Math.floor(sw / 3),
          }
        : { x: 0, w: sw };
      const ratio = w / h;
      const cw = Math.max(1, Math.floor(Math.min(bounds.w, sh * ratio)));
      const ch = Math.max(1, Math.floor(Math.min(sh, bounds.w / ratio)));
      const cx = Math.floor(bounds.x + (bounds.w - cw) / 2);
      const cy = Math.floor((sh - ch) / 2);
      frame = [cx, cy, cw, ch].join(":");
      if (!texture.has(frame)) texture.add(frame, 0, cx, cy, cw, ch);
    }
    const sprite = this.add
      .image(x, y, selected, frame)
      .setOrigin(0)
      .setDisplaySize(w, h);
    parent.add(sprite);
    return sprite;
  }

  protected badge(
    parent: Layer,
    name: string,
    x: number,
    y: number,
    size: number,
  ) {
    const original = textureKey(name);
    const key = "badge:" + original;
    if (!this.textures.exists(key)) {
      const source = this.textures
        .get(
          this.textures.exists(original)
            ? original
            : textureKey("card-stock.webp"),
        )
        .getSourceImage();
      const texture = this.textures.createCanvas(key, 256, 256);
      if (
        texture &&
        (source instanceof HTMLImageElement ||
          source instanceof HTMLCanvasElement)
      ) {
        const ctx = texture.getContext();
        const side = Math.min(source.width, source.height);
        ctx.save();
        ctx.beginPath();
        ctx.arc(128, 128, 121, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(
          source,
          (source.width - side) / 2,
          (source.height - side) / 2,
          side,
          side,
          0,
          0,
          256,
          256,
        );
        ctx.restore();
        ctx.strokeStyle = "#c39e5f";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(128, 128, 121, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#5d442b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(128, 128, 115, 0, Math.PI * 2);
        ctx.stroke();
        texture.refresh();
      }
    }
    this.art(parent, key, x, y, size, size);
  }

  protected forecastShade(
    parent: Layer,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    const key = "forecast:shade";
    if (!this.textures.exists(key)) {
      const surface = this.textures.createCanvas(key, 512, 4);
      if (surface) {
        const ctx = surface.getContext();
        const gradient = ctx.createLinearGradient(0, 0, 512, 0);
        gradient.addColorStop(0, "rgba(7,20,17,0.85)");
        gradient.addColorStop(0.58, "rgba(7,20,17,0.65)");
        gradient.addColorStop(1, "rgba(7,20,17,0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 512, 4);
        surface.refresh();
      }
    }
    this.art(parent, key, x, y, w, h);
  }
  protected seaBanner(parent: Layer, name: string, w: number, h: number) {
    const original = textureKey(name);
    const key = "sea-banner:" + original;
    if (!this.textures.exists(key)) {
      const source = this.textures.get(original).getSourceImage();
      const surface = this.textures.createCanvas(key, w, h);
      if (
        surface &&
        (source instanceof HTMLImageElement ||
          source instanceof HTMLCanvasElement)
      ) {
        const ctx = surface.getContext();
        const ratio = w / h,
          cropW = Math.min(source.width, source.height * ratio),
          cropH = Math.min(source.height, source.width / ratio);
        ctx.drawImage(
          source,
          (source.width - cropW) / 2,
          (source.height - cropH) * 0.52,
          cropW,
          cropH,
          0,
          0,
          w,
          h,
        );
        ctx.globalCompositeOperation = "destination-in";
        const alpha = ctx.createLinearGradient(0, 0, 0, h);
        alpha.addColorStop(0, "white");
        alpha.addColorStop(0.68, "white");
        alpha.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = alpha;
        ctx.fillRect(0, 0, w, h);
        ctx.globalCompositeOperation = "source-over";
        surface.refresh();
      }
    }
    return this.art(parent, key, 0, 0, w, h);
  }

  protected text(
    parent: Layer,
    value: string,
    x: number,
    y: number,
    width: number,
    opt: TextOptions = {},
  ) {
    const item = this.add.text(x, y, value, {
      fontFamily: opt.family ?? serif,
      fontSize: (opt.size ?? 22) + "px",
      color: opt.color ?? ivory,
      fontStyle:
        [opt.bold ? "bold" : "", opt.italic ? "italic" : ""]
          .filter(Boolean)
          .join(" ") || "normal",
      align: opt.center ? "center" : "left",
      wordWrap: { width, useAdvancedWrap: true },
      lineSpacing: 3,
    });
    if (opt.center) item.setOrigin(0.5, 0);
    parent.add(item);
    return item;
  }

  protected fittingText(
    parent: Layer,
    value: string,
    x: number,
    y: number,
    w: number,
    h: number,
    opt: TextOptions = {},
  ) {
    const label = this.text(parent, value, x, y, w, opt);
    let size = opt.size ?? 22;
    while (label.height > h && size > 13) label.setFontSize(--size);
    return label;
  }

  protected paper(
    parent: Layer,
    x: number,
    y: number,
    w: number,
    h: number,
    selected = false,
  ) {
    this.box(parent, x + 5, y + 8, w, h, 0x030907, 0.72, 8);
    this.box(
      parent,
      x - 2,
      y - 2,
      w + 4,
      h + 4,
      selected ? 0xe2bd6f : 0x76603d,
      1,
      8,
    );
    this.art(parent, "card-stock.webp", x, y, w, h);
  }

  protected centerNote(
    parent: Layer,
    value: string,
    x: number,
    y: number,
    width: number,
    size = 23,
  ) {
    if (!value) return 0;
    const label = this.text(parent, value, x, y, width - 24, {
      center: true,
      italic: true,
      size,
    });
    const plate = this.box(
      parent,
      x - width / 2,
      y - 8,
      width,
      label.height + 16,
      0x101a17,
      0.86,
      4,
    );
    parent.moveTo(plate, parent.getIndex(label));
    return label.height + 16;
  }
}
