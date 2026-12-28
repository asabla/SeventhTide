---
name: seventh-tide-game-art
description: Author and verify Seventh Tide woodcut scenes, animated creatures, equipment prints, portraits and ledger illustrations.
---

# Produce game artwork

Read the [raft watch guide](../../../art/README.md#raft-watch), the [living woodcut guide](../../../art/README.md#living-woodcut) and the [decision checks](../../../docs/ux.md#read-the-table). Capture the affected state in the running game. Identify who can act, which object moves and what the player needs to see before committing.

1. **Sketch at play size.** Use the 1440 × 810 stage. Keep the immediate order on quiet paper, the threat near the swimmer and the hand in reach. Shrink the composition until the words disappear. Check the threat and the playable object by silhouette. Compare new directions with the same legal replay.
2. **Choose the source.** Use the [raft scene](../../../web/game/raft/sea.ts) and [full-colour pieces](../../../web/game/raft/pieces.ts) for boarding, card play and course selection. For the other scenes, edit the [woodcut layers](../../../web/game/woodcut/world.ts) for scenery and [tool prints](../../../web/game/deck/tool-prints.ts) for equipment and supplies. Use the [tag layout](../../../web/game/deck/tag.ts) for the illustration, eyelet and separate live type. Preserve the same tool mark on both roles. Keep the printed supply distinct from the equipment it adds to the deck.
3. **Check the moving parts.** Give the jaw, lure, crew and rigging their own pivots and tight bounds. Check both ends of each motion and the overlap with the next layer. Change the pose on the shared clock. Repaint only when printed content changes. Verify the effect of a confirmed move with sound off and reduced motion on.
4. **Inspect bitmaps separately.** Check the source, small crop and tonal print of each portrait. Keep the face and working gesture recognisable. For a generated asset, record the prompt and full source in `art/` and export the smaller image into `web/assets/`. Check any shared image in the [ledger](../../../web/ledger.html) in its original colours. The former Blender deck and its exports are archived in `art/world/`.
5. **Verify in play.** Follow the [UX skill](../seventh-tide-ux/SKILL.md). Inspect the first frame, rest, selection, cancellation, commitment and result on a monitor and a landscape phone viewport. For rendering changes compare WebGL and Canvas. Check the edge-on turn, transparent corners, missing art, long names and smallest costs. Record the renderer, seat, viewport and any checks still outstanding.

Run the relevant checks in [AGENTS.md](../../../AGENTS.md). For print changes include `mise exec -- node --test tests/woodcut.test.ts tests/tool-prints.test.ts tests/shadow.test.ts`. Attach captioned evidence to the review.
