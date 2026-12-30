/** Local timed vents reverse every half-cycle. Non-periodic currents keep their existing logic. */
export const phasedCurrent = (base: number, halfCycle: number, tick: number): number =>
  (halfCycle > 0 && Math.floor(tick / halfCycle) % 2 ? -1 : 1) * base;
