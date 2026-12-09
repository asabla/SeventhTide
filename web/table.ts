import { debrief } from "./game/debrief.ts";
import { watchReceiptReadings, signedDelta } from "./watch-receipt.ts";
import {
  coldLimit,
  rigs,
  tideName,
  maxHull,
  type ResourceChange,
  type TideResult,
  type Voyage,
} from "@seventh-tide/rules";
import { element, select } from "./dom.ts";
import { cardFace } from "./cards.ts";
import { deckTool, equipmentArt } from "./equipment-art.ts";

export type TableState = Pick<
  Voyage,
  | "tide"
  | "phase"
  | "swimmer"
  | "crew"
  | "hull"
  | "guard"
  | "plays"
  | "tideResult"
  | "watchReceipt"
  | "watchHistory"
>;

export interface CardOrigin {
  id: string;
  x: number;
  y: number;
}

interface CrewView {
  seat: number;
  players: number;
  coveredSeats: number[];
}

function signed(value: number) {
  return value > 0 ? "+" + value : String(value).replace("-", "−");
}

function changeText(s: TableState, change: ResourceChange) {
  const { sailor, resource, amount } = change;
  const target = sailor === null ? "Raft" : s.crew[sailor]?.name;
  const unit =
    resource === "ration" && Math.abs(amount) > 1 ? "rations" : resource;
  return target + " " + signed(amount) + " " + unit;
}

function atTable(s: TableState) {
  return s.phase === "cards" || s.phase === "event";
}

function tidePlays(
  s: TableState,
  view: CrewView,
  previous?: TableState,
  origin?: CardOrigin,
) {
  const section = select("tide-plays");
  const list = select("crew-plays");
  section.hidden = !atTable(s) || !s.plays.length;
  if (section.hidden) {
    list.replaceChildren();
    return;
  }

  const sameTide = previous && atTable(previous) && s.tide === previous.tide;
  if (!sameTide) list.replaceChildren();
  let playedHere: HTMLElement | undefined;
  for (const play of s.plays.slice(sameTide ? previous.plays.length : 0)) {
    const { actor } = play;
    const role = view.coveredSeats.includes(actor)
      ? " · Bot cover"
      : actor === view.seat
        ? " · You"
        : actor >= view.players
          ? " · Bot"
          : "";
    const slot = element("li", "", "played-card");
    const [name, target] = play.id.startsWith("feed-")
      ? ["Share a ration", play.name.replace(/^Share with /, "")]
      : play.name.split(" · ");
    const face = play.card
      ? cardFace(
          "div",
          name ?? play.name,
          equipmentArt(play.card, actor === s.swimmer),
        )
      : element("div");
    if (play.card) face.classList.add("table-card");
    else {
      face.className = "table-tool";
      const art = deckTool(play.id);
      if (art) face.append(art);
      face.append(element("strong", name ?? play.name));
    }
    if (target) face.append(element("span", "For " + target, "action"));
    if (play.changes.length) {
      const changes = element("ul", "", "resource-changes");
      changes.append(
        ...play.changes.map((change) => element("li", changeText(s, change))),
      );
      face.append(changes);
    } else if (!play.markedChannel && !play.swimmerSheltered) {
      face.append(element("small", "No resource change", "resource-changes"));
    }
    if (play.retained)
      face.append(element("small", "Tool retained", "channel-mark"));
    if (play.pair)
      face.append(
        element(
          "small",
          play.pair === "guided-line" ? "Guided line" : "Salvage rig",
          "channel-mark",
        ),
      );
    if (play.markedChannel)
      face.append(element("small", "Channel marked", "channel-mark"));
    if (play.luredCreature)
      face.append(element("small", "Creature drawn off", "channel-mark"));
    if (play.swimmerSheltered)
      face.append(
        element(
          "small",
          "Swimmer takes 1 less exposure cold",
          "resource-changes",
        ),
      );

    if (sameTide) {
      slot.classList.add("card-arrival");
      if (origin?.id === play.id) playedHere = slot;
    }
    slot.append(face, element("p", s.crew[actor]?.name + role, "played-by"));
    list.append(slot);
  }
  if (
    playedHere &&
    origin &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    const rect = playedHere.getBoundingClientRect();
    playedHere.style.setProperty(
      "--card-x",
      origin.x - (rect.left + rect.width / 2 + scrollX) + "px",
    );
    playedHere.style.setProperty(
      "--card-y",
      origin.y - (rect.top + rect.height / 2 + scrollY) + "px",
    );
  }
}

