import Base
import ./Tide.bend as Tide

type Water is Data:
  OpenWater{}
  SecondWake{}
  BellBuoy{}
  Landing{}
  RaftGrip{}
  DriftingLocker{}

type Ring is Data:
  Silent{}
  SwimmerBell{}
  RaftBell{}

type Route is Data:
  Hull{}
  Dive{}
  Decoy{}
  Chain{}
  Channel{}
  Pry{}
  Cut{}
  HaulLocker{}
  LeaveLocker{}
  EchoCrossing{}
  KeepGear{}
  CutGear{}

def undertow_allowed(route: Route, held: Nat) -> Bool:
  match route held:
    case KeepGear{} _:
      True{}
    case CutGear{} 2n+_:
      True{}
    case _ _:
      False{}

# Keep at least one card so the swimmer can continue to use equipment.
def cut_held(held: Nat) -> Nat:
  match held:
    case 2n+rest:
      1n+rest
    case _:
      held

def marks_channel(tide: Nat, line: Bool, swimmer: Bool, marked: Bool) -> Bool:
  match tide line swimmer marked:
    case 6n True{} True{} False{}:
      True{}
    case _ _ _ _:
      False{}

type Routes is Data:
  Routes{decoy: Bool, chain: Bool, dive: Bool, channel: Bool, pry: Bool, haul: Bool, echo: Bool}

def decoy_open(ring: Ring, version: Nat) -> Bool:
  match ring:
    case RaftBell{}:
      match version:
        case 6n+_:
          True{}
        case _:
          False{}
    case Silent{}:
      False{}
    case SwimmerBell{}:
      False{}

type RaftTool is Data:
  SoundingLine{}
  Boathook{}

def sets_tool(tool: RaftTool, swimmer: Bool) -> Bool:
  match tool swimmer:
    case SoundingLine{} True{}:
      True{}
    case Boathook{} False{}:
      True{}
    case _ _:
      False{}

def grip_open(line: Bool, hook: Bool, version: Nat) -> Bool:
  match line hook version:
    case True{} True{} 8n+_:
      True{}
    case _ _ _:
      False{}

def grip_haul_cost(brace: Nat, version: Nat) -> Nat:
  match brace version:
    case 2n+_ 13n+_:
      1n
    case 1n 15n+_:
      1n
    case _ _:
      2n

def towline_cold(version: Nat) -> Nat:
  match version:
    case 14n+_:
      1n
    case _:
      2n

def can_haul(water: Water, version: Nat) -> Bool:
  match water version:
    case DriftingLocker{} 9n+_:
      True{}
    case _ _:
      False{}

def routes(water: Water, version: Nat, ring: Ring, marked: Bool, line: Bool, hook: Bool) -> Routes:
  match water:
    case OpenWater{}:
      Routes{False{}, False{}, True{}, False{}, False{}, False{}, False{}}
    case SecondWake{}:
      Routes{decoy_open(ring, version), False{}, True{}, False{}, False{}, False{}, False{}}
    case BellBuoy{}:
      match version:
        case 7n+_:
          Routes{False{}, True{}, False{}, False{}, False{}, False{}, False{}}
        case _:
          Routes{False{}, False{}, True{}, False{}, False{}, False{}, False{}}
    case Landing{}:
      Routes{False{}, False{}, True{}, marked, False{}, False{}, False{}}
    case RaftGrip{}:
      Routes{False{}, False{}, True{}, False{}, grip_open(line, hook, version), False{}, False{}}
    case DriftingLocker{}:
      Routes{False{}, False{}, False{}, False{}, False{}, can_haul(DriftingLocker{}, version), False{}}

# Only the two fallback outcomes of the earlier grip leave the creature nearby.
def follows(version: Nat, grip: Route) -> Bool:
  match version grip:
    case 10n+_ Cut{}:
      True{}
    case 10n+_ Dive{}:
      True{}
    case _ _:
      False{}

# Pursuit is tracked between the grip encounter and the reef.
type Pursuit is Data:
  Quiet{}
  Following{}
  Closing{}
  DrawnOff{}

def pursuit_state(version: Nat, tide: Nat, following: Bool, closing: Bool, ring: Ring) -> Pursuit:
  match version tide:
    case 23n+_ 8n+_:
      Quiet{}
    case 22n 7n+_:
      Quiet{}
    case 22n+_ _:
      match following closing ring:
        case True{} _ RaftBell{}:
          DrawnOff{}
        case True{} True{} _:
          Closing{}
        case True{} False{} _:
          Following{}
        case False{} _ _:
          Quiet{}
    case _ _:
      Quiet{}

