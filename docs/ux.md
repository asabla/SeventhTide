# Seventh Tide UX

Seventh Tide is a game for friends playing from separate screens and for one player with bots. Each player sees their own hand, the crew’s public condition, and the cards played this tide. Review from the seat affected by the change. Use a guest seat as well as the host when a change affects what friends see or do.

Design the Phaser table for a desktop monitor. Use a fixed world scaled to the window. The separate semantic ledger is the narrow-screen and accessible alternative. Review both whenever the shared interaction changes.

## Engine presentation

Use sprites, textures, canvas text, pointer hit areas and tweens inside the game scene. Do not position HTML over the game surface. Retain the semantic ledger as the alternate view, wired to the same action callbacks. Use a single world-coordinate layout for the table and keep the log, hand, tray, crew tools and played cards separate. Move and turn over the cards when dealing, raise them when selected, and return invalid drops to the hand. Use restrained wave and rain movement and follow the reduced-motion preference.

## Design from the raft

Start from the latest design the user approved. Open the matching state in the running game and look at the whole screen. Older review screenshots can show how a feature evolved. Use the current approved design to make decisions about placement, materials, type, scale, and spacing.

| Surface               | Design                                                                                                                                                    |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hand and played cards | Use the illustrated, parchment card face. Show the effect and cost on the choice. Carry the same illustration into the public play.                       |
| Play tray             | Keep the wet metal tray focused on committing the local sailor’s choice. Put public plays on the table outside the tray.                                  |
| Ship’s log            | Use ruled paper, ledger typography, and ink annotations. Keep condition and crew callouts here. Retain the same materials and hierarchy at narrow widths. |
| Header tools          | Use the illustrated objects beside the wordmark for secondary interactions such as entries, rules, and signals.                                           |

Give the tool rail its own space beside the hand. Use round crew portrait tokens when the player chooses who receives a ration. Give Cancel the same readable type and hit area as other prompt controls. Distinguish card flavor text, rules effects, costs, and unavailable warnings. Carry the same tool marker into the public play. When the sailor at the helm has played and a friend is still waiting to act, ask whether to wait or let a bot cover that turn.

Keep each sailor’s pose, tools, and setting visible in their portrait card. Use a close crop of the same artwork for the ration and signature markers. Show the signature’s required position and spent state on the boarding portrait.

Give each encounter its illustrated route choices at the center of the raft during resolution. Put the choices ahead of the record of played cards. Guests see the choices and their costs while the sailor at the helm decides. Place each guest’s named pennant below the cost of the route they recommend. During boarding, let the sailor at the helm choose a swimmer from the crew portrait cards. Show the player’s equipment below the crew. Keep the latest tide recap in Voyage entries and mark the current phase with a knot on the header rope.

Show persistent creature pursuit in the sea scene and the tide forecast. Preserve the encounter’s own illustration during route resolution. The wake and low audio tones intensify when the creature closes in. The forecast explains the next exposure cost and Voyage entries record how the crew held it back or lost it.

When a route leaves an equipment choice to the swimmer, keep the encounter art in view. Show the available equipment on its usual card faces in the swimmer’s view. The rest of the crew sees who is choosing.

Use the same crew portraits on the launch table, in the room, and when choosing the swimmer. Put solo play and the two invitation options on the launch table. In a room, show which sailors have joined, which seats are open, and which ones are bots. Place the invitation on its sailor’s portrait card. The sailor picker uses the same portrait cards. Put raft and water signatures on separate sheets. Show each signature’s effect and cost and whether the sailor is already aboard. The launch table can swap any of the three seats. In a room, friends can change their own sailor before launch.

Print crew actions on the card below a ruled line. Let players select the portrait or its action label when assigning or changing a sailor. Outline the card for keyboard focus. Mark the active roster sheet with an ink rule.

Keep the final encounter’s illustration visible behind a loss. The final entry explains what happened. After a multiplayer voyage, put the clasp for sailing again on the final entry. The host or current helm can prepare the next voyage and leads it. Other friends can join from the final entry. Keep the result visible until each player chooses to leave or join.

If the sailor at the helm is away, ask the remaining crew whether to take the helm or keep waiting. Use the same prompt surface as bot cover in all active phases, including salvage, boarding, and route resolution. If the player chooses to wait, leave the table playable and place the reopen control below the Ship’s log. After a handoff, indicate who has the helm in the Ship’s log.

Reuse the closest approved surface before making a new one. Inspect illustrations at the actual rendered size against the nearby card art. A new asset must read clearly in its crop and depict the action it represents.

## Verify in the running game

1. Capture the starting state when correcting an existing interaction. Save enough of the board to show the surrounding layout.
2. Run the normal player flow at a desktop width and a phone-width browser viewport. Check the placement, material, typography, art crop, and text at normal zoom. Scroll wherever the player needs to scroll.
3. Perform the changed interaction through its result. Where applicable, check idle, selected, opened, committed, and unavailable states. Check dismissal, focus, and keyboard operation for disclosures and dialogs. Verify that nearby interactions such as an already selected card still work.
4. Compare the final views with the approved reference and correct mismatches. Capture the final decision and its result in screenshots or a short recording.
5. Put the visual evidence in a PR comment. Caption each view with the seat, state, and interaction it demonstrates. State any state or viewport that could not be checked.

Record browser viewport checks as such. Test results and simulation runs verify logic. The review images and exercised browser flow verify the player experience.
