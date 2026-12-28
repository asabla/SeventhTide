# Seventh Tide v0.2 release candidate

The v0.2 candidate uses rules version 34. The human playtest, physical phone
and listening reviews are pending.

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
The implementation stack landed on main at `6961aec`. Local `check:ci`
passed 213 unit tests, 35 PostgreSQL integration tests, the voyage simulations
and all balance audits. Independent Bend verification and both GitHub jobs
passed on that revision. See the [merged candidate CI][candidate-ci].

### Before publication

- [ ] Complete #105 and #111 with actual new-player and experienced-player
      cooperation records and address observed blockers.
- [ ] Complete #109 with subjective headphone and phone speaker review.
- [ ] Complete the physical landscape-phone checks in #120.
- [ ] Merge any fixes from these sessions and close their validated issues.
      The milestone should then contain only the release task (#112) and its
      parent (#71).
- [ ] Verify the final release commit. Confirm that GitHub checks, PostgreSQL
      integration tests, simulation audits, Bend proofs and archived replay
      checks passed on that commit. Rerun verification after any changes.

### Publication and closure

1. Tag the verified commit and publish the v0.2 release with the final notes.
2. Link the release in #112 and close the issue.
3. Close #71 and the v0.2 milestone after all its issues are complete.

[candidate-ci]: https://github.com/asabla/SeventhTide/actions/runs/48248073712
