import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {previewOpenings} from '../src/world/preview-passages';
import {makeKiln} from "../src/world/expedition-kiln";
import {makeWaterGauge,waterGauge,WATER_GAUGE_LAYOUT as W} from "../src/world/expedition-water-gauge";
import {KILN_ROOM,KILN_LAYOUT as K,KILN_GATE,isAuthoredKiln} from "../src/world/kiln-route";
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

test('165 has only the opposing Light-gated threshold and keeps its future roof actual stone',()=>{
  const d=makeKiln(true),stored=makeKiln(),{map,ents}=parseRoom(d),g=makeWaterGauge(true);
  expect(isAuthoredKiln(d)).toBe(true);
  expect([d.id,d.x,d.y,d.w,d.h,d.footprint]).toEqual([KILN_ROOM,-36,-10,3,2,['111','010']]);
  for(const b of boundaries(d))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(d.rows[y]![x],x+','+y).toBe(x===89&&y>=6&&y<=10?'.':'#');
    expect(stored.rows[y]![x]).toBe('#');
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[89,6,1,5,KILN_GATE]]);
  expect(ents.find(e=>e.type==='kilnTrial')).toEqual({type:'kilnTrial',x:73,y:10});
  expect(ents.filter(e=>['save','npc','enemy','heart','coins','amulet'].includes(e.type))).toEqual([]);
  for(const [x,y] of [K.start,K.gong,K.cancel,K.stamp,K.lower.staging]){
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
  for(const open of [previewOpenings(g,d,-1,1),previewOpenings(d,g,3,0)]) {
    expect(open).toHaveLength(4);
    expect(open.every(o=>o.gates.length===1&&o.gates[0]===KILN_GATE)).toBe(true);
  }
});

test('Gauge footprint, old lower bell, currents, breathing mouth, rope, Scale and Stone are untouched',()=>{
  const d=makeWaterGauge(true),{map,ents}=parseRoom(d);
  expect(ents.filter(e=>!(e.type==='gate'&&e.x===0))).toEqual(waterGauge.ents);
  for(let y=0;y<d.rows.length;y++)for(let x=0;x<d.rows[y]!.length;x++)if(d.rows[y]![x]!==waterGauge.rows[y]![x]){
    expect(d.footprint![Math.floor(y/17)]![Math.floor(x/30)]).toBe('1');
    expect((x<=9&&y>=23&&y<=27)||(x===10&&y>=25&&y<=27)||(x>=11&&x<=15&&y===28)).toBe(true);
  }
  for(let x=0;x<=13;x++)expect(map.get(x,28)).toBe(T.SOLID);
  for(let x=14;x<=15;x++)expect(map.get(x,28)).toBe(T.ONEWAY);
  for(let x=0;x<=10;x++)for(let y=25;y<=27;y++)expect(map.get(x,y)).toBe(T.EMPTY);
  expect(map.get(W.upperBell[4],31)).toBe(T.WATER);
  expect(map.get(14,31)).toBe(T.SOLID);
});

test('old upper bell can actually climb to the hard new dry lip and settle back before the water',()=>{
  const d=makeWaterGauge(true),p=fixture(d,14.5,31);
  p.jump(12.5,28);p.stand(28);p.walk(2.5);p.stand(28);
  p.tick(30,'left');p.stand(28);expect(p.cx()).toBeLessThan(0);
  const back=fixture(d,2.5,28);
  back.walk(14.05);back.stand(28);expect(back.cx()).toBeGreaterThan(14.32);back.drop(31);
  expect(back.player.inWater).toBe(false);
  const locked=fixture(d,3.5,28,{x:0,y:23,w:1,h:5});
  locked.tick(100,'left');locked.stand(28);expect(locked.cx()).toBe(1.3125);
  locked.walk(14.05);locked.stand(28);expect(locked.cx()).toBeGreaterThan(14.32);locked.drop(31);
});

test('real low-air Swim recovers in the same dry bell and normal jumps then reach the dry Kiln lip',()=>{
  const d=makeWaterGauge(true),p=fixture(d,15.5,34,undefined,true);
  p.player.air=45;
  p.tick(35,'up');
  expect(p.feet()).toBeLessThan(32);
  expect(p.player.air).toBeGreaterThan(45);
  p.tick(8,'left');p.tick(25);
  p.walk(14.5);p.stand(31);
  p.jump(p.cx(),28);p.stand(28);p.walk(3.5);p.stand(28);
  expect(p.player.inWater).toBe(false);
  expect(p.h.events).not.toContain('drown');
});

test('Kiln is safe when unstarted and the ordinary lower refuge returns both ways',()=>{
  const d=makeKiln(true),p=fixture(d,84.5,11),L=K.lower;
  p.walk(73.5);p.stand(11);p.walk(52.5);p.jump(52.5,8);
  p.walk(47);p.tick(18);p.stand(11);
  p.walk(37.5);p.stand(11);p.tick(50);p.stand(11);
  for(const f of [14,17,20,L.floor])p.drop(f);
  p.walk(45.5);p.stand(23);p.walk(57.5);
  for(const f of [20,17,14,11])p.jump(57.5,f);
  for(const f of [14,17,20,23])p.drop(f);
  p.walk(37.5);p.stand(23);
  for(const f of [20,17,14,11])p.jump(37.5,f);
  p.walk(84.5);p.stand(11);p.tick(65,'right');
  expect(p.cx()).toBeGreaterThan(90);
  const locked=fixture(d,85.5,11,{x:89,y:6,w:1,h:5});
  locked.tick(100,'right');locked.stand(11);expect(locked.cx()).toBe(88.6875);
  locked.walk(79.5);locked.stand(11);
});
