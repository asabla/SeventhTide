# Waterline

The test asks whether the swimmer’s face and the rope can carry the decision. Put the eye at the edge of the raft. Hold the camera still. Give the player two pieces of damp printed stock and let the scene show who is at risk. The first light should land on his wet cheek, the second on the paper in reach.

## Evidence and limits

I searched Microsoft Learn and read the complete guidelines below. The game examples are Microsoft’s documented observations. The visual choices here are design hypotheses. They still need a comparative playtest.

| Source                                                                                                            | Finding                                                                                                                                            | Check in the encounter                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Xbox 109, objective clarity](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/109)   | Grounded keeps its objective available and gives a specific next action.                                                                           | Stop at the hand. Can a player say who is in the water and which tool can help? Keep that answer visible after a cancelled play.                                        |
| [Xbox 114, UI context](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/114)          | Forza Horizon 4 gives context for the focused operation. Players need to know what activation does.                                                | Select the line. Distinguish the effect of this play from the later watch forecast. Show both ration balances before committing. Separate preview from the fatal order. |
| [Xbox 117, visual distractions](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/117) | HyperDot allows players to stop its background movement. The guidance also discusses camera bob and the readability of text on moving backgrounds. | Keep camera and text fixed. Stop the squall and all transitions with the motion control. Test the decision without motion.                                              |
| [Xbox 101, text display](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/101)        | Glyph body height and declared font size differ.                                                                                                   | Inspect the smallest cost at the final render scale, including ascenders and descenders. Check the word “through” at the narrowest crop.                                |

The [prior hand](../../docs/images/beacon-hand.jpg) divides attention among the distant ship, sailor list, two cards, instruments and a warning. The [course reveal](../../docs/images/beacon-plays.jpg) repeats the same forecast for Mara and Nell in three columns. Hold that shared forecast in one place. Give each order the outcome that distinguishes it. Keep the fatal warning in words.

## Comparison

Use the same Tide VI situation in each concept. Mara has 4 cold and 4 rations. Ivo has 3 cold. Nell has 2 cold. The hull has 5. Choose Ivo, inspect the net, switch to Sounding line, draw a replacement, then compare courses. Reconsider the fatal route. Commit Pry it loose. Repeat with retention, the damaged hull and the fatal order. Compare with [the prior result](../../docs/images/beacon-result.jpg).

At 1440 × 810 and 852 × 393 landscape, capture boarding, idle hand, lifted tool, two prices, all three courses and settlement. At 360 px wide the face, wet grip and two tools should still separate. At actual size ask a fresh reviewer to point to the swimmer, predict the payment and identify the lethal order without a hint. Record incorrect answers, aborted gestures and accidental commits. A design review alone cannot establish that the game is fun.

## Art pipeline

The study reuses the project’s [swimmer and hand](../../art/README.md#something-under-the-raft), Iron Maw plate, crew scenes and equipment illustrations. All labels and costs remain live. Existing art is a stand-in. The swimmer in this painting is anonymous. A production shot needs the selected sailor’s hat, profile, hands and working clothes.

For a production scene, block the eye line and rope in Blender first. Render a 2:1 test plate with enough height for both crops. Keep a separate near rail, distant wreck, spray, grip and swimmer layer with the same camera and light. Mark the tow point, fingers, eyes and rope endpoints as registration anchors. Draw dedicated head and clothing variations for the actual swimmer. Retain the layered masters, camera and crop notes under art/. Export the opaque scene as WebP, masks as lossless alpha, and keep the live hand and text in the shared renderer. Limit foreground animation to independent spray and tension on the rope. Check edge halos against light foam and ink-black water. Compare a 2× downsample of each card to a simplified small print before choosing an export.

This is a fixed decision study. The full game still needs authenticated owner and guest tests, separate hands, deck recovery, reduced motion and both renderers. No changes to the rules or room session belong in this study.
