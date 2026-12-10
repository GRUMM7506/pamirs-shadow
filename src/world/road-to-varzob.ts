export const ROAD = {
  brief: 'v_road_brief',
  crossed: 'v_road_crossed',
  signal: 'v_road_signal',
  done: 'v_road_done',
} as const;
export const ROAD_CARRIAGE_FIRST = 20;
export const ROAD_CARRIAGE_LAST = 6;
export const ROAD_CARRIAGE_W = 4;

/** До 4.0 речная тропа была открыта раньше; не запираем уже освоенный берег. */
export const ROAD_LEGACY = ['v_river', 'v_gorge', 'v_camp'] as const;
