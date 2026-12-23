import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {previewOpenings} from '../src/world/preview-passages';
import {makeLine} from "../src/world/expedition-line";
import {makeVault} from "../src/world/expedition-vault";
import {VAULT_ROOM,VAULT_LAYOUT as V,VAULT_GATE,VAULT_WORKSHOP_OPEN,isAuthoredVault} from "../src/world/vault-route";
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,wall=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,wall?['wall']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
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

test('163 exact reciprocal witness gate, sealed Rest and local workshop independent',()=>{
  const d=makeVault(true),old=makeVault(),line=makeLine(true,true,true,true),{map,ents}=parseRoom(d);
  expect(isAuthoredVault(d)).toBe(true);
  expect([d.id,d.x,d.y,d.w,d.h,d.footprint]).toEqual([VAULT_ROOM,-32,-4,4,3,['1111','1101','0001']]);
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([
    [93,6,1,5,VAULT_WORKSHOP_OPEN],[119,6,1,5,VAULT_GATE],
  ]);
  for(const b of boundaries(d))for(let j=0;j<b.length;j++){
    const x=b.x+(b.dy?j:0),y=b.y+(b.dx?j:0);
    expect(d.rows[y]![x],x+','+y).toBe(x===119&&y>=6&&y<=10?'.':'#');
    expect(old.rows[y]![x]).toBe('#');
  }
  const [r,z,y]=V.rest;
  for(let x=r;x<=z;x++)expect(map.get(x,y)).toBe(T.SOLID);
  for(const mouths of [previewOpenings(line,d,-1,0),previewOpenings(d,line,4,0)]) {
    expect(mouths).toHaveLength(4);
    expect(mouths.every(o=>o.gates.length===1&&o.gates[0]===VAULT_GATE)).toBe(true);
  }
  expect(ents.find(e=>e.type==='vaultWorkshop')).toMatchObject({x:106,y:10});
  for(const [x,y] of [V.start,V.station,V.workshop,V.quench.bench])
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.find(e=>e.type==='sign'&&e.x===18&&e.y===30)).toMatchObject({wall:true});
});

test('old Line rail lip and sightings unaltered; only the separate west spine is excavated',()=>{
  const old=makeLine(true,true,true),live=makeLine(true,true,true,true),A=V.lineApproach;
  for(let y=0;y<live.rows.length;y++)for(let x=0;x<live.rows[y]!.length;x++)if(live.rows[y]![x]!==old.rows[y]![x]){
    expect(live.footprint![Math.floor(y/17)]![Math.floor(x/30)]).toBe('1');
    expect(y>=6&&y<=10&&x<=26||x>=A.span[0]&&x<=A.span[1]&&y>=11&&y<31).toBe(true);
  }
  expect(live.ents?.filter(e=>!(e.type==='gate'&&e.x===0))).toEqual(old.ents);
  expect(live.rows[33]).toBe(old.rows[33]);
});

test('ordinary no-kit Line west crest reaches the physical exit and retraces to the old Rail deck',()=>{
  const d=makeLine(true,true,true,true),p=fixture(d,24.5,31);
  for(const f of [...V.lineApproach.treads].reverse())p.jump(24.5,f);
  p.walk(2.5);p.stand(11);p.tick(30,'left');p.stand(11);expect(p.cx()).toBeLessThan(0);
  const back=fixture(d,2.5,11);
  back.walk(24.5);back.stand(11);back.tick(75);back.stand(11);
  for(const f of [14,17,20,23,26,29,31])back.drop(f);
  back.walk(14.5);back.stand(31);back.tick(70);back.stand(31);
  const shut=fixture(d,4.5,11,{x:0,y:6,w:1,h:5});
  shut.tick(110,'left');shut.stand(11);expect(shut.cx()).toBe(1.3125);
  shut.walk(24.5);for(const f of [14,17,20,23,26,29,31])shut.drop(f);
});

test('plain Vault entry can look and leave without Wall, Light or optional shutter',()=>{
  const d=makeVault(true),p=fixture(d,117.5,11,{x:93,y:6,w:1,h:5});
  p.walk(106.5);p.stand(11);
  p.walk(95);p.stand(11);p.tick(40,'left');p.stand(11);
  expect(p.cx()).toBe(94.3125);
  p.walk(115);p.stand(11);p.tick(40,'right');p.stand(11);expect(p.cx()).toBeGreaterThan(120);
  const {map}=parseRoom(d);
  // True stone backs the decoy, but both body rows of the lower lane are clear.
  for(let x=111;x<=113;x++)for(let y=6;y<=10;y++)expect(map.get(x,y)).toBe(y<=8?T.SOLID:T.EMPTY);
  for(let x=96;x<=106;x++)expect(map.get(x,8)).toBe(T.EMPTY);
});

test('missed challenge drops on a dry catch and climbs every ordinary step, no Wall needed',()=>{
  const p=fixture(makeVault(true),100.5,11);
  for(const f of [14,17,20,22])p.drop(f);
  for(const f of [20,17,14,11])p.jump(100.5,f);
  p.walk(106.5);p.stand(11);
});

test('real Wall input touches both distinct walls continuously, then hops out to the left aim stand',()=>{
  const p=fixture(makeVault(true),99.5,11,undefined,true);
  p.tick(1);p.tick(1,'down','jump');p.tick(20,'left');
  expect([p.cx(),p.feet(),p.player.wallDir,p.player.onGround]).toEqual([97.3125,16.0625,-1,false]);
  p.tick(45,'right','jump');
  expect([p.cx(),p.feet(),p.player.wallDir,p.player.onGround]).toEqual([103.6875,15.1875,1,false]);
  p.tick(1,'right');p.tick(18,'right','jump');
  expect([p.player.wallDir,p.feet()]).toEqual([1,12.125]);
  p.tick(1,'right');p.tick(27,'right','jump');
  p.walk(106.5);p.tick(18);p.stand(11);
  p.tick(1,'left');
  expect(p.player.facing).toBe(-1);
  expect(Math.abs(p.cx()-106.5)).toBeLessThan(1.30);
  expect(p.h.events.filter(e=>e==='walljump')).toHaveLength(3);
});

test('opened workshop reaches its working terraces and actual quiet quench bed, then retreats',()=>{
  const p=fixture(makeVault(true),94.5,11);
  p.walk(88.5);p.stand(11);p.walk(81);p.tick(16);p.stand(13);
  p.walk(68.4);p.jump(65.5,11);
  p.walk(50);p.tick(18);p.stand(14);
  p.walk(39.6);p.jump(37.5,11);p.walk(25.5);p.stand(11);
  for(const f of [14,17,20,23,26,29,31])p.drop(f);
  p.walk(18.5);p.stand(31);p.walk(25.5);
  for(const f of [29,26,23,20,17,14,11])p.jump(25.5,f);
  p.walk(42.5);p.tick(18);p.stand(14);
  p.walk(51.6);p.jump(54.5,11);p.walk(71);p.tick(17);p.stand(13);
  p.walk(83.4);p.jump(85.5,11);p.walk(96);p.stand(11);
});
