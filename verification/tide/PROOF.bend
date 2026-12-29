import Base
import ./Tide.bend as Tide
import ./Encounter.bend as Encounter
import ./Progress.bend as Progress
import ./LAWS.bend as Laws

def Laws.broken_raft(exposed, last):
  {==}

def Laws.exposure_ends_voyage(timber, last):
  {==}

def Laws.safe_crew_continues(timber):
  {==}

def Laws.safe_crew_lands(timber):
  {==}

def Laws.wake_exposes_decoy(since, marked):
  {==}

def Laws.wake_without_bell(version, marked):
  {==}

def Laws.wake_bell_underwater(version, marked):
  {==}

def Laws.legacy_wake_keeps_routes(ring, marked):
  match ring:
    case Encounter.Silent{}:
      {==}
    case Encounter.SwimmerBell{}:
      {==}
    case Encounter.RaftBell{}:
      {==}

def Laws.echo_shelters_swimmer(version, brace, incoming, dive_cold):
  {==}

def Laws.buoy_routes(since, ring, marked):
  {==}

def Laws.legacy_buoy_keeps_routes(ring, marked):
  {==}

def Laws.buoy_braced_chain(since, brace, incoming, dive_cold):
  {==}

def Laws.archived_buoy_braced_chain(brace, incoming, dive_cold):
  {==}

def Laws.buoy_false_bell(since, incoming, dive_cold):
  {==}

def Laws.archived_buoy_false_bell(incoming, dive_cold):
  {==}

def Laws.one_cold_swimmer_can_follow_false_bell(since, timber):
  {==}

def Laws.two_cold_swimmer_cannot_follow_false_bell(since, timber):
  {==}

def Laws.hull_route_always_available(plan):
  {==}

def Laws.sixth_tide_swimmer_marks_channel():
  {==}

def Laws.dry_line_cannot_mark_channel():
  {==}

def Laws.marking_requires_sounding_line():
  {==}

def Laws.channel_cannot_be_marked_twice():
  {==}

def Laws.landing_is_too_late_to_mark():
  {==}

def Laws.landing_routes_follow_mark(version, ring, marked):
  {==}

def Laws.marked_channel_spares_the_hull(version, brace, incoming, dive_cold):
  {==}

def Laws.forced_landing_uses_brace(version, brace):
  {==}

def Laws.scouting_spares_the_hull_at_a_cold_cost(version, brace):
  {==}

def Laws.fatal_cold(excess):
  {==}

def Laws.four_cold_is_safe():
  {==}

def Laws.slipping_the_towline_spares_the_hull_for_one_extra_cold(since, brace):
  {==}

def Laws.archived_towline_costs_two_extra_cold(brace):
  {==}

def Laws.each_stage_has_a_move(stage):
  match stage:
    case Progress.Salvage{}:
      {==}
    case Progress.ChartSalvage{}:
      {==}
    case Progress.Chart{}:
      {==}
    case Progress.Boarding{}:
      {==}
    case Progress.FullBoarding{}:
      {==}
    case Progress.FourPlays{}:
      {==}
    case Progress.ThreePlays{}:
      {==}
    case Progress.TwoPlays{}:
      {==}
    case Progress.OnePlay{}:
      {==}
    case Progress.Resolution{}:
      {==}
    case Progress.Recovery{}:
      {==}
    case Progress.Sacrifice{}:
      {==}
    case Progress.UndertowResolution{}:
      {==}

def Laws.helm_can_play(ready):
  {==}

def Laws.helm_controls_public_choices():
  {==}

def Laws.crewmates_cannot_commit_public_choices():
  {==}

def Laws.crewmate_can_play_or_be_covered(ready):
  {==}

def Laws.bot_plays_after_humans():
  {==}

def Laws.completed_seat_cannot_act(role, ready):
  {==}

