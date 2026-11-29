interface Character {
  name: string;
  job: string;
  signature: {
    key: string;
    name: string;
    detail: string;
    position: "water" | "raft";
    brace?: number;
    cold?: number;
    repair?: number;
    raftCold?: number;
    sheltersSwimmer?: true;
  };
}

type Sailor = "mara" | "ivo" | "nell" | "ada" | "bram" | "signe";

export const characters: Readonly<Record<Sailor, Character>> = {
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
      repair: 1,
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
    name: "Bram",
    job: "Wreck diver",
    signature: {
      key: "plank",
      name: "Bring up a plank",
      detail: "Repair 2 hull. Take 1 cold.",
      position: "water",
      repair: 2,
      cold: 1,
    },
  },
  signe: {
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
};

export type CharacterId = keyof typeof characters;
export type CrewRoster = readonly [CharacterId, CharacterId, CharacterId];

export const defaultRoster: CrewRoster = ["mara", "ivo", "nell"];
export const rosterRulesVersion = 20;

export function isCharacterId(value: unknown): value is CharacterId {
  return typeof value === "string" && Object.hasOwn(characters, value);
}

export const characterIds: readonly CharacterId[] =
  Object.keys(characters).filter(isCharacterId);

export function isCrewRoster(value: unknown): value is CrewRoster {
  return (
    Array.isArray(value) &&
    value.length === defaultRoster.length &&
    new Set(value).size === defaultRoster.length &&
    Array.from(value).every(isCharacterId)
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