function tideResult(s: TableState, previous?: TableState) {
  const panel = select("tide-result");
  const detail = select("tide-result-detail");
  const result = s.tideResult;
  const archive = select("last-tide");
  const finished = s.phase === "won" || s.phase === "lost";
  archive.hidden = !result || finished;
  panel.hidden = !result || !finished;
  const target = finished ? detail : archive;
  if (!result) {
    archive.replaceChildren();
    detail.replaceChildren();
    return;
  }
  const equipmentChoice =
    result.route.kind === "haul-locker"
      ? result.route.stowed
      : result.route.kind === "cut-gear"
        ? result.route.severed
        : undefined;
  const resultKey = [
    result.tide,
    equipmentChoice,
    s.watchReceipt?.recoverySpent,
  ].join(":");
  if (target.dataset.result === resultKey && target.childElementCount) return;
  target.dataset.result = resultKey;
  panel.classList.toggle(
    "reveal-result",
    Boolean(previous && previous.tideResult?.tide !== result.tide),
  );
  const swimmer = s.crew[result.swimmer]?.name;
  const details = element("ol", "", "tide-beats");
  if (s.watchReceipt?.tide === result.tide) {
    const receipt = watchReceiptReadings(s.watchReceipt, result, s.crew);
    details.append(
      element("li", receipt.hull),
      element("li", receipt.hullSettlement),
      element("li", receipt.brace),
    );
    for (const row of receipt.rows)
      details.append(
        element(
          "li",
          `${row.name}: cold ${row.openingCold} → ${row.afterCold} (${signedDelta(row.cold)}); ration ${row.openingRation} → ${row.afterRation} (${signedDelta(row.ration)}). Settlement: ${signedDelta(row.settlementCold)} cold, ${signedDelta(row.settlementRation)} ration.`,
        ),
      );
    for (const reading of receipt.details)
      details.append(element("li", reading.text));
    if (receipt.preparation) details.append(element("li", receipt.preparation));
    if (result.route.kind === "haul-locker" || result.route.kind === "cut-gear")
      details.append(...routeBeats(result, swimmer));
  } else {
    details.append(...routeBeats(result, swimmer));

    const exposure = element("li", "", "exposure-beat");
    exposure.append(
      element("strong", "Exposure and recovery"),
      element(
        "span",
        `${swimmer} ${signed(result.exposure[result.swimmer] ?? 0)} cold, +${result.ration} ${result.ration === 1 ? "ration" : "rations"}`,
      ),
    );
    if (result.swimmerSheltered)
      exposure.append(element("span", "Nell’s call spared 1 exposure cold."));
    if (result.rigUsed)
      exposure.append(
        element(
          "span",
          rigs[result.rigUsed].name + ": " + rigs[result.rigUsed].short,
        ),
      );
    if (result.pursuitHull)
      exposure.append(element("span", "Iron Maw tore away 1 hull."));
    if (result.pursuitRation)
      exposure.append(element("span", "Lantern Mimic stole 1 held ration."));
    if (result.pursuitCold)
      exposure.append(
        element("span", "The creature forced 1 extra exposure cold."),
      );
    result.exposure.forEach((amount, i) => {
      if (i !== result.swimmer && amount)
        exposure.append(
          element("span", `${s.crew[i]?.name} ${signed(amount)} cold`),
        );
    });
    details.append(exposure);
  }
  if (!finished) {
    const receipt = element("details", "", "tide-receipt");
    receipt.append(
      element("summary", `${tideName(result.tide)} · ${result.choice}`),
      element("p", result.event),
      details,
    );
    archive.replaceChildren(receipt);
  } else {
    const loss = s.phase === "lost" ? lossDetails(s) : [];
    const account = debrief(
      s.watchHistory ?? [],
      s.crew,
      s.hull,
      s.phase === "won",
    );

    detail.replaceChildren(
      element("h3", `${tideName(result.tide)} result`),
      ...loss,
      ...(account
        ? [
            element("p", account.alternative || account.margin),
            ...account.related.map((line) => element("p", line)),
          ]
        : []),
      element("p", `${result.event} · ${result.choice}`),
      details,
    );
  }
}

