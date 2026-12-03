import { commandKeys, type Command } from "./commands.ts";

// The browser controls form the accessible presentation and own the existing
// action callbacks. Project them onto a renderer-neutral view. No layout,
// computed styles, game rules or network credentials cross this boundary.
export interface Choice {
  key: string;
  label: string;
  disabled: boolean;
  selected: boolean;
  art: string;
}
export interface Face {
  name: string;
  art: string;
  lines: string[];
  flavor: string;
  warnings: string[];
  cost: string;
  control?: Choice;
  owner: string;
  tool: boolean;
  supporters: string[];
}
export interface Sailor {
  name: string;
  role: string;
  portrait: string;
  notes: string[];
  controls: Choice[];
}
interface CrewReading {
  name: string;
  position: string;
  signal: string;
  cold: string;
  ration: string;
}
export interface Modal {
  id: string;
  title: string;
  notes: string[];
  controls: Choice[];
  crew: Sailor[];
}
export interface GameView {
  mode:
    | "setup"
    | "lobby"
    | "join"
    | "salvage"
    | "board"
    | "cards"
    | "event"
    | "recover"
    | "end";
  step: string;
  title: string;
  forecast: string;
  messages: string[];
  scene: string;
  pursuit: string;
  phaseSteps: { label: string; current: boolean }[];
  tools: Choice[];
  hull: string;
  brace: string;
  crew: CrewReading[];
  sailors: Sailor[];
  launch: Choice[];
  faces: Face[];
  routes: Face[];
  toolsOfCrew: Face[];
  tray?: Choice;
  trayNote: string;
  targets: Choice[];
  targetPrompt: string;
  played: Face[];
  assist: Choice[];
  assistMessage: string;
  assistDeferred: boolean;
  ending: string[];
  misc: Choice[];
  signalChoices: Choice[];
  modal?: Modal;
}

const query = (selector: string, root: ParentNode = document) =>
  root.querySelector<HTMLElement>(selector);
const all = (selector: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<HTMLElement>(selector));
const clean = (text: string) => text.replace(/\s+/g, " ").trim();
const content = (el?: HTMLElement | null) =>
  clean(
    Array.from(el?.childNodes ?? [])
      .map((node) => node.textContent ?? "")
      .join(" "),
  );
const text = (selector: string, root: ParentNode = document) =>
  content(query(selector, root));
function shown(el: HTMLElement | null): el is HTMLElement {
  if (!el || el.closest("[hidden]")) return false;
  const details = el.closest("details:not([open])");
  return !details || el === details || Boolean(el.closest("summary"));
}
const visible = (selector: string, root: ParentNode = document) =>
  all(selector, root).filter(shown);
const visibleText = (selector: string, root: ParentNode = document) =>
  visible(selector, root).map(content).filter(Boolean);
const firstOwnText = (el?: HTMLElement | null) =>
  clean(
    Array.from(el?.childNodes ?? [])
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent)
      .join(""),
  );

