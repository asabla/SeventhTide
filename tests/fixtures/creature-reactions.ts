// Actual accepted rules-34 histories through the public game rules.
export const creatureReactionReplays = {
  "grip-prepare": {
    seed: 0,
    version: 34,
    history:
      "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1".split(" "),
    choice: "hook-0",
  },
  "maw-counter": {
    seed: 0,
    version: 34,
    history:
      "spar course-wreck swim-0 lantern-0 line-1 line-2 dive swim-1 feed-0-0 patch-1 lull-2 dive swim-2".split(
        " ",
      ),
    choice: "hook-0",
  },
  "maw-attack": {
    seed: 0,
    version: 34,
    history:
      "canvas course-wreck swim-1 lash-0 line-1 line-2 dive swim-2 hook-0 feed-1-1 iron-2 hull swim-2 lantern-0 seam-1 glass-2 haul-locker rig-basket swim-1 wrap-0-1 anchor-1 patch-2".split(
        " ",
      ),
    choice: "keep-gear",
  },
  "grip-ready": {
    seed: 0,
    version: 34,
    history:
      "spar course-refuge swim-0 lantern-0 craftivo-1 line-2 dive swim-1 hook-0 sound-1 lull-2".split(
        " ",
      ),
    choice: "pry",
  },
  "mimic-counter": {
    seed: 0,
    version: 34,
    history:
      "spar course-refuge swim-0 hook-0 line-1 line-2 dive swim-0 anchor-0 patch-1 lull-2 dive swim-2".split(
        " ",
      ),
    choice: "lantern-0",
  },
  "choir-counter": {
    seed: 0,
    version: 34,
    history:
      "spar course-open swim-1 lantern-0 line-1 line-2 hull swim-0 anchor-0 patch-1 lull-2 dive swim-2 hook-0 hook-1 iron-2 haul-locker rig-basket swim-0 craftmara-0 block-1 net-2 keep-gear swim-1".split(
        " ",
      ),
    choice: "bell-0",
  },
  "mimic-attack": {
    seed: 1013904226,
    version: 34,
    history:
      "spar course-refuge swim-0 mitts-0 hook-1 comb-2 dive swim-1 feed-0-0 lantern-1 cask-2 keep-gear swim-2 bell-0 craftivo-1 feed-2-1 hull swim-1 line-0 line-1 lull-2 haul-locker rig-screen swim-2 net-0 seam-1 anchor-2".split(
        " ",
      ),
    choice: "hull",
  },
  "choir-attack": {
    seed: 0,
    version: 34,
    history:
      "spar course-open swim-1 lantern-0 line-1 line-2 hull swim-0 anchor-0 patch-1 lull-2 dive swim-2 feed-0-1 lash-1 iron-2 hull swim-0 float-0 lash-1 patch-2".split(
        " ",
      ),
    choice: "keep-gear",
  },
} as const;
