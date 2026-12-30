import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {shearsAllows,shearsLinked,shearsPair} from '../src/story/expedition-shears-route';
import {SHEARS_GATE,SHEARS_ROOM} from '../src/world/shears-route';
import {SATCHEL_ROOM} from '../src/world/satchel-route';
import {getRoom} from '../src/world/world';
import type {RoomDef} from '../src/world/room';
import type {SaveData} from '../src/game/save';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

test('the Shears roof and inset return show only the genuine mutually visited, currently authorized opening',()=>{
  vi.stubGlobal('Path2D',class{rect(){}});
  try{
    const satchel=getRoom(SATCHEL_ROOM)!,shears=getRoom(SHEARS_ROOM)!;
    expect(shearsLinked(satchel,shears)).toBe(true);
    const s={flags:{'design:west':1},abilities:['wall']} as Pick<SaveData,'flags'|'abilities'>;
    const open=(flag:string):boolean=>flag===SHEARS_GATE;
    const view=(from:RoomDef,to:RoomDef)=>new AdjacentCells(from,true,true,next=>shearsPair(from,next)&&next.id===to.id&&shearsAllows(s)&&shearsLinked(satchel,shears));
    const visits=[satchel.id,shears.id];
    const top=view(satchel,shears),x=164.5*TILE,y=1.5*TILE;
    expect(top.margin(false,[satchel.id],open,x,y).y).toBe(0);
    expect(top.margin(false,visits,open,x,y).y).toBeLessThan(0);
    expect(top.margin(true,visits,open,x,y).y).toBe(0);
    expect(top.margin(false,visits,()=>false,x,y).y).toBe(0);
    s.flags['design:west']='1' as unknown as number;
    expect(top.margin(false,visits,open,x,y).y).toBe(0);
    s.flags['design:west']=1;s.abilities=[];
    expect(top.margin(false,visits,open,x,y).y).toBe(0);
    s.abilities=['wall'];
    const inset=view(shears,satchel),sx=14.5*TILE,sy=14.5*TILE;
    const current=()=> (inset as unknown as {current?:{room:RoomDef}}).current?.room.id;
    const frame=(v:readonly string[],locked=false,read=open)=>inset.update(locked,v,read,sx-240,sy-130,480,270,sx,sy);
    frame([shears.id]);expect(current()).toBeUndefined();
    frame(visits);expect(current()).toBe(satchel.id);
    frame(visits,true);expect(current()).toBeUndefined();
    frame(visits,false,()=>false);expect(current()).toBeUndefined();
    s.abilities=[];frame(visits);expect(current()).toBeUndefined();
    s.abilities=['wall'];frame(visits);expect(current()).toBe(satchel.id);
  }finally{vi.unstubAllGlobals();}
});
