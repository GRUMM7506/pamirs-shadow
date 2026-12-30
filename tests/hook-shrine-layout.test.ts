import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { Shrine } from '../src/game/entities/items';
import type { Play } from '../src/game/play';
import { Player, type Ability } from '../src/game/player';
import { expeditionHookLesson } from '../src/story/expedition-hook';
import { abilityModal } from '../src/ui/dialog';
import {
  HOOK_SHRINE_LAYOUT as a, HOOK_SHRINE_MASK, HOOK_SHRINE_GATE, hookShrineUnlocked, makeHookShrine,
} from '../src/world/expedition-hook-shrine';
import { WATCH_ROUTE as W } from '../src/world/pamir-watch-route';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,run,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.mock('../src/ui/dialog',()=>({abilityModal:vi.fn(()=>({done:false})),DialogModal:class {}}));

test('067 exact atlas footprint, paired lower seam only, no premature Glacier or Relief',()=>{
  for(const paired of [false,true]){
    const d=makeHookShrine(paired),{map,ents}=parseRoom(d);
    expect([d.x,d.y,d.w,d.h,d.footprint]).toEqual([12,-5,3,3,HOOK_SHRINE_MASK]);
    expect(checkRoomShape(d)).toEqual([]);
    const open=[];
    for(const b of boundaries(d))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)open.push([x,y,map.get(x,y)]);
    }
    expect(open).toEqual(paired?[13,14,15,16].map(x=>[x,50,T.EMPTY]):[]);
    expect(ents.filter(e=>e.type==='gate').map(e=>e.flag)).toEqual(paired?[HOOK_SHRINE_GATE]:[]);
    expect(ents.filter(e=>e.type==='shrine')).toEqual([
      {type:'shrine',x:a.altar[0],y:a.altar[1],ability:'hook',need:W.ready},
    ]);
    for(const xy of [a.start,a.altar])expect(map.get(xy[0],xy[1]+1)).toBe(T.SOLID);
    expect(map.get(a.practice[0],a.practice[1]-1)).toBe(T.EMPTY);
    expect(map.get(44,4)).toBe(T.SOLID);
    expect(ents.some(e=>['coins','save','lever','secret','enemy'].includes(e.type))).toBe(false);
  }
});

function fixture(x:number,f:number,abilities:Ability[]=[]){
  const p=new Player(),h=new TestHost(parseRoom(makeHookShrine(true)).map,abilities);
  const tick=(n:number,...keys:Parameters<typeof mask>)=>run(p,h,n,()=>mask(...keys));
  const feet=()=>p.bottom/TILE,cx=()=>p.cx/TILE;
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<55;i++){
      const d=to-cx();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(62,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');tick(7);
    }
    throw Error('walk '+to+' from '+cx()+' / '+feet());
  };
  const stand=(f:number)=>expect([feet(),p.onGround,p.inWater],`x=${cx()}`).toEqual([f,true,false]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);tick(4);
  return {p,h,tick,stand,feet,cx,walk};
}

test('ordinary jumps reach the altar, ordinary drops return through the paired bottom, no Hook or Double',()=>{
  const j=fixture(15.5,48);
  j.stand(48);
  for(let f=45;f>=12;f-=3){
    j.tick(38,'jump');j.tick(10);j.stand(f);
  }
  j.walk(16.6,.21);j.tick(8,'jump');j.tick(26,'right','jump');j.tick(36);j.stand(11);
  j.walk(31.5);j.stand(11);
  j.walk(16.6);j.tick(24);j.stand(15);
  j.walk(15.5);
  for(let f=18;f<=48;f+=3){
    j.tick(2,'down','jump');j.tick(25);j.stand(f);
  }
  j.tick(2,'down','jump');j.tick(20);
  expect(j.p.bottom).toBeGreaterThan(51*TILE);
  expect(j.h.events.filter(e=>['djump','hook','hazard'].includes(e))).toEqual([]);
});

test('native altar grants Hook once only with ready plus real Dark, centered on dry solid ground',async()=>{
  const def=makeHookShrine(true),j=fixture(31.5,11);
  const state={
    def,rush:false,player:j.p,
    save:{flags:{} as Record<string,number>,bosses:[] as string[],abilities:j.h.abilities,coins:29,collected:['old']},
    has:(ability:Ability)=>j.h.has(ability),modal:null,game:{settings:{lang:'en'}},
    autosave:vi.fn(),shake:vi.fn(),parts:{burst:vi.fn()},rng:{},
  };
  const p=state as unknown as Play;
  const altar=new Shrine(a.altar[0],a.altar[1],'hook',p,W.ready);
  altar.onTouch(p);
  state.save.flags[W.ready]=1;altar.onTouch(p);
  expect(state.save.abilities).toEqual([]);
  state.save.bosses=['dark'];state.save.flags[W.ready]=-1;altar.onTouch(p);
  expect(state.save.abilities).toEqual([]);
  state.save.flags[W.ready]=1;
  expect(hookShrineUnlocked({...state.save,bosses:[],flags:{[W.ready]:1,'boss:dark':1}})).toBe(true);
  j.tick(1,'jump');altar.onTouch(p);expect(state.save.abilities).toEqual([]);
  j.tick(55);
  j.walk(32.6,.18);altar.onTouch(p);expect(state.save.abilities).toEqual([]);
  j.walk(31.5,.18);j.stand(11);altar.onTouch(p);altar.onTouch(p);
  expect(state.save).toMatchObject({abilities:['hook'],coins:29,collected:['old'],flags:{[W.ready]:1}});
  expect(state.autosave).toHaveBeenCalledTimes(1);
  await vi.waitFor(()=>expect(abilityModal).toHaveBeenCalledWith(p,'hook',{...expeditionHookLesson.en,tapAdvance:true}));
  expect(new Shrine(a.altar[0],a.altar[1],'hook',p,W.ready).taken).toBe(true);
});

test('the practice ring accepts the real Dash input only with owned Hook and returns to a dry floor',()=>{
  const j=fixture(39.5,11,['hook']);
  const ring={x:(a.practice[0]+.5)*TILE,y:(a.practice[1]+.5)*TILE,active:true};
  j.h.anchors=()=>[ring];
  expect(j.p.aimAnchor(j.h)).toEqual(ring);
  j.tick(1,'dash');
  expect(j.p.state).toBe('hook');
  j.tick(100);
  j.stand(11);
  expect(j.h.events).toContain('hook');
});
