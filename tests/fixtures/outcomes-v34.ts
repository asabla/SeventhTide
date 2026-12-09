// Legal rules-34 histories and recorded results; not synthesized terminal state.
export const currentTerminalReplays = {
  "mask-hull-positive-100": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2 dive swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket swim-0 anchor-0 hook-1 patch-2 keep-gear swim-1 hook-0 float-1 cask-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 3,
      cold: [6, 3, 4],
      food: [1, 1, 1],
      route: "hull",
    },
  },
  "mask-hull-positive-010": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2 dive swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket swim-0 anchor-0 hook-1 patch-2 keep-gear swim-1 hook-0 float-1 cask-2 dive swim-2 mitts-0 seam-1 feed-2-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 2,
      cold: [4, 5, 3],
      food: [1, 3, 0],
      route: "hull",
    },
  },
  "mask-hull-positive-000": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2 dive swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket swim-0 anchor-0 hook-1 patch-2 keep-gear swim-1 hook-0 float-1 cask-2 dive swim-2 mitts-0 seam-1 feed-2-2 dive swim-0 craftmara-0 feed-1-2 bell-2 hull swim-1 hatch-0 feed-1-0 feed-2-1 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 4,
      cold: [1, 3, 2],
      food: [0, 1, 1],
      route: "finale",
    },
  },
  "win-course-wreck-prepared-comfortable": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2 dive swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket swim-0 anchor-0 hook-1 patch-2 keep-gear swim-1 hook-0 float-1 cask-2 dive swim-2 mitts-0 seam-1 feed-2-2 dive swim-0 craftmara-0 feed-1-2 bell-2 hull swim-1 hatch-0 feed-1-0 feed-2-1 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 4,
      cold: [1, 3, 2],
      food: [0, 1, 1],
      route: "finale",
    },
  },
  "win-course-wreck-prepared-narrow": {
    seed: 4055616904,
    rulesVersion: 34,
    history:
      "locker course-wreck swim-0 feed-0-0 anchor-1 patch-2 dive swim-1 lantern-0 feed-1-0 hook-2 dive swim-0 feed-0-1 tin-1-1 iron-2 dive swim-1 hatch-0 feed-1-1 lull-2 haul-locker rig-basket swim-2 bell-0 feed-1-0 mitts-2 dive swim-1 feed-0-2 line-1 block-2 dive swim-0 cask-0 kettle-1 hook-2 hull swim-2 net-0 tin-1-2 line-2 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 3,
      cold: [2, 2, 4],
      food: [1, 1, 2],
      route: "finale",
    },
  },
  "win-course-wreck-ordinary-narrow": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2 dive swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket swim-0 anchor-0 hook-1 patch-2 keep-gear swim-1 hook-0 float-1 cask-2 dive swim-2 mitts-0 seam-1 feed-2-2 dive swim-0 craftmara-0 feed-1-2 bell-2 hull swim-1 hatch-0 feed-1-0 feed-2-1 hull".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 2,
      cold: [2, 4, 3],
      food: [0, 1, 1],
      route: "hull",
    },
  },
  "win-course-wreck-ordinary-comfortable": {
    seed: 4055616904,
    rulesVersion: 34,
    history:
      "locker course-wreck swim-0 feed-0-0 anchor-1 patch-2 dive swim-1 feed-0-2 feed-1-0 hook-2 dive swim-0 lantern-0 feed-1-0 hatch-2 dive swim-2 net-0 tin-1-1 mitts-2 haul-locker rig-screen swim-1 iron-0-keep feed-1-1 cask-2 dive swim-1 feed-0-0 feed-1-1 feed-2-1 dive swim-0 float-0 feed-1-1 feed-2-2 dive swim-1 block-0 feed-1-0 lull-2 dive".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 4,
      cold: [3, 3, 2],
      food: [0, 0, 0],
      route: "dive",
    },
  },
  "mask-hull-positive-111": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 hook-0 line-1 line-2 dive swim-1 lantern-0 float-1 patch-2 dive swim-2 feed-0-1 feed-1-2 iron-2 haul-locker rig-basket swim-1 glass-0 float-1 lull-2 keep-gear swim-0 rig-0 lash-1 lash-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 4,
      cold: [6, 6, 5],
      food: [0, 0, 0],
      route: "hull",
    },
  },
  "no-survival": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 hook-0 line-1 line-2 dive swim-1 lantern-0 float-1 patch-2 dive swim-2 feed-0-1 feed-1-2 iron-2 haul-locker rig-basket swim-1 glass-0 float-1 lull-2 keep-gear swim-0 rig-0 lash-1 lash-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 4,
      cold: [6, 6, 5],
      food: [0, 0, 0],
      route: "hull",
    },
  },
  "mask-hull-positive-011": {
    seed: 0,
    rulesVersion: 34,
    history:
      "canvas course-wreck swim-1 lash-0 line-1 line-2 dive swim-2 hook-0 feed-1-1 iron-2 hull swim-2 lantern-0 seam-1 glass-2 haul-locker rig-basket swim-1 wrap-0-1 anchor-1 patch-2 keep-gear swim-2 hook-0 lash-1 float-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 1,
      cold: [2, 7, 5],
      food: [0, 1, 0],
      route: "hull",
    },
  },
  "mask-hull-positive-001": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-2 lantern-0 line-2 line-1 dive swim-0 patch-1 anchor-0 lash-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 3,
      cold: [2, 1, 5],
      food: [0, 0, 2],
      route: "cut",
    },
  },
  "mask-hull-zero-001": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-refuge swim-0 lantern-0 line-1 line-2 hull swim-1 hook-0 float-1 patch-2 dive swim-2 glass-0 feed-1-2 iron-2 haul-locker rig-basket swim-0 anchor-0 patch-1 lull-2 keep-gear swim-1 bell-0 cask-1 block-2 dive swim-2 mitts-0 feed-1-2 hatch-2 dive swim-0 rig-0 feed-1-0 feed-2-0 dive swim-1 belt-0 float-1 lash-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [4, 4, 5],
      food: [0, 0, 2],
      route: "hull",
    },
  },
  "mask-hull-positive-101": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-refuge swim-0 lantern-0 line-1 line-2 hull swim-1 hook-0 float-1 patch-2 dive swim-2 glass-0 feed-1-2 iron-2 haul-locker rig-basket swim-0 anchor-0 patch-1 lull-2 keep-gear swim-1 bell-0 cask-1 block-2 dive swim-2 mitts-0 feed-1-2 hatch-2 dive swim-0 rig-0 feed-1-0 feed-2-0 dive swim-1 belt-0 float-1 lash-2 dive".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 3,
      cold: [5, 4, 6],
      food: [0, 0, 2],
      route: "dive",
    },
  },
  "mask-hull-positive-110": {
    seed: 0,
    rulesVersion: 34,
    history:
      "spar course-open swim-2 lantern-0 line-2 line-1 hull swim-1 patch-2 float-1 hook-0 dive swim-0 craftnell-2 anchor-0 craftivo-1 haul-locker rig-basket swim-0 float-0 craftnell-2 feed-1-0 keep-gear swim-1 patch-1 lash-2 lash-0 dive".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 5,
      cold: [5, 6, 3],
      food: [0, 2, 0],
      route: "dive",
    },
  },
  "mask-hull-zero-010": {
    seed: 2654435761,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 patch-0 bell-1 lantern-2 hull swim-2 wrap-0-0 comb-1 hook-2 dive swim-0 mitts-0 feed-1-2 line-2-keep dive swim-1 feed-0-0 feed-1-1 craftnell-2 haul-locker rig-basket swim-0 rig-0 block-1 lull-2 dive swim-2 kettle-0 lash-1 float-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [3, 6, 3],
      food: [1, 0, 0],
      route: "hull",
    },
  },
  "mask-hull-zero-000": {
    seed: 2654435761,
    rulesVersion: 34,
    history:
      "spar course-refuge swim-0 patch-0 lash-1 lantern-2 hull swim-2 wrap-0-0 bell-1 hook-2 hull swim-0 line-0 mitts-1 comb-2 dive swim-1 kettle-0 hatch-1 craftnell-2 haul-locker rig-screen swim-0 float-0 feed-1-0 craftnell-2 dive swim-0 feed-0-0 cask-1 feed-2-0 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [3, 3, 2],
      food: [1, 1, 1],
      route: "hull",
    },
  },
  "mask-hull-zero-100": {
    seed: 1013904226,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-0 comb-2 hook-1 mitts-0 dive swim-2 cask-0 lash-1 feed-2-0 keep-gear swim-0 lantern-1 craftmara-0 lull-2 dive swim-1 feed-0-0 anchor-1 patch-2 haul-locker rig-screen swim-2 feed-2-2 net-0 seam-1 chain swim-1 feed-2-1 float-1 feed-0-1 dive swim-0 feed-1-1 feed-0-2 hatch-2 dive swim-2 float-2 lash-1 lash-0 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [6, 3, 4],
      food: [1, 0, 0],
      route: "hull",
    },
  },
  "mask-hull-zero-111": {
    seed: 3668339987,
    rulesVersion: 34,
    history:
      "spar course-wreck swim-2 lash-0 hook-1 float-2 dive swim-0 rig-0 craftivo-1 feed-2-0 hull swim-0 lantern-0 lash-1 feed-2-0 hull swim-2 lash-0 lash-1 float-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [7, 5, 5],
      food: [1, 0, 0],
      route: "hull",
    },
  },
  "mask-hull-zero-011": {
    seed: 387276917,
    rulesVersion: 34,
    history:
      "locker course-wreck swim-0 craftmara-0 lash-1 lash-2 dive swim-1 mitts-0 feed-1-1 lantern-2 chain swim-2 hook-0 feed-1-0 belt-2 dive swim-0 feed-0-0 feed-1-2 craftnell-2 dive swim-1 line-0 float-1 craftnell-2 haul-locker rig-ribs swim-2 bell-0 wrap-1-0 kettle-2 dive swim-0 hatch-0 lash-1 line-2-keep hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [4, 6, 6],
      food: [3, 0, 1],
      route: "hull",
    },
  },
  "mask-hull-zero-110": {
    seed: 3041712678,
    rulesVersion: 34,
    history:
      "locker course-open swim-0 iron-0 block-1 bell-2 hull swim-1 line-0 mitts-1 glass-2 dive swim-2 lantern-0 craftivo-1 cask-2 haul-locker rig-screen swim-0 float-0 feed-1-2 lull-2 keep-gear swim-2 tin-0-0 anchor-1 float-2 dive swim-0 craftmara-0 seam-1 feed-2-2 dive swim-1 hook-0 feed-1-0 lash-2 dive swim-0 hook-0 lash-1 lash-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [7, 6, 4],
      food: [0, 0, 0],
      route: "hull",
    },
  },
  "win-course-refuge-prepared-comfortable": {
    seed: 4055616904,
    rulesVersion: 34,
    history:
      "locker course-refuge swim-0 feed-0-0 anchor-1 patch-2 dive swim-1 feed-0-0 tin-1 hook-2 hull swim-0 lantern-0 hatch-1 mitts-2 hull swim-2 feed-0-0 feed-1-0 feed-2-1 haul-locker rig-basket swim-0 rig-0 block-1 lull-2 dive swim-1 feed-0-0 feed-1-1 craftnell-2 dive swim-0 craftmara-0 cask-1 craftnell-2 dive swim-1 feed-0-1 feed-1-2 bell-2 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [3, 3, 2],
      food: [0, 1, 0],
      route: "finale",
    },
  },
  "win-course-refuge-prepared-narrow": {
    seed: 387276917,
    rulesVersion: 34,
    history:
      "locker course-refuge swim-0 craftmara-0 lash-1 lash-2 hull swim-0 mitts-0 feed-1-0 lantern-2 chain swim-1 feed-0-0 sound-1 feed-2-1 dive swim-0 rig-0 feed-1-0 lull-2 dive swim-2 hook-0 wrap-1-0 belt-2 haul-locker rig-screen swim-0 craftmara-0 seam-1 net-2 dive swim-1 feed-0-0 float-1 hook-2 dive swim-0 feed-0-0 hook-1 cask-2 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 3,
      cold: [2, 4, 2],
      food: [0, 0, 2],
      route: "finale",
    },
  },
  "win-course-open-prepared-comfortable": {
    seed: 3041712678,
    rulesVersion: 34,
    history:
      "locker course-open swim-0 iron-0 block-1 bell-2 hull swim-1 hook-0 mitts-1 lash-2 dive swim-0 craftmara-0 feed-1-1 lull-2 haul-locker rig-basket swim-1 lantern-0 net-1 feed-2-1 keep-gear swim-2 cask-0 anchor-1 feed-2-1 dive swim-0 line-0 tin-1-0 feed-2-2 dive swim-1 feed-0-0 kettle-1 craftnell-2 dive swim-0 rig-0 hatch-1 feed-2-0 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [3, 3, 0],
      food: [0, 2, 0],
      route: "finale",
    },
  },
  "win-course-open-prepared-narrow": {
    seed: 3041712678,
    rulesVersion: 34,
    history:
      "locker course-open swim-1 line-0-keep block-1 bell-2 hull swim-0 float-0 mitts-1 lash-2 decoy swim-1 line-0 wrap-1 glass-2 haul-locker rig-basket swim-0 hook-1 float-0 cask-2 keep-gear swim-2 lash-1 lantern-0 feed-2-1 dive swim-1 anchor-1 kettle-0 lull-2 dive swim-0 rig-0 craftivo-1 feed-2-0 dive swim-2 tin-1-0 hook-0 feed-2-1 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [4, 3, 4],
      food: [0, 0, 0],
      route: "finale",
    },
  },
  "win-course-open-ordinary-narrow": {
    seed: 3041712678,
    rulesVersion: 34,
    history:
      "locker course-open swim-0 iron-0 block-1 bell-2 hull swim-1 hook-0 mitts-1 lash-2 dive swim-0 craftmara-0 feed-1-1 lull-2 haul-locker rig-basket swim-1 lantern-0 net-1 feed-2-1 keep-gear swim-2 cask-0 anchor-1 feed-2-1 dive swim-0 line-0 tin-1-0 feed-2-2 dive swim-1 feed-0-0 kettle-1 craftnell-2 dive swim-0 rig-0 hatch-1 feed-2-0 channel".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [4, 3, 0],
      food: [0, 2, 0],
      route: "channel",
    },
  },
  "win-course-open-ordinary-comfortable": {
    seed: 591706100,
    rulesVersion: 34,
    history:
      "locker course-open swim-0 belt-0 iron-1 lantern-2 keep-gear swim-1 feed-0-0 glass-1 hook-2 hull swim-0 line-0 block-1 comb-2 dive swim-2 feed-0-0 tin-1-1 kettle-2 dive swim-0 cask-0 wrap-1-0 hatch-2 haul-locker rig-screen swim-1 net-0 line-1 feed-2-1 dive swim-2 feed-0-2 seam-1 feed-2-1 dive swim-1 mitts-0 feed-1-1 lull-2 channel".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [1, 3, 3],
      food: [0, 0, 0],
      route: "channel",
    },
  },
  "win-course-refuge-ordinary-narrow": {
    seed: 2654435761,
    rulesVersion: 34,
    history:
      "spar course-refuge swim-0 patch-0 lash-1 lantern-2 hull swim-2 wrap-0-0 bell-1 hook-2 hull swim-0 line-0 mitts-1 comb-2 dive swim-1 kettle-0 hatch-1 craftnell-2 haul-locker rig-screen swim-0 float-0 feed-1-0 craftnell-2 dive swim-0 feed-0-0 cask-1 feed-2-0 dive swim-2 feed-0-2 glass-1 block-2 dive swim-1 feed-0-1 iron-1 lull-2 hull".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 2,
      cold: [3, 3, 4],
      food: [0, 0, 0],
      route: "hull",
    },
  },
  "win-course-refuge-ordinary-comfortable": {
    seed: 4203543429,
    rulesVersion: 34,
    history:
      "locker course-refuge swim-0 cask-0 craftivo-1 comb-2 dive swim-1 lantern-0 anchor-1 tin-2-2 dive swim-2 tin-0-1 lash-1 mitts-2 haul-locker rig-screen swim-0 craftmara-0 feed-1-2 hook-2 dive swim-1 feed-0-0 belt-1 hook-2 dive swim-0 float-0 seam-1 feed-2-1 keep-gear swim-2 wrap-0-0 feed-1-2 iron-2 dive swim-0 glass-0 feed-1-2 lull-2 dive".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [3, 3, 3],
      food: [0, 0, 1],
      route: "dive",
    },
  },
  "mask-hull-zero-101": {
    seed: 535203442,
    rulesVersion: 34,
    history:
      "locker course-open swim-1 cask-0 line-1-keep patch-2 hull swim-0 feed-0-1 hatch-1 feed-2-0 keep-gear swim-1 feed-0-0 feed-1-1 hook-2 dive swim-0 rig-0 feed-1-0 lull-2 haul-locker rig-basket swim-2 wrap-0-0 seam-1 sound-2 hull swim-0 anchor-0 lash-1 tin-2-2 dive swim-1 net-0 float-1 lash-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [5, 4, 5],
      food: [1, 0, 0],
      route: "hull",
    },
  },
} as const;

