# A · Overhead Wreck

## Design question

Can a broken raft and the sailor's line show where the danger is before anyone reads a word? The prior [course comparison](../../docs/images/beacon-plays-phone.jpg) stacks three temporary results over three lists of forecasts. It also gives every course the same shape. Here the raft cuts the frame diagonally. A line connects the crew to the sailor in black water. The breach appears at the end of that line. The paper in reach stays bright.

## Evidence and decisions

- [Xbox Accessibility Guideline 117](https://learn.microsoft.com/xbox/accessibility/xbox-accessibility-guidelines/117) identifies moving backgrounds behind stationary text as a possible barrier. Use a fixed overhead camera, leave the readings still, and keep moving foam and wake away from them. Respect the system motion preference and let the player stop motion. Never time out the decision or its result.
- [Cataclysm: Dark Days Ahead, tileset documentation](https://github.com/CleverRaven/Cataclysm-DDA/blob/master/doc/TILESET.md#rotations) describes sheet offsets, separate foreground and background sprites, damage variants and the choice between pre-drawn and calculated rotations. Keep the rope attachment fixed relative to its owner. Isolate shadow, plank, break and foam so a change in hull can alter the actual silhouette. Keep lettering independent of these layers.
- [Godot, multiple resolutions](https://github.com/godotengine/godot-docs/blob/master/tutorials/rendering/multiple_resolutions.rst#mobile-game-in-landscape-mode) recommends accommodating different landscape aspect ratios through expansion and anchored controls. Keep the decision inside a central 16:9 frame and extend water into the additional width of the phone. Keep circular shapes round.
- [Godot, 2D antialiasing](https://github.com/godotengine/godot-docs/blob/master/tutorials/2d/2d_antialiasing.rst#introduction) identifies stair steps on diagonals and the cost of rebuilding complex geometry. Inspect the rope, diagonal splinters and teeth at the smallest scale. Cache static detail. Animate only the layers that move.

These sources support the interaction and production techniques. The overhead view, creature silhouette and palette are original design hypotheses. They require a playtest. The Godot guidance applies here as rendering advice only. The production engine stays Three.js.

## Motion study

Serve the repository as [described here](../README.md). Open the study and select Gather the crew. The comparison fixes Ivo as the swimmer. Inspect Drift net, then return to Sounding line. Put it back, select it again and compare the two ration prices. Preview a course, cancel, then confirm one. Try another repeats the comparison with the same ration balance.

The [hand](index.html?step=hand), [selection](index.html?step=select), [retention](index.html?step=retain), [forecast](index.html?step=course) and [survival](index.html?step=end) have direct links. This is a scripted, single-seat study. The Drift net branch ends at inspection. The prices and forecasts illustrate this watch only. Discard these scripted values when connecting the design to the live rules.

## Sprite sizes and export plan

At 852 × 393 the scale is 393 / 810. The figures below are expected CSS pixel sizes, rounded to the closest pixel before rotation. They do not measure text contrast, hit accuracy or usability.

| Piece                   | 1440 × 810 | 852 × 393 | Check at rest and in motion                                                                |
| ----------------------- | ---------- | --------- | ------------------------------------------------------------------------------------------ |
| Hand card               | 290 × 350  | 141 × 170 | Read both prices without lifting either card.                                              |
| Printed art             | 290 × 175  | 141 × 85  | Distinguish the hands on the float from the sailor pulling a line.                         |
| Ivo token including rim | 140 × 140  | 68 × 68   | Check that the rope enters behind the portrait and the jaw never crosses the cold reading. |
| Course tool             | 75 × 75    | 36 × 36   | Hide the names. Distinguish the lever, axe and fatal mark by shape.                        |
| Course order            | 741 × 116  | 360 × 56  | Select the fatal order. Read the name and consequence before confirming.                   |
| Smallest control height | 82         | 40        | Tap the motion switch and cancel on a landscape phone.                                     |

The study draws the maw and hull once into separate 2160 × 1215 surfaces from [seeded paths](art.js) and existing sea and oak plates. A small Canvas raster probe checked the tooth edge, rope, slat shadows and splinters at 864 × 486. The moving jaw pivots inside the right edge. The jaw recedes on survival. Cutting a timber changes the hull silhouette. The cold loss keeps the creature in place. The stroke on the line moves from slack to taut on selection. Stop movement with Pause motion or the system preference.

If selected, author the body, enamel, foam and bite shadow separately. Match one overhead camera and a cold upper-left key. Paint the near and far teeth at their final curvature. Bake static materials to WebP and preserve edges with alpha. Keep offsets, original bounds, pivot and draw order with the export. Trim clear pixels and pad atlas edges. Attach the line to the hull stud and the moving sailor. Draw cards, labels, warnings and controls above effects. Check the intact and broken exports in both renderers, including the first frame and a paused frame. Keep the source plates, scripts and export notes with the production art. No generated game textures or new dependencies ship in this study.
