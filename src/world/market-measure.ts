/** Состояния рыночного поручения в обычных флагах слота. */
export const MEASURE = {
  quest: 'q:market_measure',
  left: 'r_measure_left',
  right: 'r_measure_right',
  sample: 'r_measure_sample',
  pin: 'r_measure_pin',
  verified: 'r_measure_verified',
} as const;

export const MEASURE_REWARD = 48;
