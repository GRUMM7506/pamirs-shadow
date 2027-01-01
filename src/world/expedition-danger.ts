import type { RoomDef } from './room';

/**
 * Опасность пустых проходов и награды в глубоких тупиках — одной таблицей.
 *
 * До неё 189 из 292 комнат не имели ни врага, ни шипа. Враги стоят на длинных ровных участках:
 * не ближе девяти тайлов к краю комнаты (вход всегда честный) и в стороне от испытаний,
 * лагерей, святилищ и тихих залов памяти — там лишнее касание сбивает урок или рассказ.
 * y — тайл, на котором враг стоит; пол на строку ниже.
 */
type Foe = readonly [kind: string, x: number, y: number];
type Purse = readonly [x: number, y: number, amount: number];

export const DANGER: Readonly<Record<string, readonly Foe[]>> = {
  // Душанбе: город спокоен, кроме старого метро
  c_metro: [['sweeper', 36, 10]],
  // Варзоб
  v_mill_counterweight: [['crab', 28, 43]],
  v_mill_drive: [['crawler', 49, 9], ['hopper', 106, 10]],
  v_upper_channel: [['crawler', 24, 10], ['crab', 54, 11]],
  v_flume: [['crab', 35, 58], ['rockmaw', 108, 112]],
  v_roof: [['hopper', 30, 10], ['hopper', 95, 9]],
  v_ribs: [['wolf', 34, 26], ['wolf', 120, 10]],
  v_vane: [['wolf', 31, 78]],
  v_low: [['wolf', 34, 113]],
  // Ашт
  a_trail: [['wolf', 62, 25], ['wolf', 26, 30]],
  a_wool: [['wolf', 56, 10], ['hopper', 17, 22]],
  a_step: [['hopper', 24, 46], ['wolf', 68, 44]],
  a_satchel: [['wolf', 68, 10], ['wolf', 120, 13], ['scorpion', 92, 81], ['hopper', 48, 81]],
  a_shears: [['wolf', 92, 43]],
  a_cloud: [['wolf', 125, 10], ['hopper', 64, 25], ['wolf', 88, 27]],
  a_horn: [['wolf', 36, 10], ['wolf', 66, 44]],
  // Руины
  r_threshold_yard: [['shield', 37, 13], ['crawler', 59, 44]],
  r_temple: [['guardian', 16, 27]],
  r_line: [['shield', 60, 25], ['crawler', 41, 27], ['shield', 140, 27]],
  r_vault: [['elephant', 42, 30], ['crawler', 101, 25]],
  r_measure_workshop: [['crawler', 44, 10]],
  r_measure_pivot: [['crawler', 10, 10]],
  r_clay: [['guardian', 61, 46]],
  r_ash: [['crawler', 40, 10]],
  r_dye: [['hopper', 30, 10]],
  r_hall1: [['guardian', 162, 10]],
  // Пещеры
  k_trail_marks: [['cbug', 40, 10]],
  k_trail_mirror: [['cbug', 33, 10], ['lurker', 70, 26]],
  k_resonance_01: [['cbug', 70, 61]],
  k_sharif_shop: [['crawler', 77, 10]],
  k_trail_rope: [['lurker', 16, 34]],
  k_exit: [['cbug', 22, 78]],
  k_fann_gallery: [['cbug', 46, 12], ['lurker', 87, 27], ['cbug', 52, 60]],
  k_fann_echo: [['lurker', 43, 27]],
  k_fann_return: [['cbug', 69, 38]],
  k_fann_drain: [['cbug', 27, 8], ['lurker', 37, 49]],
  k_fann_air: [['cbug', 42, 10], ['cbug', 104, 10]],
  k_fann_bolt: [['lurker', 26, 27], ['cbug', 71, 13]],
  k_siphon: [['cbug', 56, 9], ['cbug', 95, 9]],
  k_bellows: [['cbug', 42, 11], ['lurker', 73, 9], ['digger', 150, 25]],
  k_sump: [['cbug', 67, 10]],
  k_tools: [['lurker', 30, 10], ['cbug', 75, 28]],
  k_bucket: [['lurker', 56, 83]],
  k_lift: [['lurker', 148, 14], ['cbug', 108, 161]],
  k_scale: [['cbug', 59, 42], ['lurker', 33, 74], ['cbug', 53, 229]],
  // Изнанка
  x_frame: [['static', 70, 46]],
  x_chalk: [['echo', 35, 12]],
  x_retake: [['static', 80, 10]],
  x_cut: [['static', 44, 10], ['pixel', 123, 10], ['frame', 38, 46]],
  // Озеро
  l_rock: [['crab', 83, 26]],
  l_spur: [['crab', 69, 49], ['crab', 20, 61]],
  l_crown: [['crab', 103, 20], ['crab', 26, 27]],
  l_bird: [['crab', 26, 10], ['crab', 55, 37]],
  l_horn: [['crab', 93, 10], ['crab', 46, 27]],
  l_beach: [['heron', 46, 10], ['crab', 49, 46], ['crab', 88, 46]],
  l_wheel: [['crawler', 68, 10], ['crab', 123, 10]],
  // Памир
  p_sail: [['wolf', 49, 9], ['wolf', 110, 62], ['wolf', 162, 64]],
  p_whistle: [['wolf', 100, 9], ['wolf', 132, 44]],
  p_bowl: [['wildman', 164, 112]],
  p_back: [['wolf', 53, 12], ['wolf', 72, 15], ['golem', 53, 129]],
  p_rope: [['wolf', 34, 10]],
  p_turn: [['wolf', 130, 10], ['wolf', 97, 12], ['wolf', 55, 61]],
  p_watch_board: [['wolf', 26, 27]],
  p_watch_gully: [['wolf', 70, 10]],
  p_relief_ledge: [['wolf', 24, 27], ['wolf', 68, 26]],
  p_return_vane: [['wolf', 81, 10]],
  p_relief_shelter: [['wolf', 20, 10]],
  p_bridge: [['wolf', 26, 27], ['wolf', 71, 30]],
  p_star_eaves: [['wolf', 19, 15]],
  p_star_shutter: [['wolf', 77, 10]],
  p_scree: [['wolf', 33, 12], ['wolf', 31, 59]],
  // Тугаи
  t_basket: [['hopper', 23, 10]],
  t_reed: [['hopper', 42, 13], ['spitter', 57, 58]],
  t_split: [['hopper', 50, 9], ['spitter', 33, 11]],
  t_willow: [['spitter', 53, 12], ['varan', 78, 10]],
  t_survey_lookout: [['hopper', 59, 32], ['crawler', 14, 44]],
  t_survey_fork: [['hopper', 29, 10], ['spitter', 34, 43]],
  // Хисор
  h_watch_change: [['knight', 87, 10], ['shield', 32, 12]],
  h_open_ledger: [['hollow', 80, 14], ['shield', 46, 25]],
};

