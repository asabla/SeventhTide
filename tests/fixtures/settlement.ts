// Legal replay checkpoints from the v0.2 journey audit. One line per watch.
export const settlementReplays = {
  "ending-cold": {
    seed: 0,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 lantern-0 line-1 line-2 dive",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket",
      "swim-0 anchor-0 hook-1 patch-2 keep-gear",
      "swim-1 hook-0 float-1 cask-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "ending-hull": {
    seed: 1013904226,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 mitts-0 hook-1 comb-2 dive",
      "swim-1 feed-0-0 lantern-1 cask-2 keep-gear",
      "swim-2 bell-0 craftivo-1 feed-2-1 dive",
      "swim-1 line-0 feed-1-2 craftnell-2 haul-locker rig-screen",
      "swim-0 hatch-0 seam-1 anchor-2 hull",
      "swim-1 feed-0-1 line-1 feed-2-1 dive",
      "swim-2 net-0 patch-1 feed-2-1 dive",
      "swim-0 feed-0-0 feed-1-2 lull-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "ending-hullAndCold": {
    seed: 2654435761,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 patch-0 bell-1 lantern-2 hull",
      "swim-2 wrap-0-0 comb-1 hook-2 dive",
      "swim-0 mitts-0 feed-1-2 line-2-keep dive",
      "swim-1 feed-0-1 feed-1-0 craftnell-2 haul-locker rig-basket",
      "swim-0 rig-0 block-1 lull-2 dive",
      "swim-2 hatch-0 patch-1 float-2 dive",
      "swim-0 craftmara-0 cask-1 feed-2-0 dive",
      "swim-1 feed-0-1 float-1 lash-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "ending-rescue": {
    seed: 0,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 lantern-0 line-1 line-2 dive",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket",
      "swim-0 anchor-0 hook-1 patch-2 keep-gear",
      "swim-1 hook-0 float-1 cask-2 dive",
      "swim-2 mitts-0 seam-1 feed-2-2 dive",
      "swim-0 craftmara-0 feed-1-2 bell-2 hull",
      "swim-1 hatch-0 feed-1-0 feed-2-1 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "ending-multiple-cold": {
    seed: 2654435761,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 patch-0 bell-1 lantern-2 hull",
      "swim-2 wrap-0-0 comb-1 hook-2 dive",
      "swim-0 mitts-0 feed-1-2 line-2-keep dive",
      "swim-1 feed-0-1 feed-1-0 craftnell-2 haul-locker rig-basket",
      "swim-0 rig-0 block-1 lull-2 dive",
      "swim-2 hatch-0 patch-1 float-2 dive",
      "swim-0 craftmara-0 cask-1 feed-2-0 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "win-course-wreck-prepared": {
    seed: 0,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 lantern-0 line-1 line-2 dive",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket",
      "swim-0 anchor-0 hook-1 patch-2 keep-gear",
      "swim-1 hook-0 float-1 cask-2 dive",
      "swim-2 mitts-0 seam-1 feed-2-2 dive",
      "swim-0 craftmara-0 feed-1-2 bell-2 hull",
      "swim-1 hatch-0 feed-1-0 feed-2-1 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "win-course-refuge-prepared": {
    seed: 4055616904,
    rulesVersion: 31,
    history: [
      "locker course-refuge",
      "swim-0 feed-0-0 anchor-1 patch-2 dive",
      "swim-1 feed-0-0 tin-1 hook-2 hull",
      "swim-0 lantern-0 hatch-1 mitts-2 hull",
      "swim-2 feed-0-0 feed-1-0 feed-2-1 haul-locker rig-basket",
      "swim-0 rig-0 block-1 lull-2 dive",
      "swim-1 feed-0-0 feed-1-1 craftnell-2 dive",
      "swim-0 craftmara-0 cask-1 craftnell-2 dive",
      "swim-1 feed-0-1 feed-1-2 bell-2 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "win-course-open-prepared": {
    seed: 3041712678,
    rulesVersion: 31,
    history: [
      "locker course-open",
      "swim-0 iron-0 block-1 bell-2 hull",
      "swim-1 hook-0 mitts-1 lash-2 dive",
      "swim-0 craftmara-0 feed-1-1 lull-2 haul-locker rig-basket",
      "swim-1 lantern-0 net-1 feed-2-1 keep-gear",
      "swim-2 cask-0 anchor-1 feed-2-1 dive",
      "swim-0 line-0 tin-1-0 feed-2-2 dive",
      "swim-1 feed-0-0 kettle-1 craftnell-2 dive",
      "swim-0 rig-0 hatch-1 feed-2-0 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "journey-recover-3": {
    seed: 0,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 lantern-0 line-1 line-2 dive",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 kettle-1 iron-2 haul-locker",
    ]
      .join(" ")
      .split(" "),
  },
  "recovery-stow": {
    seed: 0,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 lantern-0 line-1 line-2 dive",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 kettle-1 iron-2 haul-locker",
    ]
      .join(" ")
      .split(" "),
  },
  "journey-board-4": {
    seed: 0,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 lantern-0 line-1 line-2 dive",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket",
    ]
      .join(" ")
      .split(" "),
  },
  "journey-board-8": {
    seed: 0,
    rulesVersion: 31,
    history: [
      "spar course-wreck",
      "swim-0 lantern-0 line-1 line-2 dive",
      "swim-1 feed-0-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket",
      "swim-0 anchor-0 hook-1 patch-2 keep-gear",
      "swim-1 hook-0 float-1 cask-2 dive",
      "swim-2 mitts-0 seam-1 feed-2-2 dive",
      "swim-0 craftmara-0 feed-1-2 bell-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
} as const;
