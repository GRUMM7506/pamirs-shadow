import type {SaveData} from '../game/save';
import {BEACH_OVERLOOK_LAYOUT,BEACH_OVERLOOK_ROOM,beachOverlookCheckpoint,isAuthoredBeachOverlook} from '../world/expedition-beach-overlook';
import {UPPER_PIER_LAYOUT,UPPER_PIER_NET,isAuthoredUpperPier,upperPierCheckpoint} from '../world/expedition-upper-pier';
import {WATER_GAUGE_WEST} from '../world/expedition-water-gauge';
import {FANN_SALT_LIFT_BRAKE} from '../world/fann-salt-lift';
import {CELL_H,CELL_W,type RoomDef} from '../world/room';
import {SOGD_PUBLIC} from '../world/sogd-evacuation';
import {SPY_LAYOUT,SPY_ROOM,isAuthoredSpy} from '../world/spy-route';
import {spyAlbumKnown} from './expedition-spy';

type SpySave=Pick<SaveData,'flags'|'bosses'|'abilities'|'visited'>;
type Face=readonly [number,number,number];

const positive=(value:unknown):boolean=>value===true||typeof value==='number'&&Number.isFinite(value)&&value>0;

export function spyNetReady(flags:Readonly<Record<string,unknown>>):boolean {
  return positive(flags[UPPER_PIER_NET]);
}

function dryNetLink(west:RoomDef,east:RoomDef,[wx,wt,wb]:Face,[ex,et,eb]:Face):boolean {
  const offset=(east.y-west.y)*CELL_H;
  if(west.x*CELL_W+wx+1!==east.x*CELL_W+ex||wt!==et+offset||wb!==eb+offset)return false;
  for(const [room,x,top,bottom] of [[west,wx,wt,wb],[east,ex,et,eb]] as const){
    if(room.rows[bottom+1]?.[x]!=='#')return false;
    for(let y=top;y<=bottom;y++)if(room.rows[y]?.[x]!=='.')return false;
    const gates=room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===top)??[];
    if(gates.length!==1||gates[0]?.flag!==UPPER_PIER_NET||(gates[0]?.w??1)!==1||gates[0]?.h!==bottom-top+1)return false;
  }
  return true;
}

export function spyLinked(beach:RoomDef|undefined,spy:RoomDef|undefined):boolean {
  return !!beach&&!!spy&&isAuthoredBeachOverlook(beach)&&isAuthoredSpy(spy)&&
    dryNetLink(spy,beach,SPY_LAYOUT.beach.spy,SPY_LAYOUT.beach.beach);
}

function dryStart(room:RoomDef,[x,y]:readonly [number,number]):boolean {
  const starts=room.ents?.filter(e=>e.type==='start');
  return starts?.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&room.rows[y+1]?.[x]==='#'&&
    room.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.';
}

function beachReturn(s:SpySave,beach:RoomDef|undefined,crown:RoomDef|undefined):boolean {
  return !!beach&&!!crown&&isAuthoredBeachOverlook(beach)&&isAuthoredUpperPier(crown)&&
    [WATER_GAUGE_WEST,FANN_SALT_LIFT_BRAKE,SOGD_PUBLIC].every(k=>positive(s.flags[k]))&&
    (positive(s.flags['boss:dark'])||s.bosses.includes('dark'))&&spyNetReady(s.flags)&&
    beachOverlookCheckpoint(s)===BEACH_OVERLOOK_ROOM&&dryStart(beach,BEACH_OVERLOOK_LAYOUT.entry)&&
    dryNetLink(crown,beach,UPPER_PIER_LAYOUT.futureBeach,BEACH_OVERLOOK_LAYOUT.crown);
}

export function spyCheckpointReady(s:SpySave,spy:RoomDef|undefined,beach:RoomDef|undefined,crown:RoomDef|undefined):boolean {
  return !!spy&&(s.visited.includes(SPY_ROOM)||spyAlbumKnown(s.flags))&&
    spyLinked(beach,spy)&&beachReturn(s,beach,crown)&&dryStart(spy,SPY_LAYOUT.start);
}

export function spyCheckpoint(s:SpySave,spy:RoomDef|undefined,beach:RoomDef|undefined,crown:RoomDef|undefined):string {
  if(spyCheckpointReady(s,spy,beach,crown))return SPY_ROOM;
  return beachReturn(s,beach,crown)?BEACH_OVERLOOK_ROOM:upperPierCheckpoint(s);
}
