import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeReedBundles} from '../src/world/expedition-reed-bundles';
import {REED_GATE,REED_LAYOUT as R,isAuthoredReedBundles} from '../src/world/reed-bundles-route';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(x:number,f:number,abilities:ConstructorParameters<typeof TestHost>[1]=[]){
  const def=makeReedBundles(true),{map}=parseRoom(def),p=new Player(),h=new TestHost(map,abilities);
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
    for(let i=0;i<350&&(dir==='right'?cx()<to:cx()>to);i++)tick(1,dir);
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

test('the actual shallow fallback and its riverside drawing have an ordinary dry-sided recovery without Swim',()=>{
  const j=fixture(22.35,14);
  j.stand(14);j.walk(46.25);j.stand(14);expect(j.p.inWater).toBe(false);
  j.walk(22.55);j.stand(14);expect(j.p.inWater).toBe(false);
  j.jump(22.55,11);j.jump(20,8);j.stand(8);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('the observed dry board on the far finish genuinely drops to the same picture',()=>{
  const j=fixture(50.25,8,['double']);
  j.stand(8);j.tick(1,'down','jump');j.tick(60);j.stand(14);
  j.walk(46.25);j.stand(14);expect(j.p.inWater).toBe(false);
  j.walk(50.25);j.tick(18,'jump');j.tick(1);j.tick(22,'jump');j.tick(34);j.stand(8);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('only the Post Basket roof is cut, markers are nonstatic, bed is one physical shallow tile deep',()=>{
  const r=makeReedBundles(true),closed=parseRoom(makeReedBundles()).map;
  expect(isAuthoredReedBundles(r)).toBe(true);
  const {map,ents}=parseRoom(r);
  for(const b of boundaries(r))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(y===0&&x>=13&&x<=16?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[13,0,4,1,REED_GATE]]);
  const markers=ents.filter(e=>e.type==='reedHeavyBundle'||e.type==='reedLightBundle');
  expect(markers.map(e=>[e.type,e.x,e.y,e.w])).toEqual([
    ['reedHeavyBundle',R.heavy.x,R.heavy.y,R.heavy.w],['reedLightBundle',R.light.x,R.light.y,R.light.w],
  ]);
  for(const b of [R.heavy,R.light])for(let x=b.x;x<b.x+b.w;x++)expect(map.get(x,b.y)).toBe(T.EMPTY);
  for(let x=R.pool.left;x<=R.pool.right;x++)expect([map.get(x,12),map.get(x,13),map.get(x,14)]).toEqual([T.EMPTY,T.WATER,T.SOLID]);
  for(const [x,y] of [R.start,R.bindingNote,R.drawing])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect([map.get(22,13),map.get(37,13)]).toEqual([T.EMPTY,T.EMPTY]);
});
