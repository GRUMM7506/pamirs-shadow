import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {hornAllows,hornLinked,hornPair} from '../src/story/expedition-horn-route';
import {HORN_CLOUD_GATE,HORN_THREADS_GATE,HORN_ROOM} from '../src/world/horn-route';
import {CLOUD_PASTURE_ROOM} from '../src/world/cloud-pasture-route';
import {LAKE_THREADS_ROOM} from '../src/world/expedition-lake-threads';
import {getRoom} from '../src/world/world';
import type {RoomDef} from '../src/world/room';
import type {SaveData} from '../src/game/save';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

test('known Horn mouths preview only with their respective independent current proof',()=>{
  const horn=getRoom(HORN_ROOM)!,cloud=getRoom(CLOUD_PASTURE_ROOM)!,threads=getRoom(LAKE_THREADS_ROOM)!;
  expect(hornLinked(horn,cloud,'cloud')).toBe(true);expect(hornLinked(horn,threads,'threads')).toBe(true);
  const s={flags:{'design:west':1},abilities:['wall']} as Pick<SaveData,'flags'|'abilities'>;
  const check=(from:RoomDef,to:RoomDef,x:number,y:number,axis:'x'|'y',sign:number,flag:string,requiresWall:boolean)=>{
    const visits=[from.id,to.id];
    const a=new AdjacentCells(from,true,true,next=>{
      const branch=hornPair(from,next);return !!branch&&next.id===to.id&&hornAllows(branch,s)&&hornLinked(horn,from.id===horn.id?next:from,branch);
    });
    const open=(f:string):boolean=>f===flag;
    const margin=(v:readonly string[],locked=false,read=open)=>a.margin(locked,v,read,x*TILE,y*TILE)[axis];
    expect(margin([from.id])).toBe(0);
    expect(margin(visits)*sign).toBeGreaterThan(0);
    expect(margin(visits,true)).toBe(0);expect(margin(visits,false,()=>false)).toBe(0);
    s.flags['design:west']='1' as unknown as number;expect(margin(visits)).toBe(0);
    s.flags['design:west']=1;s.abilities=[];
    if(requiresWall)expect(margin(visits)).toBe(0);
    else expect(margin(visits)*sign).toBeGreaterThan(0);
    s.abilities=['wall'];expect(margin(visits)*sign).toBeGreaterThan(0);
  };
  check(cloud,horn,149,9,'x',1,HORN_CLOUD_GATE,true);
  check(horn,cloud,1,9,'x',-1,HORN_CLOUD_GATE,true);
  check(horn,threads,44.5,83.5,'y',1,HORN_THREADS_GATE,false);
  check(threads,horn,104.5,1.5,'y',-1,HORN_THREADS_GATE,false);
});