def pursuit_cold(pursuit: Pursuit, brace: Nat, route: Route) -> Nat:
  match pursuit brace route:
    case Closing{} 0n CutGear{}:
      0n
    case Closing{} 0n _:
      1n
    case _ _ _:
      0n

def next_pursuit(pursuit: Pursuit, brace: Nat, route: Route) -> Pursuit:
  match pursuit:
    case Quiet{}:
      Quiet{}
    case DrawnOff{}:
      Quiet{}
    case _:
      match brace route:
        case _ CutGear{}:
          Quiet{}
        case 0n _:
          Closing{}
        case 1n+_ _:
          Following{}

def reef_echo(pursuing: Bool, ring: Ring, version: Nat) -> Bool:
  match pursuing ring version:
    case True{} RaftBell{} 10n+_:
      True{}
    case _ _ _:
      False{}

def reef_bell_brace(luring: Bool) -> Nat:
  match luring:
    case True{}:
      0n
    case False{}:
      3n

def reef_routes(version: Nat, ring: Ring, marked: Bool, pursuing: Bool) -> Routes:
  Routes{False{}, False{}, True{}, marked, False{}, False{}, reef_echo(pursuing, ring, version)}

def allowed(route: Route, plan: Routes) -> Bool:
  match route plan:
    case Hull{} _:
      True{}
    case Dive{} Routes{_, _, dive, _, _, _, _}:
      dive
    case Decoy{} Routes{decoy, _, _, _, _, _, _}:
      decoy
    case Chain{} Routes{_, chain, _, _, _, _, _}:
      chain
    case Channel{} Routes{_, _, _, channel, _, _, _}:
      channel
    case Pry{} Routes{_, _, _, _, pry, _, _}:
      pry
    case Cut{} _:
      True{}
    case LeaveLocker{} _:
      True{}
    case HaulLocker{} Routes{_, _, _, _, _, haul, _}:
      haul
    case EchoCrossing{} Routes{_, _, _, _, _, _, echo}:
      echo
    case KeepGear{} _:
      False{}
    case CutGear{} _:
      False{}

type Effects is Data:
  Effects{damage: Nat, extra_cold: Nat, exposure: Nat, rations: Nat}

def effects(route: Route, brace: Nat, version: Nat, incoming: Nat, dive_cold: Nat) -> Effects:
  match route:
    case Hull{}:
      Effects{Nat.sub(incoming, brace), 0n, 2n, 1n}
    case Dive{}:
      Effects{0n, dive_cold, 2n, 1n}
    case Decoy{}:
      Effects{0n, 0n, 1n, 1n}
    case Chain{}:
      match brace version:
        case 0n 17n+_:
          Effects{0n, 1n, 2n, 1n}
        case 0n _:
          Effects{0n, 2n, 2n, 1n}
        case 1n+_ 12n+_:
          Effects{0n, 1n, 2n, 3n}
        case 1n+_ _:
          Effects{0n, 1n, 2n, 2n}
    case Channel{}:
      Effects{0n, 0n, 2n, 1n}
    case Pry{}:
      Effects{0n, 0n, 2n, 1n}
    case Cut{}:
      match version:
        case 16n+_:
          Effects{2n, 0n, 2n, 1n}
        case _:
          Effects{1n, 0n, 2n, 1n}
    case HaulLocker{}:
      Effects{0n, 1n, 2n, 1n}
    case LeaveLocker{}:
      Effects{0n, 0n, 2n, 1n}
    case EchoCrossing{}:
      Effects{1n, 0n, 2n, 1n}
    case KeepGear{}:
      Effects{0n, 1n, 2n, 1n}
    case CutGear{}:
      Effects{0n, 0n, 2n, 1n}

type Resolution is Data:
  Resolution{hull: Nat, swim_cold: Nat, first_cold: Nat, second_cold: Nat, rations: Nat, outcome: Tide.Outcome}

def fatal(cold: Nat) -> Bool:
  match cold:
    case 5n+_:
      True{}
    case _:
      False{}

type Signature is Data:
  TensionLine{}
  CaulkSeam{}
  CallLull{}
  DoubleLash{}
  BringPlank{}
  PourCup{}
  BreakStores{}
  StretchOilskin{}
  TakeStrain{}
  FitStave{}
  ResetLashings{}
  CutDrag{}

