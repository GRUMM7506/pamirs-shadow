import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {makeFannSaltLift} from '../src/world/expedition-fann-salt-lift';
import {makeWestGate,westGate} from '../src/world/expedition-west-gate';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeClay} from '../src/world/expedition-clay';
import {CLAY_LAYOUT as C,CLAY_LIFT_GATE,CLAY_WEST_GATE,isAuthoredClay} from '../src/world/clay-route';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(def:RoomDef,x:number,f:number){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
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
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,cx,feet,tick,walk,stand,jump,drop};
}

test('159 exact Clay ownership, two unequal raw gate mouths, and no future holes',()=>{
  const def=makeClay(true,true),{map,ents}=parseRoom(def);
  const closed=makeClay();
  expect(isAuthoredClay(def)).toBe(true);
  expect([def.x,def.y,def.w,def.h,def.footprint]).toEqual([-31,7,3,3,['111','001','011']]);
  expect([map.w,map.h]).toEqual([90,51]);
  for(const b of boundaries(def))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const open=(y===16&&x>=13&&x<=16)||(x===89&&y>=23&&y<=27);
    expect(def.rows[y]![x],`Clay boundary ${x},${y}`).toBe(open?'.':'#');
    expect(closed.rows[y]![x]).toBe('#');
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([
    [13,16,4,1,CLAY_LIFT_GATE],[89,23,1,5,CLAY_WEST_GATE],
  ]);
  for(const [x,y] of [C.matrix,C.trace,C.starts.west,C.starts.east]){
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
  for(const y of [7,8,9,10,11])expect(map.get(26,y)).toBe(y===9||y===10?T.BREAK:T.SOLID);
  expect(ents.filter(e=>e.type==='clayMatrix').map(e=>[e.x,e.y])).toEqual([[...C.matrix]]);
});

test('old Salt Lift cuts, calls and brake remain unchanged, approved roof stays in its occupied cells',()=>{
  const before=makeFannSaltLift(true,true),after=makeFannSaltLift(true,true,true);
  for(let y=0;y<after.rows.length;y++)for(let x=0;x<after.rows[y]!.length;x++)if(after.rows[y]![x]!==before.rows[y]![x]){
    expect(after.footprint![Math.floor(y/17)]![Math.floor(x/30)],`Lift ownership ${x},${y}`).toBe('1');
    expect(x>=115&&y<=41).toBe(true);
  }
  expect(after.ents?.filter(e=>e.flag!==CLAY_LIFT_GATE)).toEqual(before.ents);
  expect(after.ents?.find(e=>e.flag===CLAY_LIFT_GATE)).toMatchObject({type:'gate',x:163,y:0,w:4,h:1});
  expect(after.rows[0]!.slice(162,168)).toBe('#....#');
  expect(before.rows[0]!.slice(162,168)).toBe('######');
});

test('a real normal Player can climb from the old upper call to the roof and drop back to the same old call',()=>{
  // Closed physical roof as a return rehearsal: never load or grant flags to stand here.
  const d=makeFannSaltLift(true,true,true);
  d.rows[0]=d.rows[0]!.slice(0,163)+'####'+d.rows[0]!.slice(167);
  const p=fixture(d,110.5,42);
  p.walk(124.5);p.stand(42);
  for(const f of [...C.liftApproach.westTreads].reverse()){p.jump(124.5,f);p.stand(f);}
  p.walk(164.5);p.stand(15);
  for(const f of [...C.liftApproach.eastTreads].reverse()){p.jump(164.5,f);p.stand(f);}
  // An early/closed attempt lands back on the same dry shelf without special movement.
  p.tick(20,'jump');p.tick(24);p.stand(3);
  for(const f of [6,9,12,15])p.drop(f);
  p.walk(124.5);p.stand(15);
  for(const f of [18,21,24,27,30,33,36,39,42])p.drop(f);
  p.walk(110.5);p.stand(42);
});

test('the dry no-kit kiln route never touches its secret plug and east shaft can be retraced',()=>{
  const p=fixture(makeClay(true,true),18.5,16);
  p.jump(18.5,13);p.jump(18.5,10);p.jump(22.5,8);p.stand(8);
  p.jump(27.5,11);p.walk(35);p.stand(11);
  p.walk(63.5);p.stand(11);
  for(const f of [14,17,20,23,26,28])p.drop(f);
  p.walk(86);p.stand(28);p.walk(63.5);
  for(const f of [26,23,20,17,14,11])p.jump(63.5,f);
  p.walk(31.5);p.jump(29.3,9);p.jump(24,8);p.walk(18.5);p.stand(10);
  p.walk(14.5);p.stand(11);p.drop(14);p.stand(14);
  expect(p.h.map.get(26,9)).toBe(T.BREAK);
});

test('new West face is dry and reversible without disturbing notice, Cloth or Under Gate',()=>{
  const def=makeWestGate(true),{map,ents}=parseRoom(def);
  expect(def.ents?.find(e=>e.type==='sogdEvacuation')).toEqual(westGate.ents?.find(e=>e.type==='sogdEvacuation'));
  for(let y=0;y<def.rows.length;y++)expect(def.rows[y]!.slice(1)).toBe(westGate.rows[y]!.slice(1));
  expect(ents.find(e=>e.type==='gate')).toEqual({type:'gate',x:0,y:23,w:1,h:5,flag:CLAY_WEST_GATE,style:'stone'});
  for(let y=23;y<=27;y++)expect(map.get(0,y)).toBe(T.EMPTY);
  expect(map.get(0,28)).toBe(T.SOLID);
  const p=fixture(def,73.5,28);
  p.walk(2);p.stand(28);p.walk(73.5);p.stand(28);
});
