import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {cloudPastureAllows,cloudPastureLinked,cloudPasturePair} from '../src/story/expedition-cloud-pasture-route';
import {CLOUD_PASTURE_GATE,CLOUD_PASTURE_ROOM} from '../src/world/cloud-pasture-route';
import {SHEARS_ROOM} from '../src/world/shears-route';
import {getRoom} from '../src/world/world';
import type {RoomDef} from '../src/world/room';
import type {SaveData} from '../src/game/save';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

test('the new secret pasture can be previewed only after both visits with strict current proof',()=>{
  const shears=getRoom(SHEARS_ROOM)!,cloud=getRoom(CLOUD_PASTURE_ROOM)!;
  expect(cloudPastureLinked(shears,cloud)).toBe(true);
  const s={flags:{'design:west':1},abilities:['wall']} as Pick<SaveData,'flags'|'abilities'>;
  const open=(flag:string):boolean=>flag===CLOUD_PASTURE_GATE;
  const visits=[shears.id,cloud.id];
  const check=(from:RoomDef,to:RoomDef,x:number,y:number,direction:number)=>{
    const a=new AdjacentCells(from,true,true,next=>cloudPasturePair(from,next)&&next.id===to.id&&cloudPastureAllows(s)&&cloudPastureLinked(shears,cloud));
    const margin=(v:readonly string[],locked=false,read=open)=>a.margin(locked,v,read,x*TILE,y*TILE).x;
    expect(margin([from.id])).toBe(0);
    expect(margin(visits)*direction).toBeGreaterThan(0);
    expect(margin(visits,true)).toBe(0);
    expect(margin(visits,false,()=>false)).toBe(0);
    s.flags['design:west']='1' as unknown as number;
    expect(margin(visits)).toBe(0);
    s.flags['design:west']=1;s.abilities=[];
    expect(margin(visits)).toBe(0);
    s.abilities=['wall'];
    expect(margin(visits)*direction).toBeGreaterThan(0);
  };
  check(shears,cloud,119,9,1);
  check(cloud,shears,1,26,-1);
});
