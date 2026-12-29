import Base
import ./Tide.bend as Tide
import ./Encounter.bend as Encounter
import ./Progress.bend as Progress
import ./Opening.bend as Opening

law broken_raft:
  for exposed: Bool
  for last: Bool
  { Tide.finish(0n, exposed, last) == Tide.VoyageLost{} : Tide.Outcome }

law exposure_ends_voyage:
  for timber: Nat
  for last: Bool
  { Tide.finish(1n+timber, True{}, last) == Tide.VoyageLost{} : Tide.Outcome }

law safe_crew_continues:
  for timber: Nat
  { Tide.finish(1n+timber, False{}, False{}) == Tide.VoyageAdrift{} : Tide.Outcome }

law safe_crew_lands:
  for timber: Nat
  { Tide.finish(1n+timber, False{}, True{}) == Tide.VoyageRescued{} : Tide.Outcome }

law wake_exposes_decoy:
  for since: Nat
  for marked: Bool
  { Encounter.routes(Encounter.SecondWake{}, 6n+since, Encounter.RaftBell{}, marked, False{}, False{}) == Encounter.Routes{True{}, False{}, True{}, False{}, False{}, False{}, False{}} : Encounter.Routes }

law wake_without_bell:
  for version: Nat
  for marked: Bool
  { Encounter.routes(Encounter.SecondWake{}, version, Encounter.Silent{}, marked, False{}, False{}) == Encounter.Routes{False{}, False{}, True{}, False{}, False{}, False{}, False{}} : Encounter.Routes }

law wake_bell_underwater:
  for version: Nat
  for marked: Bool
  { Encounter.routes(Encounter.SecondWake{}, version, Encounter.SwimmerBell{}, marked, False{}, False{}) == Encounter.Routes{False{}, False{}, True{}, False{}, False{}, False{}, False{}} : Encounter.Routes }

law legacy_wake_keeps_routes:
  for ring: Encounter.Ring
  for marked: Bool
  { Encounter.routes(Encounter.SecondWake{}, 5n, ring, marked, False{}, False{}) == Encounter.Routes{False{}, False{}, True{}, False{}, False{}, False{}, False{}} : Encounter.Routes }

law echo_shelters_swimmer:
  for version: Nat
  for brace: Nat
  for incoming: Nat
  for dive_cold: Nat
  { Encounter.effects(Encounter.Decoy{}, brace, version, incoming, dive_cold) == Encounter.Effects{0n, 0n, 1n, 1n} : Encounter.Effects }

law buoy_routes:
  for since: Nat
  for ring: Encounter.Ring
  for marked: Bool
  { Encounter.routes(Encounter.BellBuoy{}, 7n+since, ring, marked, False{}, False{}) == Encounter.Routes{False{}, True{}, False{}, False{}, False{}, False{}, False{}} : Encounter.Routes }

law legacy_buoy_keeps_routes:
  for ring: Encounter.Ring
  for marked: Bool
  { Encounter.routes(Encounter.BellBuoy{}, 6n, ring, marked, False{}, False{}) == Encounter.Routes{False{}, False{}, True{}, False{}, False{}, False{}, False{}} : Encounter.Routes }

law buoy_braced_chain:
  for since: Nat
  for brace: Nat
  for incoming: Nat
  for dive_cold: Nat
  { Encounter.effects(Encounter.Chain{}, 1n+brace, 12n+since, incoming, dive_cold) == Encounter.Effects{0n, 1n, 2n, 3n} : Encounter.Effects }

law archived_buoy_braced_chain:
  for brace: Nat
  for incoming: Nat
  for dive_cold: Nat
  { Encounter.effects(Encounter.Chain{}, 1n+brace, 11n, incoming, dive_cold) == Encounter.Effects{0n, 1n, 2n, 2n} : Encounter.Effects }

law buoy_false_bell:
  for since: Nat
  for incoming: Nat
  for dive_cold: Nat
  { Encounter.effects(Encounter.Chain{}, 0n, 17n+since, incoming, dive_cold) == Encounter.Effects{0n, 1n, 2n, 1n} : Encounter.Effects }

law archived_buoy_false_bell:
  for incoming: Nat
  for dive_cold: Nat
  { Encounter.effects(Encounter.Chain{}, 0n, 16n, incoming, dive_cold) == Encounter.Effects{0n, 2n, 2n, 1n} : Encounter.Effects }

law one_cold_swimmer_can_follow_false_bell:
  for since: Nat
  for timber: Nat
  { Encounter.resolve(Encounter.effects(Encounter.Chain{}, 0n, 17n+since, 1n, 1n), 1n+timber, 1n, 2n, 2n, False{}) == Encounter.Resolution{1n+timber, 4n, 1n, 1n, 1n, Tide.VoyageAdrift{}} : Encounter.Resolution }

law two_cold_swimmer_cannot_follow_false_bell:
  for since: Nat
  for timber: Nat
  { Encounter.resolve(Encounter.effects(Encounter.Chain{}, 0n, 17n+since, 1n, 1n), 1n+timber, 2n, 2n, 2n, False{}) == Encounter.Resolution{1n+timber, 5n, 1n, 1n, 1n, Tide.VoyageLost{}} : Encounter.Resolution }

law hull_route_always_available:
  for plan: Encounter.Routes
  { Encounter.allowed(Encounter.Hull{}, plan) == True{} : Bool }

law sixth_tide_swimmer_marks_channel:
  { Encounter.marks_channel(6n, True{}, True{}, False{}) == True{} : Bool }

law dry_line_cannot_mark_channel:
  { Encounter.marks_channel(6n, True{}, False{}, False{}) == False{} : Bool }

law marking_requires_sounding_line:
  { Encounter.marks_channel(6n, False{}, True{}, False{}) == False{} : Bool }

law channel_cannot_be_marked_twice:
  { Encounter.marks_channel(6n, True{}, True{}, True{}) == False{} : Bool }

law landing_is_too_late_to_mark:
  { Encounter.marks_channel(7n, True{}, True{}, False{}) == False{} : Bool }

law landing_routes_follow_mark:
  for version: Nat
  for ring: Encounter.Ring
  for marked: Bool
  { Encounter.routes(Encounter.Landing{}, version, ring, marked, False{}, False{}) == Encounter.Routes{False{}, False{}, True{}, marked, False{}, False{}, False{}} : Encounter.Routes }

law marked_channel_spares_the_hull:
  for version: Nat
  for brace: Nat
  for incoming: Nat
  for dive_cold: Nat
  { Encounter.effects(Encounter.Channel{}, brace, version, incoming, dive_cold) == Encounter.Effects{0n, 0n, 2n, 1n} : Encounter.Effects }

law forced_landing_uses_brace:
  for version: Nat
  for brace: Nat
  { Encounter.effects(Encounter.Hull{}, brace, version, 4n, 2n) == Encounter.Effects{Nat.sub(4n, brace), 0n, 2n, 1n} : Encounter.Effects }

