import type {RoomDef} from './room';

export const FANN_CHAIN_ROOM='k_chain';
export const FANN_CHAIN_MASK=['11','10','10','11'] as const;
export const FANN_CHAIN_LAYOUT={
  bucket:[60,108,112],east:[59,6,10],start:[50,10],
  shaft:{span:[8,24],treads:[
    [8,24,11],[8,14,14],[16,24,17],[8,14,20],[16,24,23],
    [8,11,26],[8,14,29],[16,24,32],[8,14,35],[16,24,38],[8,14,41],
    [20,24,44],[18,24,47],[8,16,50],[18,24,53],[8,16,56],[18,24,59],
  ]},
  landings:[[12,24,26],[8,19,44]],lowerFloor:62,
  damp:[20,61,33,61],control:[12,61],wet:[27,61],dry:[39,61],read:[41,61],
  futureWaves:[59,57,61],
} as const;

export function isAuthoredFannChain(def:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return def.id===FANN_CHAIN_ROOM&&def.x===-34&&def.y===24&&def.w===2&&def.h===4&&
    def.footprint?.join('/')===FANN_CHAIN_MASK.join('/');
}
