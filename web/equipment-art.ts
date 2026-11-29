import {
  signatureCharacter,
  type CharacterId,
  type Move,
} from "@seventh-tide/rules";
import { cardImage } from "./cards.ts";
import { element } from "./dom.ts";
import lineRaft from "./assets/line-raft.jpg";
import lineWater from "./assets/line-water.jpg";
import hookRaft from "./assets/boathook-raft.jpg";
import hookWater from "./assets/boathook-water.jpg";
import beltRaft from "./assets/belt-raft.webp";
import beltWater from "./assets/belt-water.webp";
import anchorRaft from "./assets/anchor-raft.webp";
import anchorWater from "./assets/anchor-water.webp";
import netRaft from "./assets/net-raft.webp";
import netWater from "./assets/net-water.webp";
import ironRaft from "./assets/iron-raft.webp";
import ironWater from "./assets/iron-water.webp";
import blockRaft from "./assets/block-raft.webp";
import blockWater from "./assets/block-water.webp";
import kettleRaft from "./assets/kettle-raft.webp";
import kettleWater from "./assets/kettle-water.webp";
import mittsRaft from "./assets/mitts-raft.webp";
import mittsWater from "./assets/mitts-water.webp";
import caskRaft from "./assets/cask-raft.webp";
import caskWater from "./assets/cask-water.webp";
import lanternRaft from "./assets/lantern-raft.webp";
import lanternWater from "./assets/lantern-water.webp";
import glassRaft from "./assets/glass-raft.webp";
import glassWater from "./assets/glass-water.webp";
import bellRaft from "./assets/bell-raft.webp";
import bellWater from "./assets/bell-water.webp";
import hatchRaft from "./assets/hatch-raft.webp";
import hatchWater from "./assets/hatch-water.webp";
import combRaft from "./assets/comb-raft.webp";
import combWater from "./assets/comb-water.webp";
import haul from "./assets/haul-the-line.jpg";
import sound from "./assets/sound-the-depths.jpg";
import lash from "./assets/lash-the-timbers.webp";
import ration from "./assets/share-a-ration.webp";
import float from "./assets/float-on-the-line.webp";

import mara from "./assets/mara.webp";
import ivo from "./assets/ivo.webp";
import nell from "./assets/nell.webp";
import ada from "./assets/ada.webp";
import bram from "./assets/bram.webp";
import signe from "./assets/signe.webp";
import ruth from "./assets/ruth.webp";
import yara from "./assets/yara.webp";
import tomas from "./assets/tomas.webp";
import leif from "./assets/leif.webp";
import ewan from "./assets/ewan.webp";
import farah from "./assets/farah.webp";

const crewPhotos: Record<CharacterId, string> = {
  mara,
  ivo,
  nell,
  ada,
  bram,
  signe,
  ruth,
  yara,
  tomas,
  leif,
  ewan,
  farah,
};

const artwork: Partial<
  Record<NonNullable<Move["card"]>, { raft: string; water: string }>
> = {
  line: { raft: lineRaft, water: lineWater },
  hook: { raft: hookRaft, water: hookWater },
  belt: { raft: beltRaft, water: beltWater },
  anchor: { raft: anchorRaft, water: anchorWater },
  net: { raft: netRaft, water: netWater },
  iron: { raft: ironRaft, water: ironWater },
  block: { raft: blockRaft, water: blockWater },
  kettle: { raft: kettleRaft, water: kettleWater },
  mitts: { raft: mittsRaft, water: mittsWater },
  cask: { raft: caskRaft, water: caskWater },
  lantern: { raft: lanternRaft, water: lanternWater },
  glass: { raft: glassRaft, water: glassWater },
  bell: { raft: bellRaft, water: bellWater },
  hatch: { raft: hatchRaft, water: hatchWater },
  comb: { raft: combRaft, water: combWater },
};

export function equipmentImage(
  card: NonNullable<Move["card"]>,
  water: boolean,
) {
  return artwork[card]?.[water ? "water" : "raft"];
}

export function salvageArt(item: string) {
  const art = element("span", "", "equipment-salvage");
  art.dataset.salvage = item;
  art.setAttribute("aria-hidden", "true");
  return art;
}

export function equipmentArt(card: Move["card"], water: boolean) {
  if (!card) return undefined;
  if (card === "tin") return salvageArt("locker");
  if (card === "patch") return salvageArt("spar");
  if (card === "wrap") return salvageArt("canvas");
  const image = equipmentImage(card, water);
  return image ? cardImage(image) : undefined;
}

const toolIllustrations: Record<string, string> = {
  feed: ration,
  lash,
  float,
  haul,
  sound,
};

export function crewPortrait(id: CharacterId) {
  const portrait = element("span", "", "crew-portrait");
  portrait.style.setProperty("--portrait", `url("${crewPhotos[id]}")`);
  portrait.setAttribute("aria-hidden", "true");
  return portrait;
}

export function deckTool(id: string) {
  const signature = signatureCharacter(id);
  if (signature) {
    const portrait = crewPortrait(signature);
    portrait.classList.add("deck-tool");
    return portrait;
  }
  const image = toolIllustrations[id.split("-", 1)[0] ?? ""];
  if (!image) return undefined;
  const art = cardImage(image);
  art.className = "deck-tool";
  return art;
}
