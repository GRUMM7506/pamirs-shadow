import type {SaveData} from '../game/save';
import {CLOUD_WHEEL_LAYOUT,CLOUD_WHEEL_ROOM,cloudWheelCheckpoint,isAuthoredCloudWheel} from '../world/expedition-cloud-wheel';
import {MILL_SLUICE_LAYOUT,MILL_SLUICE_ROOM,isAuthoredMillSluice} from '../world/expedition-mill-sluice';
import {MILL_STORE_LAYOUT,MILL_STORE_ROOM,isAuthoredMillStore} from '../world/expedition-mill-store';
import {FLUME_LAYOUT,FLUME_ROOM,isAuthoredFlume} from '../world/flume-route';
import type {RoomDef} from '../world/room';
import {UPPER_PIER_NET} from '../world/expedition-upper-pier';
import {flumeAllows,flumeLinked,type FlumeBranch} from './expedition-flume-pairs';

type FlumeSave=Pick<SaveData,'abilities'|'bosses'|'flags'|'saveId'|'visited'>;
type Neighbor=RoomDef|undefined;

function dryStart(room:Neighbor,[x,y]:readonly [number,number],boards=false):boolean{
  const starts=room?.ents?.filter(e=>e.type==='start')??[];
  const floor=room?.rows[y+1]?.[x];
  return starts.length===1&&starts[0]?.x===x&&starts[0]?.y===y&&
    room?.rows[y]?.[x]==='.'&&room.rows[y-1]?.[x]==='.'&&(floor==='#'||boards&&floor==='=');
}

function wheelCheckpointKnown(save:FlumeSave):boolean{
  const net:unknown=save.flags[UPPER_PIER_NET];
  if(net!==true&&(typeof net!=='number'||!Number.isFinite(net)||net<=0))return false;
  // Reuse the existing west-route chain after checking this receipt strictly.
  return cloudWheelCheckpoint(save)===CLOUD_WHEEL_ROOM;
}

export function flumeCheckpointReady(save:FlumeSave,flume:Neighbor,wheel:Neighbor,store:Neighbor,
  sluice:Neighbor,shore:Neighbor):boolean{
  if(!flume||!isAuthoredFlume(flume)||!save.visited.includes(FLUME_ROOM)||!dryStart(flume,FLUME_LAYOUT.start))return false;
  const pairs:readonly (readonly [FlumeBranch,Neighbor])[]=[['wheel',wheel],['store',store],['sluice',sluice],['shore',shore]];
  // The stop above the chute is not a visit receipt. And an isolated old
  // Wheel arrival is not a route back into the established world.
  return pairs.some(([branch,room])=>flumeAllows(branch,save)&&flumeLinked(flume,room,branch)&&
    (branch!=='wheel'||wheelCheckpointKnown(save)));
}

export function flumeCheckpoint(save:FlumeSave,flume:Neighbor,wheel:Neighbor,store:Neighbor,
  sluice:Neighbor,shore:Neighbor):string{
  if(flumeCheckpointReady(save,flume,wheel,store,sluice,shore))return FLUME_ROOM;
  const known=(id:string)=>save.visited.includes(id);
  // These are independent, previously playable dry routes, not the new
  // neighbours' wet threshold positions. They need no Flume opening.
  if(known(MILL_SLUICE_ROOM)&&save.abilities.includes('double')&&sluice&&isAuthoredMillSluice(sluice)&&
    dryStart(sluice,MILL_SLUICE_LAYOUT.yard,true))return MILL_SLUICE_ROOM;
  if(known(MILL_STORE_ROOM)&&store&&isAuthoredMillStore(store)&&dryStart(store,MILL_STORE_LAYOUT.entry,true))return MILL_STORE_ROOM;
  if(known(CLOUD_WHEEL_ROOM)&&wheel&&isAuthoredCloudWheel(wheel)&&dryStart(wheel,CLOUD_WHEEL_LAYOUT.start,true)&&
    wheelCheckpointKnown(save))return CLOUD_WHEEL_ROOM;
  if(known('l_cave')||save.saveId==='l_cave')return 'l_cave';
  if(known('v_camp')||save.saveId==='v_camp')return 'v_camp';
  if(known('v_foot')||save.saveId==='v_foot')return 'v_foot';
  return 'c_roof';
}
