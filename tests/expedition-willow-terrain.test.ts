import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {makeEmptyNest} from '../src/world/expedition-empty-nest';
import {makeTugaiOxbow} from '../src/world/expedition-tugai-oxbow';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeWillow} from '../src/world/expedition-willow';
import {WILLOW_GATE,WILLOW_LAYOUT as R,isAuthoredWillow} from '../src/world/willow-route';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(x:number,f:number,abilities:ConstructorParameters<typeof TestHost>[1]=[],def:RoomDef=makeWillow(true,true)){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,abilities);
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
  return {p,h,cx,feet,tick,walk,stand,jump};
}




test('both upper ends and lower willow deck return with only ordinary jumps',()=>{
  const j=fixture(86.5,11);
  j.walk(47);j.tick(20);j.stand(13);
  j.jump(42.1,11);j.walk(28);j.jump(24.5,10);
  j.walk(20.5);
  for(const f of [13,16,19,22,25]){
    j.tick(1,'down','jump');j.tick(27);j.stand(f);
  }
  j.walk(24.1);j.stand(25);expect(j.p.inWater).toBe(true);
  j.walk(20.5);j.stand(25);expect(j.p.inWater).toBe(false);
  for(const f of [22,19,16,13,10])j.jump(20.5,f);
  j.walk(14.5);
  for(const f of [8,6,3])j.jump(14.5,f);
  for(const f of [6,8,10]){
    j.tick(1,'down','jump');j.tick(27);j.stand(f);
  }
  j.walk(61);j.tick(20);j.stand(13);
  j.jump(64,11);j.walk(86.5);j.stand(11);
});

test('old Oxbow rim can deliberately reach the safe joining board and climb back ordinarily',()=>{
  const j=fixture(104.5,46,[],makeTugaiOxbow(true,true,true));
  j.stand(46);j.tick(1,'down','jump');j.tick(24);j.stand(48);
  j.jump(104.5,46);
  for(const f of [43,40,37,34])j.jump(104.5,f);
});

test('all actual Willow seams are exact; there is no future Spoor opening or unrelated neighbor change',()=>{
  const def=makeWillow(true,true),closed=parseRoom(makeWillow()).map,{map,ents}=parseRoom(def);
  expect(isAuthoredWillow(def)).toBe(true);
  for(const b of boundaries(def))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe((y===0&&x>=13&&x<=16)||(x===89&&y>=6&&y<=10)?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[89,6,1,5,WILLOW_GATE],[13,0,4,1,WILLOW_GATE]]);
  for(const [x,y] of [R.start])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  const nx=makeEmptyNest(true,true),oldNx=makeEmptyNest(true);
  const ox=makeTugaiOxbow(true,true,true),oldOx=makeTugaiOxbow(true,true);
  for(let y=0;y<nx.rows.length;y++)for(let x=0;x<90;x++)
    if(!(x<=11&&y>=6&&y<=10))expect(nx.rows[y]?.[x]).toBe(oldNx.rows[y]?.[x]);
  for(let y=0;y<ox.rows.length;y++)for(let x=0;x<120;x++)
    if(!(x>=103&&x<=106&&y>=46&&y<=50))expect(ox.rows[y]?.[x]).toBe(oldOx.rows[y]?.[x]);
  expect(ox.ents?.filter(e=>e.type!=='gate')).toEqual(oldOx.ents?.filter(e=>e.type!=='gate'));
});
