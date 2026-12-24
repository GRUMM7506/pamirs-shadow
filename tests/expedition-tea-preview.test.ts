import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {AdjacentCells} from '../src/gfx/adjacent-cells';
import {teaAllows,teaLinked,teaPair} from '../src/story/expedition-tea-route';
import {TEA_GATE,TEA_ROOM} from '../src/world/tea-route';
import {HORN_ROOM} from '../src/world/horn-route';
import {getRoom} from '../src/world/world';
import type {RoomDef} from '../src/world/room';
import type {SaveData} from '../src/game/save';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));

test('only the two truly visited and currently authorized Tea mouths preview',()=>{
  const horn=getRoom(HORN_ROOM)!,tea=getRoom(TEA_ROOM)!;
  expect(teaLinked(horn,tea)).toBe(true);
  const s={flags:{'design:west':1},abilities:['wall']} as Pick<SaveData,'flags'|'abilities'>;
  const open=(flag:string):boolean=>flag===TEA_GATE;
  const visits=[horn.id,tea.id];
  const check=(from:RoomDef,to:RoomDef,x:number,y:number,sign:number)=>{
    const a=new AdjacentCells(from,true,true,next=>teaPair(from,next)&&next.id===to.id&&teaAllows(s)&&teaLinked(horn,tea));
    const margin=(v:readonly string[],locked=false,read=open)=>a.margin(locked,v,read,x*TILE,y*TILE).y;
    expect(margin([from.id])).toBe(0);
    expect(margin(visits)*sign).toBeGreaterThan(0);
    expect(margin(visits,true)).toBe(0);
    expect(margin(visits,false,()=>false)).toBe(0);
    s.flags['design:west']='1' as unknown as number;
    expect(margin(visits)).toBe(0);
    s.flags['design:west']=1;s.abilities=[];
    expect(margin(visits)).toBe(0);
    s.abilities=['wall'];
    expect(margin(visits)*sign).toBeGreaterThan(0);
  };
  check(horn,tea,44.5,1.5,-1);
  check(tea,horn,14.5,32.5,1);
});
