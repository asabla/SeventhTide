// A scene may hold a control across a refresh. Keys must not depend on the
// number or order of unrelated controls in the current view.
export function commandKeys() {
  const occurrences = new Map<string, number>();
  return (prefix: string, identity: string) => {
    const base = `${prefix}:${identity}`;
    const count = occurrences.get(base) ?? 0;
    occurrences.set(base, count + 1);
    return count ? `${base}:${count}` : base;
  };
}

export type Command = () => boolean | void;

interface DropView {
  mode: string;
  faces: { control?: { key: string; selected: boolean; disabled: boolean } }[];
  tray?: { key: string; disabled: boolean };
}

// A drop is two actions. Only commit after the *current* hand confirms that
// the intended card was selected; a network update can replace the hand
// while the pointer is down.
export function selectedDrop(view: DropView, key: string): string | undefined {
  if (view.mode !== "cards" || !view.tray || view.tray.disabled)
    return undefined;
  if (
    view.faces.some(
      ({ control }) =>
        control?.key === key && control.selected && !control.disabled,
    )
  )
    return view.tray.key;
  return undefined;
}