law scouting_spares_the_hull_at_a_cold_cost:
  for version: Nat
  for brace: Nat
  { Encounter.effects(Encounter.Dive{}, brace, version, 4n, 2n) == Encounter.Effects{0n, 2n, 2n, 1n} : Encounter.Effects }

law fatal_cold:
  for excess: Nat
  { Encounter.fatal(5n+excess) == True{} : Bool }

law four_cold_is_safe:
  { Encounter.fatal(4n) == False{} : Bool }

law slipping_the_towline_spares_the_hull_for_one_extra_cold:
  for since: Nat
  for brace: Nat
  { Encounter.effects(Encounter.Dive{}, brace, 14n+since, 2n, Encounter.towline_cold(14n+since)) == Encounter.Effects{0n, 1n, 2n, 1n} : Encounter.Effects }

law archived_towline_costs_two_extra_cold:
  for brace: Nat
  { Encounter.effects(Encounter.Dive{}, brace, 13n, 2n, Encounter.towline_cold(13n)) == Encounter.Effects{0n, 2n, 2n, 1n} : Encounter.Effects }

law each_stage_has_a_move:
  for stage: Progress.Stage
  { Progress.accepts(stage, Progress.fallback(stage)) == True{} : Bool }

law helm_can_play:
  for ready: Bool
  { Progress.crew_access(True{}, Progress.HelmSeat{}, ready) == Progress.Access{True{}, False{}, False{}} : Progress.Access }

law helm_controls_public_choices:
  { Progress.can_steer(Progress.HelmSeat{}) == True{} : Bool }

law crewmates_cannot_commit_public_choices:
  { Progress.can_steer(Progress.CrewSeat{}) == False{} : Bool }

law crewmate_can_play_or_be_covered:
  for ready: Bool
  { Progress.crew_access(True{}, Progress.CrewSeat{}, ready) == Progress.Access{True{}, True{}, False{}} : Progress.Access }

law bot_plays_after_humans:
  { Progress.crew_access(True{}, Progress.BotSeat{}, True{}) == Progress.Access{False{}, True{}, True{}} : Progress.Access }

law completed_seat_cannot_act:
  for role: Progress.Role
  for ready: Bool
  { Progress.crew_access(False{}, role, ready) == Progress.Access{False{}, False{}, False{}} : Progress.Access }

law accepted_move_spends_one:
  for stage: Progress.Stage
  for later: Nat
  for verdict: Tide.Outcome
  { Progress.remaining(stage, later) == 1n+Progress.budget_after(Progress.advance(stage, later, verdict)) : Nat }

law surviving_tide_returns_to_boarding:
  for later: Nat
  { Progress.advance(Progress.Resolution{}, 1n+later, Tide.VoyageAdrift{}) == Progress.Continue{Progress.Boarding{}, later} : Progress.Step }

law loss_stops_play:
  for later: Nat
  { Progress.advance(Progress.Resolution{}, later, Tide.VoyageLost{}) == Progress.Stop{Progress.later_budget(later)} : Progress.Step }

law rescue_stops_play:
  { Progress.advance(Progress.Resolution{}, 0n, Tide.VoyageRescued{}) == Progress.Stop{0n} : Progress.Step }

law start_budget:
  { Progress.remaining(Progress.Salvage{}, 6n) == 36n : Nat }

law line_is_set_from_the_water:
  { Encounter.sets_tool(Encounter.SoundingLine{}, True{}) == True{} : Bool }

law line_on_raft_does_not_set:
  { Encounter.sets_tool(Encounter.SoundingLine{}, False{}) == False{} : Bool }

law hook_is_set_from_raft:
  { Encounter.sets_tool(Encounter.Boathook{}, False{}) == True{} : Bool }

law hook_in_water_does_not_set:
  { Encounter.sets_tool(Encounter.Boathook{}, True{}) == False{} : Bool }

law both_tools_open_pry_and_keep_fallbacks:
  for since: Nat
  { Encounter.routes(Encounter.RaftGrip{}, 8n+since, Encounter.Silent{}, False{}, True{}, True{}) == Encounter.Routes{False{}, False{}, True{}, False{}, True{}, False{}, False{}} : Encounter.Routes }

law missing_line_closes_pry:
  for version: Nat
  for hook: Bool
  { Encounter.grip_open(False{}, hook, version) == False{} : Bool }

law missing_hook_closes_pry:
  for version: Nat
  for line: Bool
  { Encounter.grip_open(line, False{}, version) == False{} : Bool }

law legacy_crew_cannot_pry:
  { Encounter.grip_open(True{}, True{}, 7n) == False{} : Bool }

law prying_only_costs_normal_exposure:
  for version: Nat
  for brace: Nat
  for incoming: Nat
  for extra: Nat
  { Encounter.effects(Encounter.Pry{}, brace, version, incoming, extra) == Encounter.Effects{0n, 0n, 2n, 1n} : Encounter.Effects }

law a_cut_timber_costs_two_hull_despite_brace:
  for since: Nat
  for brace: Nat
  for incoming: Nat
  for extra: Nat
  { Encounter.effects(Encounter.Cut{}, brace, 16n+since, incoming, extra) == Encounter.Effects{2n, 0n, 2n, 1n} : Encounter.Effects }

law archived_cut_costs_one_hull_despite_brace:
  for brace: Nat
  for incoming: Nat
  for extra: Nat
  { Encounter.effects(Encounter.Cut{}, brace, 15n, incoming, extra) == Encounter.Effects{1n, 0n, 2n, 1n} : Encounter.Effects }

law cutting_a_timber_sinks_a_two_hull_raft:
  for since: Nat
  for brace: Nat
  { Encounter.resolve(Encounter.effects(Encounter.Cut{}, brace, 16n+since, 2n, 0n), 2n, 0n, 0n, 0n, False{}) == Encounter.Resolution{0n, 2n, 0n, 0n, 1n, Tide.VoyageLost{}} : Encounter.Resolution }

law bracing_shelters_the_haul:
  for since: Nat
  for brace: Nat
  for timber: Nat
  { Encounter.effects(Encounter.Dive{}, 2n+brace, 13n+since, timber, Encounter.grip_haul_cost(2n+brace, 13n+since)) == Encounter.Effects{0n, 1n, 2n, 1n} : Encounter.Effects }

law bare_raft_cannot_shelter_the_haul:
  for version: Nat
  for timber: Nat
  { Encounter.effects(Encounter.Dive{}, 0n, version, timber, Encounter.grip_haul_cost(0n, version)) == Encounter.Effects{0n, 2n, 2n, 1n} : Encounter.Effects }

