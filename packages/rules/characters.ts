interface Character {
  name: string;
  job: string;
  since?: number;
  signature: {
    key: string;
    name: string;
    detail: string;
    position: "water" | "raft";
    brace?: number;
    cold?: number;
    hull?: number;
    food?: number;
    swimmerCold?: number;
    swimmerFood?: number;
    raftCold?: number;
    sheltersSwimmer?: true;
  };
}

type CharacterId =
  | "mara"
  | "ivo"
  | "nell"
  | "ada"
  | "bram"
  | "signe"
  | "ruth"
  | "yara"
  | "tomas"
  | "leif"
  | "ewan"
  | "farah";

export const rosterRulesVersion = 20;
export const expandedCrewVersion = 21;

export const characters: Readonly<Record<CharacterId, Character>> = {
  mara: {
    name: "Mara",
    job: "Boatswain",
    signature: {
      key: "rig",
      name: "Tension the line",
      detail: "Gain 2 brace. Take 1 cold.",
      position: "water",
      brace: 2,
      cold: 1,
    },
  },
  ivo: {
    name: "Ivo",
    job: "Shipwright",
    signature: {
      key: "seam",
      name: "Caulk the seam",
      detail: "Repair 1 hull. Take no cold.",
      position: "raft",
      hull: 1,
    },
  },
  nell: {
    name: "Nell",
    job: "Lookout",
    signature: {
      key: "lull",
      name: "Call the lull",
      detail: "The swimmer takes 1 less cold from exposure this tide.",
      position: "raft",
      sheltersSwimmer: true,
    },
  },
  ada: {
    since: rosterRulesVersion,
    name: "Ada",
    job: "Rigger",
    signature: {
      key: "double",
      name: "Double the lash",
      detail: "Gain 3 brace. Take 1 cold.",
      position: "raft",
      brace: 3,
      cold: 1,
    },
  },
  bram: {
    since: rosterRulesVersion,
    name: "Bram",
    job: "Wreck diver",
    signature: {
      key: "plank",
      name: "Bring up a plank",
      detail: "Repair 2 hull. Take 1 cold.",
      position: "water",
      hull: 2,
      cold: 1,
    },
  },
  signe: {
    since: rosterRulesVersion,
    name: "Signe",
    job: "Steward",
    signature: {
      key: "pour",
      name: "Pour the last cup",
      detail: "Both sailors on the raft shed 1 cold.",
      position: "raft",
      raftCold: -1,
    },
  },
  ruth: {
    since: expandedCrewVersion,
    name: "Ruth",
    job: "Galley cook",
    signature: {
      key: "stores",
      name: "Break out the stores",
      detail: "Give the swimmer 1 ration. Shed 1 cold.",
      position: "raft",
      swimmerFood: 1,
      cold: -1,
    },
  },
  yara: {
    since: expandedCrewVersion,
    name: "Yara",
    job: "Sailmaker",
    signature: {
      key: "oilskin",
      name: "Stretch the oilskin",
      detail: "The swimmer sheds 2 cold. Take 1 cold.",
      position: "raft",
      swimmerCold: -2,
      cold: 1,
    },
  },
  tomas: {
    since: expandedCrewVersion,
    name: "Tomas",
    job: "Linesman",
    signature: {
      key: "strain",
      name: "Take the strain",
      detail: "Gain 3 brace. Spend 1 ration.",
      position: "water",
      brace: 3,
      food: -1,
    },
  },
  leif: {
    since: expandedCrewVersion,
    name: "Leif",
    job: "Cooper",
    signature: {
      key: "stave",
      name: "Fit the spare stave",
      detail: "Repair 1 hull and gain 1 brace. Spend 1 ration.",
      position: "raft",
      hull: 1,
      brace: 1,
      food: -1,
    },
  },
  ewan: {
    since: expandedCrewVersion,
    name: "Ewan",
    job: "Oarsman",
    signature: {
      key: "reset",
      name: "Reset the lashings",
      detail: "Repair up to 2 hull. Spend 2 brace.",
      position: "raft",
      hull: 2,
      brace: -2,
    },
  },
  farah: {
    since: expandedCrewVersion,
    name: "Farah",
    job: "Cargo master",
    signature: {
      key: "jettison",
      name: "Cut the drag",
      detail: "Everyone sheds 1 cold. Lose 1 hull. Requires 2 hull.",
      position: "water",
      hull: -1,
      cold: -1,
      raftCold: -1,
    },
  },
};

export type { CharacterId };
export const fourSailorVersion = 35;
export type Trio = readonly [CharacterId, CharacterId, CharacterId];
export type CrewRoster = Trio | readonly [...Trio, CharacterId];
export function withFourth(roster: CrewRoster): CrewRoster {
  if (roster.length === 4) return roster;
  const next = characterIds.find((id) => !roster.includes(id));
  if (!next) throw new Error("No sailor available.");
  return [...roster, next];
}

export const defaultRoster: Trio = ["mara", "ivo", "nell"];

export function isCharacterId(value: unknown): value is CharacterId {
  return typeof value === "string" && Object.hasOwn(characters, value);
}

export const characterIds: readonly CharacterId[] =
  Object.keys(characters).filter(isCharacterId);

export function canChooseCharacter(id: CharacterId, version: number) {
  return (characters[id].since ?? 1) <= version;
}

export function isCrewRoster(
  value: unknown,
  version: number = expandedCrewVersion,
): value is CrewRoster {
  return (
    Array.isArray(value) &&
    value.length === (version === fourSailorVersion ? 4 : 3) &&
    new Set(value).size === value.length &&
    Array.from(value).every(
      (id: unknown) => isCharacterId(id) && canChooseCharacter(id, version),
    )
  );
}

export function characterIdAt(roster: CrewRoster | undefined, seat: number) {
  const id = (roster ?? defaultRoster)[seat];
  if (!id) throw new RangeError("Unknown crew seat: " + seat);
  return id;
}

export function signatureId(key: string, seat: number) {
  return key + "-" + seat;
}

export function signatureCharacter(moveId: string) {
  const [key] = moveId.split("-", 1);
  return characterIds.find((id) => characters[id].signature.key === key);
}
