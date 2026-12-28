# The sixth tide

These studies isolate one watch. They use scripted outcomes so that the comparison stays repeatable. Only the game in `web/` can run a voyage or join a room. To inspect the studies locally, install the project dependencies and run `python3 -m http.server 5210 --bind 127.0.0.1` from the repository root. Open the links below from the served /exploration/ directory.

| Study                      | Question                                                     | Sources and production constraints            |
| -------------------------- | ------------------------------------------------------------ | --------------------------------------------- |
| [Overhead wreck](wreck/)   | Can the fracture in the raft direct the hand?                | [Art research](wreck/research.md)             |
| [Waterline](waterline/)    | Can the swimmer stay present through the choice?             | [Interaction research](waterline/research.md) |
| [Living woodcut](woodcut/) | Can the player see the threat below the raft before reading? | [Technical research](woodcut/research.md)     |

## What failed

At thumbnail size, the [old harbour](../docs/images/beacon-harbour.jpg) and [boarding](../docs/images/storm-boarding.jpg) have almost identical silhouettes. The setting changes behind three panels of text. On the [phone](../docs/images/beacon-plays-phone.jpg), players have to distinguish the effects of three earlier plays from nine future cold readings. The previous watch can disappear during that comparison. Give the player a stable comparison and keep the record available on demand.

## Precedents

The questions below are design interpretations of familiar games. They are separate from the documented implementation evidence. No third-party art, game code or sound is part of the studies.

| Reference               | What to examine                                   | A test on our raft                                         |
| ----------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| Balatro                 | The pause between a played card and a consequence | Can I match an impact to the tool that caused it?          |
| Inscryption             | Table objects with a role in play                 | Does the state of the line tell me who is exposed?         |
| Slay the Spire          | Visible intent                                    | Can I predict fatal cold before commitment?                |
| Darkest Dungeon         | The separation of a strike from a quiet formation | Can I identify the affected sailor with sound muted?       |
| Dredge                  | Dependence on a small light in a large sea        | Is danger legible in silhouette without blurring the hand? |
| Return of the Obra Dinn | Identity under severe value reduction             | Can I distinguish the bodies by pose with colour removed?  |
| Cultist Simulator       | Placement as a verb                               | Does a held object suggest where it can go?                |
| Wildfrost               | Forecasts attached to actors                      | Can I tell which cold value belongs to the swimmer?        |

