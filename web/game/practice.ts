import {
  start,
  play,
  rulesVersion,
  defaultRoster,
  challengeSeed,
  challengeOutcome,
  type CrewRoster,
  type Voyage,
  type Phase,
} from "@seventh-tide/rules";

export type PracticeScenario = "opening" | "crossing";
export const practiceScenarios = [
  {
    id: "opening",
    name: "Opening watch",
    art: "first-water.jpg",
    description:
      "Salvage, chart a bearing, choose a swimmer, play a card and settle the first watch.",
    note: "Your chosen crew · 5 steps",
  },
  {
    id: "crossing",
    name: "Final crossing",
    art: "answering-light-reef.webp",
    description:
      "Recover critical cold, spare brace for shelter and read missed route requirements.",
    note: "Training crew · Ironbound charter · 3 steps",
  },
] as const satisfies readonly {
  id: PracticeScenario;
  name: string;
  art: string;
  description: string;
  note: string;
}[];

// Recorded legal position from the version-31 Ironbound deal. Pin the rules
// version so future balance changes cannot silently change this lesson.
const crossingVersion = 31;
const crossingHistory = [
  "locker",
  "course-wreck",
  "swim-0",
  "belt-0",
  "iron-1",
  "lantern-2",
  "keep-gear",
  "swim-1",
  "feed-0-0",
  "glass-1",
  "hook-2",
  "dive",
  "swim-0",
  "line-0",
  "feed-1-0",
  "comb-2",
  "dive",
  "swim-2",
  "feed-0-0",
  "feed-1-1",
  "kettle-2",
  "dive",
  "swim-0",
  "cask-0",
  "block-1",
  "lull-2",
  "haul-locker",
  "rig-screen",
  "swim-0",
  "float-0",
  "hatch-1",
  "feed-2-0",
  "dive",
  "swim-1",
  "feed-0-0",
  "patch-1",
  "feed-2-1",
  "dive",
] as const;

/** Both drills use real rules and no persistence. The crossing uses a fixed training crew. */
export function practiceStart(
  roster: CrewRoster,
  scenario: PracticeScenario = "opening",
) {
  return scenario === "crossing"
    ? crossingHistory.reduce(
        play,
        start(
          challengeSeed("ironbound", crossingVersion) ?? 0,
          crossingVersion,
          defaultRoster,
        ),
      )
    : start(0, rulesVersion, roster);
}

interface Step {
  step: number;
  label: string;
  hint: string;
  complete: boolean;
}
export interface PracticeGuide extends Step {
  scenario: PracticeScenario;
  steps: number;
  verdict?: string;
  lesson?: string;
}
const complete: Step = {
  step: 5,
  label: "Watch complete",
  hint: "Read the receipt, then return to the harbour.",
  complete: true,
};
const guides: Readonly<Record<Phase, Step>> = {
  salvage: {
    step: 1,
    label: "Salvage",
    hint: "Select a supply to review it, then Take the named supply.",
    complete: false,
  },
  chart: {
    step: 2,
    label: "Bearing",
    hint: "Select a bearing to review the hazards, then Set bearing.",
    complete: false,
  },
  board: {
    step: 3,
    label: "The swimmer",
    hint: "Choose a sailor with room for exposure cold.",
    complete: false,
  },
  cards: {
    step: 4,
    label: "Make a play",
    hint: "Drag one card onto your place, or select it then the play area.",
    complete: false,
  },
  event: {
    step: 5,
    label: "Resolve the watch",
    hint: "Select a course to preview the instruments, then Set course.",
    complete: false,
  },
  recover: {
    step: 5,
    label: "Recover equipment",
    hint: "Select a recovery order, review the result, then confirm.",
    complete: false,
  },
  won: complete,
  lost: complete,
};

export function practiceGuide(
  state: Voyage,
  scenario: PracticeScenario = "opening",
): PracticeGuide {
  if (scenario === "opening")
    return {
      ...(state.tide > 1 ? complete : guides[state.phase]),
      scenario,
      steps: 5,
    };
  const base = { scenario, steps: 3, complete: false };
  switch (state.phase) {
    case "board":
      return {
        ...base,
        step: 1,
        label: "Choose swimmer",
        hint: "Ivo is at 4 cold. The crossing adds 4 exposure; choose carefully.",
      };
    case "cards":
      return {
        ...base,
        step: 2,
        label: "Warm or brace",
        hint: "One spare brace shelters the raft. 5 cold can recover before settlement.",
      };
    case "event":
      return {
        ...base,
        step: 3,
        label: "Read the crossing",
        hint: "Missed requirements lock routes. Select a course, compare the readings, then Set course.",
      };
    case "won":
    case "lost": {
      const won = state.phase === "won";
      const met = challengeOutcome("ironbound", state) === "met";
      return {
        ...base,
        step: 3,
        complete: true,
        label: "Crossing settled",
        hint: "Read the actual settlement and charter result.",
        verdict: won
          ? met
            ? "Rescued · charter met"
            : "Rescued · charter missed"
          : "Voyage lost",
        lesson: won
          ? met
            ? "Ironbound met: all three rescued with at least 4 hull."
            : "All three rescued, but Ironbound needs at least 4 hull. Rescue still counts."
          : "The crew was not rescued. Zero hull or 5+ cold at settlement ends the voyage.",
      };
    }
    default:
      throw new Error(
        "Unexpected final-crossing practice phase: " + state.phase,
      );
  }
}
