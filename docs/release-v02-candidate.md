# Seventh Tide v0.2 release candidate

**Draft — not a published release.** The milestone is not complete until the
remaining separate-screen human sessions, physical-phone checks and listening
review are recorded and the stacked changes are merged. The rules version is
34; the release version is a product version, not a rules version.

## Player-facing changes

- Clearer watch forecasts, reversible card selection, conditional route
  requirements, exact route costs and deliberate fatal-order confirmation.
- Distinct salvage supplies, bearing trade-offs, profession and equipment
  choices, voluntary crew roles, bot intentions, and explicit crew handoffs.
- Skippable watch receipts and causal voyage journals; optional early and
  late-watch practice.
- More distinct encounter families, creature counter opportunities and final
  approach/crossing choices. Charters remain optional objectives independent
  of rescue.
- Five original aftermath scenes, creature reactions, more focused material
  foley, and independent sea, score and effects buses.
- A simpler shared landscape table: the local hand and current decision are
  prominent; secondary readings and controls are in the watch book and
  logbook. The same Phaser game supports mouse, keyboard and emulated phone
  touch. The accessible ledger remains an explicit alternative.
- Solo and crew same-deal retries preserve the original conditions. Fresh
  deals use current rules and a new shuffle.

## Verification and remaining gates

The acceptance matrix contains 41 current legal histories, including all
sixteen hull/cold masks, all twelve combinations of bearing, crossing type
and rescue margin, and each of the four charter verdicts on three charters.
Archived rules 1–34 have recorded progression fingerprints. The current
Bend laws independently check the route, resource, progress and seat
boundaries and 102 reachable terminal alternatives.

The matched balance audit and human session protocol are in
[balance-v02.md](balance-v02.md) and [playtest-v02.md](playtest-v02.md).
The sound review is in [audio-review-v02.md](audio-review-v02.md).
The numerical audits are not observations of player enjoyment.

Before publishing:

- [ ] Complete #105 and #111 with actual new-player and experienced-player
      cooperation records and address observed blockers.
- [ ] Complete #109 with subjective headphone and phone speaker review.
- [ ] Complete the physical landscape-phone checks in #120.
- [ ] Merge the complete stack from the bottom up using Rebase and merge;
      verify the v0.2 milestone has no remaining issues.
- [ ] On the exact merged candidate, run the repository checks, PostgreSQL
      integration suite, full simulation audits and independent Bend verification.
      Confirm required GitHub checks are green and the archived histories still
      replay.
- [ ] Prepare the release tag and publish these notes only when the milestone
      is complete. Do not tag or publish the draft.
