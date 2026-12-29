# Development and verification

Follow the [local quick start](../README.md#run-locally) to install dependencies and build the game. mise reads the Node.js version from [`.nvmrc`](../.nvmrc), the same file used in CI. The setup task runs `npm ci` against the lockfile. Rerun `mise run setup` after the lockfile changes.

If npm reports an unreviewed dependency install script, review it before you record an approval or denial in [package.json](../package.json). The project denies the install script for `fsevents`, Vite’s optional macOS watcher.

## Work on the game

Run `mise exec -- npm run dev` for Vite’s development server with live updates. `mise exec -- npm start` serves the production build on port 4173. The browser keeps a separate solo save for each origin, including each port. See [Hosting](hosting.md) for server and PostgreSQL configuration.

- [`web/`](../web/) contains the client. The landscape game at `/` uses Three.js and a typed session. The separate ledger at `/ledger.html` supplies a semantic alternative.
- [`packages/rules/`](../packages/rules/) contains the shared TypeScript rules for solo play and the voyage API.
- [`server/`](../server/) contains the Fastify service, voyage routes, and database migrations.
- [`tests/`](../tests/) covers shared rules, browser saves, and the voyage API with PostgreSQL.
- [`verification/`](../verification/) contains seeded simulations and the Bend model and proofs.
- [`art/`](../art/) contains original illustrations and generation notes. The browser uses optimized assets from [`web/assets/`](../web/assets/).

Follow [the repository conventions](../AGENTS.md) and review player-facing changes in the running game with the [UX guide](ux.md). For a rule change, follow the [replay compatibility steps](../.agents/skills/seventh-tide-voyage-rules/SKILL.md).

### Landscape game engine

The [session](../web/game/session.ts) owns saved runs, room synchronization and legal move submission. The [view model](../web/game/model.ts) projects the local hand and public crew. The [controller](../web/game/deck/controller.ts) updates the table from this projection. Keep the game independent of ledger HTML.

The [stage](../web/game/world/stage.ts) fits a 1440 × 810 play area inside the safe viewport. Its inverse transform maps pointer positions to the same coordinates on a monitor and a phone. The [table](../web/game/deck/table.ts) owns focus, drag capture, movement and the printed faces. The [director](../web/game/deck/direction.ts) reacts to confirmed changes. A frame cannot submit a move. Keep card text and hit areas in these shared modules.

The [woodcut](../art/README.md#living-woodcut) uses the same printed layers for WebGL 2 and the [Canvas renderer](../web/game/world/painted.ts). The Three.js camera is orthographic. Both renderers use the same cut edges, weather, motion preference and voyage state. Check both paths after changing the world. The hardware renderer loads in a separate chunk.

![The chart in the WebGL renderer](images/atlantic-webgl.jpg)

F2 or the Logbook opens the separate accessible ledger and preserves the room and saved voyage. A narrow portrait viewport prompts the player to rotate, or explicitly open the ledger. The query `?presentation=ledger` opens the ledger directly. Its Game view link returns to the same voyage. The game build has relative asset URLs so a native webview can serve it from a local origin. Multiplayer still requires the same-origin service and PostgreSQL.

### Preview the illustrated hand

Open [`/hand.html`](http://127.0.0.1:4173/hand.html) on the local game server. Choose an equipment pair and switch Mara between the raft and water to see both card faces. Drag a card into **Mara’s play** or select it and activate the tray. The Ship’s log shows what changed. Release outside the tray or press Escape during a drag to return the card to the hand. **Try another play** resets the study.

## Code quality

`mise exec -- npm run check` checks formatting, TypeScript and lint rules, HTML, CSS, test coverage, and the production build. The shared rules need at least 95% line coverage, 90% branch coverage, and 95% function coverage. Use `mise exec -- npm run format` to apply formatting, or `npm run lint` and `npm run typecheck` in a shell with mise activated for focused checks.

To run the main CI job locally, set `TEST_DATABASE_URL` to a separate PostgreSQL test database and run `mise exec -- npm run check:ci`. It runs `check`, database integration tests, voyage simulation, and the route, landfall, and crew audits. The database tests cover persistence, concurrent moves, bot assistance, private seats, and complete voyages.

## Simulate voyages

Run these commands from the repository root.

| Command                                              | What it checks                                                                                                                                                                                        |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mise exec -- npm run simulate -- 1024 2048`         | Simulates 1,024 deals from index 2,048. Checks that turns advance, voyages finish within 44 recorded moves, and replay reproduces the result. Counts rescue, hull loss, cold loss, and combined loss. |
| `mise exec -- npm run balance -- 512 1024 11`        | Plays both salvage choices on the same 512 deals from index 1,024 with rules version 11. Compares the routes offered and the choices that were the only way to survive a tide.                        |
| `mise exec -- npm run audit:routes -- 128 1024`      | Follows each legal route from the same position, then continues with the same play policy. Reports tide survival, final rescue, and replayable examples when choices led to different endings.        |
| `mise exec -- npm run audit:landfall -- 16 1024`     | Tries every legal final-tide sequence from the positions reached by mixed play. Checks the forecast and actual ending for each landing route.                                                         |
| `mise exec -- npm run audit:crew -- 32`              | Checks replay and completion for every ordered crew. Requires a cautious rescue in each seat setup and rotates seat setups for mixed and random play.                                                 |
| `mise exec -- node verification/landing/simulate.ts` | Compares spending and saving Sounding line across 1,024 deals. Counts landings by crews that never held the card.                                                                                     |

The simulator defaults to 512 seeds. Crew setups cover solo play, two or three human players, a missing friend, and a missing host. The main simulation uses cautious and random choices. Balance runs also use a mixed policy that sometimes chooses a random legal card or crew action.

The simulation reports tides with persistent creature pursuit, closing pursuit, successful bell or equipment diversions, and extra pursuit exposure.

Add `--all-decisions` to the route audit to include salvage, swimmer selection, card and crew actions, and equipment choices. Pass a rules version as the third argument to compare identical deals across versions. The landfall audit uses the actual bot policy and checks every legal human play sequence from each sampled entry. It records a replay when the mixed policy missed a rescue.

CI runs the simulation on 384 consecutive deals plus recorded deals 1048 and 1572. Deal 1572 reaches a combined hull and cold loss in solo play under rules version 22. The `--require-all-endings` option requires each crew setup to reach all four endings. Use `--include-deal` to add a reproducible deal by index. CI runs the route and landfall audits on four deals each and the crew audit with up to 32 deals to find a cautious rescue in each seat setup. Each ordered lineup also gets one mixed and one random run.

## Verify the tide outcome laws

Review [the verification toolchain](../verification/tide/mise.toml), then run these commands from the repository root.

```sh
mise trust verification/tide/mise.toml
mise -C verification/tide run verify
```

The GitHub Actions job `tide-laws` runs the same verification. The [Bend laws](../verification/tide/LAWS.bend) cover route availability, tide outcomes, and turn progress. The progress model assigns a budget of 36 moves for seven-watch voyages or 42 for charted eight-watch voyages, plus one possible swap at the locker and one possible sacrifice at the undertow. A legal move spends at least one from that budget. This bound assumes that the sailor with permission to act takes the move.

The verification compares the Bend model with the TypeScript rules at hull and cold boundaries and in replayed states from every rules version. It checks legal moves, resources, results, crew turn order, and seat permissions. The simulations exercise full voyages separately.

### Verify sound

The game uses Web Audio. After the player enables sound, [the recording player](../web/recordings.ts) loads three original Sound-generated recordings. The harbour strings in `adrift.mp3` fade into the procedural score on first boarding. The stereo water loop in `swell.mp3` follows the same surf profile as the synthesized sea. `shipboard.mp3` holds separate takes of taps, slides and hull knocks. Its offsets are in seconds. Check those cuts when replacing the recording. Keep the attack and release ramps to prevent clicks.

The procedural voices continue if a recording fails to load. Check mute and resume during loading. Test the transition from the chart to boarding, then a confirmed impact and a return to the harbour. The sound settings are local to the device. The cue planner in `web/game/audio-plan.ts` responds to confirmed public state changes. It does not play cues when a room poll returns the same state.

To render each procedural cue offline and check sample energy and peak amplitude, run `mise exec -- npm exec -- vite --port 4174` from the repository root. Open [the audio review](http://127.0.0.1:4174/verification/audio/). This is a development diagnostic, not part of the game build. It does not replace listening to the game with the sound console enabled.

### Compare chart courses

Run `mise exec -- npm run audit:courses -- 128` to force each of the three bearings for the same deals, both offered salvage options, and each seat profile. The report compares rescue, loss, arrival at the crossing, early channel marking, and cases where one bearing alone rescues the crew.

### Compare survival balance

Run `mise exec -- node verification/voyage/compare-survival.ts 128` to compare the same dealt seeds under versions 22 and 23, with cautious, mixed and random policies for solo, two-player and three-player crews. The report separates completed voyages from aggregate win totals and reports the remaining hull, rations and moves on rescue. These policies are diagnostic, not human playtest coverage.

### Compare equipment retention

Run `mise exec -- npm run audit:equipment -- 128` to compare versions 24 and 25 with the same deals and five seat profiles. The report counts retention, combinations, rescue and early losses and checks replay.

### Compare professions

Run `mise exec -- npm run audit:professions -- 64` to compare versions 26 and 27 across four complete rosters, solo and three-friend profiles, with matched seeds. The report counts rescues and all profession uses, validates their limits and checks deterministic replay.

Run `mise exec -- npm run audit:creatures -- 64` for matched deals across the three bearings, five seat profiles and rules versions 27 and 28. It reports the actual creature penalties, diversions and endings. The crew audit uses 32 deals because an ordered lineup can need more than eight deals to find a cautious rescue; the requirement to find a rescue in every seat setup remains unchanged.

Run `mise exec -- npm run audit:rigs -- 64` for a matched comparison of versions 28 and 29. It counts installed fittings and actual benefits and verifies that installation spends exactly one ration and keeps both equipment cards.

Run `mise exec -- npm run audit:finales -- 64` for matched versions 29 and 30 across all three bearings and five seat profiles. The report counts approach survivors, preparations, available and chosen crossings, and rescues. The exhaustive landfall audit checks the exact final resource forecast, including separately spent rations and brace.

### Versioned outcome regression

The rules-34 release gate contains 23 legally replayed terminal checkpoints: all sixteen hull/cold masks, an ordinary and a prepared-route rescue for each bearing, and a position with no surviving course. The twelve fixed charter checkpoints distinguish rescue with the objective, rescue without the objective, rescue on the wrong bearing and defeat. Each records exact settled hull, crew cold, rations and course. The unit tests verify all available course forecasts along each accepted history. The database suite reconstructs those same histories for all three authenticated seats and checks public resources, watch receipts and private-hand isolation. Bend checks the independent terminal classification for all alternatives at these final positions.

Historical replay fingerprints cover three accepted histories per rules version, 1–34. They were captured at commits `bc42eaf` (versions 1–31), `88b7c1d` (32), `f361faf` (33) and `07d8137` (34). Each digest includes every accepted game state, settled numeric route result and available move identity; presentation text and journal formatting have separate tests. The source commit, seed and accepted IDs are recorded so an unexpected difference can be investigated against the archived implementation, rather than accepted as a new baseline.

Run the focused check with `mise exec -- node --test tests/versioned-outcomes.test.ts`. When adding a rule version, capture new cases from the new committed implementation with `mise exec -- node verification/voyage/capture-replays.ts "$(git rev-parse HEAD)"`. Append the records to the historical fixture without replacing earlier digests. Add the new legal terminal and charter matrix, retaining the earlier version's fixtures and assertions. The current-version gate must fail until a new version receives its own complete matrix. A material change to an old fingerprint requires investigation and a compatibility fix, not regeneration of its expected digest.

### Final balance audit

Run `mise exec -- npm run audit:balance -- 12` to compare the previous and current rules on matched deal/configuration inputs. Use `--versions 30,31` for an explicit historical comparison, `--current` to use the actual current rules, `--cautious` to isolate coordinated decisions and `--summary` to omit the detailed matrix while retaining every marginal dimension. Both offered salvage choices, three rosters, all five seat profiles, all bearings and the selected policies are included. The audit reports loss causes, completion lengths, all-fatal event positions, conditional routes, and equivalent, dominated or meaningful surviving route pairs. Add `--branches 1` to continue each authorized event choice from the first deal in each configuration to a terminal result. Its chosen continuation must reproduce the baseline voyage. The audit also checks fixed charter attainability in all three normal seat profiles on every included version. See the [v0.2 balance report](balance-v02.md) for measured results. This finite audit is not a human enjoyment measurement; use the [v0.2 human playtest protocol](playtest-v02.md) to collect actual feedback. CI uses four deals on current rules without continuation branching; the separate route audit exercises full legal continuations.

### Matched crossing alternatives

Run `mise exec -- npm run audit:crossings -- 24` to compare the final legal courses on identical pre-crossing move histories from rules 31 and 32. It samples three rosters, all five seat profiles, three bearings, three policies and rotating salvage choices. For each reached crossing, it resolves **every** offered route, checks the forecast against settlement, and reports rescue, hull loss, cold loss and combined loss by route. It also records the ordinary choices' rescue overlap and resource dominance, and groups the results by brace, raft fitting, swimmer relief, preparation, roster, profile, policy and salvage.

The first 24-deal audit for rules 32 replayed 1,095 crossings from 3,240 attempted voyages. Scout was almost always fatal on rules 31. Giving it no extra swimmer cold and spending all brace was not sufficient alone: it then dominated Force on too many of the survivable crossings. The final adjustment lets the crew shelter low during Force even without spare brace, without preventing hull damage. The results below compare three distinct outcomes of the ordinary alternatives, not independent voyage win rates.

| Bearing    | Reached | Force only, 31 → 32 | Scout only, 31 → 32 | Both, 31 → 32 | All courses fatal, 31 → 32 |
| ---------- | ------: | ------------------: | ------------------: | ------------: | -------------------------: |
| Wreckage   |     395 |             117 → 9 |              0 → 36 |       0 → 115 |                  195 → 193 |
| Refuge     |     375 |            146 → 22 |               0 → 8 |       0 → 135 |                  161 → 158 |
| Open water |     325 |             35 → 15 |              2 → 47 |        1 → 36 |                  161 → 159 |

Rescue with a prepared final route remained unchanged (66/76, 86/93 and 97/113). The independent marked-channel and echo routes also retained their original forecasts. These are matched conditional outcomes, not a substitute for the full voyage simulation or human playtests. The CI smoke audit uses four deals.

### Creature counter opportunities

Run `mise exec -- npm run audit:counters -- 12 32` and `mise exec -- npm run audit:counters -- 12 33` to compare three rosters, all five seat profiles, all bearings, three policies and rotating salvage. The audit uses legal moves to distinguish a counter possible with some swimmer assignment, possible with the selected assignment, and actually committed. It does not expose the other players' private cards to the game. It reports loss categories, pursuit pressure, conditional routes and public replay checkpoints.

| Encounter                        | Reached (32 → 33) | Possible chosen role (32 → 33) | Offered counter (32 → 33) | Chosen counter (32 → 33) |
| -------------------------------- | ----------------: | -----------------------------: | ------------------------: | -----------------------: |
| Grip                             |     1,471 → 1,479 |                      160 → 771 |                   22 → 74 |                  22 → 49 |
| Second wake                      |         773 → 781 |                      100 → 781 |                  34 → 401 |                 33 → 312 |
| Pursuit outside the wake or grip |     3,520 → 3,438 |                      979 → 975 |                 176 → 161 |                176 → 161 |
| Final crossing under pursuit     |         362 → 355 |                      104 → 112 |                     9 → 8 |                    5 → 3 |

In the 1,620 matched deal/configuration trials per version, rescues were 336 and 335. The first change (alternate equipment only) raised opportunities slightly, but still left the grip at 27 offered routes and the wake at 51. The manual fallback costs a full crew turn and cold. The grip still requires tackle from a second sailor, so the chosen assignment does not guarantee the counter is committed. Do not reduce the distinct pursuit counter or brace requirements for each bearing merely to increase the number of echo crossings.

### Encounter families

Run `mise exec -- npm run audit:encounters -- 12 33` and `mise exec -- npm run audit:encounters -- 12 34`. The same 1,620 deal, roster, seat-profile, bearing and policy configurations are run against each rules version. Each reachable event is branched to every legal settlement; the comparison checks forecast, resulting hull and cold, route survival, preparation, channel marks, gear recovery and pursuit. The two policies can reach different later positions, so these are conditional counts, not exact paired states or human win rates. Resource dominance requires the same next phase and future flags; gear recovery and different preparation are not treated as equal.

| Encounter                | Reached (33 → 34) | All legal courses fatal (33 → 34) | Tactical identity                                                                  |
| ------------------------ | ----------------: | --------------------------------: | ---------------------------------------------------------------------------------- |
| The broken hulk          |         527 → 527 |                           21 → 21 | Two-ration salvage vs high hull pressure.                                          |
| The wreck field          |         461 → 462 |                           35 → 34 | Catch a ration with spare brace or dive for stores; brace preparation matters.     |
| The iron graveyard       |         296 → 296 |                           64 → 64 | High structural pressure and risky passage; fitted ribs mitigate hull contact.     |
| The towline              |         296 → 304 |                           35 → 39 | Drag the rope or slip it for extra swimmer cold.                                   |
| The Atlantic squall      |         302 → 301 |                           57 → 56 | Severe swell without recoverable supplies, rather than a supply opportunity.       |
| The sheltered shoal      |         527 → 527 |                            12 → 6 | Warm the raft in the lee or spend brace on individual swimmer relief; no supplies. |
| The abandoned station    |         313 → 315 |                           70 → 73 | Prepare and commit the pier signal to mark the channel, or search for rations.     |
| The glass sea            |         528 → 528 |                           13 → 13 | Early open-water channel sounding or a floating ration.                            |
| The second wake          |         781 → 787 |                           43 → 48 | Noise preparation opens a lower-exposure echo, with hull and ration alternatives.  |
| The bell buoy            |         337 → 336 |                           49 → 48 | Brace to distinguish the chain and bell; high supply reward for the true signal.   |
| Something under the raft |       1479 → 1480 |                         145 → 144 | Water rig and raft tackle prevent pursuit; two dangerous fallbacks.                |
| The drifting locker      |       1220 → 1222 |                         124 → 128 | Risk exposure for the salvage/recovery decision or leave the locker.               |
| The undertow             |         675 → 672 |                           98 → 94 | Sacrifice equipment to escape pursuit or keep the gear and take cold.              |
| The iron breakwater      |         219 → 219 |                           32 → 32 | Brace through the iron with two brace to secure the cable.                         |
| The false light          |         226 → 227 |                           44 → 42 | Swimmer route and one brace prepare the true signal.                               |
| The long swell           |         218 → 219 |                           74 → 73 | Swimmer route times the current; alternative preserves condition.                  |
| The tow cable            |         187 → 187 |                           59 → 59 | Earned cable costs one hull and relieves swimmer cold.                             |
| The cutter's signal      |         182 → 185 |                           49 → 60 | Earned signal costs a held swimmer ration and relieves two cold.                   |
| The final current        |         144 → 146 |                           70 → 70 | Earned current costs two brace and relieves swimmer cold.                          |

The baseline found the lee strictly better in 376 of 465 jointly surviving shoal positions. After the wading change there are 487 distinct trade-offs in 508 jointly surviving positions, with both ordinary routes sometimes the only survival. The wreck field was overwhelmingly played as a dive (423 of 461); the earned catch creates 24 resource-dominant braced hull positions without guaranteeing brace. The first station design only accepted a raft lantern and recorded no new marks; adding a risky one-turn manual signal produced eight surviving pier-mark opportunities in 315 reached stations. The other families already have distinct costs, supply, recovery, pursuit, or finale prerequisites and did not warrant general difficulty inflation. Across all configurations, rescues changed from 335 to 329. All three loss categories remain.

### Reproduce the acceptance histories

The rules-34 fixture matrix records legal move IDs and the exact terminal
hull, three cold totals, held rations and last course. It covers all sixteen
hull/cold masks, all twelve bearing × crossing type × rescue-margin outcomes,
and the four verdicts for each of the three charters. The seed-zero fifth
watch has one fatal and one surviving course while Mara is at the cold limit.
The regression checks that branch under both the original rules 31 and the
current rules 34.

Run the fixture tests with `mise exec -- node --test tests/versioned-outcomes.test.ts`.
The database suite runs each complete current history through the authenticated
three-seat room API from departure, through recovery and the final settlement.
It checks the public forecast and permissions at every course and recovery
decision. Only the initial seed and rules version are set directly in the
test database. All moves are submitted through the room API. No invite
credentials are persisted in the fixtures.

To inspect an actual table at a known legal checkpoint in a local build:

```sh
mise exec -- npm run build
mise exec -- npm run acceptance -- --list
mise exec -- npm run acceptance -- win-course-wreck-prepared-comfortable
mise exec -- npm run acceptance -- win-course-wreck-prepared-comfortable 25
```

The first acceptance command lists keys and move counts. The second prints
each move index and phase. The third writes the selected checkpoint to
`web/dist/acceptance/index.html`. Run the local server as described in the
README and open `/acceptance/` in a separate browser profile, then select
**Load fixture and open game**. This action replaces the local solo save. Bots can finish their pending turns
when the checkpoint is restored; select a settled event or boarding checkpoint
when the exact recorded position is required.
This fixture loader is generated after the build and must not be deployed.
A fresh build removes it. It contains only deterministic sample history,
never a live shared room or another player's private cards.

## Host on GitHub Pages

Select **GitHub Actions** under **Settings → Pages**. Only `gh-pages` can deploy. The branch tracks released source commits. The workflow builds the game there and publishes only `web/dist`. A push to `main` does not publish a release.

To publish a release, fetch `main`, check that its latest commit has passed CI, then advance `gh-pages` to that commit.

```sh
git fetch origin main
gh run list --branch main --commit "$(git rev-parse origin/main)"
git push origin origin/main:refs/heads/gh-pages
```

If the push would discard changes, stop and inspect the branch history. To repeat a deployment, run **Publish Seventh Tide** on `gh-pages`. A manual run on another branch builds the artifact without deploying it.

Run `npm run build:pages` to check the static entry points and their local references. Serve the result under any project path with HTTPS or localhost. Solo voyages use browser storage. The database and Node server are only needed for API rooms.

## Browser rooms

Run `npm run dev -- --mode pages` on localhost or serve `npm run build:pages` output over HTTPS. Choose a friend count. Send each person only their own link. Each friend chooses a sailor and selects Ready to sail. The host can then cast off. Keep the host tab open. Treat the host as trusted because that browser runs the full simulation.

The default peer build sends encrypted introductions through the public EMQX test broker. The broker sees topics, connection addresses and timing. It can drop messages. Replace it with a broker you control for production. For example, set `VITE_SIGNAL_URL=wss://broker.example.org/mqtt` when you build. Use a broker that permits anonymous publish and subscribe on the per-seat topics. Never put secrets in Vite environment variables.

### Reach crews behind routers

The peer build uses Cloudflare STUN for public address discovery. Set `VITE_TURN_URL=https://example.org/credentials` at build time for optional TURN. The endpoint must accept POST from the game origin and return an `iceServers` array with TURN URLs, a username and a temporary credential. Rate limit this endpoint, restrict allowed origins and set a spending cap. Keep the provider key in the issuer only. Use [the credential issuance guide](https://developers.cloudflare.com/realtime/turn/generate-credentials/). Test a blocked UDP network before relying on a deployment.

For direct manual connections, open the game with `?manual=1` before inviting. This disables the broker, STUN and TURN. Use a network that permits direct connections. Send one private invite at a time. The guest selects **Copy offer** and sends the code to the host. The host selects **Paste offer**, then **Copy answer** and returns that code to the same guest. The guest selects **Paste answer**. Allow clipboard access. Repeat for each guest. Reopen the link for a new exchange after a dropped connection.

[The optional Cloudflare Worker](../relay/worker.ts) serves `/credentials`. Set `GAME_ORIGIN` to the exact origin without a path. Configure a Workers rate limiting binding named `LIMIT`, and add `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` as Worker secrets. It issues one-hour credentials at negotiation. An origin check does not authenticate players. Limit provider usage before exposing this public endpoint.
