import type { GameView } from "./model.ts";

export function exitPlan(
  v: Pick<GameView, "mode" | "online" | "practice">,
  hosting: boolean,
) {
  if (["setup", "join", "won", "lost"].includes(v.mode) || v.practice?.complete)
    return undefined;
  if (v.practice)
    return {
      label: "Exit practice",
      title: "Leave practice?",
      detail: "Return to the harbour. Your voyage stays as you left it.",
      confirm: "Exit practice",
    };
  if (hosting)
    return {
      label: "Exit voyage",
      title: "Leave the helm?",
      detail:
        "Pause for everyone and return to harbour. Choose Return to crew there to resume.",
      confirm: "Pause and leave",
    };
  if (v.online)
    return {
      label: "Leave crew",
      title: "Leave the crew?",
      detail:
        "Return to the harbour. The crew keeps the voyage. Use your private link to rejoin.",
      confirm: "Leave crew",
    };
  return {
    label: "Exit voyage",
    title: "End this voyage?",
    detail:
      "Return to the harbour and lose this voyage’s progress. Your crew and journal stay.",
    confirm: "End voyage",
  };
}
