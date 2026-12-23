import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeWillow} from '../src/world/expedition-willow';
import {SPOOR_GATE,SPOOR_LAYOUT as S} from '../src/world/spoor-route';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(def:RoomDef,x:number,f:number){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error(`embedded x${cx()}/f${feet()}`);
    }
  };
  const walk=(to:number)=>{
    const dir=cx()<to?'right':'left';
    for(let i=0;i<650&&(dir==='right'?cx()<to:cx()>to);i++)tick(1,dir);
    tick(10);
  };
  const stand=(f:number)=>expect([p.onGround,feet()],`x${cx()}/f${feet()}`).toEqual([true,f]);
  const jump=(target:number,f:number)=>{
    tick(2);
    for(let i=0;i<68;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())]).toEqual([f,Math.round(target)]);
  };
  tick(4);
  return {player:p,h,cx,feet,tick,walk,stand,jump};
}





test('Willow can deliberately walk down to its real shoulder and jump back to the old dry f25 bank',()=>{
  const p=fixture(makeWillow(true,true,true),14.5,25);
  p.walk(8.4);p.tick(18);p.stand(28);
  p.walk(9.6);p.jump(11.8,25);p.stand(25);
  expect(p.player.inWater).toBe(false);
});
test('the actual new upper tracks and lower return remain reversible with no movement kit',()=>{
  const p=fixture(makeTugaiSpoor(true),84.5,11);
  p.walk(53);p.tick(18);p.stand(13);
  p.jump(50,11);p.walk(43.5);p.stand(11);
  p.walk(25.5);
  for(const f of [14,17,20,23,26,28,31,34,37,40,43,46]){
    p.tick(1,'down','jump');p.tick(28);p.stand(f);
  }
  for(const f of [43,40,37,34,31,28,26,23,20,17,14,11])p.jump(25.5,f);
  p.walk(69);p.tick(18);p.stand(13);
  p.jump(74,11);p.walk(84.5);p.stand(11);
});
test('only the paired Willow seam is open; the optional sketch plug is breakable interior, not a fake exit',()=>{
  const def=makeTugaiSpoor(true),{map,ents}=parseRoom(def),closed=parseRoom(makeTugaiSpoor()).map;
  for(const b of boundaries(def))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),x+','+y).toBe(x===89&&y>=6&&y<=10?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[89,6,1,5,SPOOR_GATE]]);
  expect([map.get(12,25),map.get(12,26),map.get(12,27),map.get(12,28)]).toEqual([T.SOLID,T.BREAK,T.BREAK,T.SOLID]);
  for(const [x,y] of [S.start,S.track,S.sketch,S.boar])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
});
