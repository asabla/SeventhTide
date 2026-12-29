import {
  baseExposure,
  fourSailorVersion,
  challengeInfo,
  courseInfo,
  creatureRulesVersion,
  creatures,
  equipmentRulesVersion,
  falseBellExtraCold,
  finaleRulesVersion,
  gripCutDamage,
  navigationRulesVersion,
  professionRulesVersion,
  pursuitRulesVersion,
  responsibilityRulesVersion,
  rigRulesVersion,
  rulesVersion,
  scoutRulesVersion,
  counterRulesVersion,
  encounterIdentityVersion,
  stormWatch,
  survivalRules,
  type ChallengeId,
} from "@seventh-tide/rules";

interface Leaf {
  title: string;
  notes: readonly string[];
}
export interface RuleSpread {
  id: string;
  tab: string;
  left: Leaf;
  right: Leaf;
}
interface GuideVoyage {
  rulesVersion: number;
  challengeId?: ChallengeId | null | undefined;
}

export function manualVersion(version: number) {
  return version === rulesVersion
    ? `Rules v${version}`
    : `Archive · v${version}`;
}

/** The original solo state did not record versions 1–3 explicitly. */
export function manualRulesVersion(state: {
  rulesVersion?: number | undefined;
  channelMarked?: boolean | undefined;
  deck?: unknown;
}) {
  return (
    state.rulesVersion ??
    (state.channelMarked !== undefined ? 3 : state.deck ? 2 : 1)
  );
}

const spread = (
  id: string,
  tab: string,
  left: Leaf,
  right: Leaf,
): RuleSpread => ({ id, tab, left, right });

