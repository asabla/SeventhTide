// Chart courses change the encounter sequence, not the seed or equipment draw.
// The shared course manifest is public: it contains no hidden deck information.
export type TideEvent = [
  title: string,
  forecast: string,
  description: string,
  hullDamage: number,
  cold: number,
];

export const courses = [
  {
    id: "course-wreck",
    name: "The wreckage field",
    bearing: "West · salvage",
    description:
      "High structural risk. Diving at the hulk can recover 2 rations.",
    encounters: [
      [
        "The broken hulk",
        "A broken hull rises ahead. Bracing will matter.",
        "A jagged iron hull bars the way. Dive for supplies or brace against its ribs.",
        4,
        2,
      ],
      [
        "The iron graveyard",
        "Rusting timbers surround the raft.",
        "The wreckage narrows to a single passage.",
        3,
        1,
      ],
    ] satisfies [TideEvent, TideEvent],
  },
  {
    id: "course-refuge",
    name: "The lantern shoal",
    bearing: "North · shelter",
    description:
      "A sheltered watch can warm the raft crew. Few supplies lie here.",
    encounters: [
      [
        "The sheltered shoal",
        "A low reef breaks the swell. Take the lee to warm the raft.",
        "The reef offers a moment of shelter. There are no supplies in these shallows.",
        1,
        1,
      ],
      [
        "The abandoned station",
        "An empty signal station stands beyond the spray.",
        "A broken pier catches the raft before it reaches open water.",
        2,
        1,
      ],
    ] satisfies [TideEvent, TideEvent],
  },
  {
    id: "course-open",
    name: "The open Atlantic",
    bearing: "East · navigation",
    description:
      "Fewer supplies. Sound the glass sea to mark the final channel early.",
    encounters: [
      [
        "The glass sea",
        "The water clears enough to see the contour of the seabed.",
        "Unbroken water stretches towards the reef. The swimmer spots a single floating ration tin.",
        1,
        1,
      ],
      [
        "The Atlantic squall",
        "A black wall of rain crosses the horizon.",
        "The swell strikes the raft with nothing to blunt its force.",
        3,
        1,
      ],
    ] satisfies [TideEvent, TideEvent],
  },
] as const;

export type CourseId = (typeof courses)[number]["id"];

export function courseInfo(id: CourseId | undefined) {
  return courses.find((course) => course.id === id);
}

export function chartEvents(events: TideEvent[], id: CourseId): TideEvent[] {
  const course = courseInfo(id);
  if (!course) throw new Error("Unknown course.");
  // Keep the grip, drifting locker and undertow in their original positions.
  // The first and last optional encounter change with the selected course.
  const optional = events
    .slice(0, 6)
    .flatMap(([title], index) =>
      [
        "Something under the raft",
        "The drifting locker",
        "The undertow",
      ].includes(title)
        ? []
        : [index],
    );
  return events.map((event, index) =>
    index === optional[0]
      ? [...course.encounters[0]]
      : index === optional.at(-1)
        ? [...course.encounters[1]]
        : [...event],
  );
}
