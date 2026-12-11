/** Устои над водой: временное натяжение живёт только в комнате; в слот идёт готовый результат. */
export const CLIFF = {
  sluice: 'v_river_sluice',
  braced: 'v_cliff_braced',
  crossing: 'v_river_crossing',
} as const;

export const CLIFF_BRACE_FRAMES = 162;
export const CLIFF_RING_TRAVEL = 3;
export const CLIFF_STEP_WIDTH = 5;

/** Состояние верхнего фонаря и прохода с Перевала к озеру. */
export const UPPER_BEACON = 'v_upper_lantern';
