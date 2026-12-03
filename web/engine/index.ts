import { AUTO, Game, Scale } from "phaser";
import { TableScene } from "./table-scene.ts";
import { TABLE_HEIGHT, TABLE_WIDTH } from "./layout.ts";

function useLedger() {
  const url = new URL(location.href);
  url.searchParams.set("presentation", "ledger");
  location.assign(url);
}

export function mountTable() {
  const parent = document.getElementById("game-root");
  if (!parent) throw new Error("Missing game surface.");
  document.body.classList.add("engine-loading");
  const game = new Game({
    type: AUTO,
    parent,
    width: TABLE_WIDTH,
    height: TABLE_HEIGHT,
    backgroundColor: "#0c1712",
    scale: { mode: Scale.FIT, autoCenter: Scale.CENTER_BOTH },
    banner: false,
    audio: { noAudio: true },
    scene: TableScene,
    input: { keyboard: true, mouse: true, touch: true, gamepad: false },
  });
  const key = (event: KeyboardEvent) => {
    if (event.key === "F2") {
      event.preventDefault();
      useLedger();
    }
  };
  window.addEventListener("keydown", key);
  window.addEventListener("ledger-view", useLedger);
  if (import.meta.hot)
    import.meta.hot.dispose(() => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("ledger-view", useLedger);
      document.body.classList.remove("engine-active", "engine-loading");
      game.destroy(true);
    });
}