def Laws.accepted_move_spends_one(stage, later, verdict):
  match stage:
    case Progress.Salvage{}:
      {==}
    case Progress.ChartSalvage{}:
      {==}
    case Progress.Chart{}:
      {==}
    case Progress.Boarding{}:
      {==}
    case Progress.FullBoarding{}:
      {==}
    case Progress.FourPlays{}:
      {==}
    case Progress.ThreePlays{}:
      {==}
    case Progress.TwoPlays{}:
      {==}
    case Progress.OnePlay{}:
      {==}
    case Progress.Resolution{}:
      match later verdict:
        case 0n Tide.VoyageAdrift{}:
          {==}
        case 1n+rest Tide.VoyageAdrift{}:
          {==}
        case _ Tide.VoyageLost{}:
          {==}
        case _ Tide.VoyageRescued{}:
          {==}
    case Progress.Recovery{}:
      match later verdict:
        case 0n Tide.VoyageAdrift{}:
          {==}
        case 1n+rest Tide.VoyageAdrift{}:
          {==}
        case _ Tide.VoyageLost{}:
          {==}
        case _ Tide.VoyageRescued{}:
          {==}
    case Progress.Sacrifice{}:
      match later verdict:
        case 0n Tide.VoyageAdrift{}:
          {==}
        case 1n+rest Tide.VoyageAdrift{}:
          {==}
        case _ Tide.VoyageLost{}:
          {==}
        case _ Tide.VoyageRescued{}:
          {==}
    case Progress.UndertowResolution{}:
      match later verdict:
        case 0n Tide.VoyageAdrift{}:
          {==}
        case 1n+rest Tide.VoyageAdrift{}:
          {==}
        case _ Tide.VoyageLost{}:
          {==}
        case _ Tide.VoyageRescued{}:
          {==}

def Laws.surviving_tide_returns_to_boarding(later):
  {==}

def Laws.loss_stops_play(later):
  match later:
    case 0n:
      {==}
    case 1n+rest:
      {==}

def Laws.rescue_stops_play():
  {==}

def Laws.start_budget():
  {==}

def Laws.line_is_set_from_the_water():
  {==}

def Laws.line_on_raft_does_not_set():
  {==}

def Laws.hook_is_set_from_raft():
  {==}

def Laws.hook_in_water_does_not_set():
  {==}

def Laws.both_tools_open_pry_and_keep_fallbacks(since):
  {==}

def Laws.legacy_crew_cannot_pry():
  {==}

def Laws.prying_only_costs_normal_exposure(version, brace, incoming, extra):
  {==}

def Laws.a_cut_timber_costs_two_hull_despite_brace(since, brace, incoming, extra):
  {==}

def Laws.archived_cut_costs_one_hull_despite_brace(brace, incoming, extra):
  {==}

def Laws.cutting_a_timber_sinks_a_two_hull_raft(since, brace):
  {==}

def Laws.bracing_shelters_the_haul(since, brace, timber):
  {==}

def Laws.bare_raft_cannot_shelter_the_haul(version, timber):
  {==}

def Laws.one_brace_shelters_the_haul(since, timber):
  {==}

def Laws.archived_one_brace_does_not_shelter_the_haul(timber):
  {==}

def Laws.archived_grip_haul_costs_two_extra_cold(brace, timber):
  match brace:
    case 0n:
      {==}
    case 1n:
      {==}
    case 2n+_:
      {==}

def Laws.missing_line_closes_pry(version, hook):
  {==}

def Laws.missing_hook_closes_pry(version, line):
  match line:
    case True{}:
      {==}
    case False{}:
      {==}

def Laws.locker_has_two_routes(since, ring, marked, line, hook):
  {==}

def Laws.old_voyage_cannot_haul():
  {==}

def Laws.hauling_costs_one_extra_cold(version, brace, incoming, extra):
  {==}

def Laws.leaving_costs_normal_exposure(version, brace, incoming, extra):
  {==}

def Laws.surviving_haul_opens_recovery(later):
  {==}

def Laws.fatal_haul_cannot_open_recovery(later):
  {==}

def Laws.leaving_skips_recovery(later):
  {==}

def Laws.reserve_covers_haul(later):
  {==}

def Laws.recovery_voyage_budget():
  {==}

def Laws.cutting_the_timber_leaves_the_creature_following(since):
  {==}

def Laws.hauling_the_swimmer_leaves_the_creature_following(since):
  {==}

def Laws.prying_breaks_pursuit(since):
  {==}

def Laws.archived_grip_never_starts_pursuit(route):
  {==}

def Laws.reef_bell_opens_crossing_alongside_other_routes(since, marked):
  {==}

def Laws.reef_bell_in_water_does_not_open_crossing(version, marked):
  {==}

def Laws.quiet_reef_keeps_the_original_routes(version, ring, marked):
  {==}

def Laws.archived_reef_never_opens_echo_crossing():
  {==}

def Laws.echo_crossing_costs_one_hull_and_normal_exposure(version, brace, incoming, extra):
  {==}

def Laws.reef_lure_uses_the_bells_action():
  {==}

def Laws.ordinary_raft_bell_adds_brace():
  {==}

def Laws.five_cold_on_raft_can_recover():
  {==}

def Laws.safe_swimmer_cannot_save_a_raft_sailor_at_six_cold():
  {==}

