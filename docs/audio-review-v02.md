# v0.2 audio review

The game starts muted and retains independent foley, sea and score settings.
Confirmed impacts, creature reactions and final codas briefly reduce the sea
and score levels without changing the player's settings. Card movement and
navigation clicks do not reduce the background sound. The stereo positions and
delay of each impact continue to come from the presentation plan.

## Measured signal review

Open `/verification/audio/` with the repository root Vite server
(`npm exec -- vite --port 4174`). The page renders each of the 58 cues and a
stereo passage that combines card plays, brace, creature impact, damage, cold
and the combined-loss ending. It uses the same mixer and soundscape as Phaser.
The six audition controls play the rendered passage, including each independent
bus in isolation.

The initial sea-only peak was 0.6625 and RMS was 0.15218, compared with
0.2023 and 0.00867 for the effects-only passage. This indicated that the
continuous sea could mask short material cues. The revised source trims and
foreground envelope gave these measurements in Chrome at 48 kHz:

| Mix            |   Peak |     RMS |
| -------------- | -----: | ------: |
| Default        | 0.2693 | 0.02606 |
| All buses full | 0.3930 | 0.04084 |
| Effects only   | 0.3386 | 0.01390 |
| Sea only       | 0.2297 | 0.04735 |
| Score only     | 0.0835 | 0.02441 |
| Master muted   | 0.0000 | 0.00000 |

All 58 cues rendered with nonzero energy and no clipping. Noise-based cues
vary between runs. These measurements do not establish subjective loudness,
material recognition or speaker quality.

## Running game

The Iron Maw storm and combined-loss order were exercised with sound enabled
and reduced motion. Fatal warnings, resource readings, order confirmation and
the result remained readable in the storm. Muting the ending retained its
visual information. Weather is below the game surfaces and does not hide
critical cues behind audio.

## Listening gate

The cloud browser has no subjective audio monitoring available to the agent.
Playback was initiated, but no claim about what a person hears is made.
Before closing #109, a listener should play a complete voyage at defaults and
again with foley, sea and score independently. Check card contact, medallion
contact, course selection, each creature attack and release, resource impact,
and the five final codas. Check a phone speaker as well as headphones.
Record any clipping, masked signal, abrupt loop, cue that feels unrelated to
the material, or misleading spatial position. Record fixes and repeat the
listening session. Keep the issue open until this is done.
