import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { RescueWinch } from '../src/game/entities/pamir-relief';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { RELIEF_ROPE_FLAG } from '../src/world/expedition-relief-ledge';
import {
  makeReliefWinch, RELIEF_DONE_FLAG, RELIEF_OBSERVATORY_GATE, RELIEF_PULL_FRAMES, RELIEF_WINCH_LAYOUT as a,
  RELIEF_WINCH_MASK, reliefSledRise,
} from '../src/world/expedition-relief-winch';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.hoisted(() => {
  const sink: unknown = new Proxy(function () {}, {
    get: (_t,key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas ??= sink;
});

test('the authored 2×2 station has only the earned hatch unless paired with built neighbors',()=>{
  for(const flags of [[false,false,false,false],[true,false,false,false],[true,true,true,true]] as const){
    const [ledge,vane,shelter,star]=flags;
    const r=makeReliefWinch(...flags),{map,ents}=parseRoom(r),open=[];
    expect(r.footprint).toEqual(RELIEF_WINCH_MASK);
    expect(checkRoomShape(r)).toEqual([]);
    for(const d of boundaries(r))for(let i=0;i<d.length;i++){
      const x=d.x+(d.dy?i:0),y=d.y+(d.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y]);
    }
    expect(open.sort()).toEqual([
      ...(ledge?[13,14,15,16].map(x=>[x,33]):[]),
      ...(star?[13,14,15,16].map(x=>[x,0]):[]),
      ...(vane?[23,24,25,26,27].map(y=>[59,y]):[]),
      ...(shelter?[6,7,8,9,10].map(y=>[0,y]):[]),
    ].sort());
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual([
      ...(ledge?[RELIEF_ROPE_FLAG]:[]),...(vane?[RELIEF_DONE_FLAG]:[]),...(shelter?[RELIEF_DONE_FLAG]:[]),
      ...(star?[RELIEF_OBSERVATORY_GATE]:[]),
    ]);
    expect(ents.filter(e=>e.type==='rescueWinch').map(e=>[e.x,e.y])).toEqual([[...a.crank]]);
    expect(ents.some(e=>['secret','coins','save','shrine','enemy'].includes(e.type))).toBe(false);
    expect(map.get(27,31)).toBe(T.SOLID);
    expect(map.get(33,25)).toBe(T.ONEWAY);
    expect(map.get(35,25)).toBe(T.SOLID);
  }
});

function fixture(x:number,f:number,vane=false,shelter=false){
  const def=makeReliefWinch(true,vane,shelter);
  const player=new Player(),host=new TestHost(parseRoom(def).map);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(player,host,n,()=>mask(...keys));
  const feet=()=>player.bottom/TILE,cx=()=>player.cx/TILE;
  const stand=(f:number)=>expect([feet(),player.onGround,player.inWater],`x=${cx()} f=${feet()}`).toEqual([f,true,false]);
  const walk=(to:number,tol=.3)=>{
    for(let i=0;i<65;i++){
      const delta=to-cx();if(Math.abs(delta)<=tol)return;
      tick(Math.max(1,Math.min(75,Math.floor((Math.abs(delta)-tol)*6))),delta>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const place=(x:number,f:number)=>{
    player.place(x*TILE-player.body.w/2,f*TILE-player.body.h);
    player.body.vx=player.body.vy=0;
    tick(4);
  };
  place(x,f);
  return {def,player,host,feet,stand,tick,walk,place};
}

test('lower paired arrival has an ordinary dry step to the drum and a deliberate drop back (no Hook/Double)',()=>{
  const j=fixture(14.5,32);
  j.stand(32);
  j.tick(5,'jump');j.tick(28,'right','jump');j.tick(36);
  j.stand(31);j.walk(27.5);j.stand(31);
  j.walk(14.5);j.tick(14);j.stand(32);
  j.tick(2,'down','jump');j.tick(20);
  expect(j.player.y).toBeGreaterThan(33*TILE);
  expect(j.host.events.filter(e=>['hazard','deep','drown'].includes(e))).toEqual([]);
});

test('the actual receiving deck is accessible and the optional Vane support reaches its exact seam',()=>{
  const j=fixture(30.9,31,true);
  j.walk(35.5);j.stand(31);
  j.tick(5,'jump');j.tick(24,'right','jump');j.tick(35);
  j.stand(28);
  j.walk(57);j.stand(28);
  j.walk(48.7);
  j.tick(7,'jump');j.tick(18,'left','jump');j.tick(35);
  j.stand(25);
});

test('the winch requires saved rope and a grounded start, cancels without grants, then saves on one completed sled arrival',()=>{
  const j=fixture(27.5,31);
  const flags:Record<string,number>={}, saves:Record<string,number>[]=[], texts:string[]=[];
  const ctx={
    def:j.def, player:j.player, save:{flags}, input:j.host.input, modal:null,
    autosave:()=>saves.push({...flags}), toastMsg:(msg:string)=>texts.push(msg),
  };
  const p=ctx as unknown as Play;
  const ent=new RescueWinch(...a.crank);
  const step=(winch=ent, up=false)=>{
    j.host.input.feed(0);if(up)j.host.input.feed(mask('up'));
    winch.update(p);
  };
  step(ent,true);
  expect(ent.travel).toBe(0);expect(saves).toEqual([]);
  flags[RELIEF_ROPE_FLAG]=-1;step(ent,true);
  expect(ent.travel).toBe(0);expect(saves).toEqual([]);
  flags[RELIEF_ROPE_FLAG]=1;
  j.tick(1,'jump');step(ent,true);
  expect(ent.travel).toBe(0);
  j.tick(60);j.stand(31);step(ent,true);
  expect(ent.travel).toBe(1);
  for(let i=0;i<27;i++)step();
  expect(ent.sledFloor(false)).toBeLessThan(31*TILE);
  expect(ent.sledFloor(false)).toBeGreaterThan(25*TILE);
  expect(flags[RELIEF_DONE_FLAG]).toBeUndefined();
  const reloaded=new RescueWinch(...a.crank);
  expect(reloaded.travel).toBe(0);
  expect(reloaded.sledFloor(false)).toBe(30*TILE+9);
  j.walk(19);step();
  expect(ent.returning).toBe(true);
  const beforeLowering=ent.sledFloor(false);
  step();
  expect(ent.sledFloor(false)).toBeGreaterThan(beforeLowering);
  for(let i=0;i<RELIEF_PULL_FRAMES;i++)step();
  expect(ent.travel).toBe(0);expect(ent.returning).toBe(false);expect(saves).toEqual([]);
  j.walk(27.5);step(ent,true);
  for(let i=0;i<RELIEF_PULL_FRAMES-2;i++)step();
  expect(ent.travel).toBe(RELIEF_PULL_FRAMES-1);
  expect(ent.sledFloor(false)).toBe(a.arrival[2]*TILE+1);
  expect(flags[RELIEF_DONE_FLAG]).toBeUndefined();
  step();expect(ent.travel).toBe(RELIEF_PULL_FRAMES);
  expect(ent.sledFloor(true)).toBe(a.arrival[2]*TILE);
  expect(reliefSledRise(RELIEF_PULL_FRAMES)).toBe(89);
  expect(saves).toEqual([{[RELIEF_ROPE_FLAG]:1,[RELIEF_DONE_FLAG]:1}]);
  step(ent,true);step(reloaded,true);
  expect(saves).toHaveLength(1);expect(reloaded.travel).toBe(0);
  expect(texts.at(-1)).toMatch(/безопасности|дар амон|safe on the deck/i);
});

test('the new platform stair above the winch reaches the exact west shelter landing without Hook or Double',()=>{
  const j=fixture(27.5,31,true,true);
  for(const f of [29,26,23,20]){j.tick(36,'jump');j.tick(12);j.stand(f);}
  j.walk(25.25);
  j.tick(36,'jump');j.tick(12);j.stand(17);
  j.walk(24.5);
  for(const f of [14,11]){j.tick(36,'jump');j.tick(12);j.stand(f);}
  j.walk(2.5);j.stand(11);
});