def signature_allowed(enabled: Bool, pending: Bool, spent: Bool, action: Signature, water: Bool, damaged: Bool) -> Bool:
  match enabled pending spent:
    case True{} True{} False{}:
      match action water damaged:
        case TensionLine{} True{} _:
          True{}
        case CaulkSeam{} False{} True{}:
          True{}
        case CallLull{} False{} _:
          True{}
        case DoubleLash{} False{} _:
          True{}
        case BringPlank{} True{} True{}:
          True{}
        case PourCup{} False{} _:
          True{}
        case BreakStores{} False{} _:
          True{}
        case StretchOilskin{} False{} _:
          True{}
        case TakeStrain{} True{} _:
          True{}
        case FitStave{} False{} True{}:
          True{}
        case ResetLashings{} False{} True{}:
          True{}
        case CutDrag{} True{} _:
          True{}
        case _ _ _:
          False{}
    case _ _ _:
      False{}

type SignatureEffect is Data:
  SignatureEffect{brace: Nat, repair: Nat, cold: Nat, shelter: Bool, raft_warmth: Nat}

def signature_effect(action: Signature) -> SignatureEffect:
  match action:
    case TensionLine{}:
      SignatureEffect{2n, 0n, 1n, False{}, 0n}
    case CaulkSeam{}:
      SignatureEffect{0n, 1n, 0n, False{}, 0n}
    case CallLull{}:
      SignatureEffect{0n, 0n, 0n, True{}, 0n}
    case DoubleLash{}:
      SignatureEffect{3n, 0n, 1n, False{}, 0n}
    case BringPlank{}:
      SignatureEffect{0n, 2n, 1n, False{}, 0n}
    case PourCup{}:
      SignatureEffect{0n, 0n, 0n, False{}, 1n}
    case BreakStores{}:
      SignatureEffect{0n, 0n, 0n, False{}, 0n}
    case StretchOilskin{}:
      SignatureEffect{0n, 0n, 1n, False{}, 0n}
    case TakeStrain{}:
      SignatureEffect{3n, 0n, 0n, False{}, 0n}
    case FitStave{}:
      SignatureEffect{1n, 1n, 0n, False{}, 0n}
    case ResetLashings{}:
      SignatureEffect{0n, 2n, 0n, False{}, 0n}
    case CutDrag{}:
      SignatureEffect{0n, 0n, 0n, False{}, 1n}

type SignatureResources is Data:
  SignatureResources{brace_cost: Nat, ration_cost: Nat, hull_cost: Nat, self_warmth: Nat, swimmer_warmth: Nat, swimmer_ration: Nat}

def signature_resources(action: Signature) -> SignatureResources:
  match action:
    case BreakStores{}:
      SignatureResources{0n, 0n, 0n, 1n, 0n, 1n}
    case StretchOilskin{}:
      SignatureResources{0n, 0n, 0n, 0n, 2n, 0n}
    case TakeStrain{}:
      SignatureResources{0n, 1n, 0n, 0n, 0n, 0n}
    case FitStave{}:
      SignatureResources{0n, 1n, 0n, 0n, 0n, 0n}
    case ResetLashings{}:
      SignatureResources{2n, 0n, 0n, 0n, 0n, 0n}
    case CutDrag{}:
      SignatureResources{0n, 0n, 1n, 1n, 0n, 0n}
    case _:
      SignatureResources{0n, 0n, 0n, 0n, 0n, 0n}

def no_unpaid_cost(brace: Nat, ration: Nat, hull: Nat) -> Bool:
  match brace ration hull:
    case 0n 0n 0n:
      True{}
    case _ _ _:
      False{}

def signature_can_pay(cost: SignatureResources, spendable_hull: Nat, brace: Nat, rations: Nat) -> Bool:
  match cost:
    case SignatureResources{brace_cost, ration_cost, hull_cost, _, _, _}:
      no_unpaid_cost(Nat.sub(brace_cost, brace), Nat.sub(ration_cost, rations), Nat.sub(hull_cost, spendable_hull))

def signature_resources_allowed(action: Signature, hull: Nat, brace: Nat, rations: Nat) -> Bool:
  signature_can_pay(signature_resources(action), Nat.sub(hull, 1n), brace, rations)

def signature_resource(stock: Nat, gain: Nat, cost: Nat) -> Nat:
  Nat.sub(Nat.add(stock, gain), cost)

def signature_repair(hull: Nat, repair: Nat) -> Nat:
  +result = Nat.add(hull, repair)
  Nat.sub(result, Nat.sub(result, 5n))

