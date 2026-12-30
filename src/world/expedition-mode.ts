import { worldProfile } from './world-selection';

export { selectExpedition, selectWorld, afterTransferAddress, worldProfile } from './world-selection';
export type { WorldProfile } from './world-selection';

export const expedition = worldProfile === 'expedition' || worldProfile === 'atlas';
export const atlas = worldProfile === 'atlas';
