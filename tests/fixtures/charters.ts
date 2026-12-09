// Legal fixed-deal replays for independent rescue and charter outcomes. One line per watch.
export const charterReplays = {
  "ironbound-lost": {
    seed: 591706100,
    rulesVersion: 31,
    challengeId: "ironbound",
    history: [
      "spar course-wreck",
      "swim-0 belt-0 lash-1 lantern-2 keep-gear",
      "swim-2 net-0 seam-1 float-2 dive",
      "swim-1 hook-0 iron-1 feed-2-1 dive",
      "swim-0 craftmara-0 feed-1-0 lull-2 dive",
      "swim-1 feed-0-1 comb-1 kettle-2 haul-locker rig-basket",
      "swim-0 patch-0 cask-1 wrap-2-0 dive",
      "swim-2 feed-0-0 feed-1-1 hatch-2 dive",
      "swim-1 feed-0-1 float-1 lash-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "ironbound-met": {
    seed: 591706100,
    rulesVersion: 31,
    challengeId: "ironbound",
    history: [
      "locker course-wreck",
      "swim-0 belt-0 iron-1 lantern-2 keep-gear",
      "swim-1 feed-0-0 glass-1 hook-2 dive",
      "swim-0 line-0 feed-1-0 comb-2 dive",
      "swim-2 feed-0-0 feed-1-1 kettle-2 dive",
      "swim-0 cask-0 block-1 lull-2 haul-locker rig-screen",
      "swim-0 float-0 hatch-1 feed-2-0 dive",
      "swim-1 feed-0-0 patch-1 feed-2-1 dive",
      "swim-0 float-0 seam-1 bell-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "ironbound-wrong": {
    seed: 591706100,
    rulesVersion: 31,
    challengeId: "ironbound",
    history: [
      "locker course-refuge",
      "swim-0 belt-0 iron-1 lantern-2 keep-gear",
      "swim-1 feed-0-0 glass-1 hook-2 hull",
      "swim-0 line-0 block-1 comb-2 dive",
      "swim-2 feed-0-0 tin-1-1 kettle-2 dive",
      "swim-0 cask-0 wrap-1-0 hatch-2 haul-locker rig-screen",
      "swim-1 net-0 line-1 feed-2-1 dive",
      "swim-2 feed-0-2 anchor-1 hook-2 hull",
      "swim-0 float-0 feed-1-2 lull-2 channel",
    ]
      .join(" ")
      .split(" "),
  },
  "ironbound-missed": {
    seed: 591706100,
    rulesVersion: 31,
    challengeId: "ironbound",
    history: [
      "spar course-wreck",
      "swim-0 rig-0 block-1 lash-2 keep-gear",
      "swim-1 belt-0 iron-1 lantern-2 dive",
      "swim-2 net-0 feed-1-2 patch-2 dive",
      "swim-0 craftmara-0 feed-1-2 cask-2 dive",
      "swim-2 glass-0 line-1 feed-2-0 haul-locker rig-screen",
      "swim-1 feed-0-1 line-1 lull-2 dive",
      "swim-0 comb-0 hatch-1 kettle-2 hull",
      "swim-2 bell-0 feed-1-0 wrap-2 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "warm-hands-wrong": {
    seed: 3816266512,
    rulesVersion: 31,
    challengeId: "warm-hands",
    history: [
      "locker course-wreck",
      "swim-0 craftmara-0 lash-1 lash-2 dive",
      "swim-1 mitts-0 feed-1-1 tin-2-0 dive",
      "swim-0 patch-0 lantern-1 hatch-2 hull",
      "swim-2 anchor-0 craftivo-1 kettle-2 haul-locker rig-screen",
      "swim-0 craftmara-0 tin-1-2 lull-2 dive",
      "swim-1 feed-0-0 belt-1 hook-2 dive",
      "swim-0 rig-0 feed-1-1 bell-2 hull",
      "swim-1 feed-0-1 feed-1-0 craftnell-2 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "warm-hands-met": {
    seed: 3816266512,
    rulesVersion: 31,
    challengeId: "warm-hands",
    history: [
      "locker course-refuge",
      "swim-0 craftmara-0 lash-1 lash-2 hull",
      "swim-0 mitts-0 lantern-1 tin-2-0 dive",
      "swim-1 feed-0-0 tin-1 feed-2-1 dive",
      "swim-0 float-0 hatch-1 lull-2 haul-locker rig-screen",
      "swim-2 net-0 seam-1 anchor-2 dive",
      "swim-1 feed-0-2 line-1-keep feed-2-1 dive",
      "swim-0 float-0 feed-1-1 craftnell-2 dive",
      "swim-1 line-0 feed-1-0 craftnell-2 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "warm-hands-lost": {
    seed: 3816266512,
    rulesVersion: 31,
    challengeId: "warm-hands",
    history: [
      "locker course-refuge",
      "swim-0 net-0 lantern-1 tin-2-0 dive",
      "swim-0 patch-0 tin-1-0 feed-2-0 hull",
      "swim-0 line-0-keep feed-1-0 lash-2 dive",
      "swim-1 feed-0-1 hatch-1 anchor-2 hull",
      "swim-2 feed-0-0 hook-1 float-2 dive",
      "swim-0 feed-0-1 feed-1-2 craftnell-2 dive",
      "swim-0 feed-0-1 lash-1 lash-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "warm-hands-missed": {
    seed: 3816266512,
    rulesVersion: 31,
    challengeId: "warm-hands",
    history: [
      "spar course-refuge",
      "swim-0 mitts-0 lantern-1 patch-2 hull",
      "swim-1 net-0 patch-1 lull-2 dive",
      "swim-2 feed-0-1 hatch-1 anchor-2 dive",
      "swim-0 patch-0 line-1-keep feed-2-2 haul-locker rig-basket",
      "swim-1 belt-0 float-1 bell-2 dive",
      "swim-0 float-0 feed-1-0 craftnell-2 dive",
      "swim-2 feed-0-0 hook-1 float-2 dive",
      "swim-0 craftmara-0 glass-1 craftnell-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "last-current-wrong": {
    seed: 2584593343,
    rulesVersion: 31,
    challengeId: "last-current",
    history: [
      "locker course-wreck",
      "swim-0 belt-0 patch-1 mitts-2 dive",
      "swim-2 feed-0-0 cask-1 iron-2 keep-gear",
      "swim-1 feed-0-2 kettle-1 craftnell-2 dive",
      "swim-0 craftmara-0 tin-1-1 lull-2 haul-locker rig-screen",
      "swim-2 net-0 hook-1 feed-2-0 dive",
      "swim-0 craftmara-0 seam-1 feed-2-2 dive",
      "swim-1 feed-0-0 tin-1 feed-2-1 dive",
      "swim-2 line-0 feed-1-1 glass-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "last-current-met": {
    seed: 2584593343,
    rulesVersion: 31,
    challengeId: "last-current",
    history: [
      "locker course-open",
      "swim-0 belt-0 patch-1 mitts-2 dive",
      "swim-2 feed-0-0 cask-1 iron-2 keep-gear",
      "swim-0 craftmara-0 feed-1-2 lull-2 dive",
      "swim-1 feed-0-0 kettle-1 glass-2 haul-locker rig-basket",
      "swim-0 rig-0 tin-1-1 line-2 dive",
      "swim-2 feed-0-0 hook-1 feed-2-1 dive",
      "swim-1 feed-0-2 line-1 tin-2-1 dive",
      "swim-0 line-0 comb-1 anchor-2 finale",
    ]
      .join(" ")
      .split(" "),
  },
  "last-current-lost": {
    seed: 2584593343,
    rulesVersion: 31,
    challengeId: "last-current",
    history: [
      "locker course-open",
      "swim-0 rig-0 patch-1 feed-2-0 hull",
      "swim-2 feed-0-0 cask-1 mitts-2 keep-gear",
      "swim-0 belt-0 hook-1 lull-2 dive",
      "swim-1 kettle-0 line-1-keep feed-2-1 haul-locker rig-basket",
      "swim-0 net-0 feed-1-0 craftnell-2 dive",
      "swim-2 lash-0 lash-1 float-2 hull",
    ]
      .join(" ")
      .split(" "),
  },
  "last-current-missed": {
    seed: 2584593343,
    rulesVersion: 31,
    challengeId: "last-current",
    history: [
      "locker course-open",
      "swim-1 feed-0-1 patch-1 lash-2 dive",
      "swim-0 belt-0 cask-1 mitts-2 keep-gear",
      "swim-2 hook-0 feed-1-0 feed-2-1 dive",
      "swim-1 glass-0 feed-1-2 lull-2 haul-locker rig-basket",
      "swim-0 rig-0 line-1 feed-2-1 dive",
      "swim-1 feed-0-0 line-1 wrap-2-1 dive",
      "swim-2 feed-0-1 seam-1 float-2 dive",
      "swim-0 float-0 feed-1-0 craftnell-2 channel",
    ]
      .join(" ")
      .split(" "),
  },
} as const;
