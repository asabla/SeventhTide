# Seventh Tide UX

Seventh Tide is a game for friends playing from separate screens and for one player with bots. Each player sees their own hand, the crew’s public condition, and the cards played this tide. Review from the seat affected by the change. Use a guest seat as well as the host when a change affects what friends see or do.

Design the game for a desktop monitor. The separate ledger is the narrow-screen and accessible alternative. Do not reproduce the ledger’s layout in the game scene.

## The abyss table

The desktop game is an original illustrated card table over a candlelit nautical chart and dark Atlantic current. Use the deep ink sea, worn parchment, verdigris metal, and burnished copper. Do not put a perspective photograph of a wooden table behind a web layout. Use the chart, printed parchment, and etched metal as physical materials. Use Alegreya for narrative and card titles, and Barlow Condensed for instruments, costs, and compact readings. Keep art and type readable at actual card size. Preserve Seventh Tide’s maritime horror identity rather than copying another game’s assets or interface.

| Game surface     | Design                                                                                                                                                                                                                                                                                                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Instrument rail  | Circular hull gauge, inset brace reading, segmented cold meters, portrait badges, rations and signals. Briefly pulse a reading when its value changes.                                                                                                                                                        |
| Encounter cut-in | A painted scene fades into the sea. The title, forecast and relevant creature or clue remain legible.                                                                                                                                                                                                         |
| Shared tableau   | The local player occupies the center; the two other sailors occupy flanking slots. Waiting sailors show decorative card backs, never their private equipment. A committed card travels into the tableau, and public plays reveal their actual effects.                                                        |
| Private hand     | Cards form a shallow physical fan at the bottom. Deal from the equipment deck, turn the card over, lift and straighten it on hover, raise a selected card, and return invalid drops to their original pose. Illuminate the central slot when a card is selected; activate the slot or drag into it to commit. |
| Crew actions     | Distinct metal medallions, not equipment cards. Selection and commitment use the same clear interaction as the hand. Use portrait tokens for ration targets.                                                                                                                                                  |
| Route choices    | Illustrated fate plates with aligned hull, cold and ration forecasts, risk warnings and guest recommendations. Put the encounter choices ahead of the record of played cards.                                                                                                                                 |

Use the same portrait cards during crew setup and boarding. Show the sailor’s signature, required position, spent state, and baseline projected exposure separately from the signature effects. In a shared room, show joined or open seats and private invitations. Provide a game prompt for bot cover and helm handoff during every relevant phase. Let the player wait and reopen the prompt from the instrument rail.

Recovery displays the found item and the available equipment as physical cards. Show both role effects and retain the encounter art. The ending uses a staggered portrait reveal to show each sailor’s condition, the result and the next voyage action. Entries and rules open as an illustrated two-page ship’s logbook. Keep persistent instruments in place during phase transitions.

Use short, purposeful animations. Effects must never delay legal state progression indefinitely. Respect reduced motion. Keep new sprites and presentation logic separate from rules and render only the local player’s authorized hand. All game input goes through the session rather than invoking hidden HTML controls.

## Verify in the running game

1. Capture the starting state when correcting an existing interaction. Save enough of the board to show the surrounding layout.
2. Run the normal player flow at a desktop width and a phone-width browser viewport. Check the placement, material, typography, art crop, and text at normal zoom. Scroll wherever the player needs to scroll.
3. Perform the changed interaction through its result. Where applicable, check idle, selected, opened, committed, and unavailable states. Check dismissal, focus, and keyboard operation for disclosures and dialogs. Verify that nearby interactions such as an already selected card still work.
4. Compare the final views with the approved reference and correct mismatches. Capture the final decision and its result in screenshots or a short recording.
5. Put the visual evidence in a PR comment. Caption each view with the seat, state, and interaction it demonstrates. State any state or viewport that could not be checked.

Record browser viewport checks as such. Test results and simulation runs verify logic. The review images and exercised browser flow verify the player experience.
