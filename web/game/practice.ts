import {
  start,
  rulesVersion,
  type CrewRoster,
  type Voyage,
  type Phase,
} from "@seventh-tide/rules";

/** A fixed opening, real shared rules and no persistence. The chosen crew is preserved. */
export function practiceStart(roster: CrewRoster) {
  return start(0, rulesVersion, roster);
}
export interface PracticeGuide {
  step: number;
  label: string;
  hint: string;
  complete: boolean;
}
const complete: PracticeGuide = {
  step: 5,
  label: "Watch complete",
  hint: "Read the receipt, then return to the harbour.",
  complete: true,
};
const guides: Readonly<Record<Phase, PracticeGuide>> = {
  salvage: {
    step: 1,
    label: "Salvage",
    hint: "Choose one supply. Read what it gives and what it costs.",
    complete: false,
  },
  chart: {
    step: 2,
    label: "Bearing",
    hint: "Choose a bearing. The chart describes the hazards ahead.",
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
    hint: "Select a course to preview the instruments; confirm the choice.",
    complete: false,
  },
  recover: {
    step: 5,
    label: "Recover equipment",
    hint: "Choose what to do with the find, or leave it.",
    complete: false,
  },
  won: complete,
  lost: complete,
};
export function practiceGuide(state: Voyage): PracticeGuide {
  return state.tide > 1 ? complete : guides[state.phase];
}