def Laws.securing_timber_starts_with_four_hull(since):
  {==}

def Laws.archived_timber_launch_chills_the_crew():
  {==}

def Laws.canvas_trades_hull_for_warmth(since):
  {==}

def Laws.rations_trade_hull_for_food(since):
  {==}

def Laws.undertow_always_allows_keeping_gear(held):
  {==}

def Laws.undertow_requires_spare_gear_to_cut(other):
  {==}

def Laws.undertow_cannot_take_the_last_card():
  {==}

def Laws.undertow_cannot_take_from_an_empty_hand():
  {==}

def Laws.cutting_gear_spends_one_slot(other):
  {==}

def Laws.undertow_costs_cold_only_when_keeping_gear(version, brace):
  {==}

def Laws.cutting_gear_causes_normal_exposure(version, brace):
  {==}

def Laws.surviving_the_cut_requires_a_sacrifice(later):
  {==}

def Laws.last_play_opens_undertow_routes(later):
  {==}

def Laws.fatal_exposure_skips_the_sacrifice(later):
  {==}

def Laws.keeping_gear_skips_the_sacrifice(later):
  {==}

def Laws.reserve_covers_sacrifice(later):
  {==}

def Laws.voyage_budget_with_both_equipment_decisions():
  {==}

def Laws.archived_crew_has_no_signature(action, water, damaged):
  {==}

def Laws.spent_signature_is_unavailable(action, water, damaged):
  {==}

def Laws.sailor_who_played_cannot_use_signature(action, water, damaged):
  {==}

def Laws.boatswain_tensions_from_water(damaged):
  {==}

def Laws.shipwright_needs_damaged_hull():
  {==}

def Laws.lookout_calls_from_raft(damaged):
  {==}

def Laws.tension_line_costs_one_cold_for_two_brace():
  {==}

def Laws.caulk_seam_repairs_one_hull_without_cold():
  {==}

def Laws.call_lull_shelters_the_swimmer():
  {==}

def Laws.shelter_reduces_exposure_only(damage, extra, ration):
  {==}

def Laws.lull_combines_with_echo_shelter():
  {==}

def Laws.rigger_braces_from_raft():
  {==}

def Laws.diver_needs_water_and_damage():
  {==}

def Laws.double_lash_costs_one_cold_for_three_brace():
  {==}

def Laws.plank_repairs_two_hull_for_one_cold():
  {==}

def Laws.plank_repair_stops_at_full_hull():
  {==}

def Laws.last_cup_sheds_one_raft_cold():
  {==}

def Laws.raft_warmth_leaves_the_swimmer_unchanged():
  {==}

def Laws.raft_warmth_stops_at_zero_cold():
  {==}

def Laws.galley_cook_warms_self_and_gives_the_swimmer_one_ration():
  {==}

def Laws.oilskin_takes_one_cold():
  {==}

def Laws.oilskin_sheds_two_swimmer_cold():
  {==}

def Laws.linesman_needs_one_ration():
  {==}

def Laws.linesman_gains_three_brace():
  {==}

def Laws.stave_without_rations_is_unavailable():
  {==}

def Laws.stave_repairs_and_braces():
  {==}

def Laws.reset_lashings_needs_two_brace():
  {==}

def Laws.reset_lashings_repairs_two_hull():
  {==}

def Laws.cut_drag_preserves_the_last_hull():
  {==}

def Laws.cut_drag_at_two_hull_is_available():
  {==}

def Laws.pursuing_creature_closes_without_brace():
  {==}

def Laws.close_creature_costs_exposure():
  {==}

def Laws.bracing_keeps_the_creature_back(brace):
  {==}

def Laws.bracing_prevents_extra_exposure(brace, route):
  {==}

def Laws.raft_bell_draws_the_creature_away(version, closing):
  match version closing:
    case 0n True{}:
      {==}
    case 0n False{}:
      {==}
    case 1n+_ True{}:
      {==}
    case 1n+_ False{}:
      {==}

def Laws.drawn_off_cannot_follow_next_tide(brace, route):
  {==}

def Laws.sacrifice_diverts_the_close_creature(brace):
  match brace:
    case 0n:
      {==}
    case 1n+rest:
      {==}

def Laws.sacrifice_prevents_pursuit_exposure():
  {==}

def Laws.landfall_uses_the_reef_rules(ring):
  {==}

def Laws.survival_crossing_uses_reef_rules(since, ring):
  {==}

def Laws.survival_breakers_keep_pursuit(since):
  {==}