def signature_cold(cold: Nat, cost: Nat, water: Bool, raft_warmth: Nat) -> Nat:
  match water:
    case True{}:
      Nat.add(cold, cost)
    case False{}:
      Nat.sub(Nat.add(cold, cost), raft_warmth)

def shelter(effect: Effects) -> Effects:
  match effect:
    case Effects{damage, extra_cold, exposure, rations}:
      Effects{damage, extra_cold, Nat.sub(exposure, 1n), rations}

def pursue(effect: Effects, pursuit: Pursuit, brace: Nat, route: Route) -> Effects:
  match effect:
    case Effects{damage, extra_cold, exposure, rations}:
      Effects{damage, extra_cold, Nat.add(exposure, pursuit_cold(pursuit, brace, route)), rations}

def resolve(effect: Effects, hull: Nat, swim: Nat, first: Nat, second: Nat, last: Bool) -> Resolution:
  match effect:
    case Effects{damage, extra_cold, exposure, rations}:
      +h = Nat.sub(hull, damage)
      +swimmer = Nat.add(Nat.add(extra_cold, exposure), swim)
      +left = Nat.sub(first, 1n)
      +right = Nat.sub(second, 1n)
      exposed = Bool.or(fatal(swimmer), Bool.or(fatal(left), fatal(right)))
      Resolution{h, swimmer, left, right, rations, Tide.finish(h, exposed, last)}

# Version 23 separates the last tide into two watches and makes supplies scarce.
def final_watch(version: Nat) -> Nat:
  match version:
    case 23n+_:
      8n
    case _:
      7n

def survival_rations(route: Route, version: Nat, last: Bool, legacy: Nat) -> Nat:
  match route version last legacy:
    case Chain{} 23n+_ _ 3n:
      2n
    case Dive{} 23n+_ False{} _:
      1n
    case HaulLocker{} 23n+_ _ _:
      1n
    case _ 23n+_ _ _:
      0n
    case _ _ _ _:
      legacy

def survival_effect(effect: Effects, route: Route, version: Nat, tide: Nat, last: Bool) -> Effects:
  match effect version tide:
    case Effects{damage, extra, exposure, rations} 31n+_ 8n:
      Effects{damage, extra, 2n+exposure, survival_rations(route, 23n, last, rations)}
    case Effects{damage, extra, exposure, rations} 31n+_ 4n+_:
      Effects{damage, extra, 1n+exposure, survival_rations(route, 23n, last, rations)}
    case Effects{damage, extra, exposure, rations} 23n+_ 5n+_:
      Effects{damage, extra, 1n+exposure, survival_rations(route, 23n, last, rations)}
    case Effects{damage, extra, exposure, rations} 23n+_ _:
      Effects{damage, extra, exposure, survival_rations(route, 23n, last, rations)}
    case Effects{damage, extra, exposure, rations} _ _:
      Effects{damage, extra, exposure, rations}

type RaftWeather is Data:
  Sheltered{}
  Holding{}
  Exposed{}

def spare_brace(route: Route, brace: Nat, incoming: Nat) -> Nat:
  match route:
    case Hull{}:
      Nat.sub(brace, incoming)
    case _:
      brace

def weather_spare(spare: Nat, tide: Nat) -> RaftWeather:
  match spare tide:
    case 1n+_ _:
      Sheltered{}
    case 0n 5n+_:
      Exposed{}
    case _ _:
      Holding{}

def raft_weather(version: Nat, tide: Nat, route: Route, brace: Nat, incoming: Nat) -> RaftWeather:
  match version:
    case 31n+_:
      weather_spare(spare_brace(route, brace, incoming), 1n+tide)
    case 23n+_:
      weather_spare(spare_brace(route, brace, incoming), tide)
    case _:
      Sheltered{}

def weather_cold(cold: Nat, weather: RaftWeather) -> Nat:
  match weather:
    case Sheltered{}:
      Nat.sub(cold, 1n)
    case Exposed{}:
      1n+cold
    case Holding{}:
      cold

def resolve_pair(effect: Effects, hull: Nat, swim: Nat, first: Nat, second: Nat, last: Bool) -> Resolution:
  match effect:
    case Effects{damage, extra_cold, exposure, rations}:
      +h = Nat.sub(hull, damage)
      +swimmer = Nat.add(Nat.add(extra_cold, exposure), swim)
      +left = first
      +right = second
      exposed = Bool.or(fatal(swimmer), Bool.or(fatal(left), fatal(right)))
      Resolution{h, swimmer, left, right, rations, Tide.finish(h, exposed, last)}

