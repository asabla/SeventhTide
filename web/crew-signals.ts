import {
  coldLimit,
  baseExposure,
  raftRecovery,
  type Voyage,
} from "@seventh-tide/rules";
import {
  crewSignals,
  canTarget,
  intentPositions,
  intentLabel,
  type CrewIntent,
  type IntentPosition,
  isPlanSignal,
  signalLabels as labels,
  type CrewSignal,
} from "../shared/crew-signals.ts";
import { element, select } from "./dom.ts";

type SignalState = Pick<
  Voyage,
  | "phase"
  | "crew"
  | "swimmer"
  | "hull"
  | "guard"
  | "acted"
  | "tide"
  | "rulesVersion"
>;

function currentSignals(
  s: SignalState,
  players: number,
  manual: (CrewSignal | null)[],
) {
  if (s.phase === "board") return manual;
  if (s.phase !== "cards" && s.phase !== "event") return [];
  if (s.phase === "event") return manual;
  const needWarmth = s.crew.map(
    ({ cold }, seat) =>
      cold + (seat === s.swimmer ? baseExposure(s) : -raftRecovery(s)) >=
        coldLimit || manual[seat] === "warmth",
  );
  const braceSeat =
    s.hull <= 2 && s.guard === 0 && !manual.includes("brace")
      ? s.crew.findIndex(
          (_, seat) =>
            seat >= players && !needWarmth[seat] && !s.acted.includes(seat),
        )
      : -1;
  return s.crew.map(({ food }, seat) => {
    if (seat < players) return manual[seat] ?? null;
    if (manual[seat]) return manual[seat];
    if (needWarmth[seat]) return "warmth";
    if (seat === braceSeat) return "brace";
    if (
      food > 0 &&
      !s.acted.includes(seat) &&
      needWarmth.some((need, i) => i !== seat && need)
    )
      return "ration";
    return null;
  });
}

export function crewSignalStation(
  onChange: (
    signal: CrewSignal,
    position: IntentPosition,
    target: number | null,
  ) => Promise<boolean>,
) {
  const control = select("signal-station");
  const flag = select("signal-flag");
  if (!(control instanceof HTMLDetailsElement))
    throw new Error("Missing signal station.");
  const station = control;
  const list = select("compact-signals");
  const options = select("signal-options");
  const announce = select("signal-announcement");
  const status = select("signal-status");
  function closeStation() {
    if (!station.open) return;
    if (options.contains(document.activeElement))
      flag.focus({ preventScroll: true });
    station.open = false;
  }

  const role = document.createElement("select");
  role.setAttribute("aria-label", "Intended position");
  for (const name of ["either", "raft", "water"])
    role.append(new Option(name, name));
  const target = document.createElement("select");
  target.setAttribute("aria-label", "Warmth target");
  options.append(role, target);
  async function selectFlag(signal: CrewSignal) {
    if (
      await onChange(
        signal,
        intentPositions.find((position) => position === role.value) ?? "either",
        canTarget(signal) && target.value !== "" ? Number(target.value) : null,
      )
    )
      closeStation();
  }

  const choices = crewSignals.map((signal) => {
    const choice = element("button", labels[signal], "signal-pennant");
    choice.type = "button";
    choice.dataset.signal = signal;
    choice.setAttribute("aria-pressed", "false");
    choice.setAttribute("aria-describedby", "signal-help");
    const clear = element("span", "×", "signal-pennant-clear");
    clear.setAttribute("aria-hidden", "true");
    choice.append(clear);
    choice.addEventListener("click", () => void selectFlag(signal));
    return choice;
  });
  options.prepend(...choices);
  document.addEventListener("pointerdown", (event) => {
    if (
      station.open &&
      event.target instanceof Node &&
      !station.contains(event.target)
    )
      station.open = false;
  });
  station.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeStation();
  });

  return function renderSignals(
    s: SignalState,
    seat: number,
    players: number,
    online: boolean,
    manual: (CrewSignal | null)[],
    intentions: (CrewIntent | null)[] = [],
  ) {
    const signals = currentSignals(s, players, manual);
    const labelsBySeat = s.crew.map((_, i) => {
      const signal = signals[i];
      return intentions[i]
        ? intentLabel(intentions[i], s.crew, true)
        : signal
          ? labels[signal]
          : "";
    });
    const notes = s.crew.flatMap(({ name }, i) => {
      const signal = signals[i];
      return signal ? [{ signal, text: `${name} · ${labelsBySeat[i]}` }] : [];
    });
    for (const [i, row] of Array.from(select("crew").children).entries()) {
      const badge = row.querySelector(".crew-signal-label");
      const label = labelsBySeat[i] ?? "";
      if (badge instanceof HTMLElement && badge.textContent !== label) {
        badge.textContent = label;
        badge.dataset.signal = signals[i] ?? "";
      }
    }
    const canSend = online && (s.phase === "cards" || s.phase === "board");
    role.disabled = s.phase !== "board";
    if (s.phase !== "board") role.value = s.swimmer === seat ? "water" : "raft";
    if (target.options.length !== s.crew.length + 1) {
      target.replaceChildren(
        new Option("Any sailor", ""),
        ...s.crew.map(({ name }, i) => new Option(name, String(i))),
      );
    }
    if (!canSend && station.contains(document.activeElement))
      select("heading").focus({ preventScroll: true });
    station.hidden = !canSend;
    station.dataset.signal = manual[seat] ?? "";
    list.hidden = !notes.length;
    if (!canSend) {
      closeStation();
      status.textContent = "";
    }
    for (const [i, choice] of choices.entries()) {
      const signal = crewSignals[i];
      choice.hidden =
        isPlanSignal(signal) &&
        ((s.rulesVersion ?? 1) < 26 ||
          (s.phase !== "board" && s.acted.includes(seat)));
      const pressed = signal === manual[seat];
      choice.setAttribute("aria-pressed", String(pressed));
      choice.title = pressed ? "Select again to clear the signal" : "";
    }
    const message = notes.map(({ text }) => text).join(". ");
    if (announce.textContent !== message) {
      announce.textContent = message;
      list.replaceChildren(
        ...notes.map(({ signal, text }) => {
          const note = element("li", text);
          note.dataset.signal = signal;
          return note;
        }),
      );
    }
  };
}
