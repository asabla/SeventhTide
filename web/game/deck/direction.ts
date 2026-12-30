import { atSea, raftTable } from "../raft/sea.ts";
import { newEnding } from "../ending-plan.ts";
import { creatureReaction, type CreatureReaction } from "../encounter-view.ts";
import { publicArrivals, newTideResult } from "../motion-plan.ts";
import type { GameView } from "../model.ts";
import { scenery } from "./scenery.ts";
import type { Table } from "./table.ts";
import { revealPlays, watchResult, type Reveal } from "./feedback.ts";

// All times are offsets from a confirmed revision. No animation can authorize
// a move, hold a room poll or advance the voyage.
export class Director {
  private impact: number | undefined;
  private changedAt = 0;
  private reaction: CreatureReaction | undefined;
  private reveal: Reveal | undefined;
  private settlement: number | undefined;
  endingAt: number | undefined;
  private table: Table;
  constructor(table: Table) {
    this.table = table;
  }
  sync(before: GameView | undefined, v: GameView) {
    const t = this.table;
    if (newEnding(before, v)) this.endingAt = t.clock;
    else if (!before || before.mode !== v.mode) this.endingAt = undefined;
    if (!before || v.hull !== before.hull)
      this.impact = before && v.hull < before.hull ? t.clock : undefined;
    if (!before) {
      this.reaction = undefined;
      this.reveal = undefined;
      this.settlement = undefined;
      return;
    }
    const r = creatureReaction(before, v);
    if (r) {
      this.changedAt = t.clock;
      this.reaction = r;
    }
    if (v.mode !== "board") this.settlement = undefined;
    else if (newTideResult(before, v)) this.settlement = t.clock;
    if (v.mode !== "event") this.reveal = undefined;
    else if (before.mode === "cards") {
      const arrivals = publicArrivals(before, v);
      this.reveal = arrivals.length ? { start: t.clock, arrivals } : undefined;
    }
  }
  world(v: GameView, afloat: boolean) {
    if (afloat)
      return atSea(this.table, v, this.reaction, this.changedAt, this.impact);
    if (v.mode === "chart") return raftTable(this.table, v);
    scenery(this.table, v);
  }
  feedback(v: GameView) {
    if (v.mode === "event" && this.reveal)
      revealPlays(this.table, v, this.reveal);
    if (v.mode === "board" && this.settlement !== undefined)
      watchResult(this.table, v, this.settlement);
  }
}
