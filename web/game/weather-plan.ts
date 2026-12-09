import { endingKind } from "./ending-plan.ts";
import type { SeaState } from "../soundscape.ts";
import type { GameView } from "./model.ts";
import { stormStage, weatherIntensity } from "./survival-view.ts";

/** Public voyage conditions, not the identity of the next encounter. */
export function seaState(view: GameView | undefined): SeaState {
  if (
    !view ||
    ["setup", "lobby", "join", "salvage", "chart"].includes(view.mode)
  )
    return "harbour";
  if (view.mode === "won") return "shore";
  if (view.mode === "lost") return "lost";
  return stormStage(view);
}

export interface WeatherProfile {
  rain: number;
  mist: number;
  surge: number;
  drift: number;
  lantern: number;
  shadow: number;
  dawn: number;
}

const profiles = {
  harbour: {
    rain: 0.05,
    mist: 0.28,
    surge: 0.16,
    drift: 0.4,
    lantern: 0.65,
    shadow: 0.08,
    dawn: 0,
  },
  open: {
    rain: 0.23,
    mist: 0.38,
    surge: 0.35,
    drift: 0.65,
    lantern: 0.52,
    shadow: 0.17,
    dawn: 0,
  },
  storm: {
    rain: 0.72,
    mist: 0.58,
    surge: 0.76,
    drift: 1.15,
    lantern: 0.29,
    shadow: 0.52,
    dawn: 0,
  },
  breakers: {
    rain: 0.86,
    mist: 0.72,
    surge: 0.91,
    drift: 1.35,
    lantern: 0.19,
    shadow: 0.66,
    dawn: 0,
  },
  crossing: {
    rain: 1,
    mist: 0.83,
    surge: 1,
    drift: 1.55,
    lantern: 0.12,
    shadow: 0.78,
    dawn: 0,
  },
  shore: {
    rain: 0,
    mist: 0.19,
    surge: 0.08,
    drift: 0.25,
    lantern: 0.32,
    shadow: 0,
    dawn: 0.8,
  },
  lost: {
    rain: 0.12,
    mist: 0.64,
    surge: 0.12,
    drift: 0.35,
    lantern: 0,
    shadow: 0.95,
    dawn: 0,
  },
} satisfies Record<SeaState, WeatherProfile>;

export function weatherProfile(view: GameView | undefined): WeatherProfile {
  const state = seaState(view);
  const profile = profiles[state];
  if (view && (state === "shore" || state === "lost")) {
    const kind = endingKind(
      state === "shore",
      view.hull,
      view.crew.map((p) => p.cold),
    );
    return kind === "narrow"
      ? { ...profile, dawn: 0.36, mist: 0.3 }
      : kind === "hull"
        ? { ...profile, mist: 0.28, shadow: 0.8 }
        : kind === "combined"
          ? { ...profile, mist: 0.38, shadow: 0.92 }
          : kind === "cold"
            ? { ...profile, mist: 0.56, shadow: 0.72 }
            : { ...profile };
  }
  if (state === "harbour" || state === "shore" || state === "lost")
    return { ...profile };
  // Gusts during a confrontation do not turn an early watch into the storm.
  const gust = weatherIntensity(view);
  return {
    ...profile,
    surge: Math.max(profile.surge, gust * 0.75),
    rain: Math.min(1, profile.rain + Math.max(0, gust - 0.7) * 0.3),
  };
}

/** A continuous transition without hard cuts, including when a new room loads. */
export function approachWeather(
  current: WeatherProfile,
  target: WeatherProfile,
  seconds: number,
): WeatherProfile {
  const blend = 1 - Math.exp(-Math.max(0, seconds) * 1.5);
  const approach = (a: number, b: number) => a + (b - a) * blend;
  return {
    rain: approach(current.rain, target.rain),
    mist: approach(current.mist, target.mist),
    surge: approach(current.surge, target.surge),
    drift: approach(current.drift, target.drift),
    lantern: approach(current.lantern, target.lantern),
    shadow: approach(current.shadow, target.shadow),
    dawn: approach(current.dawn, target.dawn),
  };
}