law one_brace_shelters_the_haul:
  for since: Nat
  for timber: Nat
  { Encounter.effects(Encounter.Dive{}, 1n, 15n+since, timber, Encounter.grip_haul_cost(1n, 15n+since)) == Encounter.Effects{0n, 1n, 2n, 1n} : Encounter.Effects }

law archived_one_brace_does_not_shelter_the_haul:
  for timber: Nat
  { Encounter.effects(Encounter.Dive{}, 1n, 14n, timber, Encounter.grip_haul_cost(1n, 14n)) == Encounter.Effects{0n, 2n, 2n, 1n} : Encounter.Effects }

law archived_grip_haul_costs_two_extra_cold:
  for brace: Nat
  for timber: Nat
  { Encounter.effects(Encounter.Dive{}, brace, 12n, timber, Encounter.grip_haul_cost(brace, 12n)) == Encounter.Effects{0n, 2n, 2n, 1n} : Encounter.Effects }

law locker_has_two_routes:
  for since: Nat
  for ring: Encounter.Ring
  for marked: Bool
  for line: Bool
  for hook: Bool
  { Encounter.routes(Encounter.DriftingLocker{}, 9n+since, ring, marked, line, hook) == Encounter.Routes{False{}, False{}, False{}, False{}, False{}, True{}, False{}} : Encounter.Routes }

law old_voyage_cannot_haul:
  { Encounter.can_haul(Encounter.DriftingLocker{}, 8n) == False{} : Bool }

law hauling_costs_one_extra_cold:
  for version: Nat
  for brace: Nat
  for incoming: Nat
  for extra: Nat
  { Encounter.effects(Encounter.HaulLocker{}, brace, version, incoming, extra) == Encounter.Effects{0n, 1n, 2n, 1n} : Encounter.Effects }

law leaving_costs_normal_exposure:
  for version: Nat
  for brace: Nat
  for incoming: Nat
  for extra: Nat
  { Encounter.effects(Encounter.LeaveLocker{}, brace, version, incoming, extra) == Encounter.Effects{0n, 0n, 2n, 1n} : Encounter.Effects }

law surviving_haul_opens_recovery:
  for later: Nat
  { Progress.locker_advance(1n+later, Tide.VoyageAdrift{}, True{}) == Progress.Continue{Progress.Recovery{}, 1n+later} : Progress.Step }

law fatal_haul_cannot_open_recovery:
  for later: Nat
  { Progress.locker_advance(1n+later, Tide.VoyageLost{}, True{}) == Progress.Stop{Progress.later_budget(1n+later)} : Progress.Step }

law leaving_skips_recovery:
  for later: Nat
  { Progress.locker_advance(1n+later, Tide.VoyageAdrift{}, False{}) == Progress.Continue{Progress.Boarding{}, later} : Progress.Step }

law reserve_covers_haul:
  for later: Nat
  { Progress.voyage_remaining(Progress.Resolution{}, 1n+later, 1n) == 1n+Progress.budget_after(Progress.locker_advance(1n+later, Tide.VoyageAdrift{}, True{})) : Nat }

law recovery_voyage_budget:
  { Progress.voyage_remaining(Progress.Salvage{}, 6n, 1n) == 37n : Nat }

law undertow_always_allows_keeping_gear:
  for held: Nat
  { Encounter.undertow_allowed(Encounter.KeepGear{}, held) == True{} : Bool }

law undertow_requires_spare_gear_to_cut:
  for other: Nat
  { Encounter.undertow_allowed(Encounter.CutGear{}, 2n+other) == True{} : Bool }

law undertow_cannot_take_the_last_card:
  { Encounter.undertow_allowed(Encounter.CutGear{}, 1n) == False{} : Bool }

law undertow_cannot_take_from_an_empty_hand:
  { Encounter.undertow_allowed(Encounter.CutGear{}, 0n) == False{} : Bool }

law cutting_gear_spends_one_slot:
  for other: Nat
  { Encounter.cut_held(2n+other) == 1n+other : Nat }

law undertow_costs_cold_only_when_keeping_gear:
  for version: Nat
  for brace: Nat
  { Encounter.effects(Encounter.KeepGear{}, brace, version, 0n, 1n) == Encounter.Effects{0n, 1n, 2n, 1n} : Encounter.Effects }

law cutting_gear_causes_normal_exposure:
  for version: Nat
  for brace: Nat
  { Encounter.effects(Encounter.CutGear{}, brace, version, 0n, 1n) == Encounter.Effects{0n, 0n, 2n, 1n} : Encounter.Effects }

law surviving_the_cut_requires_a_sacrifice:
  for later: Nat
  { Progress.undertow_advance(1n+later, Tide.VoyageAdrift{}, True{}) == Progress.Continue{Progress.Sacrifice{}, 1n+later} : Progress.Step }

law last_play_opens_undertow_routes:
  for later: Nat
  { Progress.last_play(later, True{}) == Progress.Continue{Progress.UndertowResolution{}, later} : Progress.Step }

law fatal_exposure_skips_the_sacrifice:
  for later: Nat
  { Progress.undertow_advance(1n+later, Tide.VoyageLost{}, True{}) == Progress.Stop{Progress.later_budget(1n+later)} : Progress.Step }

law keeping_gear_skips_the_sacrifice:
  for later: Nat
  { Progress.undertow_advance(1n+later, Tide.VoyageAdrift{}, False{}) == Progress.Continue{Progress.Boarding{}, later} : Progress.Step }

law reserve_covers_sacrifice:
  for later: Nat
  { Progress.voyage_remaining(Progress.Resolution{}, 1n+later, 1n) == 1n+Progress.budget_after(Progress.undertow_advance(1n+later, Tide.VoyageAdrift{}, True{})) : Nat }

law voyage_budget_with_both_equipment_decisions:
  { Progress.voyage_remaining(Progress.Salvage{}, 6n, 2n) == 38n : Nat }

law cutting_the_timber_leaves_the_creature_following:
  for since: Nat
  { Encounter.follows(10n+since, Encounter.Cut{}) == True{} : Bool }

law hauling_the_swimmer_leaves_the_creature_following:
  for since: Nat
  { Encounter.follows(10n+since, Encounter.Dive{}) == True{} : Bool }

law prying_breaks_pursuit:
  for since: Nat
  { Encounter.follows(10n+since, Encounter.Pry{}) == False{} : Bool }

law archived_grip_never_starts_pursuit:
  for route: Encounter.Route
  { Encounter.follows(9n, route) == False{} : Bool }

law reef_bell_opens_crossing_alongside_other_routes:
  for since: Nat
  for marked: Bool
  { Encounter.reef_routes(10n+since, Encounter.RaftBell{}, marked, True{}) == Encounter.Routes{False{}, False{}, True{}, marked, False{}, False{}, True{}} : Encounter.Routes }

law reef_bell_in_water_does_not_open_crossing:
  for version: Nat
  for marked: Bool
  { Encounter.reef_routes(version, Encounter.SwimmerBell{}, marked, True{}) == Encounter.Routes{False{}, False{}, True{}, marked, False{}, False{}, False{}} : Encounter.Routes }

