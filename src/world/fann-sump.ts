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

/** Old emergency well: a dry internal loop, never a new room or gate. */
export const FANN_SUMP_SERVICE = {
  grate:[113,116,11], well:[113,12,116,31], outlet:[112,29,112,31], floor:32,
  mouth:[116,10], note:[113,31], oldShaft:[102,111],
} as const;
export type FannSumpServiceSign='mouth'|'note';
export function fannSumpServiceSignRole(value:unknown):FannSumpServiceSign|null{
  return value==='mouth'||value==='note'?value:null;
}
/** Only the complete, correctly mounted authored well receives its art/signs.
 * A changed editor room still follows its actual ordinary tile physics. */
export function fannSumpServiceMounted(r:RoomDef):boolean{
  if(!isAuthoredFannSump(r))return false;
  const q=FANN_SUMP_SERVICE,[l,h,f]=q.grate;
  if(r.rows[f]?.slice(l,h+1)!=='===='||r.rows[f]?.[l-1]!=='#'||
    r.rows[f]?.slice(h+1,h+4)!=='###'||r.rows[q.floor]?.slice(l-1,h+4)!=='########'||
    r.rows[f-1]?.slice(l,h+1)!=='....'||r.rows[f-2]?.slice(l,h+1)!=='....')return false;
  for(let y=q.well[1];y<=q.well[3];y++){
    if(r.rows[y]?.slice(l,h+1)!=='....'||r.rows[y]?.slice(h+1,h+4)!=='###'||
      r.rows[y]?.[l-1]!==(y>=q.outlet[1]?'.':'#'))return false;
  }
  if(r.rows[q.floor]?.slice(q.oldShaft[0],q.oldShaft[1]+1)!=='==========')return false;
  const tags=r.ents?.filter(e=>e.sumpService!==undefined)??[];
  if(tags.length!==2)return false;
  return (['mouth','note'] as const).every(role=>tags.filter(e=>e.sumpService===role&&
    e.type==='sign'&&e.x===q[role][0]&&e.y===q[role][1]&&e.wall===true&&e.dir===undefined).length===1);
}
