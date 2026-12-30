import { spray } from "../waterline/spray.ts";
import { rescueLine, scenery } from "../deck/scenery.ts";
import { lanternMimic } from "./mimic.ts";
import { ironMaw } from "./maw.ts";
import { picture } from "../deck/ink.ts";
import type { Table } from "../deck/table.ts";
import type { GameView } from "../model.ts";
import type { CreatureReaction } from "../encounter-view.ts";

export function atSea(
  t: Table,
  v: GameView,
  reaction: CreatureReaction | undefined,
  start: number,
  impact: number | undefined,
) {
  scenery(t, v, impact);
  if (rescueLine(v)) return spray(t);
  const sight = v.sighting;
  if (
    sight &&
    sight.id !== "maw" &&
    sight?.id !== "mimic" &&
    sight?.state !== "diverted"
  ) {
    const art = "creature-" + sight.id + ".webp";
    t.add({
      id: "surf",
      x: 720,
      y: 79,
      w: 860,
      h: 275,
      cache: art,
      paint(g) {
        picture(g, art, 0, 0, 860, 275, 0, 0.5, true);
        g.globalCompositeOperation = "destination-in";
        // Scale the mask around its own centre. All four edges must
        // reach zero alpha before the edge of the source painting.
        g.translate(430, 137.5);
        g.scale(3.12, 1);
        const fog = g.createRadialGradient(0, 0, 45, 0, 0, 137);
        fog.addColorStop(0, "white");
        fog.addColorStop(1, "transparent");
        g.fillStyle = fog;
        g.fillRect(-139, -139, 278, 278);
      },
      animate(f, time) {
        const elapsed = time - start;
        const pulse =
          time && reaction && elapsed > reaction.delay
            ? Math.sin(
                Math.PI *
                  Math.min(1, (elapsed - reaction.delay) / reaction.duration),
              )
            : 0;
        f.y +=
          Math.sin(time * 0.0016) * 6 +
          (reaction?.kind === "attack" ? 47 : -29) * pulse;
      },
    });
  }
  lanternMimic(t, sight, reaction, start);
  ironMaw(t, sight, reaction, start);
}
