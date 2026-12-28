---
name: seventh-tide-game-art
description: Create or revise Seventh Tide card illustrations and sea-scene artwork, from the original image and prompt through the optimized asset used in the game.
---

# Produce game artwork

Read the [art direction and source prompts](../../../art/README.md). Inspect the closest existing original and its in-game crop before generating a variation. Use the rendering or image-generation tool available for the task. Keep the object recognizable at its displayed size and keep card names, costs, and rules as live renderer text rather than embedding them in generated art.

Match the illustration to its use in the game.

- **Composition.** Block in the actual game camera and the occupied text area first. Inspect the art at the smallest rendered size. Keep faces, hands and tool silhouettes clear of the type and the edges. Plan a silhouette, light direction, pivot, occlusion and final pixel size for each piece. Compare the still frame and the maximum displacement against the same background. Reject straight seams in the horizon and extra ornament that competes with the choice.
- **Printed faces and fittings.** Follow the [engraving painter](../../../web/game/deck/engraving.ts). Keep the illustration, name, effect and price independent. Check the small sprite at display scale before approving the large print. Check the shortest and tallest cards, a long title, a selected portrait and the public play. Keep dial rims and rivets round at every width. Use live type for the order, cost and instrument reading.
- **Salvage cards.** The [deck painter](../../../web/game/deck/ink.ts) selects rows of `storm-salvage.webp` from top to bottom. The [ledger](../../../web/style.css) selects columns of `salvage.jpg` from left to right. Both use locker, canvas, spar in that order. Check two deals to see all three crops, including the equipment that reuses them.
- **Action cards.** Sound the depths and Haul the line each use a square JPEG. The [client](../../../web/app.ts) selects a CSS class from the move ID. The [card styles](../../../web/style.css) load the image. For a new illustrated action, check that its move displays the intended image and that the card text remains readable.
- **Sea scene.** Check [the WebGL world](../../../web/game/world/launch.ts), [the Canvas fallback](../../../web/game/world/painted.ts) and [the ledger sea](../../../web/sea.ts) separately. For mesh and transparent render changes, follow the [Blender instructions](../../../art/README.md#the-launch-and-the-abyss). Keep the source scripts, model and matching offline renders together. Inspect the first paint, the loaded scene and the landscape phone crop.

Save the full-resolution source in `art/` and record its filename and final prompt in the art notes. Put the smaller runtime export in `web/assets/` and connect it to the requested game surface. Follow the [UX skill](../seventh-tide-ux/SKILL.md) to inspect the image in context and exercise the interaction that uses it at desktop and phone viewport widths.
