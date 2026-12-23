import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {previewOpenings} from '../src/world/preview-passages';
import {makeVault} from "../src/world/expedition-vault";
import {makeRest} from '../src/world/expedition-rest';
import {REST_ROOM,REST_LAYOUT as R,REST_GATE,isAuthoredRest} from '../src/world/rest-route';
import {openSeams,crossing} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {VAULT_LAYOUT as V,VAULT_WORKSHOP_OPEN} from "../src/world/vault-route";
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider | Collider[],wall=false,collar=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,wall?['wall']:[]);
  if(collar)openSeams(def,map);
  for(const s of seal?(Array.isArray(seal)?seal:[seal]):[])map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,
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

vi.mock('../src/world/world',()=>({
  roomAtCell:(x:number,y:number)=>x===-32&&y===-2?makeRest(true):undefined,
}));

const S=R.service;
const local=[{x:93,y:6,w:1,h:5},{x:24,y:12,w:4,h:1}];
type Walk=ReturnType<typeof fixture>;

function serviceWest(p:Walk){
  p.walk(110.5);p.stand(11);
  for(const f of [14,17,20,23,26])p.drop(f);
  p.walk(91.5);p.stand(26);
  for(const f of [24,22,19,16])p.jump(91.5,f);
  p.walk(55.5);p.stand(16);
  for(const f of [19,22,25,28,31])p.drop(f);
  p.walk(14.5);p.stand(31);
}
function serviceEast(p:Walk){
  p.walk(55.5);p.stand(31);
  for(const f of [28,25,22,19,16])p.jump(55.5,f);
  p.walk(91.5);p.stand(16);
  for(const f of [19,22,24,26])p.drop(f);
  p.walk(110.5);p.stand(26);
  for(const f of [23,20,17,14,11])p.jump(110.5,f);
  p.walk(115);p.stand(11);
}

test('164 only the witnessed recessed Rest mouth opens; both workshop latches use one proof',()=>{
  const r=makeRest(true),v=makeVault(true,true),old=makeRest(),{map,ents}=parseRoom(r);
  expect(isAuthoredRest(r)).toBe(true);
  expect([r.id,r.x,r.y,r.w,r.h,r.footprint]).toEqual([REST_ROOM,-32,-2,2,2,['10','11']]);
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[13,0,4,1,REST_GATE]]);
  for(const b of boundaries(r))for(let j=0;j<b.length;j++){
    const x=b.x+(b.dy?j:0),y=b.y+(b.dx?j:0);
    expect(r.rows[y]![x],x+','+y).toBe(y===0&&x>=13&&x<=16?'.':'#');
    expect(old.rows[y]![x]).toBe('#');
  }
  for(const mouth of [previewOpenings(v,r,0,2),previewOpenings(r,v,0,-1)]){
    expect(mouth).toHaveLength(3);
    expect(mouth.every(o=>o.gates.length===1&&o.gates[0]===REST_GATE)).toBe(true);
  }
  for(const [x,y] of [R.start,R.bench,R.shelf])
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.filter(e=>['save','enemy','coins','secret','npc','merchant'].includes(e.type))).toEqual([]);
  expect(ents.find(e=>e.type==='potterRest')).toEqual({type:'potterRest',x:22,y:10});
  expect(v.ents?.filter(e=>e.flag===VAULT_WORKSHOP_OPEN).map(e=>[e.x,e.y,e.w,e.h])).toEqual([[93,6,1,5],[24,12,4,1]]);
  expect(v.rows[11]!.slice(24,28)).toBe('====');
  expect(v.rows[12]!.slice(24,28)).toBe('....');
  expect(v.rows[14]!.slice(24,28)).toBe('====');
});

test('no owned cell cutout, grip sides, false niche, sighting support or old catch changes',()=>{
  const v=makeVault(true,true),old=makeVault(true);
  for(let y=0;y<v.rows.length;y++)for(let x=0;x<v.rows[y]!.length;x++)
    if(v.rows[y]![x]!==old.rows[y]![x])expect(v.footprint![Math.floor(y/17)]![Math.floor(x/30)],x+','+y).toBe('1');
  for(let y=6;y<=10;y++)expect(v.rows[y]!.slice(96,114)).toBe(old.rows[y]!.slice(96,114));
  for(let y=11;y<=22;y++)expect(v.rows[y]!.slice(96,105)).toBe(old.rows[y]!.slice(96,105));
  for(let x=S.gallery[0];x<=S.gallery[1];x++){
    expect(v.rows[14]![x]).toBe('.');
    expect(v.rows[15]![x]).toBe('.');
    expect(v.rows[16]![x]).toBe(x>=90&&x<=92||x>=54&&x<=57?'=':'#');
  }
  expect(v.rows[11]![V.challenge.aim[0]]).toBe('#');
  expect(v.rows[33]!.slice(13,17)).toBe('....');
});

