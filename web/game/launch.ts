import { runVoyage } from "./deck/voyage.ts";
import { createStage } from "./world/stage.ts";

const root = document.querySelector<HTMLElement>("#game");
const loading = document.querySelector("#loading");
if (!root || !loading) throw new Error("The raft needs a game surface.");
try {
  await Promise.all([
    document.fonts.load("italic 700 40px Alegreya"),
    document.fonts.load("700 26px Alegreya"),
    document.fonts.load("400 22px Alegreya"),
    document.fonts.load('700 22px "Barlow Condensed"'),
  ]);
  const stage = await createStage(root);
  const game = runVoyage(stage);
  loading.remove();
  if (import.meta.hot) import.meta.hot.dispose(() => game.dispose());
} catch (error) {
  loading.textContent = "The raft could not load. ";
  const ledger = document.createElement("a");
  ledger.textContent = "Use the accessible ledger";
  ledger.href = "./ledger.html" + location.search + location.hash;
  loading.append(ledger);
  console.error(error);
}