law quiet_reef_keeps_the_original_routes:
  for version: Nat
  for ring: Encounter.Ring
  for marked: Bool
  { Encounter.reef_routes(version, ring, marked, False{}) == Encounter.routes(Encounter.Landing{}, version, ring, marked, False{}, False{}) : Encounter.Routes }

law archived_reef_never_opens_echo_crossing:
  { Encounter.reef_echo(True{}, Encounter.RaftBell{}, 9n) == False{} : Bool }

law echo_crossing_costs_one_hull_and_normal_exposure:
  for version: Nat
  for brace: Nat
  for incoming: Nat
  for extra: Nat
  { Encounter.effects(Encounter.EchoCrossing{}, brace, version, incoming, extra) == Encounter.Effects{1n, 0n, 2n, 1n} : Encounter.Effects }

law reef_lure_uses_the_bells_action:
  { Encounter.reef_bell_brace(True{}) == 0n : Nat }

law ordinary_raft_bell_adds_brace:
  { Encounter.reef_bell_brace(False{}) == 3n : Nat }

law five_cold_on_raft_can_recover:
  { Encounter.resolve(Encounter.Effects{0n, 0n, 2n, 1n}, 2n, 1n, 5n, 5n, True{}) == Encounter.Resolution{2n, 3n, 4n, 4n, 1n, Tide.VoyageRescued{}} : Encounter.Resolution }

law safe_swimmer_cannot_save_a_raft_sailor_at_six_cold:
  { Encounter.resolve(Encounter.Effects{0n, 0n, 2n, 1n}, 2n, 1n, 6n, 1n, True{}) == Encounter.Resolution{2n, 3n, 5n, 0n, 1n, Tide.VoyageLost{}} : Encounter.Resolution }

law securing_timber_starts_with_four_hull:
  for since: Nat
  { Opening.salvage(11n+since, Opening.SpareTimber{}) == Opening.Supplies{4n, 1n, 0n} : Opening.Supplies }

law archived_timber_launch_chills_the_crew:
  { Opening.salvage(10n, Opening.SpareTimber{}) == Opening.Supplies{5n, 2n, 0n} : Opening.Supplies }

law canvas_trades_hull_for_warmth:
  for since: Nat
  { Opening.salvage(11n+since, Opening.DryCanvas{}) == Opening.Supplies{3n, 0n, 0n} : Opening.Supplies }

law rations_trade_hull_for_food:
  for since: Nat
  { Opening.salvage(11n+since, Opening.RationLocker{}) == Opening.Supplies{3n, 1n, 1n} : Opening.Supplies }

law archived_crew_has_no_signature:
  for action: Encounter.Signature
  for water: Bool
  for damaged: Bool
  { Encounter.signature_allowed(False{}, True{}, False{}, action, water, damaged) == False{} : Bool }

law spent_signature_is_unavailable:
  for action: Encounter.Signature
  for water: Bool
  for damaged: Bool
  { Encounter.signature_allowed(True{}, True{}, True{}, action, water, damaged) == False{} : Bool }

law sailor_who_played_cannot_use_signature:
  for action: Encounter.Signature
  for water: Bool
  for damaged: Bool
  { Encounter.signature_allowed(True{}, False{}, False{}, action, water, damaged) == False{} : Bool }

law boatswain_tensions_from_water:
  for damaged: Bool
  { Encounter.signature_allowed(True{}, True{}, False{}, Encounter.TensionLine{}, True{}, damaged) == True{} : Bool }

law shipwright_needs_damaged_hull:
  { Encounter.signature_allowed(True{}, True{}, False{}, Encounter.CaulkSeam{}, False{}, False{}) == False{} : Bool }

law lookout_calls_from_raft:
  for damaged: Bool
  { Encounter.signature_allowed(True{}, True{}, False{}, Encounter.CallLull{}, False{}, damaged) == True{} : Bool }

law tension_line_costs_one_cold_for_two_brace:
  { Encounter.signature_effect(Encounter.TensionLine{}) == Encounter.SignatureEffect{2n, 0n, 1n, False{}, 0n} : Encounter.SignatureEffect }

law caulk_seam_repairs_one_hull_without_cold:
  { Encounter.signature_effect(Encounter.CaulkSeam{}) == Encounter.SignatureEffect{0n, 1n, 0n, False{}, 0n} : Encounter.SignatureEffect }

law call_lull_shelters_the_swimmer:
  { Encounter.signature_effect(Encounter.CallLull{}) == Encounter.SignatureEffect{0n, 0n, 0n, True{}, 0n} : Encounter.SignatureEffect }

law shelter_reduces_exposure_only:
  for damage: Nat
  for extra: Nat
  for ration: Nat
  { Encounter.shelter(Encounter.Effects{damage, extra, 2n, ration}) == Encounter.Effects{damage, extra, 1n, ration} : Encounter.Effects }

law lull_combines_with_echo_shelter:
  { Encounter.shelter(Encounter.Effects{0n, 0n, 1n, 1n}) == Encounter.Effects{0n, 0n, 0n, 1n} : Encounter.Effects }

law rigger_braces_from_raft:
  { Encounter.signature_allowed(True{}, True{}, False{}, Encounter.DoubleLash{}, False{}, True{}) == True{} : Bool }

law diver_needs_water_and_damage:
  { Encounter.signature_allowed(True{}, True{}, False{}, Encounter.BringPlank{}, True{}, False{}) == False{} : Bool }

law double_lash_costs_one_cold_for_three_brace:
  { Encounter.signature_effect(Encounter.DoubleLash{}) == Encounter.SignatureEffect{3n, 0n, 1n, False{}, 0n} : Encounter.SignatureEffect }

law plank_repairs_two_hull_for_one_cold:
  { Encounter.signature_effect(Encounter.BringPlank{}) == Encounter.SignatureEffect{0n, 2n, 1n, False{}, 0n} : Encounter.SignatureEffect }

law plank_repair_stops_at_full_hull:
  { Encounter.signature_repair(4n, 2n) == 5n : Nat }

law last_cup_sheds_one_raft_cold:
  { Encounter.signature_effect(Encounter.PourCup{}) == Encounter.SignatureEffect{0n, 0n, 0n, False{}, 1n} : Encounter.SignatureEffect }

law raft_warmth_leaves_the_swimmer_unchanged:
  { Encounter.signature_cold(2n, 0n, True{}, 1n) == 2n : Nat }

law raft_warmth_stops_at_zero_cold:
  { Encounter.signature_cold(0n, 0n, False{}, 1n) == 0n : Nat }

law galley_cook_warms_self_and_gives_the_swimmer_one_ration:
  { Encounter.signature_resources(Encounter.BreakStores{}) == Encounter.SignatureResources{0n, 0n, 0n, 1n, 0n, 1n} : Encounter.SignatureResources }