def resolve_weather(effect: Effects, hull: Nat, swim: Nat, first: Nat, second: Nat, last: Bool, weather: RaftWeather) -> Resolution:
  match weather:
    case Sheltered{}:
      resolve_pair(effect, hull, swim, Nat.sub(first, 1n), Nat.sub(second, 1n), last)
    case Holding{}:
      resolve_pair(effect, hull, swim, first, second, last)
    case Exposed{}:
      resolve_pair(effect, hull, swim, 1n+first, 1n+second, last)

# Chart hazards specialize only their own course and retain normal fallback routes.
type ChartHazard is Data:
  Ordinary{}
  Hulk{}
  Shoal{}
  Squall{}

def chart_effect(hazard: ChartHazard, route: Route, effect: Effects) -> Effects:
  match hazard route effect:
    case Hulk{} Dive{} Effects{damage, extra, exposure, _}:
      Effects{damage, extra, exposure, 2n}
    case Shoal{} Dive{} Effects{damage, extra, exposure, _}:
      Effects{damage, extra, exposure, 0n}
    case Squall{} Dive{} Effects{damage, extra, exposure, _}:
      Effects{damage, extra, exposure, 0n}
    case _ _ _:
      effect

def chart_weather(hazard: ChartHazard, route: Route, weather: RaftWeather) -> RaftWeather:
  match hazard route:
    case Shoal{} Hull{}:
      Sheltered{}
    case _ _:
      weather

def marks_chart_channel(tide: Nat, glass: Bool, line: Bool, swimmer: Bool, marked: Bool) -> Bool:
  match glass:
    case True{}:
      marks_channel(6n, line, swimmer, marked)
    case False{}:
      marks_channel(tide, line, swimmer, marked)

# Version 25 tools spend one extra ration instead of drawing. Both costs must be payable.
def refit_allowed(version: Nat, tool: Bool, stock: Nat, printed_cost: Nat) -> Bool:
  match version tool:
    case 25n+_ True{}:
      no_unpaid_cost(Nat.sub(1n+printed_cost, stock), 0n, 0n)
    case _ _:
      False{}

def refit_rations(stock: Nat, printed_cost: Nat) -> Nat:
  Nat.sub(stock, 1n+printed_cost)

type PairBonus is Data:
  NoPair{}
  GuidedLine{}
  SalvageRig{}

def pair_bonus(version: Nat, opposite: Bool, partner_played: Bool, spent: Bool, pair: PairBonus) -> PairBonus:
  match version opposite partner_played spent:
    case 25n+_ True{} True{} False{}:
      pair
    case _ _ _ _:
      NoPair{}

def pair_brace(pair: PairBonus, brace: Nat) -> Nat:
  match pair:
    case GuidedLine{}:
      1n+brace
    case _:
      brace

def pair_hull(pair: PairBonus, hull: Nat) -> Nat:
  match pair:
    case SalvageRig{}:
      signature_repair(hull, 1n)
    case _:
      hull

# A profession is a bounded resource trade, independent of the signature.
type Profession is Data:
  Boatswain{}
  Shipwright{}
  Lookout{}
  Rigger{}
  Diver{}
  Steward{}
  Cook{}
  Sailmaker{}
  Linesman{}
  Cooper{}
  Oarsman{}
  CargoMaster{}

type ProfessionEffect is Data:
  ProfessionEffect{water: Bool, repair: Nat, hull_cost: Nat, brace: Nat, brace_cost: Nat, cold: Nat, self_warmth: Nat, swimmer_warmth: Nat, raft_warmth: Nat, ration: Nat, ration_cost: Nat}

