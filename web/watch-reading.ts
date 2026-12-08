import type { WatchForecast } from "@seventh-tide/rules";

export function watchReadings(watch: WatchForecast) {
  const { pressure, exposure, raftCold } = watch;
  return [
    {
      icon: "hull",
      text: pressure
        ? pressure.braceable
          ? `Hull course · ${pressure.blocked}/${pressure.incoming} blocked`
          : `Cut timber · ${pressure.incoming} unblocked`
        : "Pressure depends on course",
      danger: Boolean(pressure && pressure.blocked < pressure.incoming),
    },
    {
      icon: "cold",
      text: `Swimmer +${exposure} cold · before course`,
      danger: exposure >= 3,
    },
    {
      icon: raftCold === 1 ? "exposed" : "shelter",
      text:
        pressure && raftCold !== null
          ? `${pressure.braceable ? "Hull course" : "Cut timber"} raft ${raftCold > 0 ? "+1 cold" : raftCold < 0 ? "−1 cold" : "cold holds"} · ${pressure.spare} spare`
          : "Raft shelter depends on course",
      danger: raftCold === 1,
    },
  ];
}

export function watchStatus(watch: WatchForecast) {
  return watch.certainty === "boarding"
    ? "Before crew assignment"
    : watch.pending.length
      ? `${watch.pending.length} ${watch.pending.length === 1 ? "play" : "plays"} unknown`
      : "All plays known";
}

/** A pending selection may have multiple variants. Show a conditional reading
 * only when every variant produces the same public forecast. */
export function commonWatchForecast(
  ids: readonly string[],
  forecasts: Readonly<Record<string, WatchForecast | null>>,
) {
  const first = ids[0] && forecasts[ids[0]];
  return first &&
    ids.every((id) => JSON.stringify(forecasts[id]) === JSON.stringify(first))
    ? first
    : undefined;
}

export function shelterTargetReading(watch: WatchForecast) {
  return watch.shelterTarget === null
    ? ""
    : `${watch.shelterTarget} brace to shelter`;
}