law oilskin_takes_one_cold:
  { Encounter.signature_effect(Encounter.StretchOilskin{}) == Encounter.SignatureEffect{0n, 0n, 1n, False{}, 0n} : Encounter.SignatureEffect }

law oilskin_sheds_two_swimmer_cold:
  { Encounter.signature_resources(Encounter.StretchOilskin{}) == Encounter.SignatureResources{0n, 0n, 0n, 0n, 2n, 0n} : Encounter.SignatureResources }

law linesman_needs_one_ration:
  { Encounter.signature_resources_allowed(Encounter.TakeStrain{}, 3n, 0n, 0n) == False{} : Bool }

law linesman_gains_three_brace:
  { Encounter.signature_effect(Encounter.TakeStrain{}) == Encounter.SignatureEffect{3n, 0n, 0n, False{}, 0n} : Encounter.SignatureEffect }

law stave_without_rations_is_unavailable:
  { Encounter.signature_resources_allowed(Encounter.FitStave{}, 3n, 0n, 0n) == False{} : Bool }

law stave_repairs_and_braces:
  { Encounter.signature_effect(Encounter.FitStave{}) == Encounter.SignatureEffect{1n, 1n, 0n, False{}, 0n} : Encounter.SignatureEffect }

law reset_lashings_needs_two_brace:
  { Encounter.signature_resources_allowed(Encounter.ResetLashings{}, 3n, 1n, 0n) == False{} : Bool }

law reset_lashings_repairs_two_hull:
  { Encounter.signature_effect(Encounter.ResetLashings{}) == Encounter.SignatureEffect{0n, 2n, 0n, False{}, 0n} : Encounter.SignatureEffect }

law cut_drag_preserves_the_last_hull:
  { Encounter.signature_resources_allowed(Encounter.CutDrag{}, 1n, 0n, 0n) == False{} : Bool }

law cut_drag_at_two_hull_is_available:
  { Encounter.signature_resources_allowed(Encounter.CutDrag{}, 2n, 0n, 0n) == True{} : Bool }

law pursuing_creature_closes_without_brace:
  { Encounter.next_pursuit(Encounter.Following{}, 0n, Encounter.Hull{}) == Encounter.Closing{} : Encounter.Pursuit }

law close_creature_costs_exposure:
  { Encounter.pursuit_cold(Encounter.Closing{}, 0n, Encounter.Hull{}) == 1n : Nat }

law bracing_keeps_the_creature_back:
  for brace: Nat
  { Encounter.next_pursuit(Encounter.Closing{}, 1n+brace, Encounter.Dive{}) == Encounter.Following{} : Encounter.Pursuit }

law bracing_prevents_extra_exposure:
  for brace: Nat
  for route: Encounter.Route
  { Encounter.pursuit_cold(Encounter.Closing{}, 1n+brace, route) == 0n : Nat }

law raft_bell_draws_the_creature_away:
  for version: Nat
  for closing: Bool
  { Encounter.pursuit_state(22n+version, 2n, True{}, closing, Encounter.RaftBell{}) == Encounter.DrawnOff{} : Encounter.Pursuit }

law drawn_off_cannot_follow_next_tide:
  for brace: Nat
  for route: Encounter.Route
  { Encounter.next_pursuit(Encounter.DrawnOff{}, brace, route) == Encounter.Quiet{} : Encounter.Pursuit }

law sacrifice_diverts_the_close_creature:
  for brace: Nat
  { Encounter.next_pursuit(Encounter.Closing{}, brace, Encounter.CutGear{}) == Encounter.Quiet{} : Encounter.Pursuit }

law sacrifice_prevents_pursuit_exposure:
  { Encounter.pursuit_cold(Encounter.Closing{}, 0n, Encounter.CutGear{}) == 0n : Nat }

law landfall_uses_the_reef_rules:
  for ring: Encounter.Ring
  { Encounter.pursuit_state(22n, 7n, True{}, True{}, ring) == Encounter.Quiet{} : Encounter.Pursuit }

law survival_crossing_uses_reef_rules:
  for since: Nat
  for ring: Encounter.Ring
  { Encounter.pursuit_state(23n+since, 8n, True{}, True{}, ring) == Encounter.Quiet{} : Encounter.Pursuit }

law survival_breakers_keep_pursuit:
  for since: Nat
  { Encounter.pursuit_state(23n+since, 7n, True{}, True{}, Encounter.Silent{}) == Encounter.Closing{} : Encounter.Pursuit }

law survival_safe_routes_no_rations:
  for tide: Nat
  for brace: Nat
  { Encounter.survival_rations(Encounter.Hull{}, 23n+tide, False{}, brace) == 0n : Nat }

law survival_risky_dive_earns_ration:
  for since: Nat
  for legacy: Nat
  { Encounter.survival_rations(Encounter.Dive{}, 23n+since, False{}, legacy) == 1n : Nat }

law survival_crossing_has_no_ration:
  for since: Nat
  for legacy: Nat
  { Encounter.survival_rations(Encounter.Dive{}, 23n+since, True{}, legacy) == 0n : Nat }

law survival_spare_brace_shelters:
  for since: Nat
  for tide: Nat
  for brace: Nat
  { Encounter.raft_weather(23n+since, tide, Encounter.Dive{}, 1n+brace, 0n) == Encounter.Sheltered{} : Encounter.RaftWeather }

law survival_late_unbraced_cold:
  for since: Nat
  for tide: Nat
  { Encounter.raft_weather(23n+since, 5n+tide, Encounter.Hull{}, 0n, 1n) == Encounter.Exposed{} : Encounter.RaftWeather }

law survival_raft_exposure_increases:
  for cold: Nat
  { Encounter.weather_cold(cold, Encounter.Exposed{}) == 1n+cold : Nat }

law survival_approach_not_final:
  for since: Nat
  { Encounter.final_watch(23n+since) == 8n : Nat }

law chart_choice_advances_once:
  for later: Nat
  { Progress.advance(Progress.Chart{}, later, Tide.VoyageAdrift{}) == Progress.Continue{Progress.Boarding{}, later} : Progress.Step }

law charted_voyage_start_budget:
  { Progress.voyage_remaining(Progress.ChartSalvage{}, 7n, 2n) == 44n : Nat }

law hulk_dive_recovers_two_rations:
  for damage: Nat
  for extra: Nat
  for exposure: Nat
  for supplies: Nat
  { Encounter.chart_effect(Encounter.Hulk{}, Encounter.Dive{}, Encounter.Effects{damage, extra, exposure, supplies}) == Encounter.Effects{damage, extra, exposure, 2n} : Encounter.Effects }

law lee_shelters_without_spare_brace:
  for weather: Encounter.RaftWeather
  { Encounter.chart_weather(Encounter.Shoal{}, Encounter.Hull{}, weather) == Encounter.Sheltered{} : Encounter.RaftWeather }

