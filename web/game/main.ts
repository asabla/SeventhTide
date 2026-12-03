import "@fontsource/alegreya/latin-400.css";
import "@fontsource/alegreya/latin-400-italic.css";
import "@fontsource/alegreya/latin-700.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/barlow-condensed/latin-700.css";
import { AUTO, Game, Scale } from "phaser";
import { WIDTH, HEIGHT } from "./layout.ts";
import { VoyageScene } from "./scene.ts";

const url = new URL(location.href);
if (
  url.searchParams.get("presentation") === "ledger" ||
  (innerWidth < 760 && url.searchParams.get("presentation") !== "game")
) {
  const ledger = new URL("ledger.html", location.href);
  ledger.search = location.search;
  ledger.hash = location.hash;
  location.replace(ledger);
} else {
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
  if (import.meta.hot) import.meta.hot.dispose(() => game.destroy(true));
}
