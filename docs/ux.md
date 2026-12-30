# Seventh Tide UX

Design for one player with bots and for friends on separate screens. Each player sees their own hand, the crew’s public condition and confirmed plays. Use one landscape game for a monitor and a phone. Keep the same decisions and input targets on both. In portrait orientation offer rotation and the [accessible ledger](../web/ledger.html). Preserve the voyage through a resize.

## Read the table

Before drawing, identify the sailor who owns the decision, the object in reach, the consequence and the order that commits it. Draw the scene without text. At thumbnail size, point to the threat and the playable object. Restore the labels and check the smallest price at the actual phone size. A new recruit should be able to explain what a second tap will do.

Use the [raft](../art/raft/README.md) for a watch. Carry the [night palette](../art/README.md#night-at-sea) from the harbour through salvage, chart, recovery and landfall. The [sixth tide studies](../exploration/README.md) compare three compositions with the same decision. Use earlier captures to identify problems. For a new direction, compare distinct compositions with the same legal replay.

- Keep the centre of the raft clear for the current decision. The water shows the scale of the Iron Maw. Keep the arms on the raft while the crew rigs tools. Only a confirmed release can clear the grip. Put the hull and brace readings near the lantern and the books in the upper right.
- Keep the sailor portraits on the raft as the hand arrives. Mark the swimmer. Frost on a portrait and split timber show damage. Keep the numbers legible without these effects.
- Fan the local hand towards the compass. Keep names, effects and prices clear of the gilded corners and adjacent cards. Use the same illustrations for confirmed plays. Leave space for the receipt below the courses.
- Keep cues legible without colour, hover, motion or sound. Check [contrast](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/102) against the brightest part of the art. Preserve [context](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/114) while reading details. Limit [motion](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/117) near stationary text.

### Decision density

Keep the current decision and its irreversible consequences on the table. Use deliberate inspection for detail. Opening a reference must preserve a valid selection.

| Phase    | Primary action                  | Always visible                                           | Inspect on demand                         |
| -------- | ------------------------------- | -------------------------------------------------------- | ----------------------------------------- |
| Harbour  | Assemble the crew and depart    | Goal, failure thresholds, human and bot seats            | Roster, practice, contracts, journal      |
| Salvage  | Take one supply                 | Immediate hull, cold and ration changes                  | Future equipment roles                    |
| Chart    | Set a bearing                   | Benefit, risk, pursuit, counter and charter              | Preparation and crossing terms            |
| Boarding | Assign a swimmer or volunteer   | Baseline cold, warmth needed, rations, public water plan | Own equipment, crew skills and raft plans |
| Hand     | Select a tool or crew order     | Cost, public plays, danger and conditional course status | Watch notes, recipients and refit terms   |
| Course   | Compare, preview and confirm    | Owner, legal forecasts, locked choices and losses        | Course details and last watch             |
| Recovery | Keep, replace, install or leave | Find, authorised hand, permanent costs                   | Target and fitting effects                |
| Ending   | Review or sail again            | Actual loss or rescue, crew condition and cause          | Final receipt, alternatives and journal   |

### At the harbour

Distinguish a portrait swap from departure. Show how to sail solo and how to invite friends. Keep the roster legible and the selected charter visible in the lobby. Reuse the same faces at boarding. Show the rescue goal, fatal thresholds at watch end and both stages of the finale when applicable.

Practice is optional. The opening drill uses the selected crew. The crossing drill uses a recorded voyage with a fixed crew and rules version. Use real legal choices and show the confirmed settlement. Allow retry and exit without changing the saved voyage, journal or chosen roster. The field manual opens at the current phase and describes the active rules version. The ledger and table share the rule text.

Keep the labelled anchor beside the bell and logbook from lobby to final crossing. Confirm leaving before discarding progress. Preserve a pending choice on cancellation. Distinguish the host’s pause, transfer and permanent end from a guest leaving. Require a second decision to delete a shared save.

### Decisions on the deck

**Salvage and bearing.** Only the helm can take a supply or set a bearing. Separate immediate supply effects from the two copies added to the shared deck. Give the player one tool to inspect with its raft and water roles. Lay one chart on the raft. Link each landmark to the rescue cutter and print its benefit and risk below it. Let every seat inspect any route. A second tap clears the preview. Only **Set bearing** commits it. Show the pursuer and counter beside this order. Open **Bearings** at the selected landmark for preparation and optional crossing costs. Warn if a bearing conflicts with a charter, and keep it legal. Hide the encounter order.

**Boarding.** Separate current cold from the baseline after exposure. Show the warmth required to stay below five or the remaining margin. A critical baseline still permits a legal assignment. Keep skills, plans and the local hand available for inspection. Distinguish the sailor’s signature from profession charges, including position, cost and uses left.

**Play.** A tap selects a card. Tapping the same card cancels it. The named order and a valid drop lead to the same decision. Keep the grip offset until the card enters the drop area. Return invalid drops. Show the complementary role and bonus for a pair. Keep crew actions in a stable order. Give blocked actions a reason and skip them in keyboard navigation.

Show the recipient or payment before commitment. A refit compares drawing a replacement with retaining the tool. Show each actual ration cost and the remaining stock. A blocked retention shows the missing requirement. Keep the replacement private until drawn. Show the confirmed cost, retention and completed pair in public play.

**Pressure.** Identify gripping, following, closing, held, crossing and diverted states in Watch notes. Preserve the bell order, channel clue, position, brace requirement and raft counter. A preparedness cue never proves survival. Distinguish a warning with plays outstanding from the exact last legal play. State when another authorised play might keep a course open. Never reveal a private tool or an undiscovered find.

**Lantern Mimic.** The port lamp stays on the raft. Its copy hangs over the opposite rail. Keep the copy close during a grip, dim it when brace holds and remove it when the crew draws the creature away. A swimmer risks a held ration or extra cold. Keep that risk separate from base exposure. A course shows the theft separately from supplies the swimmer finds. Use the accepted result for the loss on the next watch.

Replay the [creature histories](../tests/fixtures/creature-reactions.ts) with rules 34. Start before the last swimmer choice. In `grip-ready`, send Ivo and play Boathook. Compare the three courses and pry the Mimic loose. In `mimic-counter`, send Nell and play Storm lantern from the raft. In `mimic-attack`, send Nell and play Drift net. Follow the chain to see Nell lose one of two held rations and recover two. Repeat with Hatch cover to check the ward.

**Course.** Lay out the legal courses side by side. Give locked alternatives their own space below the cards with the unmet requirement. They have no selectable target or invented forecast. Keep the named chooser, final hull, cold for all three sailors, swimmer, supplies and danger readable throughout the reveal. Preserve the selected course when the pointer leaves it. Course details must explain hull pressure, protection, brace used and spare, exposure, shelter and supplies. Restore the comparison after inspection.

A lethal course requires a separate prompt with reconsideration as the safe action. If no course saves the crew, keep every legal option and show its specific loss. Check the latest authoritative state before accepting a fatal order. A warning cannot remove a legal choice.

**Recovery.** Keep the public find apart from the swimmer’s hand. Distinguish duplicate cards. Show both tool roles, held rations and the resulting hand before the named order. A fitting consumes the find and one held ration without replacing a hand slot. Show the reason when unavailable. Leaving a find keeps the hand. A confirmed undertow sacrifice permanently reduces two slots to one and has no replacement draw. Keep the leave action clear of the confirmation target. Other seats see only the public find or waiting notice.

### Friends and authority

An invitation, an open seat and a joined sailor have different meanings. A joined sailor can be offline. Identify the responsible sailor, any bot and a human covered for a decision. A helm transfer changes authority independently of seat ownership. Let a player defer and reopen the handoff prompt.

Signals are public requests, offers or plans. Distinguish a volunteer from an assignment and a bot plan from a committed play. Preserve the target and position. Clear incompatible plans on assignment, fulfilled plans on play and watch flags on settlement. A course flag recommends a choice to its owner. Only that owner can commit it. A local draft survives a recommendation update and clears when the owner or watch changes.

Bind each order, including a delayed drop, to the decision the player saw. Discard stale orders on state changes. Render the authorised view from the session. A hidden ledger control must never drive the game. Keep invitations and other private information out of public receipts.

### Review the crossing

Use the active rules version, including archived exposure values and mechanics. Show the approaching storm and next baseline before commitment. Distinguish the seventh tide’s breakers from its final crossing. The preparation condition, optional crossing payment, channel mark and creature counter are separate. On a surviving approach show whether the crew prepared the crossing. Assign the swimmer again and reset brace. Show the exact held rations or brace needed. A prepared cable can still cost the last hull.

- From version 32, Force a landing holds raft cold and uses spare brace for warmth. Scout the reef uses all brace on the line. Baseline swimmer exposure still applies. A lee screen can protect the raft. Show the actual forecast even when it predicts loss.
- From version 33, the grip needs a line or anchor in the water and a hook or block on the raft. Preserve the manual rigging order. The second wake can be diverted from the raft by the bell, iron or Lash and knock. Keep these local counters separate from pursuit.
- From version 34, name each ordinary course and give one tactical clue. Show the wreck catch, shoal shelter versus wading relief, and spent brace when applicable. A station signal prepares a chance to mark the channel. The mark changes only after surviving the pier course.

### Settlement and departure

Show the confirmed course and change in hull and cold at the next watch. Keep the complete account in Logbook, including protection, gains, spending, thefts, creature pressure, recovery and fittings. Preserve opposing changes even when their sum is zero. Use the actual crossing name for the last entry.

Distinguish rescue, narrow rescue, zero hull, fatal cold with an intact raft and combined loss. A sailor below five cold still shares a failed voyage. Never invent individual rescues. Use the final confirmed position for any review of alternatives. Separate charter completion from rescue. A charter is an optional objective and cannot restrict orders.

Same deal retains seed, rules, sailors and charter with a new run identity. Fresh deal uses a new seed and current rules and removes a fixed charter. Preserve the old report. In a room the helm or host prepares the new voyage. Friends join from their reports. Wait for those seats and lock the roster for a same-deal lobby.

## Motion and sound

Use one clock per public transition. A menu, repeated poll, restored voyage or practice reset must not replay impacts. Movement must never authorise, delay or advance an order. The following times describe the current implementation.

| Event                                     | Timing                                                                                                            | Check                                                                                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| [Deal](../web/game/deal.ts)               | 310 ms per card, 54 ms between starts                                                                             | Turn only a newly dealt card. Show its face immediately with reduced motion.                                                |
| [Play](../web/game/motion-plan.ts)        | Local contact at 0 ms. First remote order at 210 ms or equipment at 295 ms. Stagger remote arrivals by 160 ms.    | Keep contact separate from the resource impact. Allow 680 ms from the start of resource movement and 65 ms between effects. |
| [Reaction](../web/game/encounter-view.ts) | A confirmed attack starts after 120 ms and lasts 830 ms. A prepared counter starts after 120 ms and lasts 610 ms. | Check the jaw, lure or singers at rest and at the peak. Keep a missed counter distinct from a confirmed loss.               |
| [Receipts](../web/game/deck/feedback.ts)  | The play reveal lasts up to 3400 ms. The next watch summary lasts up to 2600 ms.                                  | Protect locked requirements, offers and active targets. Leave the full account available for review.                        |

Use the navy compass back for the deal. Keep the crew strip clear during the turn. Match a lift or a return to the card position. A rejected drop gets one rejection sound. A direct drop sounds at the order. The refit and sailor choices have their own page sound. Public effects follow the printed receipt. Centre the cue when a locked course takes that space.

Keep sound opt-in with local foley, sea and score levels. Confirm the audible bell order matches the printed clue. Separate shelter, blocked swell, exposure, supply gain and spending. Use the same confirmed changes for audio and print. The sea follows the public watch and creature pursuit has a separate cue. With motion reduced, keep the same readings, choice and outcome. Silence must preserve every essential clue.

## Verify in the running game

1. Capture the initial decision, including the surrounding scene. Use [the same Iron Maw comparison](../exploration/README.md#comparison) to check a redesign. Compare the first frame, rest, selection, cancellation, commitment and result.
2. Check a monitor and a landscape phone at normal zoom. At 852 × 393 the stage scale is about 0.485. A 221 × 348 card occupies about 107 × 169 CSS pixels. Check the smallest price, long names, warnings, hover and keyboard focus at this size. No decision should require scrolling. The ledger may scroll.
3. Exercise tap, drag, second tap, switching tools, cancellation and keyboard focus return. Cancel active contact on rotation, resize, blur or pointer cancellation. Preserve a valid selection. Test muted and reduced-motion play.
4. For a rendering change inspect WebGL and Canvas. For room changes test host and guest on separate screens. Check a reconnect and a changed owner. Verify that every visible target still works through the transition.
5. Correct the defects, recapture the sequence and attach captioned evidence to the PR. Name the seat, viewport, renderer and decision. Distinguish emulation from a physical phone test. Record any path still unchecked.

Tests and simulations check logic. A visual review checks what the player can see and do. Use the [playtest protocol](playtest-v02.md) to investigate enjoyment.

### Compare the course illustrations

Use the [grip comparison](../exploration/README.md#reading-a-course) to check a course change. Read the pressure kind from the route breakdown. The hull order can cut a timber or take swell damage. When all routes have the same shelter and the forecast fits, show the shelter once above the cards. Keep each final cold reading on its card. Mark a fatal course with a pennant and the written loss. Keep the chosen card in the confirmation and give Reconsider the first keyboard position.
