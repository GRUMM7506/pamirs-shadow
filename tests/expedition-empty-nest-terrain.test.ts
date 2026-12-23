import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeEmptyNest} from '../src/world/expedition-empty-nest';
import {EMPTY_NEST_GATE,EMPTY_NEST_LAYOUT as R,isAuthoredEmptyNest} from '../src/world/empty-nest-route';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(x:number,f:number,abilities:ConstructorParameters<typeof TestHost>[1]=[]){
  const def=makeEmptyNest(true),{map}=parseRoom(def),p=new Player(),h=new TestHost(map,abilities);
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



test('old receiving f28 climbs to the actual twig and perched root by ordinary jumps',()=>{
  const j=fixture(84.5,28,['double']);
  j.walk(74.5);j.stand(28);j.jump(70.5,25);
  j.walk(64.3);j.jump(61,22);
  j.walk(50.4);j.jump(46.8,21);
  j.walk(20.5);j.jump(20,20);
  for(const f of [17,14,11])j.jump(19.8,f);
  j.walk(21.5);j.stand(11);
  for(const f of [14,17,20,21]){
    j.walk(19.85);j.tick(1,'down','jump');j.tick(2);
    for(let n=0;n<40&&!(j.p.onGround&&j.feet()===f);n++)j.tick(1);
    j.stand(f);
  }
  j.walk(73.5);j.tick(20);j.stand(28);j.walk(84.5);j.stand(28);
});

test('the optional lower chute ends on a dry bed with ordinary ascent and a separate overlook',()=>{
  const j=fixture(74.5,46);
  for(const f of [43,40,37,34,31,28]){j.jump(74.5,f);j.stand(f);}
  j.walk(84.5);j.stand(28);
  const view=fixture(82.5,43);
  view.stand(43);view.walk(79.7);view.stand(43);view.jump(75.7,43);
});

test('only the actual west-facing Split return is opened; all new supported fixtures are dry',()=>{
  const def=makeEmptyNest(true),closed=parseRoom(makeEmptyNest()).map;
  const {map,ents}=parseRoom(def);expect(isAuthoredEmptyNest(def)).toBe(true);
  for(const b of boundaries(def))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),x+','+y).toBe(x===89&&y>=23&&y<=27?T.EMPTY:T.SOLID);
    expect(closed.get(x,y)).toBe(T.SOLID);
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[89,23,1,5,EMPTY_NEST_GATE]]);
  for(const [x,y] of [R.start,R.twigs,R.perch,R.boar,R.lowerLookout])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],x+','+y).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
});
