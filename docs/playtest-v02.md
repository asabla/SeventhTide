# v0.2 human playtest protocol

> Status: recruitment and sessions pending. No human feedback has been collected. Simulation outcomes are not evidence of human preference or enjoyment.

Use this protocol to test whether the balanced voyage is understandable, fair, cooperative, and worth replaying. Do not use a simulation rescue rate as a human target.

## Minimum session set

Use the same candidate commit and rules version for all sessions in a round of testing.

Use the [local quick start](../README.md#run-locally) for solo play and the
[hosting guide](hosting.md#invite-friends-on-other-devices) for crew rooms on
separate devices. Record the full commit from `git rev-parse HEAD` on the host.
Use **Invite one friend** for N2 and **Invite two friends** for E1.
Same-deal rematches keep the original seats and roster.

| Session | Experience          | Configuration           | Task                                                                                                     |
| ------- | ------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| N1      | New player          | Solo with bots          | Complete an unfamiliar deal without coaching and choose whether to retry.                                |
| N2      | New players         | Two friends and one bot | Complete an unfamiliar deal. Explain decisions to each other while keeping private hands hidden.         |
| E1      | Experienced players | Three friends           | Create a three-seat room and finish a voyage. Use Same deal to test the rematch and vary crew decisions. |
| E2      | Experienced player  | Solo with bots          | Try a charter and a same-deal retry. If the voyage ends in defeat, review the final watch.               |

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

## Physical phone and listening checks

Use a physical phone in landscape for one solo and one crew session. Record
the phone model, browser and visible play area. During the crew session, use
the phone to volunteer, play a card, flag a course and rejoin. Rotate while a
card is selected and return to landscape. Check that the draft is still
available and the rotation did not commit a move. Check readability and finger
targets with the browser controls visible and reduced motion enabled.

On the same build, use the [listening checklist](audio-review-v02.md#listening-gate)
with headphones and a phone speaker. Use a separate profile with a
[legal replay checkpoint](development.md#reproduce-the-acceptance-histories)
to inspect recovery, final crossings or endings that the sessions did not reach.
Mark the observations from a checkpoint as focused checks.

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

## Candidate verification before the human sessions

The following is agent-operated verification, not participant feedback. The
candidate uses rules 34 and the shared 1600 × 900 Phaser table. The two-seat
room test used a real local server and PostgreSQL database, with independent
authenticated browser tabs. The host used a 1180 × 757 monitor viewport and
the guest used Chrome iPhone 16 landscape touch emulation (852 × 393).

| Run                                       | Result                                                           | Verified                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Solo, seed 0, monitor                     | Comfortable prepared rescue; hull 4, cold 1/3/2                  | Played all eight watches from departure, without a checkpoint or direct move submission. Shared rations, refit choice, creature counter, Tide V recovery from cold 5, breaker preparation, and the prepared tow cable all resolved in the game.                                                                                  |
| Solo, seed 0, emulated landscape touch    | Lost at Tide VI; hull 0, cold 5/7/4                              | Started at salvage; played every local decision, including refit, target, creature counter, storm courses and explicit fatal confirmation.                                                                                                                                                                                       |
| Solo, legal final checkpoints             | Narrow and comfortable rescues                                   | Actual final commitment, receipt and archive; compared monitor and landscape, with reduced motion and the longest available sailor names.                                                                                                                                                                                        |
| Two seats, seed 2654435761, wreck bearing | Narrow rescue at crossing; hull 5, cold 1/2/4, 43 accepted moves | Joined separate tabs, launched from host, played both seats in first watch, raised route flag from guest, committed as host, played recovery and final course. Intervening moves were submitted through the real API. Guest reloaded at final crossing; both saw the same outcome. Same-deal rematch required the guest to join. |
| Two seats, seed 0, wreck bearing          | Fatal cold at Tide VI; hull 1, cold 4/5/5, 34 accepted moves     | Recorded legal moves submitted through the real API, including locker fitting and permanent sacrifice; inspected both final forecast views and explicitly accepted the loss from the host.                                                                                                                                       |
| Three seats, 41 recorded histories        | Every recorded terminal result                                   | All moves submitted through the authenticated API; ownership, private hands, public forecasts, recovery, final settlements and journal verified. Not a human session.                                                                                                                                                            |

The actual separate-seat final crossing exposed low-contrast, very small
locked-course labels and abbreviated names in the compact plates. The revised
plates use the full swimmer name and full raft names where space permits.
The top instruction no longer repeats the route name, and fatal danger
remains visible when a route is previewed or selected. Locked requirements
and outcome seals use larger type. The revision was exercised on the
monitor and the emulated phone, including a legal three-choice crossing with
Signe, Tomas and Farah, two locked courses and one safe prepared signal.

The accessible ledger was also exercised from Tide III using F2. Chose Nell, selected Share a ration, chose Ivo, reviewed Haul it aboard and confirmed with Enter. The Game view link returned to the same Tide IV state (hull 5, cold 0/1/3) with the fitted Salvage cradle.

The human sessions still need to use physical phones in landscape, especially
the smallest intended screens, and independent players on separate devices.
Verify finger targets, safe-area insets, browser controls, reduced motion,
rotation while a valid card is selected, guest volunteering, flags, rejoin
and same-deal retry. The agent's keyboard and emulated touch checks do not
establish subjective ease of reading or enjoyment. If any of the listed
controls is unusable on a real phone, treat it as a release blocker.
