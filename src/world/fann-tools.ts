import type {RoomDef} from './room';

export const FANN_TOOLS_ROOM='k_tools';
export const FANN_TOOLS_MASK=['111','001'] as const;
export const FANN_TOOLS_GATE='ab:swim';
export const FANN_TOOLS_LAYOUT={
  sump:[119,40,44],west:[0,6,10],
  sumpApproach:[[114,115,43],[116,118,45]],
  start:[8,10],tools:[[18,10],[53,10]],shelves:[[36,10],[80,28]],note:[84,28],
  shaft:{span:[63,77],treads:[[63,77,11],[63,69,14],[71,77,17],[63,69,20],[71,77,23],[63,69,26]]},
  lowerFloor:29,recess:[45,48,13],
  futurePipe:[89,6,10],futureRim:[13,16,16],
} as const;

export function isAuthoredFannTools(def:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return def.id===FANN_TOOLS_ROOM&&def.x===-25&&def.y===29&&def.w===3&&def.h===2&&
    def.footprint?.join('/')===FANN_TOOLS_MASK.join('/');
}