def Laws.survival_safe_routes_no_rations(tide, brace):
  {==}

def Laws.survival_risky_dive_earns_ration(since, legacy):
  {==}

def Laws.survival_crossing_has_no_ration(since, legacy):
  {==}

def Laws.survival_spare_brace_shelters(since, tide, brace):
  match since:
    case 0n:
      {==}
    case 1n:
      {==}
    case 2n:
      {==}
    case 3n:
      {==}
    case 4n:
      {==}
    case 5n:
      {==}
    case 6n:
      {==}
    case 7n:
      {==}
    case 8n+_:
      {==}

def Laws.survival_late_unbraced_cold(since, tide):
  match since:
    case 0n:
      {==}
    case 1n:
      {==}
    case 2n:
      {==}
    case 3n:
      {==}
    case 4n:
      {==}
    case 5n:
      {==}
    case 6n:
      {==}
    case 7n:
      {==}
    case 8n+_:
      {==}

def Laws.survival_raft_exposure_increases(cold):
  {==}

def Laws.survival_approach_not_final(since):
  {==}

def Laws.chart_choice_advances_once(later):
  {==}

def Laws.charted_voyage_start_budget():
  {==}

def Laws.hulk_dive_recovers_two_rations(damage, extra, exposure, supplies):
  {==}

def Laws.lee_shelters_without_spare_brace(weather):
  {==}

def Laws.glass_sea_can_mark_early(tide):
  {==}

def Laws.glass_sea_requires_swimmer(tide):
  {==}

def Laws.a_refit_pays_both_costs(stock):
  match stock:
    case 0n:
      {==}
    case 1n+rest:
      {==}

def Laws.a_refit_pays_one_extra_ration(stock):
  match stock:
    case 0n:
      {==}
    case 1n+rest:
      {==}

def Laws.no_refit_without_extra_ration():
  {==}

def Laws.archived_tools_cannot_refit(stock, cost):
  {==}

def Laws.a_pair_requires_opposite_positions(pair):
  {==}

def Laws.a_pair_cannot_repeat(pair):
  {==}

def Laws.guided_line_adds_one_brace(brace):
  {==}

def Laws.salvage_rig_respects_full_hull():
  {==}

def Laws.a_bot_swimmer_does_not_own_a_course(encounter):
  match encounter:
    case True{}:
      {==}
    case False{}:
      {==}

def Laws.a_delegated_human_swimmer_can_commit_or_be_covered():
  {==}

def Laws.the_helm_cannot_commit_a_delegated_course_directly():
  {==}

def Laws.other_crewmates_cannot_commit_a_delegated_course():
  {==}

def Laws.the_helm_can_commit_a_normal_course(swimmer):
  match swimmer:
    case True{}:
      {==}
    case False{}:
      {==}

def Laws.a_profession_has_at_most_two_uses(action, used, water, hull, brace, ration):
  {==}

def Laws.a_completed_sailor_cannot_use_a_profession(action, used, water, hull, brace, ration):
  {==}

def Laws.a_shipwright_cannot_spend_missing_brace(ration):
  {==}

def Laws.a_cargo_master_cannot_discard_the_last_hull(brace, ration):
  {==}

def Laws.a_linesman_cannot_spend_a_missing_ration(brace):
  {==}

def Laws.distant_creatures_inflict_no_pressure(creature, brace, stock):
  match creature:
    case Encounter.IronMaw{}:
      {==}
    case Encounter.LanternMimic{}:
      {==}
    case Encounter.DrownedChoir{}:
      {==}

def Laws.two_brace_deflects_the_iron_maw(extra, stock):
  {==}

def Laws.one_brace_does_not_deflect_the_iron_maw(stock):
  {==}

def Laws.mimic_takes_cold_when_no_stock_is_held():
  {==}

def Laws.mimic_takes_only_one_held_ration(stock):
  {==}

def Laws.each_counter_works_only_from_the_raft(creature, card):
  {==}

def Laws.no_rig_without_held_ration(version, rig):
  {==}

def Laws.a_fitted_rig_cannot_be_replaced(version, stock):
  match stock:
    case 0n:
      {==}
    case 1n+_:
      {==}

def Laws.ribs_only_absorb_ordinary_damage(exposed, ration):
  {==}

def Laws.a_cradle_cannot_create_rations_without_recovery(exposed, damage):
  {==}

def Laws.a_lee_screen_does_not_create_warmth(damage, ration):
  {==}

def Laws.a_crossing_requires_the_approach(course, brace, ration):
  {==}

def Laws.a_tow_cable_requires_two_brace():
  {==}

