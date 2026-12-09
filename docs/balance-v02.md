# v0.2 balance measurement

This is a finite, reproducible rules audit, not a measurement of human ability or enjoyment. The policies use different amounts of information and coordination. They do not represent the expected skill or win rate of a real player.

## Matched voyage results

Rules 33 and 34 were run on 12 deal indices, three rosters, five seat profiles (including absences), all three bearings, three policies and both offered salvage choices. Each version completed 3,240 voyages. Every sampled event forecast was compared with the actual legal settlement.

| Measure                          | Rules 33 | Rules 34 |
| -------------------------------- | -------- | -------- |
| Rescues                          | 668      | 648      |
| Hull-only losses                 | 184      | 182      |
| Cold-only losses                 | 2,005    | 2,029    |
| Combined hull and cold losses    | 383      | 381      |
| Event positions visited          | 17,355   | 17,393   |
| No surviving course              | 2,189    | 2,216    |
| One surviving course             | 3,724    | 3,675    |
| Multiple surviving courses       | 11,442   | 11,502   |
| Meaningful surviving route pairs | 11,157   | 11,947   |
| Dominated surviving route pairs  | 1,588    | 902      |
| Equivalent surviving route pairs | 47       | 43       |
| Mean accepted moves              | 29.40    | 29.46    |
| Longest accepted move sequence   | 44       | 44       |

### Rescue by configuration

| Configuration   | Rules 33 | Rules 34 | Trials/version |
| --------------- | -------- | -------- | -------------- |
| Cautious        | 505      | 494      | 1,080          |
| Mixed           | 163      | 154      | 1,080          |
| Random          | 0        | 0        | 1,080          |
| Solo            | 218      | 207      | 648            |
| Two friends     | 175      | 163      | 648            |
| Three friends   | 108      | 112      | 648            |
| Friend away     | 87       | 84       | 648            |
| Host away       | 80       | 82       | 648            |
| Wreck coast     | 243      | 245      | 1,080          |
| Refuge          | 261      | 238      | 1,080          |
| Open sea        | 164      | 165      | 1,080          |
| Mara/Ivo/Nell   | 221      | 223      | 1,080          |
| Ada/Bram/Signe  | 214      | 206      | 1,080          |
| Farah/Leif/Ruth | 233      | 219      | 1,080          |

Salvage is not selected from equal populations: each deal supplies two of three options. Rules 34 produced 146 rescues in 675 canvas starts, 243 in 1,620 spar starts and 259 in 945 locker starts. These are conditional counts, not evidence that a specific salvage is always optimal.

### Conditional courses

Counts below show actual offers, immediate survival on the route, and policy choice in rules 34. A selected route can still lose.

| Course ID     | Offered | Survives | Chosen |
| ------------- | ------- | -------- | ------ |
| haul-locker   | 2,361   | 1,806    | 1,916  |
| cut-gear      | 1,288   | 1,075    | 360    |
| finale        | 216     | 194      | 204    |
| pry           | 126     | 116      | 82     |
| chain         | 644     | 471      | 492    |
| channel       | 185     | 114      | 147    |
| decoy         | 850     | 772      | 659    |
| echo-crossing | 16      | 10       | 7      |

The final current has the highest no-survival fraction (123/288) of the 19 families; the wreck field and shoal have 70/888 and 18/1,041 respectively. The report includes every family. A no-survival event position is a legal loss, not a deadlock; earlier choices may have avoided it.

## Alternative whole-voyage continuations

A separate four-deal rules-34 sample completed 1,080 voyages. At every visited event on the first deal in each configuration, each legal course was followed to a terminal result with the same policy and seat profile. The chosen branch reproduced the original voyage exactly in every case.

- 1,229 visited decisions and 2,482 completed continuations; 255 rescues, 64 hull-only losses, 1,896 cold-only losses and 267 combined losses.
- 37 decisions where the chosen continuation lost, but another continuation under the same policy rescued. This is a lower bound on missed opportunities, not an exhaustive search of all subsequent moves.
- Across all 5,681 event positions in the four-deal sample: 4,088 surviving route pairs had a condition trade-off or different continuation opportunity, 365 had resource dominance, and 16 were equivalent. Different pursuit, channel, preparation, recovery and prepared crossing outcomes count as different opportunities. This is a local comparison; it does not guarantee that a route that looks better now always leads to rescue.
- All three normal seat profiles met each charter under the cautious policy. Across all 15 policy/profile trials per charter: Ironbound 5 met, Warm hands 3 met, Last current 3 met.

## Interpretation and next decisions

- More distinct local choices did not make the voyage materially easier. The rescue count changed by 20 in the matched 3,240 trials, while completion length remained similar.
- Cold remains the primary failure mechanism. Avoid increasing general exposure or hull damage merely to lower a rescue count. Examine actual histories and the specific point where recovery stopped being possible.
- Random play does not rescue in this sample. This makes clear that legal actions alone are not enough; it does not justify punishing new players further. Teach costs, preparation and coordination rather than assume the player will infer the best order.
- Differences between crew profiles include the bot policy and who can make decisions, not just crew count. In particular, solo results are not a forecast that a real solo player finds the voyage easier than a coordinated group.
- The rare echo crossing and high loss rate at the final current deserve targeted observation. Do not flatten their identity or force their use based on aggregate frequency alone.
- Before changing balance again, identify a reproducible player or rule problem and compare matched configurations, route pairs and full continuations. Require legal termination, accurate forecasts and archived replay compatibility independently of difficulty.

## Reproduce

```sh
npm run audit:balance -- 12 --versions 33,34 --summary
npm run audit:balance -- 4 --versions 34 --branches 1 --summary
```

Omit `--summary` for the full cross-product report. The [human playtest protocol](playtest-v02.md) records the remaining qualitative gate. No participant responses have been collected; the balance issue stays open until they are.
