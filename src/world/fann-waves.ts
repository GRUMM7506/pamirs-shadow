import type {RoomDef} from './room';

export const FANN_WAVES_ROOM='k_waves';
export const FANN_WAVES_MASK=['111','100'] as const;
export const FANN_WAVES_LAYOUT={
  chain:[59,57,61],west:[0,6,10],sump:[0,6,10],east:[89,6,10],start:[44,10],
  sumpShoulder:[1,5,11],sumpLip:[6,7,8],
  shaft:{span:[3,6],treads:[11,14,17,20,23,26,29]},
  control:[6,28],arena:[3,28,29],combat:[10,27],platform:[13,17,29],catch:[13,17,32],
  lamp:[8,25,22],spawns:[11,22,10,21,26],read:[8,28],
} as const;

export function isAuthoredFannWaves(def:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return def.id===FANN_WAVES_ROOM&&def.x===-32&&def.y===27&&def.w===3&&def.h===2&&
    def.footprint?.join('/')===FANN_WAVES_MASK.join('/');
}
