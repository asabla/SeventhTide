# Host a voyage in your browser

After [setup](../../README.md#run-locally), run the static edition locally.

```sh
mise exec -- npm run build:pages
mise exec -- npx vite preview web --host 127.0.0.1
```

Open the printed address. For remote play, serve the contents of `web/dist` over HTTPS. On GitHub, select **Settings → Pages → GitHub Actions**. The [release workflow](../development.md#host-on-github-pages) deploys pushes to `gh-pages`. An address that starts with localhost or 127.0.0.1 only works on that computer.

1. Choose **Invite 3 friends**. Copy each sailor's link to a different friend in a private message. Anyone with that link can use the seat. The room code alone does not grant access.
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
