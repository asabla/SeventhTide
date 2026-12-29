# Seventh Tide

Seventh Tide is a cooperative maritime horror card game for computer monitors and landscape phones. Salvage what you can from a sinking ship, then keep the crew alive for seven tides. Each watch, choose who swims, play equipment or a crew action, and decide how much hull or warmth you can afford to lose. The final tide has two watches, and spare brace and risky supply routes are essential to survival.

Play solo with two bots or invite up to three friends in the [browser-hosted edition](docs/peer/README.md). Each sailor has a private hand and a turn every watch.

![The Iron Maw approaches as Mara chooses between her equipment and crew actions](docs/images/woodcut-iron-maw.jpg)

## Run locally

Install [mise](https://mise.jdx.dev/installing-mise.html). Review [mise.toml](mise.toml) and run these commands from the repository root.

```sh
mise trust
mise install
mise run setup
mise exec -- npm run build
mise exec -- env DATABASE_URL= npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173) and choose **Solo voyage**. Solo voyages save in the browser. Use landscape orientation on a phone. For the accessible ledger, press F2 or open it from the Logbook. The empty database variable ensures solo play works even if your shell has a previous multiplayer configuration. To invite friends, start the server with PostgreSQL. [Host a crew voyage](docs/hosting.md)

## Guides

- [Playing Seventh Tide](docs/playing.md) explains the turn sequence, crew signals, and how to rejoin a voyage.
- [Development and verification](docs/development.md) covers the project layout, quality checks, simulations, and Bend laws.
- [UX guide](docs/ux.md) and [art notes](art/README.md) explain how the game looks and how to verify visual changes.

Report bugs or ask for help in [GitHub Issues](https://github.com/asabla/SeventhTide/issues).
