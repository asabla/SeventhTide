import type { RouteBreakdown } from "@seventh-tide/rules";

const signed = (n: number) => (n < 0 ? `−${-n}` : `+${n}`);

export function courseReadings(
  b: RouteBreakdown,
  compact = false,
  settled = true,
) {
  const { water, raft, supply } = b;
  const shelter = {
    lee: "shoal lee",
    landing: "crew shelter",
    screen: "lee screen",
    legacy: "rest",
    brace: "spare brace",
    exposed: "exposed",
    none: "no shelter",
  }[raft.source];
  return [
    {
      marker: "hull",
      text:
        !b.pressure && !b.creatureHull
          ? "Hull · no damage"
          : [
              `Hull ${b.pressure} ${b.pressureKind === "course" ? "course cost" : b.pressureKind}`,
              ...(b.blocked ? [`−${b.blocked} brace`] : []),
              ...(b.rigHull ? [`−${b.rigHull} ribs`] : []),
              ...(b.creatureHull ? [`+${b.creatureHull} creature`] : []),
            ].join(" "),
    },
    {
      marker: "brace",
      text: `Brace · ${b.blocked} blocked${b.braceSpent ? ` · ${b.braceSpent} spent` : ""} · ${b.braceSpare} spare`,
    },
    {
      marker: "cold",
      text: [
        `Water ${water.base} base`,
        ...(water.route ? [`+${water.route} route`] : []),
        ...(water.creature ? [`+${water.creature} creature`] : []),
        ...(water.shelter ? [`−${water.shelter} shelter`] : []),
        ...(water.echo ? [`−${water.echo} echo`] : []),
        ...(water.relief ? [`−${water.relief} relief`] : []),
      ].join(" "),
    },
    {
      marker: raft.cold > 0 ? "exposed" : "shelter",
      text: `Raft ${raft.cold === 0 ? "holds" : signed(raft.cold) + " cold"} · ${shelter}`,
    },
    ...(b.channelMarked
      ? [
          {
            marker: "anchor",
            text: settled ? "Safe channel marked" : "Mark safe channel",
          },
        ]
      : []),
    {
      marker: "ration",
      text: [
        supply.found ? `Ration +${supply.found} found` : "Ration · none found",
        ...(supply.fitting ? [`+${supply.fitting} cradle`] : []),
        ...(supply.spent ? [`−${supply.spent} spent`] : []),
        ...(supply.stolen ? [`−${supply.stolen} stolen`] : []),
      ].join(" "),
    },
  ].map((row) =>
    compact
      ? {
          ...row,
          text: row.text
            .replace(" creature", " beast")
            .replace(" blocked", " block")
            .replace("spare brace", "spare")
            .replace("no damage", "holds"),
        }
      : row,
  );
}
