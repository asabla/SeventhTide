import Base
import ./Tide.bend as Tide

# Each pending seat has a basic action. The four-seat watch enters at FullBoarding.
type Stage is Data:
  Salvage{}
  ChartSalvage{}
  Chart{}
  Boarding{}
  FullBoarding{}
  FourPlays{}
  ThreePlays{}
  TwoPlays{}
  OnePlay{}
  Resolution{}
  UndertowResolution{}
  Recovery{}
  Sacrifice{}

type Action is Data:
  TakeSalvage{}
  SetCourse{}
  TakeLine{}
  CrewAction{}
  TakeHull{}
  KeepGear{}
  KeepHand{}
  CutOneCard{}

type Role is Data:
  HelmSeat{}
  CrewSeat{}
  BotSeat{}

type Access is Data:
  Access{direct: Bool, cover: Bool, automatic: Bool}

def can_steer(role: Role) -> Bool:
  match role:
    case HelmSeat{}:
      True{}
    case _:
      False{}

# A swimmer owns a public choice only when the encounter delegates it and the
# swimmer is represented by a human. The helm can cover a delegated choice.
def delegated_course(encounter: Bool, human: Bool) -> Bool:
  match encounter human:
    case True{} True{}:
      True{}
    case _ _:
      False{}

def course_access(delegated: Bool, swimmer: Bool, role: Role) -> Access:
  match delegated swimmer role:
    case False{} _ HelmSeat{}:
      Access{True{}, False{}, False{}}
    case True{} True{} HelmSeat{}:
      Access{True{}, False{}, False{}}
    case True{} True{} CrewSeat{}:
      Access{True{}, True{}, False{}}
    case _ _ _:
      Access{False{}, False{}, False{}}

def crew_access(pending: Bool, role: Role, ready: Bool) -> Access:
  match pending role ready:
    case False{} _ _:
      Access{False{}, False{}, False{}}
    case True{} HelmSeat{} _:
      Access{True{}, False{}, False{}}
    case True{} CrewSeat{} _:
      Access{True{}, True{}, False{}}
    case True{} BotSeat{} False{}:
      Access{False{}, False{}, False{}}
    case True{} BotSeat{} True{}:
      Access{False{}, True{}, True{}}

def accepts(stage: Stage, action: Action) -> Bool:
  match stage action:
    case Salvage{} TakeSalvage{}:
      True{}
    case ChartSalvage{} TakeSalvage{}:
      True{}
    case Chart{} SetCourse{}:
      True{}
    case Boarding{} TakeLine{}:
      True{}
    case FullBoarding{} TakeLine{}:
      True{}
    case FourPlays{} CrewAction{}:
      True{}
    case ThreePlays{} CrewAction{}:
      True{}
    case TwoPlays{} CrewAction{}:
      True{}
    case OnePlay{} CrewAction{}:
      True{}
    case Resolution{} TakeHull{}:
      True{}
    case UndertowResolution{} KeepGear{}:
      True{}
    case Recovery{} KeepHand{}:
      True{}
    case Sacrifice{} CutOneCard{}:
      True{}
    case _ _:
      False{}

# A witness to a legal move at each active stage.
def fallback(stage: Stage) -> Action:
  match stage:
    case Salvage{}:
      TakeSalvage{}
    case ChartSalvage{}:
      TakeSalvage{}
    case Chart{}:
      SetCourse{}
    case Boarding{}:
      TakeLine{}
    case FullBoarding{}:
      TakeLine{}
    case FourPlays{}:
      CrewAction{}
    case ThreePlays{}:
      CrewAction{}
    case TwoPlays{}:
      CrewAction{}
    case OnePlay{}:
      CrewAction{}
    case Resolution{}:
      TakeHull{}
    case UndertowResolution{}:
      KeepGear{}
    case Recovery{}:
      KeepHand{}
    case Sacrifice{}:
      CutOneCard{}

def later_budget(later: Nat) -> Nat:
  match later:
    case 0n:
      0n
    case 1n+rest:
      5n+later_budget(rest)

def remaining(stage: Stage, later: Nat) -> Nat:
  match stage:
    case Salvage{}:
      6n+later_budget(later)
    case ChartSalvage{}:
      7n+later_budget(later)
    case Chart{}:
      6n+later_budget(later)
    case Boarding{}:
      5n+later_budget(later)
    case FullBoarding{}:
      6n+later_budget(later)
    case FourPlays{}:
      5n+later_budget(later)
    case ThreePlays{}:
      4n+later_budget(later)
    case TwoPlays{}:
      3n+later_budget(later)
    case OnePlay{}:
      2n+later_budget(later)
    case Resolution{}:
      1n+later_budget(later)
    case UndertowResolution{}:
      1n+later_budget(later)
    case Recovery{}:
      1n+later_budget(later)
    case Sacrifice{}:
      1n+later_budget(later)

def voyage_remaining(stage: Stage, later: Nat, reserved: Nat) -> Nat:
  Nat.add(reserved, remaining(stage, later))

type Step is Data:
  Continue{stage: Stage, later: Nat}
  Stop{unused: Nat}

def after_tide(later: Nat, verdict: Tide.Outcome) -> Step:
  match later verdict:
    case 1n+rest Tide.VoyageAdrift{}:
      Continue{Boarding{}, rest}
    case _ _:
      Stop{later_budget(later)}

def last_play(later: Nat, undertow: Bool) -> Step:
  match undertow:
    case True{}:
      Continue{UndertowResolution{}, later}
    case False{}:
      Continue{Resolution{}, later}

# Resources determine the tide verdict. Turn order is independent of the
# selected supplies, swimmer and cards.
def advance(stage: Stage, later: Nat, verdict: Tide.Outcome) -> Step:
  match stage:
    case Salvage{}:
      Continue{Boarding{}, later}
    case ChartSalvage{}:
      Continue{Chart{}, later}
    case Chart{}:
      Continue{Boarding{}, later}
    case Boarding{}:
      Continue{ThreePlays{}, later}
    case FullBoarding{}:
      Continue{FourPlays{}, later}
    case FourPlays{}:
      Continue{ThreePlays{}, later}
    case ThreePlays{}:
      Continue{TwoPlays{}, later}
    case TwoPlays{}:
      Continue{OnePlay{}, later}
    case OnePlay{}:
      last_play(later, False{})
    case Resolution{}:
      after_tide(later, verdict)
    case UndertowResolution{}:
      after_tide(later, verdict)
    case Recovery{}:
      after_tide(later, verdict)
    case Sacrifice{}:
      after_tide(later, verdict)

def equipment_advance(later: Nat, verdict: Tide.Outcome, follow_up: Bool, stage: Stage) -> Step:
  match later verdict follow_up:
    case 1n+rest Tide.VoyageAdrift{} True{}:
      Continue{stage, 1n+rest}
    case _ _ _:
      after_tide(later, verdict)

def locker_advance(later: Nat, verdict: Tide.Outcome, haul: Bool) -> Step:
  equipment_advance(later, verdict, haul, Recovery{})

def undertow_advance(later: Nat, verdict: Tide.Outcome, cut: Bool) -> Step:
  equipment_advance(later, verdict, cut, Sacrifice{})

def budget_after(step: Step) -> Nat:
  match step:
    case Continue{stage, later}:
      remaining(stage, later)
    case Stop{unused}:
      unused
