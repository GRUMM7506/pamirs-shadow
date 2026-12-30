import { previewPassages } from './preview-passages';
import type { RoomDef } from './room';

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
export const MARKET_MASK = ['00000','11111','10011'] as const;

export const MEASURE_WORKSHOP = 'r_measure_workshop';
export const MEASURE_PIVOT = 'r_measure_pivot';
export const MEASURE_PIVOT_PIN = [13, 43] as const;
type Site = Pick<RoomDef, 'id' | 'x' | 'y' | 'w' | 'h' | 'footprint'>;
export function isAuthoredMeasureWorkshop(r: Site | undefined): boolean {
  return !!r && r.id === MEASURE_WORKSHOP && r.x === -30 && r.y === 1 && r.w === 2 && r.h === 2 &&
    r.footprint?.join('/') === '11/10';
}
export function isAuthoredMeasureMarket(r: Site | undefined): boolean {
  return !!r && r.id === 'r_market' && r.x === -26 && r.y === 2 && r.w === 5 && r.h === 3 &&
    r.footprint?.join('/') === MARKET_MASK.join('/');
}
export function measureWorkshopLinked(workshop?: RoomDef, daylight?: RoomDef): boolean {
  return !!workshop && !!daylight && isAuthoredMeasureWorkshop(workshop) &&
    daylight.id === 'r_sogd_daylight' && daylight.x === -28 && daylight.y === 1 &&
    daylight.footprint?.join('/') === '11/01/01/11' &&
    previewPassages(workshop, daylight, 2, 0).length > 0 && previewPassages(daylight, workshop, -1, 0).length > 0;
}
export function isAuthoredMeasurePivot(r: Site | undefined): boolean {
  return !!r && r.id === MEASURE_PIVOT && r.x === -32 && r.y === 0 && r.w === 2 && r.h === 3 &&
    r.footprint?.join('/') === '10/11/10';
}
export function measurePivotLinked(workshop?: RoomDef, pivot?: RoomDef): boolean {
  return !!workshop && !!pivot && isAuthoredMeasureWorkshop(workshop) &&
    isAuthoredMeasurePivot(pivot) &&
    previewPassages(workshop, pivot, -1, 0).length > 0 && previewPassages(pivot, workshop, 2, 1).length > 0;
}
