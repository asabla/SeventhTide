import { coldLimit, start, play, type Voyage } from "@seventh-tide/rules";
import { projectGame, type GameView } from "../model.ts";
const history =
  "spar course-wreck swim-0 lantern-0 bell-1 mitts-2 hull swim-2 feed-0-0 hook-1 patch-2 keep-gear swim-0 line-0 wrap-1-0 lull-2 chain swim-1 cask-0 belt-1 craftnell-2 haul-locker rig-screen swim-0 anchor-0 feed-1-2 lash-2 dive swim-1";

export function watch() {
  return history.split(" ").reduce(play, start(43, 34));
}
export function read(state: Voyage) {
  return projectGame({
    state,
    setup: false,
    online: false,
    resume: false,
    busy: false,
    error: "",
    notice: "",
  });
}

export function losses(v: GameView, cold: readonly number[]) {
  return cold
    .flatMap((n, i) => (n >= coldLimit ? [v.crew[i]?.name] : []))
    .join(" and ");
}

export function forecast(v: GameView, id: string) {
  const changes = v.actionPreviews[id] ?? [];
  const cold = v.crew.map(
    (p) =>
      p.cold +
      (changes.find((d) => d.resource === "cold" && d.sailor === p.seat)
        ?.amount ?? 0),
  );
  const hull =
    v.hull + (changes.find((d) => d.resource === "hull")?.amount ?? 0);
  const food =
    (v.crew[0]?.ration ?? 0) +
    (changes.find((d) => d.resource === "ration")?.amount ?? 0);
  return { cold, hull, food };
}
