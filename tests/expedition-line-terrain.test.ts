import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {previewOpenings} from '../src/world/preview-passages';
import {makeLine} from "../src/world/expedition-line";
import {makeYard,yard,YARD} from "../src/world/expedition-yard";
import {makeRail,rail,RAIL} from "../src/world/expedition-rail";
import {makeHomeStairs,homeStairs,STAIRS_LAYOUT} from "../src/world/expedition-home-stairs";
import {LINE_ROOM,LINE_LAYOUT as L,LINE_YARD_GATE,LINE_RAIL_GATE,LINE_HOME_GATE,isAuthoredLine} from "../src/world/line-route";
import {ledgeOnMap} from '../src/world/ledge';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,swim=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,swim?['swim']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      if(!swim)expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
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

test('162 exact Line boundaries, six reciprocal gate faces, real dry assembly',()=>{
  const d=makeLine(true,true,true),closed=makeLine(),{map,ents}=parseRoom(d);
  expect(isAuthoredLine(d)).toBe(true);
  expect([d.id,d.x,d.y,d.w,d.h,d.footprint]).toEqual([LINE_ROOM,-28,-4,6,2,['111000','111110']]);
  const faces=[[149,23,1,5,LINE_YARD_GATE],[13,33,4,1,LINE_RAIL_GATE],[73,0,4,1,LINE_HOME_GATE]] as const;
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual(faces);
  for(const b of boundaries(d))for(let j=0;j<b.length;j++){
    const x=b.x+(b.dy?j:0),y=b.y+(b.dx?j:0);
    const open=faces.some(([l,t,w,h])=>x>=l&&x<l+w&&y>=t&&y<t+h);
    expect(d.rows[y]![x],x+','+y).toBe(open?'.':'#');
    expect(closed.rows[y]![x]).toBe('#');
  }
  for(const [x,y] of [L.station,L.slate,L.starts.yard,L.starts.rail,L.starts.home]){
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
  for(const [x,y] of L.slits)expect(map.get(x,y)).toBe(T.EMPTY);
  const yy=makeYard(true),rr=makeRail(true),hh=makeHomeStairs(true);
  for(const [from,to,i,j,n,gate] of [
    [yy,d,-1,0,4,LINE_YARD_GATE],[d,yy,5,1,4,LINE_YARD_GATE],
    [rr,d,0,-1,3,LINE_RAIL_GATE],[d,rr,0,2,3,LINE_RAIL_GATE],
    [hh,d,1,3,3,LINE_HOME_GATE],[d,hh,2,-1,3,LINE_HOME_GATE],
  ] as const){
    const mouths=previewOpenings(from,to,i,j);
    expect(mouths).toHaveLength(n);
    expect(mouths.every(m=>m.gates.length===1&&m.gates[0]===gate)).toBe(true);
  }
});

test('Yard high route preserves deliberate east drop to the same untouched +26 cache',()=>{
  const d=makeYard(true),p=fixture(d,2.5,11);
  p.walk(5.5);p.stand(11);p.jump(5.5,8);
  p.walk(15.2);p.stand(8);p.walk(18);p.tick(19);p.stand(14);
  p.walk(16.4);p.jump(15.5,11);p.jump(15.5,8);
  p.walk(5.5);p.stand(8);p.walk(2.5);p.stand(11);
  const hidden=fixture(d,15.5,8);
  hidden.walk(12.2);hidden.stand(8);hidden.drop(11);
  hidden.walk(9);hidden.stand(11);
  expect(hidden.h.map.get(9,10)).toBe(T.FAKE);
  for(const prefix of ['coins:','secret:'])
    expect(d.ents?.find(e=>e.key===prefix+YARD.cache)).toEqual(yard.ents?.find(e=>e.key===prefix+YARD.cache));
});

test('ordinary Line platforms can be reached and retraced across three lower banks',()=>{
  const d=makeLine(true,true,true),p=fixture(d,19.5,31);
  p.walk(30.3);p.jump(32,28);p.walk(50.5);p.jump(54.2,26);
  p.walk(74.5);p.stand(27);
  p.walk(94.5);p.stand(28);p.walk(123.4);p.jump(125.5,26);
  p.walk(145.5);p.stand(28);p.walk(131.2);p.jump(129.2,26);
  p.walk(95.5);p.stand(28);p.walk(89.1);p.jump(87.5,27);
  p.walk(70.4);p.jump(68.5,26);p.walk(30.5);p.tick(18);p.stand(31);
  p.walk(14.5);p.stand(31);p.tick(80);p.stand(31);
  p.tick(1,'down','jump');p.tick(24);
  expect(p.player.y).toBeGreaterThanOrEqual(34*TILE);
});

test('home receiver and closed/open roof use real dry reversible supports',()=>{
  const d=makeLine(true,true,true),p=fixture(d,74.5,1.3125);
  p.tick(28);p.stand(3);p.tick(60);p.stand(3);
  for(const f of [6,9,12,15,18,21,24,27])p.drop(f);
  for(const f of [24,21,18,15,12,9,6,3])p.jump(74.5,f);
  let i=0;while(i++<30&&p.player.bottom>=0)p.tick(1,'jump');
  expect(p.player.bottom).toBeLessThan(0);
  const w=p.player.body.w,h=p.player.body.h,stairs=parseRoom(makeHomeStairs(true)).map;
  const perch=ledgeOnMap(stairs,44.5*TILE-w/2,stairs.ph-h-2,w,h,1);
  expect(perch).toBeTruthy();
  expect([perch!.x/TILE+w/(2*TILE),(perch!.y+h)/TILE]).toEqual([44.5,46]);
  expect(stairs.solidRect(perch!.x,perch!.y,w,h)).toBe(false);
  const locked=fixture(d,74.5,3,{x:73,y:0,w:4,h:1});
  locked.tick(24,'jump');locked.tick(22);locked.stand(3);
  for(const f of [6,9,12,15,18,21,24,27])locked.drop(f);
});

test('isolated Rail roof shaft goes both ways and the old Daylight chute is identical',()=>{
  const d=makeRail(true),p=fixture(d,22.5,45);
  for(const f of [...L.railShaft.treads].reverse())p.jump(22.5,f);
  p.walk(14.5);p.stand(9);p.jump(14.5,6);p.jump(14.5,3);
  let i=0;while(i++<26&&p.player.bottom>=0)p.tick(1,'jump');
  expect(p.player.bottom).toBeLessThan(0);
  const down=fixture(d,14.5,1.3125);
  down.tick(25);down.stand(3);down.drop(6);down.drop(9);
  down.walk(22.5);for(const f of [12,15,18,21,24,27,30,33,36,39,42,45])down.drop(f);
  expect(d.rows[50]).toBe(rail.rows[50]);
  for(const y of [45,46,47,48,49,50])expect(d.rows[y]!.slice(10,21)).toBe(rail.rows[y]!.slice(10,21));
  expect(d.ents?.find(e=>e.type==='gate'&&e.y===50&&e.x===RAIL.daylightMouth)).toEqual(rail.ents?.find(e=>e.type==='gate'&&e.y===50&&e.x===RAIL.daylightMouth));
});

test('Stairs has a real controlled low-air exit and recovers from a closed lower shutter',()=>{
  const d=makeHomeStairs(true),p=fixture(d,44.5,43,{x:43,y:50,w:4,h:1});
  p.tick(70);p.stand(43);
  for(const f of [46,48,50])p.drop(f);
  for(const f of [48,46,43])p.jump(44.5,f);
  const wet=fixture(d,47.5,43,undefined,true);
  wet.player.air=45;
  wet.tick(18,'left');wet.tick(12);
  expect(wet.cx()).toBeLessThan(46.4);
  expect(wet.player.inWater).toBe(false);
  expect(wet.player.air).toBeGreaterThan(45);
  expect(d.ents?.filter(e=>e.y!==50)).toEqual(homeStairs.ents);
  for(let y=0;y<d.rows.length;y++)for(let x=0;x<d.rows[y]!.length;x++)if(d.rows[y]![x]!==homeStairs.rows[y]![x])
    expect(x>=43&&x<=46&&y>=40).toBe(true);
  expect(d.rows[STAIRS_LAYOUT.pin.y+1]![STAIRS_LAYOUT.pin.x]).toBe('#');
});