/** Кошель в конце глубокого тупика: спуск, за которым ничего нет, обманывает не хуже ложной ниши. */
export const DEAD_END_PURSES: Readonly<Record<string, Purse>> = {
  a_satchel: [32, 81, 30],
  a_wool: [26, 22, 18],
  a_closet: [14, 29, 18],
  k_fann_bolt: [117, 23, 20],
  k_fann_echo: [2, 15, 20],
  k_shrine: [87, 28, 20],
  k_tools: [86, 28, 18],
  l_reflect: [87, 21, 15],
  p_ice: [134, 18, 18],
  p_watch_gully: [54, 40, 24],
  r_hall1: [176, 10, 26],
  rim_neon_end: [56, 61, 18],
  t_cotton: [51, 43, 24],
  t_moor: [2, 44, 20],
  t_swamp: [116, 46, 18],
  v_ribs: [85, 23, 16],
  x_cut: [56, 46, 35],
  x_lamp: [47, 46, 20],
};

/**
 * Сценарии, которые доказывают проходимость без единого удара, выключают таблицу: PAMIR_DANGER=off в тестах,
 * ?danger=off или __pamirQuiet в браузере. В браузере — только на своей машине: в опубликованной игре опасность не отключить.
 */
export function dangerOn(browser: Pick<Location, 'hostname' | 'search'> | undefined, node?: string, quiet = false): boolean {
  if (!browser) return node !== 'off';
  const local = browser.hostname === 'localhost' || browser.hostname === '127.0.0.1';
  return !(local && (quiet || new URLSearchParams(browser.search).get('danger') === 'off'));
}
/** false — спокойный мир сценария: нет ни врагов таблицы, ни ускорения прежних. */
export const danger = dangerOn(typeof location !== 'undefined' ? location : undefined,
  typeof process !== 'undefined' ? process.env.PAMIR_DANGER : undefined, (globalThis as { __pamirQuiet?: boolean }).__pamirQuiet === true);

/** Дописать врагов и кошели к готовым комнатам. Объекты комнат остаются теми же: на них ссылаются модули. */
export function addDanger(rooms: readonly RoomDef[]): void {
  if (!danger) return;
  for (const room of rooms) {
    const foes = DANGER[room.id] ?? [], purse = DEAD_END_PURSES[room.id];
    if (!foes.length && !purse) continue;
    (room.ents ??= []).push(...foes.map(([kind, x, y]) => ({ type: 'enemy', kind, x, y })));
    if (purse) room.ents.push({ type: 'coins', purse: true, key: `coins:${room.id}:dead-end`, x: purse[0], y: purse[1], amount: purse[2] });
  }
}
