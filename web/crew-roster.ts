import {
  canChooseCharacter,
  characterIdAt,
  characterIds,
  characters,
  professions,
  professionRulesVersion,
  type CharacterId,
  type CrewRoster,
} from "@seventh-tide/rules";
import { element, select } from "./dom.ts";
import { crewPortrait } from "./equipment-art.ts";

export function crewSeat(
  tag: "li" | "section",
  id: CharacterId,
  seatLabel = "",
) {
  const { name, job } = characters[id];
  const seat = element(tag, "", "crew-seat");
  seat.append(
    crewPortrait(id, "scene"),
    element(tag === "li" ? "strong" : "h3", name, "crew-seat-name"),
    element("p", job + (seatLabel ? " · " + seatLabel : ""), "crew-seat-role"),
  );
  return seat;
}

export function changeSailor(name: string, pick: () => void) {
  const button = element("button", "Change sailor", "change-sailor");
  button.type = "button";
  button.setAttribute("aria-label", "Change " + name);
  button.setAttribute("aria-haspopup", "dialog");
  button.addEventListener("click", pick);
  return button;
}

const dialog = document.querySelector<HTMLDialogElement>("#crew-roster");
const tabs = Array.from(
  dialog?.querySelectorAll<HTMLButtonElement>("#roster-positions button") ?? [],
);
let restoreFocus: (() => void) | undefined;
let saving = false;

dialog?.addEventListener("cancel", (event) => {
  if (saving) event.preventDefault();
});
dialog?.addEventListener("close", () => {
  restoreFocus?.();
  restoreFocus = undefined;
});

export function closeRoster() {
  dialog?.close();
}

function showRosterPosition(position: string | undefined) {
  for (const tab of tabs) {
    tab.setAttribute("aria-pressed", String(tab.dataset.position === position));
  }
  for (const card of dialog?.querySelectorAll<HTMLLIElement>(
    "#roster-sailors li",
  ) ?? []) {
    card.hidden = card.dataset.position !== position;
  }
}

for (const tab of tabs) {
  tab.addEventListener("click", () => showRosterPosition(tab.dataset.position));
}

export function openRoster(
  roster: CrewRoster,
  seat: number,
  version: number,
  canSwap: boolean,
  choose: (id: CharacterId) => Promise<void>,
  focusSeat: () => void,
) {
  if (!dialog) return;
  const close = dialog.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  );
  const list = select("roster-sailors");
  const positions = select("roster-positions");
  const assigned = characters[characterIdAt(roster, seat)];
  const active = dialog.open
    ? tabs.find((tab) => tab.getAttribute("aria-pressed") === "true")?.dataset
        .position
    : assigned.signature.position;
  const status = select("roster-status");
  status.textContent = "";
  list.inert = false;
  list.replaceChildren();
  restoreFocus = focusSeat;
  for (const id of characterIds) {
    if (!canChooseCharacter(id, version)) continue;
    const { name, signature } = characters[id];
    const current = roster[seat] === id;
    const occupied = !current && roster.includes(id);
    const option = crewSeat("li", id);
    option.toggleAttribute("data-current", current);
    option.dataset.position = signature.position;
    const note = element("div", "", "roster-signature");
    note.append(
      element("strong", signature.name),
      element("p", signature.detail),
      ...((signature.hull ?? 0) > 0
        ? [element("em", "Requires damaged hull")]
        : []),
    );
    if (version >= professionRulesVersion) {
      const trade = professions[id];
      note.append(
        element("strong", trade.name),
        element("p", trade.detail),
        element("em", `Two uses per voyage · ${trade.position}`),
      );
    }
    const control = element("div", "", "crew-seat-controls");
    const label = current
      ? "Assigned here"
      : occupied && canSwap
        ? "Swap seats"
        : occupied
          ? "Already aboard"
          : "Assign sailor";
    const button = element("button", label, "pick-sailor");
    button.type = "button";
    button.disabled = current || (occupied && !canSwap);
    button.setAttribute("aria-label", label + " · " + name);
    button.addEventListener("click", () => {
      status.textContent = "";
      saving = true;
      list.inert = true;
      positions.inert = true;
      if (close) close.disabled = true;
      void choose(id)
        .then(closeRoster)
        .catch((error: unknown) => {
          status.textContent =
            error instanceof Error ? error.message : "Could not change sailor.";
          list.inert = false;
          if (close) close.disabled = false;
          if (button.isConnected) button.focus({ preventScroll: true });
          else close?.focus({ preventScroll: true });
        })
        .finally(() => {
          saving = false;
          positions.inert = false;
          if (close) close.disabled = false;
        });
    });
    control.append(button);
    option.append(note, control);
    list.append(option);
  }
  showRosterPosition(active ?? assigned.signature.position);
  select("roster-heading").textContent =
    "Choose a sailor to replace " + assigned.name;
  if (!dialog.open) dialog.showModal();
}
