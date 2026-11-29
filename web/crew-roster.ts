import {
  characterIdAt,
  characterIds,
  characters,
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
    crewPortrait(id),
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

export function openRoster(
  roster: CrewRoster,
  seat: number,
  canSwap: boolean,
  choose: (id: CharacterId) => Promise<void>,
  focusSeat: () => void,
) {
  if (!dialog) return;
  const close = dialog.querySelector<HTMLButtonElement>(
    'button[type="submit"]',
  );
  const list = select("roster-sailors");
  const status = select("roster-status");
  status.textContent = "";
  list.inert = false;
  list.replaceChildren();
  restoreFocus = focusSeat;
  for (const id of characterIds) {
    const { name, signature } = characters[id];
    const current = roster[seat] === id;
    const occupied = !current && roster.includes(id);
    const option = crewSeat("li", id);
    option.toggleAttribute("data-current", current);
    const note = element("div", "", "roster-signature");
    note.append(
      element("strong", signature.name),
      element(
        "em",
        signature.position === "water" ? "From the water" : "From the raft",
      ),
      element("p", signature.detail),
    );
    const control = element("div", "", "crew-seat-controls");
    const label = current
      ? "Assigned here"
      : occupied && canSwap
        ? "Swap seats"
        : occupied
          ? "Already aboard"
          : "Assign sailor";
    const button = element("button", label);
    button.type = "button";
    button.disabled = current || (occupied && !canSwap);
    button.setAttribute("aria-label", label + " · " + name);
    button.addEventListener("click", () => {
      status.textContent = "";
      saving = true;
      list.inert = true;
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
          if (close) close.disabled = false;
        });
    });
    control.append(button);
    option.append(note, control);
    list.append(option);
  }
  select("roster-heading").textContent =
    "Choose a sailor to replace " +
    characters[characterIdAt(roster, seat)].name;
  if (!dialog.open) dialog.showModal();
}
