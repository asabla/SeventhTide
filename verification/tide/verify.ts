import { checkFour } from "./check-four.ts";
import { checkTerminal } from "./check-terminal.ts";
import { checkStorm } from "./check-storm.ts";
import { checkIdentities } from "./check-identities.ts";
import { checkScout } from "./check-scout.ts";
import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkFinales } from "./check-finales.ts";
import { checkRigs } from "./check-rigs.ts";
import { checkCreatures } from "./check-creatures.ts";
import { checkProfessions } from "./check-professions.ts";
import { checkEquipment } from "./check-equipment.ts";
import { checkEncounters } from "./check-encounters.ts";
import { checkProgress } from "./check-progress.ts";
import { checkOpenings } from "./check-openings.ts";
import { compileReference } from "./reference.ts";

execFileSync("bend", ["PROOF.bend", "--verdict"], { stdio: "inherit" });
const directory = await mkdtemp(join(tmpdir(), "seventh-tide-proof-"));
try {
  const [encounters, progress, openings] = await Promise.all([
    compileReference(directory, "Encounter"),
    compileReference(directory, "Progress"),
    compileReference(directory, "Opening"),
  ]);
  checkEncounters(encounters);
  checkEquipment(encounters);
  checkProfessions(encounters);
  checkCreatures(encounters);
  checkRigs(encounters);
  checkFinales(encounters);
  checkStorm(encounters);
  checkScout(encounters);
  checkIdentities(encounters);
  checkTerminal(encounters);
  checkFour(encounters, progress);
  checkProgress(progress);
  checkOpenings(openings);
} finally {
  await rm(directory, { recursive: true, force: true });
}
