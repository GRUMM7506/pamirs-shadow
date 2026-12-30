import type { SaveData } from './save';
import { parseRoom, type RoomDef } from '../world/room';

/**
 * The 70 checksummed addresses from the 165-room main (eed6996), plus the four
 * later Sharif pilot rooms in interim Classic169. Never a migration between worlds.
 * The first field is an existing roof/samovar, the other two are the archived
 * dimensions in screen cells (for validating an exported dropped-coin location).
 * The rooms themselves stay in Git and in the v4 work, never in Classic's registry.
 */
const RETIRED: Readonly<Record<string, readonly [fallback: string, width: number, height: number]>> = {
  c_lantern_stair: ['c_teahouse', 1, 1],
  c_laundry_walkways: ['c_teahouse', 1, 1],
  c_lamplighters_yard: ['c_roof', 1, 1],
  c_address_storehouse: ['c_roof', 1, 1],
  c_night_yard: ['c_teahouse', 1, 1],
  c_service_bridge: ['c_teahouse', 1, 1],
  c_rating_scan: ['c_teahouse', 1, 1],
  c_rating_ramp: ['c_teahouse', 1, 1],
  c_dispatch_room: ['c_teahouse', 1, 1],
  c_dispatch_practice: ['c_teahouse', 1, 1],
  c_dispatch_yard: ['c_teahouse', 1, 1],
  c_dispatch_shaft: ['c_teahouse', 1, 1],
  c_dispatch_switch: ['c_teahouse', 1, 1],
  c_dispatch_window: ['c_teahouse', 1, 1],
  c_last_call: ['c_teahouse', 1, 1],
  v_road_canopies: ['v_camp', 1, 1],
  v_road_transfer: ['v_camp', 1, 1],
  v_mill_store: ['v_camp', 1, 1],
  v_mill_sluice: ['v_camp', 1, 1],
  v_mill_counterweight: ['v_camp', 1, 1],
  v_mill_drive: ['v_camp', 1, 1],
  v_mill_drying: ['v_camp', 1, 1],
  v_mill_bag_chute: ['v_camp', 1, 1],
  v_upper_channel: ['v_camp', 1, 1],
  v_upper_beacon: ['v_camp', 1, 1],
  l_pier_caissons: ['l_shore', 2, 1],
  l_pier_spillway: ['l_shore', 1, 1],
  l_pier_settling_basin: ['l_shore', 1, 1],
  l_guide_inlet: ['l_shore', 1, 1],
  l_guide_current: ['l_shore', 1, 1],
  l_guide_bell: ['l_shore', 1, 1],
  l_home_kitchen: ['l_shore', 1, 1],
  l_home_stairs: ['l_shore', 1, 1],
  r_sogd_rail: ['k_entry', 1, 1],
  r_sogd_daylight: ['k_entry', 1, 1],
  r_measure_workshop: ['k_entry', 1, 1],
  r_measure_pivot: ['k_entry', 1, 1],
  r_sogd_edict: ['k_entry', 1, 1],
  r_sogd_cloth: ['k_entry', 1, 1],
  r_sogd_gate_top: ['k_entry', 1, 1],
  r_sogd_gate_inside: ['k_entry', 1, 1],
  r_sogd_cistern: ['k_entry', 1, 1],
  r_sogd_names: ['k_entry', 1, 1],
  r_threshold_yard: ['k_entry', 1, 1],
  k_trail_marks: ['k_entry', 1, 1],
  k_trail_fault: ['k_entry', 1, 1],
  k_trail_mirror: ['k_entry', 1, 1],
  k_trail_rope: ['k_entry', 1, 1],
  k_fann_ascent: ['k_entry', 1, 1],
  k_fann_gallery: ['k_entry', 1, 1],
  k_fann_echo: ['k_entry', 1, 1],
  k_fann_return: ['k_entry', 1, 1],
  k_fann_drain: ['k_entry', 1, 1],
  k_fann_air: ['k_entry', 1, 1],
  k_fann_bolt: ['k_entry', 1, 1],
  p_watch_gully: ['p_kishlak', 1, 1],
  p_watch_board: ['p_kishlak', 1, 1],
  p_star_eaves: ['p_camp', 1, 1],
  p_star_shutter: ['p_camp', 1, 1],
  p_star_beacon: ['p_camp', 1, 1],
  p_relief_ledge: ['p_kishlak', 1, 1],
  p_relief_winch: ['p_camp', 1, 1],
  p_relief_shelter: ['p_camp', 1, 1],
  p_return_vane: ['p_camp', 1, 1],
  p_watch_saddle: ['p_camp', 1, 1],
  h_seal_test: ['h_gate', 1, 1],
  h_watch_change: ['h_gate', 1, 1],
  h_open_ledger: ['h_gate', 1, 1],
  t_survey_lookout: ['t_camp', 1, 1],
  t_survey_fork: ['t_camp', 1, 1],
  k_resonance_01: ['k_entry', 2, 3],
  k_sharif_arch: ['k_entry', 3, 2],
  k_sharif_shop: ['k_entry', 1, 1],
  k_sill_01: ['k_entry', 1, 1],
};

/** Restoring a Classic95 save never changes the active game mode or its storage namespace. */
export interface CheckpointWorld {
  readonly classic95: boolean;
  readonly lookup: (id: string) => RoomDef | undefined;
}

export function retiredRoom(id: string, world: CheckpointWorld): (typeof RETIRED)[string] | undefined {
  return world.classic95 && Object.hasOwn(RETIRED, id) ? RETIRED[id] : undefined;
}

/** Imported dropped coins may legally remain in a retired room (but are not spawned in Classic95). */
export function saveRoomBounds(id: string, world: CheckpointWorld): { w: number; h: number } | undefined {
  const live = world.lookup(id);
  if (live) return live;
  const archive = retiredRoom(id, world);
  return archive && { w: archive[1], h: archive[2] };
}

/** In-memory only. Old slot bytes must remain untouched until the next ordinary save. */
export function restoreClassicCheckpoint(s: SaveData, world: CheckpointWorld): boolean {
  if (!world.classic95 || world.lookup(s.room)) return false;
  const retired = retiredRoom(s.room, world);
  const def = retired && world.lookup(retired[0]);
  const checkpoint = def && parseRoom(def).ents.find((e) => e.type === 'save');
  if (!def || !checkpoint) return false;
  s.archivedCheckpoint ??= { room: s.room, saveId: s.saveId };
  s.room = def.id;
  s.saveId = typeof checkpoint.id === 'string' ? checkpoint.id : def.id;
  return true;
}
