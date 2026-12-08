// Legal v31 replay from seed 0 in the v0.2 player audit.
const history = [
  "spar course-wreck",
  "swim-0 lantern-0 line-1 line-2 dive",
  "swim-1 feed-0-0 patch-1 lull-2 dive",
  "swim-2 feed-0-1 kettle-1 iron-2 haul-locker rig-basket",
  "swim-0 anchor-0 hook-1 patch-2 keep-gear",
  "swim-1 hook-0 float-1 cask-2 dive",
  "swim-2 mitts-0 seam-1 feed-2-2 dive",
  "swim-0 craftmara-0 feed-1-2 bell-2 hull",
  "swim-1",
]
  .join(" ")
  .split(" ");
export const watchReplays = {
  "journey-cards-1": history.slice(0, 3),
  "journey-cards-5": history.slice(0, 24),
  "cold-card-event": history.slice(0, 27),
  "journey-cards-7": history.slice(0, 34),
  "journey-cards-8": history.slice(0, 39),
  "journey-cards-3": history.slice(0, 13),
  "journey-cards-4": history.slice(0, 19),
};
