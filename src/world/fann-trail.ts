/** Полевые метки и запасной лаз спелеолога. Только законченные действия пишутся в слот. */
export const FANN_TRAIL = {
  quest: 'q:fann_trail',
  chalk: 'k_trail_chalk',
  rim: 'k_trail_rim',
  aligned: 'k_trail_aligned',
  rope: 'k_trail_rope',
} as const;
export const FANN_TRAIL_REWARD = 65;
/** Сухое ребро рядом с люком: общий ориентир механизма и валидатора, не ключ сохранения. */
export const FANN_RIM_DRY_DX = 5;
/** Два камня дают достаточно места для шага с инерцией и экранным стиком. */
export const FANN_RIM_DRY_W = 2;