test('real early Vault input traverses the dry underdeck, clears the actual recessed plane and returns from Rest',()=>{
  const def=makeVault(true,true),p=fixture(def,114.5,11,local,false,true);
  serviceWest(p);
  // Same matched one-tile collar and world-cell transition used by Play.
  expect(p.h.map.get(14,34)).toBe(T.EMPTY);
  let crossed=false;
  p.tick(1,'down','jump');
  for(let i=0;i<35;i++){
    const ox=p.player.cx,oy=p.player.cy;p.tick(1);
    const hit=crossing(def,ox,oy,p.player.cx,p.player.cy);
    if(hit){expect(hit).toEqual({side:'d',cx:-32,cy:-2});crossed=true;break;}
  }
  expect(crossed).toBe(true);
  const rest=fixture(makeRest(true),14.5,1.3125);
  rest.tick(38);rest.stand(3);
  for(const f of [5,8,11])rest.drop(f);
  rest.walk(22.5);rest.stand(11);rest.tick(80);rest.stand(11);
  rest.walk(14.5);
  for(const f of [8,5,3])rest.jump(14.5,f);
  let i=0;while(i++<30&&rest.player.bottom>=0)rest.tick(1,'jump');
  expect(rest.player.bottom).toBeLessThan(0);
  const {map}=parseRoom(def),w=rest.player.body.w,h=rest.player.body.h;
  openSeams(def,map);
  const ledge=ledgeOnMap(map,14.5*TILE-w/2,34*TILE-h-2,w,h,1);
  expect(ledge).toBeTruthy();
  expect([ledge!.x/TILE+w/(2*TILE),(ledge!.y+h)/TILE]).toEqual([14.5,31]);
  const back=fixture(def,14.5,31,local);
  serviceEast(back);
  expect(back.h.events).not.toContain('hazard');
});

test('both shut witnessed grates have safe no-kit return and lower workshop denial cannot clip or bypass',()=>{
  const def=makeVault(true,true),low=fixture(def,14.5,31,[...local,{x:13,y:33,w:4,h:1}]);
  low.drop(33);low.jump(14.5,31);
  low.walk(25.5);
  for(const f of [29,26,23,20,17])low.jump(25.5,f);
  low.tick(24,'jump');low.tick(25);low.stand(17);
  for(const f of [20,23,26,29,31])low.drop(f);
  serviceEast(low);
  const r=fixture(makeRest(true),14.5,3,{x:13,y:0,w:4,h:1});
  r.tick(24,'jump');r.tick(24);r.stand(3);
  for(const f of [5,8,11])r.drop(f);
  r.walk(22.5);r.stand(11);
});

test('prior paired native Wall contacts and exact left aiming stance still work',()=>{
  const p=fixture(makeVault(true,true),99.5,11,undefined,true);
  p.tick(1);p.tick(1,'down','jump');p.tick(20,'left');
  expect([p.cx(),p.feet(),p.player.wallDir,p.player.onGround]).toEqual([97.3125,16.0625,-1,false]);
  p.tick(45,'right','jump');
  expect([p.cx(),p.feet(),p.player.wallDir,p.player.onGround]).toEqual([103.6875,15.1875,1,false]);
  p.tick(1,'right');p.tick(18,'right','jump');p.tick(1,'right');p.tick(27,'right','jump');
  p.walk(106.5);p.tick(18);p.stand(11);p.tick(1,'left');
  expect(p.player.facing).toBe(-1);
  expect(Math.abs(p.cx()-106.5)).toBeLessThan(1.3);
  expect(p.h.events.filter(e=>e==='walljump')).toHaveLength(3);
});

test('same opened workshop traverses both passages and its old quench steps with ordinary jumps',()=>{
  const p=fixture(makeVault(true,true),94.5,11);
  p.walk(88.5);p.stand(11);p.walk(81);p.tick(16);p.stand(13);
  p.walk(68.4);p.jump(65.5,11);p.walk(50);p.tick(18);p.stand(14);
  p.walk(39.6);p.jump(37.5,11);p.walk(25.5);p.stand(11);
  for(const f of [14,17,20,23,26,29,31])p.drop(f);
  p.walk(18.5);p.stand(31);p.walk(25.5);
  for(const f of [29,26,23,20,17,14,11])p.jump(25.5,f);
  p.walk(42.5);p.tick(18);p.stand(14);p.walk(51.6);p.jump(54.5,11);p.walk(71);p.tick(17);p.stand(13);
  p.walk(83.4);p.jump(85.5,11);p.walk(96);p.stand(11);
});
