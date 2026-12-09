# v0.2 human playtest protocol

> Status: recruitment and sessions pending. No human feedback has been collected. Simulation outcomes are not evidence of human preference or enjoyment.

Use this protocol to test whether the balanced voyage is understandable, fair, cooperative, and worth replaying. Do not use a simulation rescue rate as a human target.

## Minimum session set

Use the same candidate commit and rules version for all sessions in a round of testing.

| Session | Experience          | Configuration           | Task                                                                                          |
| ------- | ------------------- | ----------------------- | --------------------------------------------------------------------------------------------- |
| N1      | New player          | Solo with bots          | Start an unfamiliar deal, complete it without coaching, and choose whether to retry.          |
| N2      | New players         | Two friends and one bot | Complete an unfamiliar deal; explain decisions to one another without exposing private hands. |
| E1      | Experienced players | Three friends           | Try the same deal from N2 with different roles, then a fresh deal of their choice.            |
| E2      | Experienced player  | Solo with bots          | Try a charter, a failed voyage if encountered, and the same-deal retry.                       |

Each group should play at least one complete voyage. Do not direct players to win or lose, and do not manufacture a failed session. If a result category is not reached naturally, use an explicitly labelled legal replay checkpoint for an additional focused check. Test the landscape-phone presentation after the shared layout changes, not as a separate rules variant.

Ask participants to consent to observation. Record anonymous session IDs, rules version, seed, roster, seat count, selected bearing, and the result. Do not collect account details, recordings, or personal information without the participants' permission.

## Observer instructions

Give only the goal: get all three sailors safely to the cutter, with the raft intact. Do not explain the optimal route, suggest a specific card, or narrate the intended interface. Let the player use the game's help and ask questions. Record where the player first looked and what they thought would happen before they acted.

Stop and record a defect if the game cannot continue, repeats an already committed move, exposes another player's equipment, hides a required legal order, or disagrees with its confirmed resource reading. Do not silently repair the run. If a clarification is necessary to continue, record the exact question and mark it as prompted.

Observe:

- Departure: did the player know which bearing and salvage choice they were committing?
- Boarding: did they know who was swimming and why, including the cost of that position?
- Equipment and crew actions: could they predict the cost, trade, recipient, and whether their equipment would be kept?
- Crew coordination: did friends discuss a meaningful trade-off, or did one player dictate every move? Did any player wait without knowing whose responsibility was next?
- Course: could they distinguish an earned route, a legal but fatal route, a provisional prediction, and a confirmed settlement?
- Outcome: can the crew explain the actual rescue or loss, the charter result, and the meaning of a same or fresh deal?
- Pacing: note the watch when players first felt repetitive, overwhelmed, bored, or wanted another meaningful choice.

## Session record (copy once per session)

- Session ID:
- Candidate commit and rules:
- Experience and configuration:
- Device and landscape viewport:
- Seed / starting roster / bearing / salvage:
- Played watches / accepted moves / result / charter verdict:
- Did the players complete without intervention? If not, where and why?
- Uncertainty or hesitation (watch, action, expectation, actual result):
- Instances of meaningful cooperation or private-hand confusion:
- Strongest meaningful decision and why:
- Most repetitive or unnecessary interaction and why:
- Was the outcome understandable before and after the receipt?
- Did the players want to retry? Why or why not?

Ask each player separately, without leading them, to answer these questions on a five-point scale (1 = strongly disagree, 5 = strongly agree) and explain the rating:

| Statement                                                                                             | Rating | Explanation |
| ----------------------------------------------------------------------------------------------------- | ------ | ----------- |
| I understood which action I could take next.                                                          |        |             |
| I understood the effect of my choice before committing.                                               |        |             |
| Loss felt attributable to choices or clearly explained constraints, rather than arbitrary punishment. |        |             |
| My choices changed the course of the voyage.                                                          |        |             |
| The other crew members mattered to the outcome.                                                       |        |             |
| I remained engaged through the whole voyage.                                                          |        |             |
| I wanted to play again.                                                                               |        |             |

## Decision criteria

- A deadlock, false forecast, private-card leak, or control that cannot be used is a release blocker, regardless of ratings.
- A misunderstanding repeated by at least two independent participants is an explicit UX defect to investigate. Correct the interaction before tuning difficulty.
- If experienced groups consistently rescue with little discussion or risk, inspect their actual watch histories for dominant route and card choices; do not simply increase all exposure or hull damage.
- If losses feel unfair, compare the player's prediction with the course receipt. Find whether the problem is the explanation, available decisions, or rules.
- If a watch feels repetitive, identify the specific encounter or preparation that produced no meaningful choice. Use matched route and full-voyage audits to verify a candidate change.
- Report factual observations and verbatim participant explanations separately from the designer's interpretation. A small qualitative sample does not establish population-wide win rates.

## After the session

Attach anonymized completed records to the v0.2 balance issue (#105). Group repeated findings, identify the affected interaction or rule, create a follow-up issue only where a concrete change is warranted, and rerun the relevant audits for any rule change. Re-test the revised interaction with new participants where possible. Keep the human gate open until actual records exist.
