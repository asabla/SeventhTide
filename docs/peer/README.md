# Host a voyage in your browser

After [setup](../../README.md#run-locally), run the static edition locally.

```sh
mise exec -- npm run build:pages
mise exec -- npx vite preview web --host 127.0.0.1
```

Open the printed address. For remote play, serve the contents of `web/dist` over HTTPS. On GitHub, select **Settings → Pages → GitHub Actions**. The [release workflow](../development.md#host-on-github-pages) deploys pushes to `gh-pages`. An address that starts with localhost or 127.0.0.1 only works on that computer.

1. Choose **Play with friends → Invite 3 friends**. Copy each sailor's link to a different friend in a private message. Anyone with that link can use the seat. The room code alone does not grant access.
2. Each friend opens their link, chooses a sailor and confirms readiness. The host starts the voyage when everyone is aboard. Keep the host tab open. The browser with the original deal can inspect all hands, so only join a host you trust.
3. All four sailors can swim, play, signal, and receive supplies. On each watch one swims and three stay aboard. The helm assigns the swimmer and makes shared decisions. Two spare brace are needed for warmth. Cold increases again on tide six. All four must survive.
4. To reconnect, reopen the same private link. To restore a host, use **Return to crew** in the same browser profile. Clearing site data removes the host's record.

The two- and three-player tables still have three sailors. The [database server](../hosting.md) retains these tables. Four friends use the static edition. Run `mise exec -- npm run audit:four -- 48` to simulate 288 four-sailor voyages with rotating roles and crew cover.

## Network options

The normal build uses the public EMQX MQTT broker for encrypted WebRTC introductions and Cloudflare STUN for address discovery. These services can see connection metadata. Peers can see each other's network addresses. Game orders and private views use WebRTC data channels. Public services have no availability guarantee.

To choose a broker, build with `VITE_SIGNAL_URL=wss://example.org/mqtt mise exec -- npm run build:pages`. To support restricted networks, set `VITE_TURN_URL` to an HTTPS endpoint that accepts a cross-origin POST and returns `{"iceServers":[{"urls":"turns:relay.example.org:443","username":"temporary","credential":"temporary"}]}`. Limit requests and issue short-lived credentials. Keep permanent secrets out of the bundle. Without a relay some networks cannot connect.

Open `?manual=1` before creating a room to avoid the broker, STUN and TURN. Share the private link first. Exchange one guest's offer and the host's answer by copy and paste before connecting the next guest. Stay on a directly reachable network. Repeat the exchange after a disconnection.

## Play offline

Open the static game once while online. Allow the game to finish downloading before going offline. Use the browser's install or add-to-home-screen command if available. Reopen the game at the same address to play solo or read the ledger. The browser may evict cached data when storage is low. Close all game tabs and reopen while online to pick up a new edition.

The offline copy contains only public game files. Saves stay in the current browser profile. Online introductions and relays still need a network. An installed copy can have a separate storage area from a regular tab.

## Sound and leaving a voyage

Tap **Sound** or the ship’s bell to toggle audio. Press **M** while playing or reading a book. **Menu → Sound & motion** adjusts the mix. **Esc** cancels a selection or closes an open page. With no selection during play, it opens the exit confirmation.

Use the anchor in the top right to leave. **Stay aboard** returns to the current choice.

- **Exit voyage → End voyage** discards the current run after confirmation. The crew, charter and journal stay.
- **Leave crew** takes a guest back to the harbour. The private link still works while the host has the voyage.
- The browser host can select **Exit voyage**. **Pause and leave** keeps the save for **Return to crew**. **End for everyone** asks for confirmation before removing the save. Connected guests receive an end notice. A disconnected guest cannot receive that notice or rejoin an ended voyage.

[Sound on the raft](voyage-sound.jpg) · [Muted on a landscape phone](voyage-muted.jpg) · [Solo exit confirmation](voyage-exit.jpg)

## Change hosts

In an active online voyage, open **Exit voyage → Pass hosting**. Select a connected friend and confirm. Only do this with a trusted friend. Their browser receives the deal, all seat links and the full history. The friend takes the helm. Each player keeps their sailor, hand and original link. Keep both tabs open until the table returns. The new host can use crew cover if you leave.

The receiving browser stores an inactive copy first. After it acknowledges that write, the original host replaces its saved game with a receipt and releases the copy. If activation is interrupted, reopen both seats in their original browser profiles. The matching receipt lets those two browsers finish the handoff. If the original host disappears before arranging a transfer, play pauses until that browser returns. Manual connections keep the original host.

For incompatible versions, close every game tab on each device, open the static site online and rejoin with the original links. Do not clear the host's site data. For blocked networks, use a relay or change networks.

## Configure GitHub Pages

Set the optional Actions repository variables `VITE_SIGNAL_URL` and `VITE_TURN_URL` before a Pages build. Both addresses are public. An unset signal address selects the default broker. An unset TURN address permits direct connections only.

For Cloudflare TURN, deploy the [credential Worker](../../relay/worker.ts) separately. Set `GAME_ORIGIN` to the exact origin without a path, for example `https://asabla.github.io`. Bind `LIMIT` to a Worker rate limiter. Configure `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` as Worker secrets. Set the Pages variable `VITE_TURN_URL` to the Worker's HTTPS `/credentials` URL. Apply provider spending limits. Origin checks and IP throttling do not authenticate players.
