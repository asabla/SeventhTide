import { AUTO, Game, Scale } from "phaser";
import { WIDTH, HEIGHT, landscapePresentation } from "./layout.ts";
import { VoyageScene } from "./scene.ts";

const url = new URL(location.href);
if (landscapePresentation(url.searchParams.get("presentation")) === "ledger") {
  const ledger = new URL("ledger.html", location.href);
  ledger.search = location.search;
  ledger.hash = location.hash;
  location.replace(ledger);
} else {
  const ledgerLink = document.querySelector<HTMLAnchorElement>(
    "#orientation-ledger",
  );
  if (ledgerLink) {
    const ledger = new URL("ledger.html", location.href);
    ledger.search = location.search;
    ledger.searchParams.set("presentation", "ledger");
    ledger.hash = location.hash;
    ledgerLink.href = ledger.href;
  }
  // Canvas text must measure the actual typeface before creating card layouts.
  await Promise.allSettled([
    document.fonts.load("400 24px Alegreya"),
    document.fonts.load("italic 400 24px Alegreya"),
    document.fonts.load("700 24px Alegreya"),
    document.fonts.load('600 24px "Barlow Condensed"'),
    document.fonts.load('700 24px "Barlow Condensed"'),
  ]);
  const game = new Game({
    type: AUTO,
    parent: "game",
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: "#081619",
    scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
    scene: VoyageScene,
    banner: false,
    audio: { noAudio: true },
    input: { mouse: true, touch: true, keyboard: true, gamepad: false },
  });
  const resize = () => game.scale.refresh();
  window.visualViewport?.addEventListener("resize", resize);
  game.events.once("destroy", () =>
    window.visualViewport?.removeEventListener("resize", resize),
  );
  if (import.meta.hot) import.meta.hot.dispose(() => game.destroy(true));
}
