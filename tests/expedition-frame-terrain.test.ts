import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeUnderHall} from '../src/world/expedition-under-hall';
import {UNDER_HALL_PURSE,underHallCacheSkin} from '../src/world/under-hall-route';
import {makeFrame} from '../src/world/expedition-frame';
import {FRAME_LAYOUT as F,FRAME_ROOM,FRAME_GATE,FRAME_MASK,isAuthoredFrame} from '../src/world/frame-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {ledgeOnMap} from '../src/world/ledge';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:()=>undefined}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,double=false,gust=1){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,double?['double']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);h.blow=(def.wind??0)*gust;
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
  const jump=(target:number,f:number,doubleAt=0)=>{
    tick(2);
    for(let i=0;i<90;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||i>=doubleAt&&i<doubleAt+20:i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())],`x${cx()}/f${feet()} target ${target}/${f}`).toEqual([f,Math.round(target)]);
  };
  tick(4);
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop};
}




const hall=makeUnderHall(true,true,true),frame=makeFrame(true);
const old=makeUnderHall(true,true);
test('175 exact owned shape and only one matching Double aperture, all other faces stone',()=>{
  expect([frame.id,frame.footprint,isAuthoredFrame(frame),frame.secret]).toEqual([FRAME_ROOM,FRAME_MASK,true,true]);
  for(const b of boundaries(frame))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(frame.rows[y]![x],`${x}/${y}`).toBe(x>=73&&x<=76&&y===0?'.':'#');
  }
  for(const [r,x,y] of [[hall,13,33],[frame,73,0]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,FRAME_GATE]]);
  expect(old.rows[33]!.slice(13,17)).toBe('####');
  expect(makeFrame().rows[0]!.slice(73,77)).toBe('####');
  expect(frame.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:80,y:10},{type:'frameView',x:60,y:46}]);
  expect(underHallCacheSkin(hall)).toBe(true);
  expect(hall.ents?.filter(e=>e.type!=='gate')).toEqual(old.ents);
  expect(hall.ents?.filter(e=>e.type==='coins').map(e=>[e.key,e.amount,e.x,e.y])).toEqual([[UNDER_HALL_PURSE,15,8,22]]);
  for(let y=0;y<hall.rows.length;y++)for(let x=0;x<hall.rows[y]!.length;x++)
    if(hall.rows[y]![x]!==old.rows[y]![x])expect(x>=13&&x<=16&&y>=23&&y<=33,`${x}/${y}`).toBe(true);
  const {map}=parseRoom(frame);
  for(const [x,y] of [F.start,F.upper,F.view,F.signature])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
});
test('Hall real samovar route descends all original and new treads; closed gate admits no Double and no softlock',()=>{
  const p=fixture(hall,20.5,11,{x:13,y:33,w:4,h:1});
  p.walk(14.5);p.stand(11);
  for(const f of [14,17,20,23,26,28,31,33])p.drop(f);
  for(const f of [31,28,26,23,20,17,14,11])p.jump(14.5,f);
  p.walk(20.5);p.stand(11);
  expect(p.h.events).not.toContain('djump');
});
test('Earned Double permits the matching Hall departure and the exact reciprocal arrival catches safely',()=>{
  const p=fixture(hall,20.5,11,undefined,true);
  p.walk(14.5);for(const f of [14,17,20,23,26,28,31])p.drop(f);
  p.tick(1,'down','jump');p.tick(30);expect(p.player.y/TILE).toBeGreaterThan(34);
  const {map}=parseRoom(hall),fresh=new Player();
  for(const cx of [13.5,14.5,15.5,16.5])for(const facing of [-1,1]){
    const ledge=ledgeOnMap(map,cx*TILE-fresh.body.w/2,map.ph-fresh.body.h-2,fresh.body.w,fresh.body.h,facing);
    expect(ledge).not.toBeNull();expect((ledge!.y+fresh.body.h)/TILE).toBe(31);
  }
});
test('Frame upper gate is safe and cannot be bypassed by otherwise ordinary leap',()=>{
  const p=fixture(frame,74.5,3,{x:73,y:0,w:4,h:1});
  p.tick(70,'jump');p.stand(3);
  const q=fixture(frame,74.5,7,undefined,false);q.tick(60,'jump');q.stand(7);
});
test('Actual Double through Frame roof and intentional lower viewpoint traverse then back up every offset stair',()=>{
  const p=fixture(frame,74.5,3,undefined,true);
  p.drop(7);p.drop(11);p.walk(60.5);p.stand(11);
  p.walk(52.5);for(const f of F.first.treads)p.drop(f);
  p.walk(63.5);p.stand(28);p.jump(69.5,28,18);
  p.walk(74.5);for(const f of F.lower.treads)p.drop(f);
  p.walk(60.5);p.stand(47);p.walk(62.5);p.stand(47);
  p.walk(74.5);
  for(const [f,d] of [[44,0],[40,18],[36,18],[32,18],[28,18]] as const)p.jump(74.5,f,d);
  p.walk(69.5);p.jump(63.5,28,18);
  p.walk(52.5);for(const [f,d] of [[26,0],[23,0],[19,18],[15,18],[11,18]] as const)p.jump(52.5,f,d);
  p.walk(74.5);p.jump(74.5,7,18);p.jump(74.5,3,18);
  p.tick(24,'jump');expect(p.feet()).toBeLessThan(0);
  expect(p.h.events.filter(e=>e==='djump').length).toBeGreaterThanOrEqual(10);
});
test('A mistimed leap on either shore drops to actual dry catch and retries with Double',()=>{
  for(const [x,dir,target] of [[63.5,'right',69.5],[69.5,'left',63.5]] as const){
    const p=fixture(frame,x,28,undefined,true);
    p.tick(6,dir,'jump');p.tick(18,dir);p.tick(55);
    p.stand(32);p.jump(target,28,18);p.stand(28);
  }
});

test.each([69.1875,69.5,69.8125])('right lip x%s admits the later genuine Double without falling into the catch',x=>{
  const p=fixture(frame,x,28,undefined,true);
  p.jump(63.5,28,22);
  p.stand(28);
  expect(Math.abs(p.cx()-63.5)).toBeLessThan(.3);
  expect(p.h.events.filter(e=>e==='djump')).toHaveLength(1);
});

test('the exact early reverse miss at x64.3125/f32 can be retried without relocation',()=>{
  const p=fixture(frame,69.5,28,undefined,true);
  const attempt=(second:number,holdEnd:number,limit:number)=>{
    p.tick(2);
    for(let i=0;i<limit;i++){
      const dx=63.5-p.cx();
      if(i>0&&p.player.onGround&&p.feet()===28&&Math.abs(dx)<.21)return i;
      const keys:Parameters<typeof mask>=Math.abs(dx)<.2?[]:[dx<0?'left':'right'];
      if(i<second-1||i>=second&&i<holdEnd)keys.push('jump');
      p.tick(1,...keys);
    }
    return -1;
  };
  expect(attempt(18,37,95)).toBe(-1);
  expect([p.cx(),p.feet(),p.player.onGround]).toEqual([64.3125,32,true]);
  expect(p.h.events.filter(e=>e==='djump')).toHaveLength(1);
  const retry=attempt(18,37,70);
  expect(retry).toBeGreaterThan(0);
  expect(retry).toBeLessThanOrEqual(64);
  p.stand(28);
  expect(Math.abs(p.cx()-63.5)).toBeLessThan(.21);
  expect(p.h.events.filter(e=>e==='djump')).toHaveLength(2);
});