def Laws.a_true_signal_requires_held_ration(brace):
  {==}

def Laws.a_current_requires_two_brace(ration):
  {==}

def Laws.an_open_swell_can_be_timed_from_the_water(brace):
  {==}

def Laws.storm_fourth_watch_exposes_raft():
  {==}

def Laws.old_fourth_watch_holds():
  {==}

def Laws.storm_fourth_watch_increases_swimmer_exposure(damage, extra, exposure):
  {==}

def Laws.storm_third_watch_unaltered(damage, extra, exposure):
  {==}

def Laws.storm_crossing_exposure(damage, extra, exposure):
  {==}

def Laws.storm_impact_at_four():
  {==}

def Laws.storm_impact_excludes_shoal(tide):
  {==}

def Laws.storm_impact_excludes_special(tide):
  {==}

def Laws.reef_scout_spends_all_brace(since, brace):
  {==}

def Laws.reef_scout_has_no_extra_cold(since, extra):
  {==}

def Laws.reef_scout_exposes_the_raft(since, brace):
  {==}

def Laws.reef_scout_screen_prevents_cold_but_cannot_warm(since, brace):
  {==}

def Laws.reef_scout_preserves_archived_extra(extra):
  {==}

def Laws.reef_scout_preserves_archived_brace(brace):
  {==}

def Laws.reef_scout_does_not_change_breaker_dive(since, extra):
  {==}

def Laws.final_force_holds_cold_without_brace(since, incoming):
  {==}

def Laws.final_force_spare_brace_still_warms(since, brace):
  {==}

def Laws.anchor_sets_water_line(since):
  {==}
def Laws.block_sets_raft_tackle(since):
  {==}
def Laws.iron_opens_raft_echo(since):
  {==}
def Laws.anchor_does_not_set_raft_tackle(since):
  {==}
def Laws.block_does_not_set_water_line(since):
  {==}
def Laws.iron_cannot_call_echo_underwater(since):
  {==}
def Laws.archived_anchor_does_not_set_line():
  {==}
def Laws.archived_block_does_not_set_tackle():
  {==}
def Laws.archived_iron_does_not_open_echo():
  {==}

def Laws.rig_by_hand_sets_line(since):
  {==}
def Laws.lash_and_knock_opens_echo(since):
  {==}
def Laws.archived_lash_cannot_open_echo():
  {==}
def Laws.archived_manual_rig_cannot_set_line():
  {==}
def Laws.wrong_position_rig_cannot_set_line(since):
  {==}
def Laws.wrong_position_lash_cannot_open_echo(since):
  {==}

def Laws.wade_spends_all_brace(since,brace):
  {==}
def Laws.wade_no_supply_and_less_water_cold(since,damage,extra,exposure,ration):
  {==}
def Laws.wade_archived_brace_unchanged(brace):
  {==}
def Laws.wreck_no_spare_no_ration():
  {==}
def Laws.wreck_spare_catches_ration(since,extra):
  {==}
def Laws.wreck_archive_no_ration(brace,incoming):
  {==}
def Laws.station_surviving_signal_marks_channel(since):
  {==}
def Laws.station_diving_does_not_mark(since):
  {==}
def Laws.station_fatal_signal_does_not_mark(since):
  {==}
def Laws.station_without_lantern_does_not_mark(since):
  {==}
def Laws.station_archived_signal_does_not_mark():
  {==}

def Laws.station_manual_raft_signal_available(since):
  {==}
def Laws.station_manual_signal_wrong_role(since):
  {==}
def Laws.station_manual_signal_cannot_repeat(since):
  {==}
def Laws.station_manual_signal_archived():
  {==}

def Laws.settled_swimmer_fatal_even_with_intact_hull(timber, excess, last):
  {==}

def Laws.settled_first_raft_sailor_fatal_even_with_intact_hull(timber, excess, last):
  {==}

def Laws.settled_second_raft_sailor_fatal_even_with_intact_hull(timber, excess, last):
  {==}

def Laws.settled_safe_crew_at_cold_boundary_continues(timber):
  {==}

def Laws.settled_safe_crew_at_cold_boundary_lands(timber):
  {==}

def Laws.full_watch_deals_four_actions(later):
  {==}

def Laws.fourth_sailor_is_required(hull, a, b, c, excess, last):
  {==}

def Laws.four_safe_sailors_land(wood):
  {==}

def Laws.one_spare_does_not_shelter_four():
  {==}

def Laws.two_spares_shelter_four(tide, extra):
  {==}

def Laws.full_crew_storm_peak(later):
  {==}