function imageKey(src: string) {
  const file = new URL(src, document.baseURI).pathname.split("/").at(-1) ?? "";
  return file;
}
function image(el: HTMLElement | null): string {
  if (!el) return "";
  const asset =
    el instanceof HTMLImageElement ? el : all("img", el).find(shown);
  if (asset instanceof HTMLImageElement) {
    // The mute control carries both icons. Use the current sound state.
    if (el.id === "sound-toggle") {
      const active = query(
        el.getAttribute("aria-pressed") === "true" ? ".bell" : ".bell-muted",
        el,
      );
      if (active instanceof HTMLImageElement) return imageKey(active.src);
    }
    return imageKey(asset.src);
  }
  const art = el.matches(".crew-portrait, .equipment-salvage")
    ? el
    : query(".crew-portrait, .equipment-salvage", el);
  if (!art) return "";
  if (art.dataset.salvage) return "salvage:" + art.dataset.salvage;
  const src = art.style
    .getPropertyValue("--portrait")
    .match(/url\(["']?(.*?)["']?\)/)?.[1];
  return src ? imageKey(src) : "";
}
function lines(el: HTMLElement, selectors: string) {
  return visible(selectors, el)
    .map((node) => {
      if (node.matches("dl > div"))
        return [text("dt", node), text("dd", node)].filter(Boolean).join(" · ");
      if (node.matches(".locker-effect"))
        return Array.from(node.children)
          .map((child) => clean(child.textContent))
          .join(" · ");
      return content(node);
    })
    .filter(Boolean);
}
type Register = (el: HTMLElement, prefix: string) => Choice;
function face(el: HTMLElement, register: Register, prefix: string): Face {
  const tool = el.matches(".crew-tool, .table-tool");
  const name =
    text(":scope > strong, .crew-tool-copy > strong", el) || content(el);
  let details = lines(
    el,
    ":scope > .effect, :scope > .salvage-detail, :scope > .locker-effect, :scope > .locker-swap, :scope > dl > div, :scope > .channel-mark, :scope > .resource-changes > li, :scope > small.resource-changes, .crew-tool-copy > span, .crew-tool-copy > small, .route-cost > span, .route-cost > strong, .route-pennants > span",
  );
  if (el.classList.contains("encounter-response"))
    details = lines(el, ".route-cost > :not(.route-warning)");
  // Salvage effects are visible in the engine without requiring a disclosure.
  if (el.classList.contains("salvage-card")) {
    const preview =
      el.parentElement?.querySelectorAll<HTMLElement>(".salvage-effects");
    details.push(...Array.from(preview ?? []).map(content));
  }
  return {
    name,
    art: image(el),
    lines: details,
    flavor: text(":scope > .action", el),
    warnings: lines(el, ".card-lock, .route-warning"),
    cost: text(":scope > .cost", el),
    ...(el.matches("button") ? { control: register(el, prefix) } : {}),
    owner: text(".played-by", el.parentElement ?? el),
    tool,
    supporters: lines(el, ".route-pennants > span"),
  };
}
function sailor(el: HTMLElement, register: Register, prefix: string): Sailor {
  return {
    name: text(".crew-seat-name", el),
    role: text(".crew-seat-role", el),
    portrait: image(el),
    notes: [
      ...lines(el, ".lobby-seat-status"),
      lines(el, ".boarding-cold > span:not(.signal-announcement)").join(" "),
      ...lines(el, ".volunteer-mark, .exposure-warning, .channel-mark"),
      lines(el, ".signature-note > *").join(" · "),
      ...lines(el, ".roster-signature > *"),
    ].filter(Boolean),
    controls: visible(".crew-seat-controls button", el).map((button) =>
      register(button, prefix),
    ),
  };
}
function closeDetailsIfOutside(target: HTMLElement) {
  const station = query("#signal-station");
  if (station instanceof HTMLDetailsElement && !station.contains(target))
    station.open = false;
}
export function readGameView() {
  const actions = new Map<string, Command>();
  const keyFor = commandKeys();
  const register: Register = (el, prefix) => {
    const label =
      el.id === "place-card"
        ? "Make your play"
        : firstOwnText(el) || text(":scope > strong", el) || content(el);
    const key = keyFor(prefix, el.id || el.getAttribute("aria-label") || label);
    const disabled =
      el.hasAttribute("disabled") || Boolean(el.closest("[inert]"));
    actions.set(key, () => {
      if (
        !el.isConnected ||
        el.hasAttribute("disabled") ||
        el.closest("[inert]")
      )
        return false;
      closeDetailsIfOutside(el);
      el.click();
      return true;
    });
    return {
      key,
      label,
      disabled,
      selected: el.getAttribute("aria-pressed") === "true",
      art: image(el),
    };
  };
  const selectControls = (
    selector: string,
    prefix: string,
    root: ParentNode = document,
  ) => visible(selector, root).map((el) => register(el, prefix));
  const phase = query("#phase-rope [aria-current]")?.dataset.phase;
  const mode: GameView["mode"] = shown(query("#mode-panel"))
    ? "setup"
    : shown(query("#crew-lobby"))
      ? "lobby"
      : !shown(query("#ship-log"))
        ? "join"
        : shown(query("#tide-result"))
          ? "end"
          : phase === "event" && !query(".encounter-decision")
            ? "recover"
            : phase === "salvage" ||
                phase === "board" ||
                phase === "cards" ||
                phase === "event"
              ? phase
              : "join";
  const setup = mode === "setup" || mode === "lobby";
  const sailors = visible(
    mode === "setup"
      ? "#start-crew > li"
      : mode === "lobby"
        ? "#lobby-seats > li"
        : ".boarding-crew > .crew-seat",
  ).map((el) => sailor(el, register, "sailor"));
  const modeButtons =
    mode === "setup"
      ? "#mode-panel .voyage-options button, #resume-room"
      : "#crew-lobby .lobby-controls button, #crew-lobby .lobby-controls a";
  const faces = visible("#choices .card").map((el) =>
    face(el, register, "card"),
  );
  const routes = visible("#choices .encounter-response").map((el) =>
    face(el, register, "route"),
  );
  const toolsOfCrew = visible(".crew-actions .crew-tool").map((el) =>
    face(el, register, "tool"),
  );
  const played = visible(
    "#crew-plays > li > .card, #crew-plays > li > .table-tool",
  ).map((el) => face(el, register, "played"));
  const tray = visible("#personal-tray #place-card")[0];
  const modalEl = query("dialog[open]");
  let modal: Modal | undefined;
  if (modalEl) {
    modal = {
      id: modalEl.id,
      title: text("h2", modalEl),
      notes:
        modalEl.id === "crew-roster"
          ? visibleText("#roster-note, #roster-status", modalEl)
          : modalEl.id === "voyage-entries"
            ? [
                ...all(
                  "#last-tide summary, #last-tide p, #last-tide .tide-beats li",
                  modalEl,
                ).map(content),
                ...visibleText("#empty-entries", modalEl),
                ...visibleText("#entries > li", modalEl),
              ]
            : modalEl.id === "crew-invites"
              ? [
                  ...visibleText(":scope > p:not(#invite-status)", modalEl),
                  ...visibleText("#invite-status", modalEl),
                ]
              : visibleText(":scope > p", modalEl),
      controls: selectControls(
        ".dialog-heading button, #invite-links button",
        "dialog",
        modalEl,
      ),
      crew: visible("#roster-sailors > li", modalEl).map((el) =>
        sailor(el, register, "roster"),
      ),
    };
  }
  const scene = query("#scene");
  const activeSea = shown(scene)
    ? all(":scope > img", scene).find(shown)
    : null;
  const view: GameView = {
    mode,
    step: text("#step"),
    title: text("#heading"),
    forecast: shown(query("#forecast")) ? text("#forecast") : "",
    messages: visibleText(
      "#room-status, #instruction, #seat-notice, #turn-feedback, #lobby-copy-status, .boarding-scale, .route-omen, .buoy-cadence li, #grip-tools > span",
    ),
    scene: image(activeSea ?? null),
    pursuit: scene?.dataset.seaPursuit ?? "",
    phaseSteps: visible("#phase-rope li").map((el) => ({
      label: content(el),
      current: el.hasAttribute("aria-current"),
    })),
    tools: selectControls(".mast-actions > button, #signal-flag", "mast"),
    hull: text("#hull"),
    brace: text("#brace"),
    crew: all("#crew tr").map((row) => ({
      name: firstOwnText(query("th", row)),
      position: text("th small", row),
      signal: text(".crew-signal-label", row),
      cold: text("td:nth-child(2)", row),
      ration: text("td:nth-child(3)", row),
    })),
    sailors,
    launch: setup ? selectControls(modeButtons, "launch") : [],
    faces,
    routes,
    toolsOfCrew,
    ...(tray ? { tray: register(tray, "tray") } : {}),
    trayNote: text("#tray-note"),
    targets: selectControls(
      ".equipment-targets button, .crew-commit button",
      "target",
    ),
    targetPrompt: text(".crew-commit p") || "Choose a sailor",
    played,
    assist: selectControls("#crew-assist button", "assist"),
    assistMessage: visibleText("#crew-assist h2, #crew-assist p").join(" "),
    assistDeferred: Boolean(query("#crew-assist[data-waiting]")),
    ending: visibleText(
      "#tide-result-detail > :not(ol):not(ul), #tide-result-detail li",
    ),
    misc: selectControls(
      "#voyage-closeout button, #voyage-closeout a, #choices .locker-keep",
      "misc",
    ),
    signalChoices: selectControls("#signal-options button", "signals"),
    ...(modal ? { modal } : {}),
  };
  return { view, actions };
}