def profession_effect(action: Profession) -> ProfessionEffect:
  match action:
    case Boatswain{}:
      ProfessionEffect{True{}, 0n, 0n, 1n, 0n, 0n, 1n, 0n, 0n, 0n, 1n}
    case Shipwright{}:
      ProfessionEffect{False{}, 1n, 0n, 0n, 1n, 0n, 0n, 0n, 0n, 0n, 0n}
    case Lookout{}:
      ProfessionEffect{False{}, 0n, 0n, 1n, 0n, 1n, 0n, 0n, 0n, 0n, 0n}
    case Rigger{}:
      ProfessionEffect{False{}, 0n, 0n, 2n, 0n, 2n, 0n, 0n, 0n, 0n, 0n}
    case Diver{}:
      ProfessionEffect{True{}, 1n, 0n, 0n, 0n, 0n, 0n, 0n, 0n, 0n, 0n}
    case Steward{}:
      ProfessionEffect{False{}, 0n, 0n, 0n, 0n, 0n, 1n, 1n, 0n, 0n, 1n}
    case Cook{}:
      ProfessionEffect{False{}, 0n, 0n, 0n, 0n, 1n, 0n, 0n, 0n, 1n, 0n}
    case Sailmaker{}:
      ProfessionEffect{False{}, 0n, 0n, 1n, 0n, 2n, 0n, 1n, 0n, 0n, 0n}
    case Linesman{}:
      ProfessionEffect{True{}, 0n, 0n, 2n, 0n, 0n, 0n, 0n, 0n, 0n, 1n}
    case Cooper{}:
      ProfessionEffect{False{}, 1n, 0n, 1n, 0n, 1n, 0n, 0n, 0n, 0n, 1n}
    case Oarsman{}:
      ProfessionEffect{False{}, 0n, 1n, 2n, 0n, 0n, 0n, 0n, 0n, 0n, 0n}
    case CargoMaster{}:
      ProfessionEffect{True{}, 0n, 1n, 0n, 0n, 0n, 2n, 0n, 0n, 0n, 0n}

def profession_position(water: Bool, required: Bool) -> Bool:
  match water required:
    case True{} True{}:
      True{}
    case False{} False{}:
      True{}
    case _ _:
      False{}

def profession_damaged(damage: Nat) -> Bool:
  match damage:
    case 0n:
      False{}
    case 1n+_:
      True{}

def profession_hull(repair: Nat, cost: Nat, hull: Nat) -> Bool:
  match repair:
    case 0n:
      no_unpaid_cost(0n, 0n, Nat.sub(cost, Nat.sub(hull, 1n)))
    case 1n+_:
      profession_damaged(Nat.sub(5n, hull))

def profession_checks(position: Bool, damaged: Bool, paid: Bool) -> Bool:
  match position damaged paid:
    case True{} True{} True{}:
      True{}
    case _ _ _:
      False{}

def profession_pay_effect(effect: ProfessionEffect, water: Bool, hull: Nat, brace: Nat, ration: Nat) -> Bool:
  match effect:
    case ProfessionEffect{required, repair, hull_cost, _, brace_cost, _, _, _, _, _, ration_cost}:
      profession_checks(profession_position(water, required), profession_hull(repair, hull_cost, hull), no_unpaid_cost(Nat.sub(brace_cost, brace), Nat.sub(ration_cost, ration), 0n))

def profession_pay(action: Profession, water: Bool, hull: Nat, brace: Nat, ration: Nat) -> Bool:
  profession_pay_effect(profession_effect(action), water, hull, brace, ration)

def profession_available(enabled: Bool, pending: Bool, used: Nat, action: Profession, water: Bool, hull: Nat, brace: Nat, ration: Nat) -> Bool:
  match enabled pending used:
    case True{} True{} 0n:
      profession_pay(action, water, hull, brace, ration)
    case True{} True{} 1n:
      profession_pay(action, water, hull, brace, ration)
    case _ _ _:
      False{}

# Three course-dependent creatures. Pressure consumes held stock only.
type Creature is Data:
  IronMaw{}
  LanternMimic{}
  DrownedChoir{}

type Pressure is Data:
  Pressure{hull: Nat, ration: Nat, cold: Nat}

def mimic_pressure(stock: Nat) -> Pressure:
  match stock:
    case 0n:
      Pressure{0n, 0n, 1n}
    case 1n+_:
      Pressure{0n, 1n, 0n}

def creature_pressure(creature: Creature, closing: Bool, brace: Nat, stock: Nat) -> Pressure:
  match creature closing brace:
    case IronMaw{} True{} 0n:
      Pressure{1n, 0n, 0n}
    case IronMaw{} True{} 1n:
      Pressure{1n, 0n, 0n}
    case LanternMimic{} True{} 0n:
      mimic_pressure(stock)
    case LanternMimic{} True{} 1n:
      mimic_pressure(stock)
    case DrownedChoir{} True{} 0n:
      Pressure{0n, 0n, 1n}
    case _ _ _:
      Pressure{0n, 0n, 0n}

type Counter is Data:
  Hook{}
  Lantern{}
  Bell{}
  Other{}

