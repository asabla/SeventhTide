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

## Remaining features

2. Equipment retention and combinations.
3. Multiplayer planning and meaningful individual responsibilities.
4. Mechanically distinct characters.
5. Distinct creature behaviours and encounters.
6. Persistent raft modifications.
7. Variable multi-stage finales.
8. Interactive onboarding.
9. Voyage journal, challenges and detailed conclusions.
10. Comprehensive balance calibration, simulation and playtesting.

Do not count unfinished features as completed. For each feature, record the findings, corrections, visual evidence, rules and test results before continuing.