The [Godot card framework preview](https://github.com/db0/godot-card-game-framework/blob/main/preview.png) shows an arced hand, a targeting arrow and an enlarged reading. The bottom corners overlap. Expose both prices before borrowing that economy of space. The [framework](https://github.com/db0/godot-card-game-framework#provided-features) supports straight and oval hands, focus, attachments and flips. These are separable choices. A touch player needs a stable place to tap again after a lift.

Community tooling provides useful production examples. [Steamodded](https://github.com/Steamodded/smods/blob/main/src/game_object.lua) distinguishes contrast and animation atlases. [BaseMod's CustomCard](https://github.com/daviscook477/BaseMod/blob/master/mod/src/main/java/basemod/abstracts/CustomCard.java) allows separate large and small backgrounds, orbs and banners. [InscryptionAPI](https://github.com/InscryptionModding/InscryptionAPI) separates appearance, stat icons and slot modifications. For Seventh Tide, budget the printed face, small piece and gameplay state separately. The examples describe tools. They cannot establish how much players enjoy a game.

## Comparison

Use the version 34 deal 43 with Mara, Ivo and Nell. Choose Ivo for the water. Select Sounding line, inspect the ration cost and draw a replacement. Compare the same alternatives. Pry it loose saves everyone, Cut a timber costs two hull and Haul the swimmer through takes Ivo to five cold. Verify who controls each order in the live game.

Inspect the same frames without introductions at 360 pixels wide, then at normal monitor size and in an 852 × 393 landscape viewport. Reject a design if the player needs hover, cannot tell who can commit, cannot find the immediate price, or can miss a lethal outcome. Weight identity and clarity at 25 points each, atmosphere and feedback at 15 each, mobile usability and cost of production at 10 each. Record the observed faults as well as the decision. Use the [human playtest protocol](../docs/playtest-v02.md) to investigate enjoyment.

## Decision

[Desktop comparison](../docs/images/study-concepts.jpg) · [Landscape comparison](../docs/images/study-concepts-phone.jpg) · [Revised selection](../docs/images/study-line.jpg)

Each author reviewed another study. These are judgements from the first still frames. The feedback score covers visible state changes. It does not measure animation time. The columns in the comparisons are woodcut, wreck and waterline. The rows show hand, selection and courses.

| Study          | Identity | Clarity | Atmosphere | Feedback | Phone | Production cost | Total |
| -------------- | -------: | ------: | ---------: | -------: | ----: | --------------: | ----: |
| Living woodcut |       24 |      20 |         13 |       10 |     7 |               7 |    81 |
| Overhead wreck |       18 |      19 |         12 |       13 |     7 |               7 |    76 |
| Waterline      |       18 |      20 |         14 |       10 |     7 |               7 |    76 |

The first implementation used the living woodcut. Even when the type disappears the viewer can follow the red line from the boat down to the swimmer and jaw. The tools hang in a separate space. Keep the sky clear for the current order. The first hand omitted Ivo’s cold. The revised hand names his cold and the selection warns that Mara reaches five before resolution. Preserve the wreck’s explicit changes and the waterline’s uninterrupted view of the swimmer. Vary silhouettes with each encounter.

The wreck places a portrait in a circular jaw. At small scale it looks like another gauge. The waterline had the strongest sense of exposure but hid the swimmer behind a selected card in the first crop. After adjusting the crop, its courses still read like captions. Check both issues again before accepting a new composition.

## Raft watch review

In the side view the decision, held tools and public readings were in separate parts of the frame. The first-person study put the hand at the near edge and left the middle timbers clear. Compare [the old view](../docs/images/woodcut-iron-maw.jpg) with [the hand on the raft](../docs/images/raft-watch.jpg) on deal 43.

The [monitor](../docs/images/raft-orders.jpg) shows why the swimmer survives one course and dies on another. Spare brace warms the raft crew. The [landscape phone](../docs/images/raft-payment.jpg) shows the separate payment targets. A second tap where the first order appeared cannot pay for the tool.

For the next review, start with the actual [watch artwork](../art/raft/README.md) and check the same legal replay on both screens.

The first Iron Maw had a complete face above the far rail. It looked small enough to fit on the raft. Its pose did not explain what the tools could release. The revised watch shows a section of a spiral in the sea and separate arms over the timbers. Check that the [grip remains when both tools are set](../docs/images/raft-orders.jpg). The crew still has to choose a course.

On deal 43, compare the next watch after [prying loose](../docs/images/raft-release.jpg) and [cutting a timber](../docs/images/raft-pursuit.jpg). Both save the swimmer. Prying loose preserves all five hull points and clears the Maw. Cutting costs two hull and leaves the spiral visible beyond the raft.

## Reading a course

The old grip choices repeated one shelter message across three small equipment crops. The timber cut used the ordinary hull illustration. Compare the [new course cards](../docs/images/raft-decision.jpg) at phone size. Identify the rope, axe and swimmer before reading the titles. The two bindings on the arms indicate that both tools are set. The Maw still holds the raft.

On the [final warning](../docs/images/raft-warning.jpg), the selected course and the name of the chooser stay visible. A second tap in the original review position cannot accept the loss. Reconsider returns to the selected card. Check the [four-course crossing](../docs/images/raft-crossing.jpg) too. There the shelter differs between routes and must stay on the affected cards.

## The deck at night

On deal 43 the three pale blocks drew more attention than their illustrations. The small pictures also gave the axe and the rope the same outline. Compare a wide row with a close fan at phone size. The close fan leaves room at both sides for the arms and puts the axe head, the coiled arm and the reaching fist against separate fields of colour. Check the [boarding fan](../docs/images/raft-boarding.jpg) and the [courses](../docs/images/raft-orders.jpg) at the same scale. The characters and tools keep their original art under an engraved impression. The courses carry the same live numbers through selection and final review.