law glass_sea_can_mark_early:
  for tide: Nat
  { Encounter.marks_chart_channel(tide, True{}, True{}, True{}, False{}) == True{} : Bool }

law glass_sea_requires_swimmer:
  for tide: Nat
  { Encounter.marks_chart_channel(tide, True{}, True{}, False{}, False{}) == False{} : Bool }

law a_refit_pays_both_costs:
  for stock: Nat
  { Encounter.refit_rations(2n+stock, 1n) == stock : Nat }

law a_refit_pays_one_extra_ration:
  for stock: Nat
  { Encounter.refit_rations(1n+stock, 0n) == stock : Nat }

law no_refit_without_extra_ration:
  { Encounter.refit_allowed(25n, True{}, 1n, 1n) == False{} : Bool }

law archived_tools_cannot_refit:
  for stock: Nat
  for cost: Nat
  { Encounter.refit_allowed(24n, True{}, stock, cost) == False{} : Bool }

law a_pair_requires_opposite_positions:
  for pair: Encounter.PairBonus
  { Encounter.pair_bonus(25n, False{}, True{}, False{}, pair) == Encounter.NoPair{} : Encounter.PairBonus }

law a_pair_cannot_repeat:
  for pair: Encounter.PairBonus
  { Encounter.pair_bonus(25n, True{}, True{}, True{}, pair) == Encounter.NoPair{} : Encounter.PairBonus }

law guided_line_adds_one_brace:
  for brace: Nat
  { Encounter.pair_brace(Encounter.GuidedLine{}, brace) == 1n+brace : Nat }

law salvage_rig_respects_full_hull:
  { Encounter.pair_hull(Encounter.SalvageRig{}, 5n) == 5n : Nat }

law a_bot_swimmer_does_not_own_a_course:
  for encounter: Bool
  { Progress.delegated_course(encounter, False{}) == False{} : Bool }

law a_delegated_human_swimmer_can_commit_or_be_covered:
  { Progress.course_access(True{}, True{}, Progress.CrewSeat{}) == Progress.Access{True{}, True{}, False{}} : Progress.Access }

law the_helm_cannot_commit_a_delegated_course_directly:
  { Progress.course_access(True{}, False{}, Progress.HelmSeat{}) == Progress.Access{False{}, False{}, False{}} : Progress.Access }

law other_crewmates_cannot_commit_a_delegated_course:
  { Progress.course_access(True{}, False{}, Progress.CrewSeat{}) == Progress.Access{False{}, False{}, False{}} : Progress.Access }

law the_helm_can_commit_a_normal_course:
  for swimmer: Bool
  { Progress.course_access(False{}, swimmer, Progress.HelmSeat{}) == Progress.Access{True{}, False{}, False{}} : Progress.Access }

law a_profession_has_at_most_two_uses:
  for action: Encounter.Profession
  for used: Nat
  for water: Bool
  for hull: Nat
  for brace: Nat
  for ration: Nat
  { Encounter.profession_available(True{}, True{}, 2n+used, action, water, hull, brace, ration) == False{} : Bool }

law a_completed_sailor_cannot_use_a_profession:
  for action: Encounter.Profession
  for used: Nat
  for water: Bool
  for hull: Nat
  for brace: Nat
  for ration: Nat
  { Encounter.profession_available(True{}, False{}, used, action, water, hull, brace, ration) == False{} : Bool }

law a_shipwright_cannot_spend_missing_brace:
  for ration: Nat
  { Encounter.profession_available(True{}, True{}, 0n, Encounter.Shipwright{}, False{}, 3n, 0n, ration) == False{} : Bool }

law a_cargo_master_cannot_discard_the_last_hull:
  for brace: Nat
  for ration: Nat
  { Encounter.profession_available(True{}, True{}, 1n, Encounter.CargoMaster{}, True{}, 1n, brace, ration) == False{} : Bool }

law a_linesman_cannot_spend_a_missing_ration:
  for brace: Nat
  { Encounter.profession_available(True{}, True{}, 1n, Encounter.Linesman{}, True{}, 4n, brace, 0n) == False{} : Bool }

law distant_creatures_inflict_no_pressure:
  for creature: Encounter.Creature
  for brace: Nat
  for stock: Nat
  { Encounter.creature_pressure(creature, False{}, brace, stock) == Encounter.Pressure{0n, 0n, 0n} : Encounter.Pressure }

law two_brace_deflects_the_iron_maw:
  for extra: Nat
  for stock: Nat
  { Encounter.creature_pressure(Encounter.IronMaw{}, True{}, 2n+extra, stock) == Encounter.Pressure{0n, 0n, 0n} : Encounter.Pressure }

law one_brace_does_not_deflect_the_iron_maw:
  for stock: Nat
  { Encounter.creature_pressure(Encounter.IronMaw{}, True{}, 1n, stock) == Encounter.Pressure{1n, 0n, 0n} : Encounter.Pressure }

law mimic_takes_cold_when_no_stock_is_held:
  { Encounter.creature_pressure(Encounter.LanternMimic{}, True{}, 0n, 0n) == Encounter.Pressure{0n, 0n, 1n} : Encounter.Pressure }

law mimic_takes_only_one_held_ration:
  for stock: Nat
  { Encounter.creature_pressure(Encounter.LanternMimic{}, True{}, 0n, 1n+stock) == Encounter.Pressure{0n, 1n, 0n} : Encounter.Pressure }

law each_counter_works_only_from_the_raft:
  for creature: Encounter.Creature
  for card: Encounter.Counter
  { Encounter.creature_counter(creature, card, True{}) == False{} : Bool }

law no_rig_without_held_ration:
  for version: Nat
  for rig: Encounter.Rig
  { Encounter.rig_available(version, rig, 0n) == False{} : Bool }

law a_fitted_rig_cannot_be_replaced:
  for version: Nat
  for stock: Nat
  { Encounter.rig_available(version, Encounter.CopperRibs{}, stock) == False{} : Bool }

law ribs_only_absorb_ordinary_damage:
  for exposed: Bool
  for ration: Nat
  { Encounter.rig_benefit(Encounter.CopperRibs{}, 0n, exposed, ration) == Encounter.RigBenefit{0n, 0n, 0n} : Encounter.RigBenefit }

law a_cradle_cannot_create_rations_without_recovery:
  for exposed: Bool
  for damage: Nat
  { Encounter.rig_benefit(Encounter.SalvageCradle{}, damage, exposed, 0n) == Encounter.RigBenefit{0n, 0n, 0n} : Encounter.RigBenefit }

law a_lee_screen_does_not_create_warmth:
  for damage: Nat
  for ration: Nat
  { Encounter.rig_benefit(Encounter.LeeScreen{}, damage, False{}, ration) == Encounter.RigBenefit{0n, 0n, 0n} : Encounter.RigBenefit }

