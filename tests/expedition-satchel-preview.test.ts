import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {satchelAllows,satchelLinked,satchelPair} from '../src/story/expedition-satchel-route';
import {SATCHEL_GATE,SATCHEL_ROOM} from '../src/world/satchel-route';
import {STEP_ROOM} from '../src/world/salt-step-route';
import {getRoom} from '../src/world/world';
import type {RoomDef} from '../src/world/room';
import type {SaveData} from '../src/game/save';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

test('only the two actually visited secret mouths reveal an internal neighbor, never a false preview',()=>{
  vi.stubGlobal('Path2D',class{rect(){}});
  try{
    const step=getRoom(STEP_ROOM)!,satchel=getRoom(SATCHEL_ROOM)!;
    expect(satchelLinked(step,satchel)).toBe(true);
    const save={flags:{'design:west':1},abilities:['wall']} as Pick<SaveData,'flags'|'abilities'>;
    const open=(flag:string):boolean=>flag===SATCHEL_GATE;
    const check=(from:RoomDef,to:RoomDef,x:number,y:number)=>{
      const a=new AdjacentCells(from,true,true,next=>satchelPair(from,next)&&satchelAllows(save)&&satchelLinked(step,satchel));
      const current=()=> (a as unknown as {current?:{room:RoomDef}}).current?.room.id;
      const frame=(visited:readonly string[],ox=x,oy=y,locked=false,read=open)=>a.update(locked,visited,read,ox*TILE-240,oy*TILE-135,480,270,ox*TILE,oy*TILE);
      frame([from.id]);expect(current()).toBeUndefined();
      frame([from.id,to.id]);expect(current()).toBe(to.id);
      frame([from.id,to.id],x,y,true);expect(current()).toBeUndefined();
      frame([from.id,to.id],x,y,false,()=>false);expect(current()).toBeUndefined();
      save.flags['design:west']='1' as unknown as number;
      frame([from.id,to.id]);expect(current()).toBeUndefined();
      save.flags['design:west']=1;save.abilities=[];
      frame([from.id,to.id]);expect(current()).toBeUndefined();
      save.abilities=['wall'];
      frame([from.id,to.id],x,y+17);expect(current()).toBeUndefined();
      frame([from.id,to.id]);expect(current()).toBe(to.id);
    };
    check(step,satchel,30.5,9.5);
    check(satchel,step,149.5,77.5);
  }finally{vi.unstubAllGlobals();}
});
