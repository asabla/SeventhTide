import {
  wreckBellWakeEffect,
  gripLineEffect,
  gripHookEffect,
  gripTackleEffect,
  stationSignalEffect,
} from "@seventh-tide/rules";

const isEffect = (line: string) =>
  line === wreckBellWakeEffect ||
  line === gripLineEffect ||
  line === gripHookEffect ||
  line === gripTackleEffect ||
  line === stationSignalEffect ||
  line.startsWith("Mark the safe channel") ||
  line.startsWith("Guided line:") ||
  line.startsWith("Salvage rig:");
export function cardCopy(detail: string) {
  const [flavor = "", effect = "", ...extra] = detail.split(/(?<=\.)\s+/);
  return {
    flavor,
    effect: [effect, ...extra.filter(isEffect)].filter(Boolean).join(" "),
    cost: extra.filter((line) => !isEffect(line)).join(" ") || "Card only",
  };
}