law a_crossing_requires_the_approach:
  for course: Encounter.Finale
  for brace: Nat
  for ration: Nat
  { Encounter.finale_available(False{}, course, brace, ration) == False{} : Bool }

law a_tow_cable_requires_two_brace:
  { Encounter.finale_prepares(Encounter.Iron{}, True{}, 1n) == False{} : Bool }

law a_true_signal_requires_held_ration:
  for brace: Nat
  { Encounter.finale_available(True{}, Encounter.Signal{}, brace, 0n) == False{} : Bool }

law a_current_requires_two_brace:
  for ration: Nat
  { Encounter.finale_available(True{}, Encounter.Current{}, 1n, ration) == False{} : Bool }

law an_open_swell_can_be_timed_from_the_water:
  for brace: Nat
  { Encounter.finale_prepares(Encounter.Current{}, False{}, brace) == True{} : Bool }

law storm_fourth_watch_exposes_raft:
  { Encounter.raft_weather(31n, 4n, Encounter.Hull{}, 0n, 1n) == Encounter.Exposed{} : Encounter.RaftWeather }

law old_fourth_watch_holds:
  { Encounter.raft_weather(30n, 4n, Encounter.Hull{}, 0n, 1n) == Encounter.Holding{} : Encounter.RaftWeather }

law storm_fourth_watch_increases_swimmer_exposure:
  for damage: Nat
  for extra: Nat
  for exposure: Nat
  { Encounter.survival_effect(Encounter.Effects{damage, extra, exposure, 0n}, Encounter.Hull{}, 31n, 4n, False{}) == Encounter.Effects{damage, extra, 1n+exposure, 0n} : Encounter.Effects }

law storm_third_watch_unaltered:
  for damage: Nat
  for extra: Nat
  for exposure: Nat
  { Encounter.survival_effect(Encounter.Effects{damage, extra, exposure, 0n}, Encounter.Hull{}, 31n, 3n, False{}) == Encounter.Effects{damage, extra, exposure, 0n} : Encounter.Effects }

law storm_crossing_exposure:
  for damage: Nat
  for extra: Nat
  for exposure: Nat
  { Encounter.survival_effect(Encounter.Effects{damage, extra, exposure, 0n}, Encounter.Hull{}, 31n, 8n, True{}) == Encounter.Effects{damage, extra, 2n+exposure, 0n} : Encounter.Effects }

law storm_impact_at_four:
  { Encounter.storm_impact(31n, 4n, False{}, False{}) == 1n : Nat }

law storm_impact_excludes_shoal:
  for tide: Nat
  { Encounter.storm_impact(31n, tide, True{}, False{}) == 0n : Nat }

law storm_impact_excludes_special:
  for tide: Nat
  { Encounter.storm_impact(31n, tide, False{}, True{}) == 0n : Nat }

law reef_scout_spends_all_brace:
  for since: Nat
  for brace: Nat
  { Encounter.scout_spent(32n+since, 8n, brace) == brace : Nat }

law reef_scout_has_no_extra_cold:
  for since: Nat
  for extra: Nat
  { Encounter.scout_extra(32n+since, 8n, extra) == 0n : Nat }

law reef_scout_exposes_the_raft:
  for since: Nat
  for brace: Nat
  { Encounter.scout_weather(32n+since, 8n, brace) == Encounter.Exposed{} : Encounter.RaftWeather }

law reef_scout_screen_prevents_cold_but_cannot_warm:
  for since: Nat
  for brace: Nat
  { Encounter.scout_screen(Encounter.scout_weather(32n+since, 8n, brace), True{}) == Encounter.Holding{} : Encounter.RaftWeather }

law reef_scout_preserves_archived_extra:
  for extra: Nat
  { Encounter.scout_extra(31n, 8n, extra) == extra : Nat }

law reef_scout_preserves_archived_brace:
  for brace: Nat
  { Encounter.scout_spare(31n, 8n, brace) == brace : Nat }

law reef_scout_does_not_change_breaker_dive:
  for since: Nat
  for extra: Nat
  { Encounter.scout_extra(32n+since, 7n, extra) == extra : Nat }

law final_force_holds_cold_without_brace:
  for since: Nat
  for incoming: Nat
  { Encounter.landing_weather(32n+since, 8n, 0n, incoming) == Encounter.Holding{} : Encounter.RaftWeather }

law final_force_spare_brace_still_warms:
  for since: Nat
  for brace: Nat
  { Encounter.landing_weather(32n+since, 8n, 1n+brace, 0n) == Encounter.Sheltered{} : Encounter.RaftWeather }

law anchor_sets_water_line:
  for since: Nat
  { Encounter.grip_tool(33n+since, Encounter.AnchorTool{}, True{}) == True{} : Bool }
law block_sets_raft_tackle:
  for since: Nat
  { Encounter.grip_tool(33n+since, Encounter.BlockTool{}, False{}) == True{} : Bool }
law iron_opens_raft_echo:
  for since: Nat
  { Encounter.wake_tool(33n+since, Encounter.IronTool{}, False{}) == True{} : Bool }
law anchor_does_not_set_raft_tackle:
  for since: Nat
  { Encounter.grip_tool(33n+since, Encounter.AnchorTool{}, False{}) == False{} : Bool }
law block_does_not_set_water_line:
  for since: Nat
  { Encounter.grip_tool(33n+since, Encounter.BlockTool{}, True{}) == False{} : Bool }
law iron_cannot_call_echo_underwater:
  for since: Nat
  { Encounter.wake_tool(33n+since, Encounter.IronTool{}, True{}) == False{} : Bool }
law archived_anchor_does_not_set_line:
  { Encounter.grip_tool(32n, Encounter.AnchorTool{}, True{}) == False{} : Bool }
law archived_block_does_not_set_tackle:
  { Encounter.grip_tool(32n, Encounter.BlockTool{}, False{}) == False{} : Bool }
law archived_iron_does_not_open_echo:
  { Encounter.wake_tool(32n, Encounter.IronTool{}, False{}) == False{} : Bool }

law rig_by_hand_sets_line:
  for since: Nat
  { Encounter.manual_counter(33n+since, Encounter.RigByHand{}, True{}) == True{} : Bool }
law lash_and_knock_opens_echo:
  for since: Nat
  { Encounter.manual_counter(33n+since, Encounter.LashAndKnock{}, False{}) == True{} : Bool }
law archived_lash_cannot_open_echo:
  { Encounter.manual_counter(32n, Encounter.LashAndKnock{}, False{}) == False{} : Bool }
law archived_manual_rig_cannot_set_line:
  { Encounter.manual_counter(32n, Encounter.RigByHand{}, True{}) == False{} : Bool }
law wrong_position_rig_cannot_set_line:
  for since: Nat
  { Encounter.manual_counter(33n+since, Encounter.RigByHand{}, False{}) == False{} : Bool }