def raft_counter(creature: Creature, card: Counter) -> Bool:
  match creature card:
    case IronMaw{} Hook{}:
      True{}
    case LanternMimic{} Lantern{}:
      True{}
    case DrownedChoir{} Bell{}:
      True{}
    case _ _:
      False{}

def creature_counter(creature: Creature, card: Counter, water: Bool) -> Bool:
  match water:
    case True{}:
      False{}
    case False{}:
      raft_counter(creature, card)

# A rig consumes a single recovery decision and one held ration.
type Rig is Data:
  NoRig{}
  CopperRibs{}
  LeeScreen{}
  SalvageCradle{}

type RigBenefit is Data:
  RigBenefit{hull: Nat, shelter: Nat, ration: Nat}

def rig_eligible(stock: Nat, rig: Rig, missing: Nat) -> Bool:
  match stock rig missing:
    case 1n+_ NoRig{} 0n:
      True{}
    case _ _ _:
      False{}

def rig_available(version: Nat, rig: Rig, stock: Nat) -> Bool:
  rig_eligible(stock, rig, Nat.sub(29n, version))

def rig_benefit(rig: Rig, damage: Nat, exposed: Bool, ration: Nat) -> RigBenefit:
  match rig damage exposed ration:
    case CopperRibs{} 1n+_ _ _:
      RigBenefit{1n, 0n, 0n}
    case LeeScreen{} _ True{} _:
      RigBenefit{0n, 1n, 0n}
    case SalvageCradle{} _ _ 1n+_:
      RigBenefit{0n, 0n, 1n}
    case _ _ _ _:
      RigBenefit{0n, 0n, 0n}

# The two final watches share the ordinary progress budget.
type Finale is Data:
  Iron{}
  Signal{}
  Current{}

type CrossingCost is Data:
  CrossingCost{hull: Nat, ration: Nat, brace: Nat, relief: Nat}

def finale_prepares(course: Finale, hull_route: Bool, brace: Nat) -> Bool:
  match course hull_route brace:
    case Iron{} True{} 2n+_:
      True{}
    case Signal{} False{} 1n+_:
      True{}
    case Current{} False{} _:
      True{}
    case _ _ _:
      False{}

def finale_cost(course: Finale) -> CrossingCost:
  match course:
    case Iron{}:
      CrossingCost{1n, 0n, 0n, 1n}
    case Signal{}:
      CrossingCost{0n, 1n, 0n, 2n}
    case Current{}:
      CrossingCost{0n, 0n, 2n, 1n}

def finale_available(prepared: Bool, course: Finale, brace: Nat, ration: Nat) -> Bool:
  match prepared course brace ration:
    case True{} Iron{} _ _:
      True{}
    case True{} Signal{} _ 1n+_:
      True{}
    case True{} Current{} 2n+_ _:
      True{}
    case _ _ _ _:
      False{}


def storm_pressure_for(version: Nat, tide: Nat) -> Nat:
  match version tide:
    case 31n+_ 4n:
      1n
    case 31n+_ 5n:
      1n
    case 31n+_ 6n:
      1n
    case _ _:
      0n

def storm_pressure_when(sheltered: Bool, special: Bool, version: Nat, tide: Nat) -> Nat:
  match sheltered special:
    case True{} _:
      0n
    case False{} True{}:
      0n
    case False{} False{}:
      storm_pressure_for(version, tide)

def storm_impact(version: Nat, tide: Nat, sheltered: Bool, special: Bool) -> Nat:
  storm_pressure_when(sheltered, special, version, tide)

# The final reef scout trades the raft's spare brace for a safe sounding line.
# Earlier versions and ordinary dives retain their original cold and shelter.
def scout_extra(version: Nat, tide: Nat, ordinary: Nat) -> Nat:
  match version tide:
    case 32n+_ 8n:
      0n
    case _ _:
      ordinary

def scout_spent(version: Nat, tide: Nat, brace: Nat) -> Nat:
  match version tide:
    case 32n+_ 8n:
      brace
    case _ _:
      0n

def scout_spare(version: Nat, tide: Nat, brace: Nat) -> Nat:
  match version tide:
    case 32n+_ 8n:
      0n
    case _ _:
      brace

def scout_weather(version: Nat, tide: Nat, brace: Nat) -> RaftWeather:
  match version tide:
    case 32n+_ 8n:
      Exposed{}
    case v t:
      raft_weather(v, t, Dive{}, brace, 0n)

def scout_screen(weather: RaftWeather, screen: Bool) -> RaftWeather:
  match weather screen:
    case Exposed{} True{}:
      Holding{}
    case _ _:
      weather

