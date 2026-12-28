import { approachWeather, weatherProfile } from "../weather-plan.ts";
import type { GameView } from "../model.ts";

// Both cameras see the same timber lip. Extend the boards into the safe
// margins on wide phones and below the hand on taller desktop windows.
export function deckPose() {
  let width = 1476,
    height = 514,
    time = 0,
    weather = weatherProfile(undefined),
    target = weather;
  return {
    resize(w: number, h: number) {
      width = w + 36;
      height = h / 2 + 109;
    },
    sync(v: GameView) {
      target = weatherProfile(v);
    },
    tick(dt: number, reduced: boolean) {
      if (!reduced) time += dt;
      weather = approachWeather(weather, target, reduced ? 10 : dt);
      const motion = reduced ? 0 : weather.surge;
      return {
        width,
        height,
        time,
        weather,
        y: height / 2 - 85 + motion * Math.sin(time * 1.35) * 3,
        roll: motion * Math.sin(time * 1.1) * 0.003,
        light:
          weather.lantern *
          (1 +
            motion * (Math.sin(time * 7) * 0.09 + Math.cos(time * 13) * 0.045)),
      };
    },
  };
}
