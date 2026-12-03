# Voyage design roadmap review

Each feature has five review-and-correction passes. The following entries record implemented changes and the checks that support them. A simulation measures a policy, not human enjoyment.

## 1. Branching voyages and chart

Rules version 24. A committed bearing changes two optional encounters while retaining the seeded equipment deal, the drifting locker, the grip, the undertow and both stages of the finale. Version 23 and earlier retain their original replay path.

| Pass                                                | Finding                                                                                                                                                                                                  | Correction                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Rules and replay                                 | Immediate boarding did not allow a lasting strategic decision. Existing fixtures assumed the version 23 move sequence.                                                                                   | Introduced a separate public chart phase after salvage, kept the branch in the voyage and pinned archived histories to their original rules version.                                                                                                                                                                                                 |
| 2. Interaction and artwork                          | The first chart was a row of metal panels with lines on the dark table. It did not look like a chart.                                                                                                    | Generated a physical parchment chart with three distinct landmarks, live ink bearings, hover feedback and a chart-specific entry transition. Corrected the position of the rescue and wreck labels after inspecting the actual table.                                                                                                                |
| 3. Outcome and termination laws                     | The shoal's recovery came from the lee rather than brace. Early channel marking and the extra public decision needed their own formal checks.                                                            | Added the source of shelter to the route forecast and result, checked the actual route, modelled chart stages and their finite move budget in Bend, and checked early channel marking.                                                                                                                                                               |
| 4. Course balance                                   | The first open-Atlantic course had too little supply recovery. The default simulator always chose the first course because its immediate resources were equal.                                           | Allowed one ration at the glass sea, reduced extra cold in the squall, and adjusted the cautious policy to choose from the opening supplies and its own equipment. Added a matched-seed course audit to CI.                                                                                                                                          |
| 5. Integration, legibility and continued navigation | The selected bearing disappeared from the table, generic artwork did not depict the new encounters, the room snapshot parser did not accept the new phase, and the active map marker overlapped a label. | Added a read-only chart with a progress pin and a compass header control; generated six encounter illustrations; corrected the pin and tested a guest's actual table after the helm committed. Added current-version room parsing and competing-write tests. The encounter plate distinguishes a permanent equipment sacrifice from a positive swap. |

### Verification

- The browser review used an actual desktop voyage at 1180 by 757 pixels. It included salvage, committing a bearing, opening and closing the chart, two swimmer assignments, dragging equipment, resolving the undertow and the broken hulk, and confirming the +2 ration receipt. A separate authenticated guest saw the read-only chart and received the selected lantern shoal. The guest opened the final chart with the corrected pin. The guest fixture was prepared through the local API. No phone-width or independent listening claim is made for this set of changes.
- The first course audit tested 128 deals with each of the three courses, both offered salvage choices, and all five seat profiles: 3,840 simulated voyages. After the supply correction, solo rescue counts were 194, 169 and 172 out of 256 for wreckage, shoal and open water respectively. Three-human rescue counts were 173, 158 and 145. All three provided exclusive rescues in matched trials. The wreckage course remains stronger under this policy; further balance work is scheduled for step ten.
- The tide-law comparison verified 710 channel decisions, 6,048 signature decisions, 53,583 tide settlements, 81,121 legal progress edges and 1,536 salvage decisions. The branch adds exactly one recorded move to the bound of 44.
- Full simulation exercised 3,860 voyages across the current seat profiles, including both cautious and random policies and the explicit regression deals. It checked all ending types and deterministic replay.

## 2. Equipment retention and combinations

Rules version 25. Spend one additional ration to retain an eligible tool instead of drawing a replacement. The guided line and salvage rig reward complementary raft and swimmer roles.

| Pass                  | Finding                                                                                                                       | Correction                                                                                                                                                                                         |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Rules and deck     | Disposable tools made saving valuable equipment impossible.                                                                   | Added a priced retention move, tool classification and role-specific combinations without changing the hand size, turn count or archived replay.                                                   |
| 2. Table interaction  | The initial tool annotation compressed the art and the player could not see the full cost.                                    | Separated the engraved combination hint and made the refit decision a physical card prompt with the exact remaining ration stock.                                                                  |
| 3. Laws and forecasts | A lantern could obtain a ration and use it to pay for its own retention. Target forecasts omitted secondary resource changes. | Require the entire cost from current stock; model spending and pair completion in Bend, and show every actual resource change in the authorized forecast.                                          |
| 4. Balance            | Preserving every tool would cost supplies that are necessary for survival.                                                    | Give the cautious policy a preference for preserving useful tools only when supplies permit, and measure retention and combinations in an explicit matched-deal audit.                             |
| 5. Room integration   | Target previews must not expose another hand; the public receipt must explain the additional effect.                          | Project only legal seat previews, validate room snapshots, add a distinct pair receipt, retention cue and feedback, and test the authenticated guest play and the retained hand on the next watch. |

### Verification

- Desktop browser: dragged a tool, chose retention, checked the ration charge and retained hand on watch two. An authenticated guest dragged Storm lantern after the swimmer played Sounding line; the public card reported Guided line, +2 brace and -1 swimmer cold. The brace instrument increased from 1 to 3. The target preview has automated coverage; phone-width and independent listening checks remain outstanding.
- The matched audit used 128 deals per version and each of five seat profiles (1,280 voyages). Version 25 cautious rescue counts: solo 102, two friends 78, three friends 79, friend away 79, host away 88. The respective retention counts were 61, 62, 68, 60 and 57; completed pairs were 14, 19, 11, 10 and 10. These choices are optional and have a meaningful cost. Calibrate all features together in step ten.
- All 97 unit tests and 25 database tests passed. Bend and Lean verified the formal laws, including 152 equipment comparisons and 81,936 progress edges.

## Remaining features

3. Multiplayer planning and meaningful individual responsibilities.
4. Mechanically distinct characters.
5. Distinct creature behaviours and encounters.
6. Persistent raft modifications.
7. Variable multi-stage finales.
8. Interactive onboarding.
9. Voyage journal, challenges and detailed conclusions.
10. Comprehensive balance calibration, simulation and playtesting.

Do not count unfinished features as completed. For each feature, record the findings, corrections, visual evidence, rules and test results before continuing.