# The raft crew may shelter low on the last force landing; spare brace still warms.
def landing_spare_weather(spare: Nat) -> RaftWeather:
  match spare:
    case 0n:
      Holding{}
    case 1n+_:
      Sheltered{}

def landing_weather(version: Nat, tide: Nat, brace: Nat, incoming: Nat) -> RaftWeather:
  match version tide:
    case 32n+_ 8n:
      landing_spare_weather(spare_brace(Hull{}, brace, incoming))
    case v t:
      raft_weather(v, t, Hull{}, brace, incoming)

type CounterTool is Data:
  LineTool{}
  AnchorTool{}
  HookTool{}
  BlockTool{}
  BellTool{}
  IronTool{}
  OtherTool{}

def grip_tool(version: Nat, tool: CounterTool, water: Bool) -> Bool:
  match version tool water:
    case _ LineTool{} True{}:
      True{}
    case _ HookTool{} False{}:
      True{}
    case 33n+_ AnchorTool{} True{}:
      True{}
    case 33n+_ BlockTool{} False{}:
      True{}
    case _ _ _:
      False{}

def wake_tool(version: Nat, tool: CounterTool, water: Bool) -> Bool:
  match version tool water:
    case _ BellTool{} False{}:
      True{}
    case 33n+_ IronTool{} False{}:
      True{}
    case _ _ _:
      False{}

type ManualCounter is Data:
  RigByHand{}
  LashAndKnock{}
  OtherManual{}

def manual_counter(version: Nat, action: ManualCounter, water: Bool) -> Bool:
  match version action water:
    case 33n+_ RigByHand{} True{}:
      True{}
    case 33n+_ LashAndKnock{} False{}:
      True{}
    case _ _ _:
      False{}

type LocalHazard is Data:
  LocalShoal{}
  LocalWreck{}
  LocalStation{}
  LocalOther{}

def spare_supply(spare: Nat, original: Nat) -> Nat:
  match spare:
    case 1n+_:
      1n
    case 0n:
      original

def local_supply(version: Nat, hazard: LocalHazard, route: Route, brace: Nat, incoming: Nat, original: Nat) -> Nat:
  match version hazard route:
    case 34n+_ LocalWreck{} Hull{}:
      spare_supply(Nat.sub(brace, incoming), original)
    case _ _ _:
      original

def wade_exposure(exposure: Nat) -> Nat:
  match exposure:
    case 0n:
      0n
    case 1n+rest:
      rest

def local_effect(version: Nat, hazard: LocalHazard, route: Route, effect: Effects) -> Effects:
  match version hazard route effect:
    case 34n+_ LocalShoal{} Dive{} Effects{damage, _, exposure, _}:
      Effects{damage, 0n, wade_exposure(exposure), 0n}
    case _ _ _ _:
      effect

def local_brace_spent(version: Nat, hazard: LocalHazard, route: Route, brace: Nat) -> Nat:
  match version hazard route:
    case 34n+_ LocalShoal{} Dive{}:
      brace
    case _ _ _:
      0n

def station_signal(version: Nat, hazard: LocalHazard, route: Route, lantern: Bool, marked: Bool, survives: Bool) -> Bool:
  match version hazard route lantern marked survives:
    case 34n+_ LocalStation{} Hull{} True{} False{} True{}:
      True{}
    case _ _ _ _ _ _:
      False{}

def manual_station_signal(version: Nat, hazard: LocalHazard, water: Bool, marked: Bool, ready: Bool) -> Bool:
  match version hazard water marked ready:
    case 34n+_ LocalStation{} False{} False{} False{}:
      True{}
    case _ _ _ _ _:
      False{}

# Four sailors split the same raft shelter. A spare pair warms all three on deck.
def four_weather(tide: Nat, brace: Nat, blocked: Nat) -> RaftWeather:
  weather_spare(Nat.sub(Nat.sub(brace, blocked), 1n), 1n+tide)

def four_finish(hull: Nat, a: Nat, b: Nat, c: Nat, d: Nat, last: Bool) -> Tide.Outcome:
  match d:
    case 5n+_:
      Tide.VoyageLost{}
    case _:
      Tide.finish(hull, Bool.or(fatal(a), Bool.or(fatal(b), fatal(c))), last)

def full_exposure(tide: Nat) -> Nat:
  match tide:
    case 6n+_: 4n
    case 4n+_: 3n
    case _: 2n