law wrong_position_lash_cannot_open_echo:
  for since: Nat
  { Encounter.manual_counter(33n+since, Encounter.LashAndKnock{}, True{}) == False{} : Bool }

law wade_spends_all_brace:
  for since: Nat
  for brace: Nat
  { Encounter.local_brace_spent(34n+since, Encounter.LocalShoal{}, Encounter.Dive{}, brace) == brace : Nat }
law wade_no_supply_and_less_water_cold:
  for since: Nat
  for damage: Nat
  for extra: Nat
  for exposure: Nat
  for ration: Nat
  { Encounter.local_effect(34n+since, Encounter.LocalShoal{}, Encounter.Dive{}, Encounter.Effects{damage,extra,1n+exposure,ration}) == Encounter.Effects{damage,0n,exposure,0n} : Encounter.Effects }
law wade_archived_brace_unchanged:
  for brace: Nat
  { Encounter.local_brace_spent(33n, Encounter.LocalShoal{}, Encounter.Dive{}, brace) == 0n : Nat }
law wreck_no_spare_no_ration:
  { Encounter.local_supply(34n, Encounter.LocalWreck{}, Encounter.Hull{}, 3n, 3n, 0n) == 0n : Nat }
law wreck_spare_catches_ration:
  for since: Nat
  for extra: Nat
  { Encounter.local_supply(34n+since, Encounter.LocalWreck{}, Encounter.Hull{}, 1n+extra, 0n, 0n) == 1n : Nat }
law wreck_archive_no_ration:
  for brace: Nat
  for incoming: Nat
  { Encounter.local_supply(33n, Encounter.LocalWreck{}, Encounter.Hull{}, brace, incoming, 0n) == 0n : Nat }
law station_surviving_signal_marks_channel:
  for since: Nat
  { Encounter.station_signal(34n+since,Encounter.LocalStation{},Encounter.Hull{},True{},False{},True{}) == True{} : Bool }
law station_diving_does_not_mark:
  for since: Nat
  { Encounter.station_signal(34n+since,Encounter.LocalStation{},Encounter.Dive{},True{},False{},True{}) == False{} : Bool }
law station_fatal_signal_does_not_mark:
  for since: Nat
  { Encounter.station_signal(34n+since,Encounter.LocalStation{},Encounter.Hull{},True{},False{},False{}) == False{} : Bool }
law station_without_lantern_does_not_mark:
  for since: Nat
  { Encounter.station_signal(34n+since,Encounter.LocalStation{},Encounter.Hull{},False{},False{},True{}) == False{} : Bool }
law station_archived_signal_does_not_mark:
  { Encounter.station_signal(33n,Encounter.LocalStation{},Encounter.Hull{},True{},False{},True{}) == False{} : Bool }

law station_manual_raft_signal_available:
  for since: Nat
  { Encounter.manual_station_signal(34n+since,Encounter.LocalStation{},False{},False{},False{}) == True{} : Bool }
law station_manual_signal_wrong_role:
  for since: Nat
  { Encounter.manual_station_signal(34n+since,Encounter.LocalStation{},True{},False{},False{}) == False{} : Bool }
law station_manual_signal_cannot_repeat:
  for since: Nat
  { Encounter.manual_station_signal(34n+since,Encounter.LocalStation{},False{},False{},True{}) == False{} : Bool }
law station_manual_signal_archived:
  { Encounter.manual_station_signal(33n,Encounter.LocalStation{},False{},False{},False{}) == False{} : Bool }

law settled_swimmer_fatal_even_with_intact_hull:
  for timber: Nat
  for excess: Nat
  for last: Bool
  { Encounter.resolve_pair(Encounter.Effects{0n, 0n, 0n, 0n}, 1n+timber, 5n+excess, 4n, 4n, last) == Encounter.Resolution{1n+timber, 5n+excess, 4n, 4n, 0n, Tide.VoyageLost{}} : Encounter.Resolution }

law settled_first_raft_sailor_fatal_even_with_intact_hull:
  for timber: Nat
  for excess: Nat
  for last: Bool
  { Encounter.resolve_pair(Encounter.Effects{0n, 0n, 0n, 0n}, 1n+timber, 4n, 5n+excess, 4n, last) == Encounter.Resolution{1n+timber, 4n, 5n+excess, 4n, 0n, Tide.VoyageLost{}} : Encounter.Resolution }

law settled_second_raft_sailor_fatal_even_with_intact_hull:
  for timber: Nat
  for excess: Nat
  for last: Bool
  { Encounter.resolve_pair(Encounter.Effects{0n, 0n, 0n, 0n}, 1n+timber, 4n, 4n, 5n+excess, last) == Encounter.Resolution{1n+timber, 4n, 4n, 5n+excess, 0n, Tide.VoyageLost{}} : Encounter.Resolution }

law settled_safe_crew_at_cold_boundary_continues:
  for timber: Nat
  { Encounter.resolve_pair(Encounter.Effects{0n, 0n, 0n, 0n}, 1n+timber, 4n, 4n, 4n, False{}) == Encounter.Resolution{1n+timber, 4n, 4n, 4n, 0n, Tide.VoyageAdrift{}} : Encounter.Resolution }

law settled_safe_crew_at_cold_boundary_lands:
  for timber: Nat
  { Encounter.resolve_pair(Encounter.Effects{0n, 0n, 0n, 0n}, 1n+timber, 4n, 4n, 4n, True{}) == Encounter.Resolution{1n+timber, 4n, 4n, 4n, 0n, Tide.VoyageRescued{}} : Encounter.Resolution }

law full_watch_deals_four_actions:
  for later: Nat
  { Progress.advance(Progress.FullBoarding{}, later, Tide.VoyageAdrift{}) == Progress.Continue{Progress.FourPlays{}, later} : Progress.Step }

law fourth_sailor_is_required:
  for hull: Nat
  for a: Nat
  for b: Nat
  for c: Nat
  for excess: Nat
  for last: Bool
  { Encounter.four_finish(hull, a, b, c, 5n+excess, last) == Tide.VoyageLost{} : Tide.Outcome }

law four_safe_sailors_land:
  for wood: Nat
  { Encounter.four_finish(1n+wood, 4n, 4n, 4n, 4n, True{}) == Tide.VoyageRescued{} : Tide.Outcome }

law one_spare_does_not_shelter_four:
  { Encounter.four_weather(4n, 1n, 0n) == Encounter.Exposed{} : Encounter.RaftWeather }

law two_spares_shelter_four:
  for tide: Nat
  for extra: Nat
  { Encounter.four_weather(tide, 2n+extra, 0n) == Encounter.Sheltered{} : Encounter.RaftWeather }

law full_crew_storm_peak:
  for later: Nat
  { Encounter.full_exposure(6n+later) == 4n : Nat }