export const currentCharterReplays = {
  "ironbound-lost": {
    seed: 591706100,
    rulesVersion: 34,
    challengeId: "ironbound",
    history:
      "spar course-wreck swim-0 belt-0 lash-1 lantern-2 keep-gear swim-2 net-0 seam-1 float-2 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [3, 2, 2],
      food: [1, 0, 0],
      route: "hull",
    },
  },
  "ironbound-missed": {
    seed: 591706100,
    rulesVersion: 34,
    challengeId: "ironbound",
    history:
      "spar course-wreck swim-0 belt-0 lash-1 lantern-2 keep-gear swim-2 net-0 seam-1 float-2 dive swim-1 hook-0 iron-1 feed-2-1 dive swim-0 craftmara-0 feed-1-0 lull-2 dive swim-1 feed-0-1 comb-1 kettle-2 haul-locker rig-basket swim-0 patch-0 cask-1 wrap-2-0 dive swim-2 feed-0-0 feed-1-1 hatch-2 dive swim-1 feed-0-1 float-1 feed-2-2 dive".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 2,
      cold: [4, 4, 3],
      food: [1, 0, 0],
      route: "dive",
    },
  },
  "ironbound-met": {
    seed: 591706100,
    rulesVersion: 34,
    challengeId: "ironbound",
    history:
      "spar course-wreck swim-1 iron-1 net-0 lantern-2 keep-gear swim-2 glass-0 craftivo-1 float-2 dive swim-0 seam-1 patch-0 feed-2-2 dive swim-2 block-1 feed-0-0 feed-2-0 dive swim-0 comb-0 cask-1 lull-2 haul-locker rig-screen swim-1 feed-1-1 feed-0-0 hook-2 dive swim-0 feed-1-1 belt-0 kettle-2 dive swim-1 hatch-0 float-1 patch-2 dive".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [4, 4, 3],
      food: [0, 0, 0],
      route: "dive",
    },
  },
  "ironbound-wrong": {
    seed: 591706100,
    rulesVersion: 34,
    challengeId: "ironbound",
    history:
      "spar course-refuge swim-1 iron-1 net-0 lantern-2 keep-gear swim-2 glass-0 craftivo-1 hook-2 hull swim-0 block-1 patch-0 comb-2 dive swim-2 line-1 feed-0-0 kettle-2 dive swim-0 wrap-0 cask-1 hatch-2 hull swim-1 feed-1-1 feed-0-1 hook-2 dive swim-0 feed-1-0 belt-0 mitts-2 dive swim-2 anchor-0 seam-1 feed-2-0 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [1, 2, 3],
      food: [0, 0, 0],
      route: "finale",
    },
  },
  "warm-hands-lost": {
    seed: 1366259934,
    rulesVersion: 34,
    challengeId: "warm-hands",
    history:
      "spar course-wreck swim-0 float-0 patch-1 hook-2 dive swim-1 feed-0-0 glass-1 comb-2 dive swim-0 wrap-0 feed-1-1 anchor-2 haul-locker rig-ribs swim-1 patch-0 patch-1 feed-2-1 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 5,
      cold: [5, 3, 3],
      food: [0, 1, 1],
      route: "hull",
    },
  },
  "warm-hands-wrong": {
    seed: 1366259934,
    rulesVersion: 34,
    challengeId: "warm-hands",
    history:
      "spar course-wreck swim-0 float-0 patch-1 hook-2 dive swim-1 feed-0-0 glass-1 comb-2 dive swim-0 wrap-0 feed-1-1 anchor-2 haul-locker rig-ribs swim-1 patch-0 patch-1 feed-2-1 chain swim-2 hatch-0 lantern-1 feed-2-1 dive swim-0 line-0 feed-1-0 lull-2 dive swim-1 feed-0-0 mitts-1 craftnell-2 dive swim-0 rig-0 feed-1-0 cask-2 channel".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 4,
      cold: [4, 3, 1],
      food: [1, 1, 2],
      route: "channel",
    },
  },
  "warm-hands-met": {
    seed: 1366259934,
    rulesVersion: 34,
    challengeId: "warm-hands",
    history:
      "spar course-refuge swim-0 float-0 patch-1 hook-2 dive swim-1 feed-0-0 float-1 comb-2 dive swim-0 rig-0 patch-1 feed-2-0 haul-locker rig-basket swim-1 wrap-0-0 glass-1 hook-2 chain swim-0 patch-0 feed-1-0 lull-2 dive swim-0 feed-0-0 hook-1 feed-2-0 dive swim-2 feed-0-0 cask-1 anchor-2 dive swim-0 craftmara-0 mitts-1 feed-2-2 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 5,
      cold: [2, 0, 1],
      food: [0, 3, 0],
      route: "finale",
    },
  },
  "warm-hands-missed": {
    seed: 1366259934,
    rulesVersion: 34,
    challengeId: "warm-hands",
    history:
      "spar course-refuge swim-0 float-0 patch-1 hook-2 dive swim-1 feed-0-0 float-1 comb-2 dive swim-0 rig-0 patch-1 feed-2-0 haul-locker rig-basket swim-1 wrap-0-0 glass-1 hook-2 chain swim-0 patch-0 feed-1-0 lull-2 dive swim-0 feed-0-0 hook-1 feed-2-0 dive swim-2 feed-0-0 cask-1 anchor-2 dive swim-0 craftmara-0 mitts-1 feed-2-2 hull".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 4,
      cold: [4, 1, 2],
      food: [1, 3, 0],
      route: "hull",
    },
  },
  "last-current-lost": {
    seed: 2584593343,
    rulesVersion: 34,
    challengeId: "last-current",
    history:
      "locker course-wreck swim-0 belt-0 patch-1 mitts-2 dive swim-2 feed-0-0 cask-1 iron-2 keep-gear swim-1 feed-0-2 sound-1 feed-2-1 dive swim-2 feed-0-1 hook-1 feed-2-1 haul-locker rig-screen swim-1 line-0 feed-1-2 lull-2 dive swim-0 float-0 feed-1-0 craftnell-2 dive swim-1 feed-0-1 feed-1-0 craftnell-2 dive swim-0 float-0 seam-1 wrap-2-1 hull".split(
        " ",
      ),
    expected: {
      phase: "lost",
      hull: 0,
      cold: [4, 2, 2],
      food: [0, 1, 0],
      route: "hull",
    },
  },
  "last-current-wrong": {
    seed: 2584593343,
    rulesVersion: 34,
    challengeId: "last-current",
    history:
      "locker course-wreck swim-0 belt-0 patch-1 mitts-2 dive swim-2 feed-0-0 cask-1 iron-2 keep-gear swim-1 feed-0-2 sound-1 feed-2-1 dive swim-2 feed-0-1 hook-1 feed-2-1 haul-locker rig-screen swim-1 line-0 feed-1-2 lull-2 dive swim-0 float-0 feed-1-0 craftnell-2 dive swim-1 feed-0-1 feed-1-0 craftnell-2 dive swim-0 float-0 seam-1 wrap-2-1 dive".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 3,
      cold: [4, 2, 2],
      food: [0, 1, 0],
      route: "dive",
    },
  },
  "last-current-met": {
    seed: 2584593343,
    rulesVersion: 34,
    challengeId: "last-current",
    history:
      "locker course-open swim-0 belt-0 patch-1 mitts-2 dive swim-2 feed-0-0 cask-1 iron-2 keep-gear swim-0 craftmara-0 feed-1-2 lull-2 dive swim-1 feed-0-0 kettle-1 glass-2 haul-locker rig-basket swim-0 rig-0 tin-1-1 line-2 dive swim-2 feed-0-0 hook-1 feed-2-1 dive swim-1 feed-0-2 line-1 tin-2-1 dive swim-0 line-0 comb-1 anchor-2 finale".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 4,
      cold: [4, 4, 1],
      food: [0, 2, 0],
      route: "finale",
    },
  },
  "last-current-missed": {
    seed: 2584593343,
    rulesVersion: 34,
    challengeId: "last-current",
    history:
      "locker course-open swim-0 belt-0 patch-1 mitts-2 dive swim-2 cask-1 net-0 iron-2 keep-gear swim-1 glass-0 kettle-1 tin-2-2 dive swim-2 feed-0-1 hook-1 feed-2-2 haul-locker rig-screen swim-0 craftmara-0 feed-1-2 lull-2 dive swim-1 line-1 line-0 tin-2-0 dive swim-0 feed-1-1 anchor-0 hook-2 dive swim-1 feed-0-1 comb-1 lantern-2 channel".split(
        " ",
      ),
    expected: {
      phase: "won",
      hull: 4,
      cold: [3, 4, 0],
      food: [0, 0, 1],
      route: "channel",
    },
  },
} as const;
