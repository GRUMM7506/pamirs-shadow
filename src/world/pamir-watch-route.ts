export const WATCH_ROUTE = {
  clear: 'p_watch_route_clear',
  call: 'p_watch_route_call',
  ready: 'p_watch_route_ready',
} as const;

/** Старые слоты, уже миновавшие подъём, не заставляем возвращаться ради новой главы. */
export const WATCH_ROUTE_LEGACY = [
  'p_shrine',
  'p_relief_ledge',
  'p_relief_winch',
  'p_relief_shelter',
  'p_peak',
  'p_star',
];