/** One field manual for both presentations; only control instructions differ. */
export function playingGuide(
  v: GuideVoyage,
  presentation: "table" | "ledger" = "table",
): RuleSpread[] {
  const version = v.rulesVersion;
  const modern = survivalRules(v);
  const table = presentation === "table";
  const storm = stormWatch(v);
  const charter =
    version >= finaleRulesVersion ? challengeInfo(v.challengeId) : undefined;
  const pages = [
    spread(
      "survival",
      "Survival",
      {
        title: "Survive together",
        notes: [
          version === fourSailorVersion
            ? "All four must survive eight watches. One swims and three stay aboard. Each plays once per watch."
            : modern
              ? "Reach the cutter with all three sailors. Seven tides, eight watches: the outer breakers and final crossing are separate watches. Supplies and equipment carry forward."
              : "Reach the cutter with all three sailors. This archived voyage has seven watches, one per tide.",
          "Zero hull or 5 or more cold on any sailor ends the voyage when the watch settles. Critical cold during card play is not yet fatal; the crew can still repair or warm before settlement.",
        ],
      },
      {
        title: "Brace & exposure",
        notes: [
          version === fourSailorVersion
            ? "The swimmer takes 2 cold on tides I–III, 3 on IV–V and 4 from VI through the crossing. Routes and tools can change this."
            : modern
              ? `Swimmer baseline: 2 cold before tide ${storm === 4 ? "IV" : "V"}, 3 from tide ${storm === 4 ? "IV" : "V"}, ${baseExposure({ ...v, tide: 8 })} on the crossing. Routes and plays change this. Rations come from specific risky routes and equipment, not every watch.`
              : "Normal swimmer exposure is 2 cold and 1 ration; the raft sailors each shed 1 cold. Encounter effects can change these readings.",
          version === fourSailorVersion
            ? "After damage and course payments, 2 spare brace warm all three raft sailors by 1. Without shelter the raft gains 1 cold each from tide IV."
            : modern
              ? "Brace blocks ordinary hull damage, not cuts. After damage and course payments, 1 spare brace warms both raft sailors by 1. Without it, cold holds until the storm, then rises by 1 unless sheltered. Creature pressure has its own brace threshold."
              : "Each brace blocks 1 ordinary hull damage. Special cuts and attacks can bypass brace. Brace resets at settlement; raft warmth does not require spare brace in this voyage.",
        ],
      },
    ),
    spread(
      "orders",
      "Orders",
      {
        title: "Make a play",
        notes: [
          "The helm assigns a swimmer. Friends can volunteer. Each sailor plays once per watch, in any human order; bots play after the humans. The water and raft faces have different effects.",
          "Select a tool and use the red order, or drag it to the order. Pay with held rations. Crew actions use your turn but retain your cards. Share a ration warms the chosen sailor by 2.",
        ],
      },
      {
        title: "Set the course",
        notes: [
          "Select a course to review its settlement, then use Set course to commit. Friends select a course and use Raise flag to recommend it, or Lower flag to withdraw. A flag does not commit a course.",
          (version >= responsibilityRulesVersion
            ? "The helm commits except at the grip, locker and undertow, where a human swimmer owns the course. A bot swimmer leaves it to the helm."
            : "The helm commits the course.") +
            " A fatal course needs a separate final review.",
        ],
      },
    ),
    spread(
      "departure",
      "Departure",
      {
        title: "Salvage & bearing",
        notes: [
          (table
            ? "Select one supply, then Take the named supply."
            : "Activate a supply to take it.") +
            (version >= 2
              ? " Two copies of its equipment join the shared deck, not your hand."
              : " This voyage uses fixed equipment choices."),
          version >= navigationRulesVersion
            ? (table
                ? "Select a bearing on the chart, then Set bearing."
                : "Activate a bearing to set it.") +
              " The helm fixes the route for the whole voyage. Compare shelter, supply, hull risk and later encounters."
            : "This archived voyage has no bearing selection. The encounter order is dealt at departure.",
        ],
      },
      {
        title: "Keep your tools",
        notes: [
          version >= 2
            ? "Each sailor starts with two cards. A normal equipment play discards the card and draws a replacement. When the draw pile runs out, shuffle the discard pile. Crew actions keep your hand."
            : "Equipment choices depend on the sailor and position. Crew actions do not spend an equipment card.",
          version >= equipmentRulesVersion
            ? "Refit a tool for 1 extra held ration to retain it. Water Sounding line + raft Storm lantern give 1 bonus brace; water Boathook + raft Snatch block restore 1 bonus hull. Either play order works."
            : "This voyage has no paid tool retention or equipment pair bonuses.",
        ],
      },
    ),
    spread(
      "crew",
      "Crew",
      {
        title: "Crew duties",
        notes: [
          (version >= 19
            ? "A signature has one use per voyage."
            : "This voyage has no signature actions.") +
            (version >= professionRulesVersion
              ? " A profession has two uses. Both use your turn, retain equipment and need the printed position and stock."
              : ""),
          "Open Signals to request warmth or brace, or offer a ration." +
            (version >= responsibilityRulesVersion
              ? " Announce a plan with a position or warmth target. Flags are not reservations or plays."
              : "") +
            (table
              ? " Raise flag sends it; Lower my flag withdraws it."
              : " Select a flag to send it, or activate the same flag to withdraw."),
        ],
      },
      {
        title: "Friends & controls",
        notes: [
          "A private invite link restores a friend's seat. The helm can let a bot cover a decision or pass an unattended helm to a joined friend. Helm transfer does not change anyone's hand or seat.",
          table
            ? "Tab or Shift+Tab moves focus. Enter or Space activates. Escape cancels a selection or closes a prompt. F2 opens the ledger. Entries records public plays and results."
            : "Use Tab to move focus and Enter or Space to activate. Entries records public plays and results. Only your own hand is visible.",
        ],
      },
    ),
  ];
  if (version >= 9)
    pages.push(
      spread(
        "finds",
        "Finds",
        {
          title: "Stow the find",
          notes: [
            "Haul the drifting locker to recover a find after surviving the watch. The route costs extra swimmer cold. Replace one card or leave the find; the swimmer alone chooses." +
              (table
                ? " Select an order, review the hand, then confirm."
                : " Activate the chosen replacement or leave order."),
            version >= rigRulesVersion
              ? "Or spend 1 held ration and the find to install one permanent fitting. Copper ribs block 1 ordinary hull damage; lee screen prevents storm exposure; cradle adds 1 ration to a route already recovering supplies."
              : "A locker find can replace equipment, not add a third slot. This voyage has no permanent fittings.",
          ],
        },
        {
          title: version >= 18 ? "Cut the strap" : "Keep the hand",
          notes: [
            version >= 18
              ? "At the undertow, keep the gear for 1 extra cold, or cut the strap for normal exposure. Cutting permanently reduces the swimmer's hand from two slots to one."
              : "Leaving the locker keeps both cards. The find is not a free draw or an additional hand slot.",
            version >= 18
              ? (table
                  ? "After surviving, select one card to sacrifice and confirm it."
                  : "After surviving, activate the card to sacrifice.") +
                " No replacement is drawn." +
                (version >= pursuitRulesVersion
                  ? " Cutting also ends active pursuit and avoids that watch's pursuit penalty."
                  : "")
              : "The next watch begins with the retained or replaced equipment.",
          ],
        },
      ),
    );
  if (version >= 6)
    pages.push(
      spread(
        "encounters",
        "Encounters",
        {
          title: "Read the sea",
          notes: [
            version >= counterRulesVersion
              ? "At the second wake, ring Wreck bell, strike Caulking iron, or Lash and knock from the raft to open Haul in on the echo. It spares the hull and reduces swimmer exposure by 1. The printed card cost still applies."
              : "At the second wake, ring Wreck bell from the raft to open Haul in on the echo. It spares the hull and reduces swimmer exposure by 1. The card's cold cost still applies.",
            ...(version >= 7
              ? [
                  `At the bell buoy, two knocks before the bell mark the true chain: 1 extra cold and ${modern || version < 12 ? 2 : 3} rations. Bell first: ${falseBellExtraCold(version)} extra cold and ${modern ? "no rations" : "1 ration"}.`,
                ]
              : []),
          ],
        },
        {
          title: "Under the raft",
          notes:
            version >= 8
              ? [
                  (version >= counterRulesVersion
                    ? "Set Sounding line or Sea anchor, or rig by hand from the water. Use Boathook or Snatch block from the raft, to pry it loose. Cutting a timber costs "
                    : "Set Sounding line from the water and Boathook from the raft to pry the creature loose. Cutting a timber costs ") +
                    gripCutDamage(version) +
                    " hull even with brace. Hauling the swimmer adds cold; read the course forecast.",
                  version >= creatureRulesVersion
                    ? "The bearing sets the pursuing creature. Use its named raft counter or meet its brace threshold. The Pursuit chapter lists all three."
                    : version >= pursuitRulesVersion
                      ? "Pursuit follows later watches. Keep 1 brace to hold it back, or the next swimmer risks extra cold. Ring Wreck bell from the raft to divert it permanently; the play gives no brace."
                      : version >= 10
                        ? "The creature can follow the raft to the reef. A raft Wreck bell diverts it; crossing on the echo costs 1 hull even with brace."
                        : "Read each legal course forecast for the exact settled hull and cold.",
                ]
              : [
                  "Read the legal course forecasts. The printed readings include the current route costs and swimmer exposure.",
                ],
        },
      ),
    );
  if (version >= encounterIdentityVersion)
    pages.push(
      spread(
        "coast",
        "Coast",
        {
          title: "Wrecks and shoals",
          notes: [
            "At the wreck field, leave one spare brace after blocking the swell to catch a ration.",
            "At the shoal, take the lee to warm the raft or Wade through the shallows: spend all brace and reduce the swimmer’s base cold by one.",
          ],
        },
        {
          title: "Signal from the pier",
          notes: [
            "At the abandoned station, a raft Storm lantern or Raise the pier signal (take 1 cold) prepares a mark.",
            "Commit Signal from the pier and survive to mark the channel. A diverted creature lantern cannot also signal.",
          ],
        },
      ),
    );
  if (version >= creatureRulesVersion)
    pages.push(
      spread(
        "pursuit",
        "Pursuit",
        {
          title: "Hold back pursuit",
          notes: [creatures.maw, creatures.mimic].map(
            (c) =>
              `${c.name}: keep ${c.brace} brace to hold it back. ${c.threat} Divert it with ${c.counterName} from the raft.`,
          ),
        },
        {
          title: "Divert the creature",
          notes: [
            `${creatures.choir.name}: keep ${creatures.choir.brace} brace to hold it back. ${creatures.choir.threat} Divert it with ${creatures.choir.counterName} from the raft.`,
            "A counter replaces the normal card benefit but keeps its printed cost. The Mimic takes held ration before recovery. Cutting the gear strap also ends pursuit.",
          ],
        },
      ),
    );
  pages.push(
    spread(
      "crossing",
      "Crossing",
      {
        title: "Reach the cutter",
        notes: [
          version >= scoutRulesVersion
            ? "On tide VI, play Sounding line as swimmer to mark the channel. Forcing a landing risks hull, but the raft crew shelter low; spare brace warms them. Scouting the reef avoids extra swimmer cold and swell damage but spends all brace on the line; the raft is exposed unless fitted with a lee screen."
            : version >= 3
              ? "On tide VI, play Sounding line as swimmer to mark the channel. Following the marked channel spares the hull. Forcing a landing risks hull; scouting the reef adds cold. Compare the settled readings."
              : "Brace before the last tide or choose the swimmer route at its extra cold cost. Compare the settled readings.",
          version >= finaleRulesVersion
            ? "At the iron breakwater, choose the hull route with 2 brace to secure the tow cable. At the false light, choose the swimmer route with 1 brace to find the true signal. In the long swell choose the swimmer route to time the current."
            : modern
              ? "Survive the outer breakers before a separate crossing. The helm assigns a new swimmer and everyone gets another play. The final crossing adds no routine ration."
              : "Surviving the seventh watch rescues all three sailors.",
        ],
      },
      {
        title: charter ? charter.name : "The last watch",
        notes: [
          version >= finaleRulesVersion
            ? "Prepared crossing costs: tow cable 1 hull for 1 less exposure cold; true signal 1 held swimmer ration for 2 less cold; current 2 brace for 1 less cold. Ordinary courses remain available."
            : "The actual settled hull and cold decide rescue. The forecast includes extra route costs; a legal course need not be a safe course.",
          charter
            ? `Charter: sail ${courseInfo(charter.course)?.name}. ${charter.objective} A rescue still counts if the charter is missed.`
            : version >= finaleRulesVersion
              ? "A sealed contract fixes the deal and adds an objective, not a restriction on courses. Rescue and charter success are separate. Choose a contract at the harbour before departure."
              : "The Entries book records the actual outcome and public plays.",
        ],
      },
    ),
  );
  return pages;
}

export function manualPage(v: GuideVoyage & { mode: string; tide: number }) {
  const topic =
    v.mode === "salvage" || v.mode === "chart"
      ? "departure"
      : v.mode === "recover"
        ? "finds"
        : v.tide >= 7
          ? "crossing"
          : v.mode === "event" || v.mode === "cards"
            ? "orders"
            : "survival";
  return Math.max(
    0,
    playingGuide(v).findIndex((page) => page.id === topic),
  );
}
