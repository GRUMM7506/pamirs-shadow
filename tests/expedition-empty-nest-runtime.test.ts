import { expect, test, vi } from 'vitest';
import { MOVE, TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';

import { TugaiNestBoar, TugaiNestPerch, TugaiNestTwigs } from '../src/game/entities/tugai-nest';
import { deserialize, newSave, serialize } from '../src/game/save';
import { TUGAI_NEST_REPAIRED, TUGAI_NEST_WORDS } from '../src/story/expedition-tugai-nest';
import { makeEmptyNest } from '../src/world/expedition-empty-nest';
import { EMPTY_NEST_LAYOUT as N, EMPTY_NEST_ROOM } from '../src/world/empty-nest-route';
import { SURVEY } from '../src/world/tugai-survey';
import { putRoom } from '../src/world/world';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});




const [sx,sy]=N.twigs,[px,py]=N.perch;
function fixture(save=newSave(),x:number=sx+.5,foot:number=sy+1){
  // Optional actor isolation. Real seam entry and return are exercised separately.
  putRoom(makeEmptyNest(true));
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),autosave=vi.fn();
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const load=(cx:number,f:number)=>p.loadRoom(EMPTY_NEST_ROOM,{x:cx*TILE-MOVE.hitboxW/2,y:f*TILE-MOVE.hitboxH});
  load(x,foot);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...keys));p.update();}};
  const twigs=()=>p.ents.find((e):e is TugaiNestTwigs=>e instanceof TugaiNestTwigs)!;
  const boar=()=>p.ents.find((e):e is TugaiNestBoar=>e instanceof TugaiNestBoar)!;
  const status=()=>[p.player.cx/TILE,p.player.bottom/TILE,p.player.body.vx,p.player.body.vy,p.player.onGround,
    twigs().carrying,twigs().losses,boar().phase,p.hp].join('/');
  const until=(go:()=>boolean,max:number,...keys:Action[])=>{
    for(let i=0;i<max&&!go();i++)tick(1,...keys);
    expect(go(),status()).toBe(true);
  };
  const on=(floor:number)=>p.player.onGround&&p.player.bottom===floor*TILE;
  return{p,save,load,tick,until,on,twigs,boar,status,autosave};
}

test('Real upper branches carry actual twigs to the dry perch; a fresh placement restores only its local bird once',()=>{
  const s=newSave(),prior={[SURVEY.quest]:2,[SURVEY.route]:1,t_split_shore_mark:1};
  Object.assign(s.flags,prior);
  s.abilities.push('double');
  s.coins=55;
  const a=fixture(s),{p,tick,until,on,twigs}=a;
  tick(5);
  tick(1,'up','attack');
  expect(twigs().carrying).toBe(false);
  tick(1);
  tick(1,'up');
  expect(twigs().carrying).toBe(true);
  expect(s.flags).toEqual(prior);
  expect(a.autosave).not.toHaveBeenCalled();
  // The first western ledge is three tiles higher, followed by a one-tile lip.
  until(()=>p.player.cx<65*TILE,40,'left');
  until(()=>p.player.cx<60.5*TILE&&on(22),65,'left','jump');
  until(()=>p.player.cx<50*TILE,95,'left');
  until(()=>p.player.cx<46*TILE&&on(21),68,'left','jump');
  until(()=>p.player.cx<21*TILE,215,'left');
  tick(10);
  // Ascend on three fixed upper-branch treads. One-way entry f11 is x19..20.
  for(const f of [20,17,14,11]){
    if(on(f))continue;
    tick(1);
    until(()=>on(f),70,'jump');
  }
  until(()=>Math.abs(p.player.cx/TILE-(px+.5))<=.55,30,'right');
  tick(5);
  expect(on(py+1),a.status()).toBe(true);
  expect(p.ents.some(e=>e instanceof TugaiNestPerch)).toBe(true);
  expect(s.flags).toEqual(prior);
  tick(1,'up');
  expect(p.toast?.text).toBe(TUGAI_NEST_WORDS.en.repaired);
  expect(twigs().carrying).toBe(false);
  expect(twigs().arrival).toBe(38);
  expect(s.flags).toEqual({...prior,[TUGAI_NEST_REPAIRED]:1});
  expect([s.coins,s.collected,s.abilities,p.hp,a.autosave.mock.calls.length]).toEqual([55,[],['double'],5,1]);
  tick(42);
  expect(twigs().arrival).toBe(0);
  const saved=fixture(deserialize(serialize(s)),px+.5,py+1);
  saved.tick(5);
  saved.tick(1,'up');
  expect(saved.twigs().arrival).toBe(0);
  expect(saved.save.flags).toEqual(s.flags);
  expect(saved.autosave).not.toHaveBeenCalled();
});

test('Deliberate lower fall drops carried twigs on a real harmless lower tread, before any old quest or reward',()=>{
  const s=newSave();
  s.abilities.push('double');
  const a=fixture(s),{p,tick,until,on,twigs}=a;
  tick(5);
  tick(1,'up');
  expect(twigs().carrying).toBe(true);
  until(()=>p.player.cx>=73.35*TILE&&on(28),90,'right');
  tick(8);
  tick(1,'down','jump');
  until(()=>on(31),50);
  expect(twigs().carrying).toBe(true);
  tick(1,'down','jump');
  until(()=>on(34),50);
  expect(twigs().carrying).toBe(false);
  expect(twigs().losses).toBe(1);
  expect(p.toast?.text).toBe(TUGAI_NEST_WORDS.en.lost);
  expect([p.hp,s.abilities,s.flags,a.autosave.mock.calls.length]).toEqual([5,['double'],{},0]);
});

test('Lower animal cannot damage on approach/tell; only an actual bounded charge hurts and makes no receipts',()=>{
  const a=fixture(newSave(),69.5,N.boarLane[2]),{p,tick,boar,until,save}=a;
  until(()=>boar().phase==='warning',9);
  for(let i=0;i<31;i++){
    expect(boar().touchDamage).toBe(0);
    expect(p.hp).toBe(5);
    tick(1);
  }
  expect(boar().phase).toBe('warning');
  tick(1);
  expect(boar().phase).toBe('charge');
  expect(boar().touchDamage).toBe(0);
  expect(p.hp).toBe(5);
  until(()=>p.hp<5,42);
  expect([p.hp,p.bossActive,save.flags,save.bosses,save.coins,a.autosave.mock.calls.length]).toEqual([4,null,{},[],0,0]);
  const [l,r]=N.boarLane;
  tick(60);
  expect(boar().x).toBeGreaterThanOrEqual(l*TILE);
  expect(boar().x+boar().w).toBeLessThanOrEqual((r+1)*TILE);
});

test('A late ordinary jump after the boar warning can avoid the actual charge without taking damage',()=>{
  const a=fixture(newSave(),69.5,N.boarLane[2]),{p,tick,boar,until,save}=a;
  until(()=>boar().phase==='warning',9);
  tick(27);
  expect(boar().phase).toBe('warning');
  expect(p.hp).toBe(5);
  tick(20,'jump');
  expect(boar().phase).toBe('charge');
  expect(p.player.bottom).toBeLessThan(N.boarLane[2]*TILE-12);
  expect(p.hp).toBe(5);
  until(()=>boar().phase==='recovery',60);
  expect([p.hp,save.deaths,save.flags,save.abilities]).toEqual([5,0,{},[]]);
});
