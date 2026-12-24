import type {RoomDef} from './room';

export const FANN_SUMP_ROOM='k_sump';
export const FANN_SUMP_MASK=['1111','0001','0011'] as const;
export const FANN_SUMP_GATE='ab:swim';
export const FANN_SUMP_LAYOUT={
  bellows:[73,76,50],roof:[13,16,0],intake:[92,98,27],
  bellowsShaft:[92,26,98,39],bellowsElbow:[73,35,98,40],
  bellowsThroat:[73,39,76,50],bellowsRecovery:[78,44,82,47,78],
  bellowsRecoveryPassage:[73,48,82,49],
  entryPool:[8,4,21,13],entryAir:[8,1,11,3,8],
  start:[34,10],rightBank:[22,26,4],topTreads:[[27,29,7],[30,33,10]],
  shaft:{span:[102,111],treads:[11,14,17,20,23,26,29,32,35,38,41]},
  stopper:[87,36,90,44],pool:[77,41,101,48],current:[93,41,4,3],bubbles:[95,43],
  chain:[72,40],rightDry:[102,113,41],leftDry:[63,76,41],
  futureTools:[119,40,44],futureWaves:[0,6,10],
} as const;
export const SUMP_LAYOUT=FANN_SUMP_LAYOUT;

export function isAuthoredFannSump(def:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return def.id===FANN_SUMP_ROOM&&def.x===-29&&def.y===27&&def.w===4&&def.h===3&&
    def.footprint?.join('/')===FANN_SUMP_MASK.join('/');
}