function lossDetails(s: TableState) {
  const coldSeats = s.crew.flatMap(({ cold }, seat) =>
    cold >= coldLimit ? [seat] : [],
  );
  const lostHull = s.hull === 0;
  const causes = [
    ...(lostHull ? [`The raft reached 0/${maxHull} hull.`] : []),
    ...coldSeats.map((seat) => {
      const sailor = s.crew[seat];
      return `${sailor?.name} reached ${sailor?.cold}/${coldLimit} cold.`;
    }),
  ];
  const summary = element("p", causes.join(" "), "loss-summary");
  const costs = element("ul", "", "loss-costs");
  for (const play of s.plays) {
    const changes = play.changes.filter(
      ({ sailor, resource, amount }) =>
        (lostHull && resource === "hull" && amount < 0) ||
        (resource === "cold" &&
          sailor !== null &&
          coldSeats.includes(sailor) &&
          amount > 0),
    );
    if (changes.length)
      costs.append(
        element(
          "li",
          `${s.crew[play.actor]?.name} played ${play.name}. ${changes.map((change) => changeText(s, change)).join(", ")}.`,
        ),
      );
  }
  return costs.childElementCount
    ? [
        summary,
        element("h4", "Costs from the crew’s plays", "loss-costs-heading"),
        costs,
      ]
    : [summary];
}

function routeBeats(
  { route, ration }: TideResult,
  swimmer: string | undefined,
) {
  if (route.kind === "hull")
    return [
      element("li", `${route.incoming} incoming hull damage`),
      element("li", `${route.blocked} blocked by brace`),
      element("li", `${route.lost} hull lost`),
    ];
  if (route.kind === "dive")
    return [element("li", `${swimmer} +${route.cold} cold from the event`)];
  if (route.kind === "chain")
    return [
      element(
        "li",
        `${ration > 1 ? "The chain held" : "The echo drew the swimmer deeper"} · ${swimmer} +${route.cold} cold`,
      ),
    ];
  if (route.kind === "decoy")
    return [element("li", "The echo drew the wake away · 0 hull damage")];
  if (route.kind === "cut")
    return [element("li", `The timber went with it · ${route.lost} hull lost`)];
  if (route.kind === "pry")
    return [element("li", "The grip broke · 0 hull damage, 0 extra cold")];
  if (route.kind === "echo-crossing")
    return [
      element(
        "li",
        `The bell drew it off · ${route.lost} hull lost on the reef`,
      ),
    ];
  if (route.kind === "finale")
    return [
      element(
        "li",
        `Prepared crossing · ${route.lost} hull lost · ${route.rationSpent} ration spent · ${route.braceUsed} brace used · ${route.relief} less exposure`,
      ),
    ];
  if (route.kind === "leave-locker")
    return [element("li", "The locker drifted away · No extra cold")];
  if (route.kind === "keep-gear")
    return [
      element("li", `${swimmer} held on to their gear · +${route.cold} cold`),
    ];
  if (route.kind === "cut-gear")
    return [
      element(
        "li",
        route.severed
          ? `${swimmer} cut one card loose · No extra cold`
          : "No extra cold from the undertow",
      ),
    ];
  if (route.kind === "haul-locker") {
    const beats = [
      element("li", `${swimmer} +${route.cold} cold from the haul`),
    ];
    if (route.stowed !== undefined)
      beats.push(
        element(
          "li",
          route.rigFitted
            ? swimmer + " fitted " + rigs[route.rigFitted].name
            : route.stowed
              ? `${swimmer} stowed ${route.find}`
              : `${swimmer} kept their equipment`,
        ),
      );
    return beats;
  }
  return [
    element(
      "li",
      "Marked channel · 0 hull damage, 0 extra cold",
      "channel-mark",
    ),
  ];
}

export function renderTable(
  s: TableState,
  view: CrewView,
  previous?: TableState,
  origin?: CardOrigin,
) {
  tidePlays(s, view, previous, origin);
  tideResult(s, previous);
  const swimmer = s.swimmer === null ? undefined : s.crew[s.swimmer];
  const stats = [`Hull ${s.hull}/${maxHull}`, `Brace ${s.guard}`];
  if (swimmer) stats.push(`${swimmer.name} ${swimmer.cold}/${coldLimit} cold`);
  select("raft-condition").textContent = stats.join(" · ");
}
