import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeSplitChannels} from '../src/world/expedition-split-channels';
import {SPLIT_GATE,SPLIT_LAYOUT as R,isAuthoredSplit} from '../src/world/split-route';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(x:number,f:number,abilities:ConstructorParameters<typeof TestHost>[1]=[]){
  const def=makeSplitChannels(true),{map}=parseRoom(def),p=new Player(),h=new TestHost(map,abilities);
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


test('both dry braces carry an ordinary reversible approach without touching the wet bed',()=>{
  const j=fixture(75.5,23);
  for(const [x,f] of [[72,21],[67.5,21],[64.5,23],[67.5,21],[72,21],[75.5,20]] as const){
    j.jump(x,f);j.stand(f);expect(j.p.inWater).toBe(false);
  }
  j.walk(78.3);j.stand(23);expect(j.p.inWater).toBe(false);
});

test('the optional single wet row also remains traversable on foot without Swim',()=>{
  const j=fixture(75.5,23);
  j.walk(69.5);j.stand(23);expect(j.p.inWater).toBe(true);
  j.walk(64.5);j.stand(23);expect(j.p.inWater).toBe(false);
  j.walk(75.5);j.stand(23);expect(j.p.inWater).toBe(false);
  expect(j.h.events.filter(e=>['hazard','drown','deep'].includes(e))).toEqual([]);
});

test('the dry landing can reach all existing roof treads using ordinary jumps',()=>{
  const j=fixture(74.5,23);
  for(const f of [...R.shaft.treads].reverse()){j.jump(74.5,f);j.stand(f);}
});

test('only the actual Reed roof opens; shore and future Nest face sit on real dry rock',()=>{
  const def=makeSplitChannels(true),closed=parseRoom(makeSplitChannels()).map;
  const {map,ents}=parseRoom(def);expect(isAuthoredSplit(def)).toBe(true);
  for(const b of boundaries(def))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(y===0&&x>=73&&x<=76?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[73,0,4,1,SPLIT_GATE]]);
  for(const [x,y] of [R.start,R.shoreMark])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>e.type==='splitRootCurrent').map(e=>[e.x,e.y,e.w,e.h])).toEqual([[66,22,7,1]]);
  for(let x=66;x<=72;x++)expect([map.get(x,22),map.get(x,23)]).toEqual([T.WATER,T.SOLID]);
});
