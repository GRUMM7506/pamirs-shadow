import type {RoomDef} from './room';

export const FANN_PIPE_ROOM='k_pipe';
export const FANN_PIPE_MASK=['11','01'] as const;
export const FANN_PIPE_GATE='ab:swim';
export const FANN_PIPE_LAYOUT={
  tools:[89,6,10],west:[30,23,27],siphon:[13,16,50],roof:[13,16,0],
  intake:[22,25,14],intakeDeck:[22,25,12],intakeCatch:[22,25,13],
  siphonShaft:[22,13,25,26],siphonElbow:[13,22,25,26],siphonThroat:[13,24,16,50],
  siphonAir:[18,42,22,46,18],siphonAirPassage:[13,47,21,49],
  start:[40,10],entryPool:[8,5,25,13],entryAir:[8,1,11,4,8],entryBank:[26,30,5],topStep:[31,33,8],
  shaft:{span:[34,37],treads:[11,14,17,20,23,26,28]},
  launch:[31,39,28],water:[40,28,58,32],strike:[43,26,3],high:[46,58,23],
} as const;

export function isAuthoredFannPipe(def:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return def.id===FANN_PIPE_ROOM&&def.x===-23&&def.y===28&&def.w===2&&def.h===2&&
    def.footprint?.join('/')===FANN_PIPE_MASK.join('/');
}
