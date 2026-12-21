import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import {FannAirBubbles} from '../src/game/entities/fann-air-bubbles';
import {Bubbles,Current} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import {spawnEntity} from '../src/game/spawn';
import {FANN_AIR_COPY} from '../src/story/expedition-fann-air';
import {FANN_AIR_EMITTER as B} from '../src/world/fann-air-pockets';
import {FANN_ECHO_FLAG} from '../src/world/fann-echo';
import type {RoomDef} from '../src/world/room';
import {SOGD_PUBLIC} from '../src/world/sogd-evacuation';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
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

const airRoom:RoomDef={id:'k_fann_air',zone:'caves',x:-17,y:23,w:4,h:2,footprint:['1111','0001'],rows:[]};
const em={type:'fannAirBubbles',...B};
function fixture({swim=true,room=airRoom}={}){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const s=newSave();s.flags[SOGD_PUBLIC]=s.flags[FANN_ECHO_FLAG]=1;
  if(swim)s.abilities.push('swim');
  const p=new Play(game,s,-1),autosave=vi.fn();
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave,hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('k_fann_drain','save');
  p.def=room;p.map=new Tilemap(120,34);
  // Locally model the two genuine neighboring approaches and a breathing
  // bell; the actual room boundary geometry is tested independently.
  for(let x=97;x<=111;x++){
    p.map.set(x,30,T.SOLID);
    for(let y=24;y<=29;y++)p.map.set(x,y,T.WATER);
    if(x<=99||x>=110)for(let y=20;y<24;y++)p.map.set(x,y,T.WATER);
  }
  for(let x=100;x<=109;x++){
    p.map.set(x,19,T.SOLID);
    if(x<103||x>106)p.map.set(x,24,T.SOLID);
  }
  for(let y=20;y<24;y++){p.map.set(100,y,T.SOLID);p.map.set(109,y,T.SOLID);}
  for(let x=84;x<116;x++)p.map.set(x,11,T.SOLID);
  const bubbles=spawnEntity(em,p) as FannAirBubbles;
  const c=new Current(97,27,15,2,.45,null,null,true);
  p.ents=bubbles?[bubbles,c]:[c];
  const pl=p.player;
  const place=(x:number,feet:number)=>{
    Object.assign(pl.body,{x:x*TILE-pl.body.w/2,y:feet*TILE-pl.body.h,vx:0,vy:0,rx:0,ry:0});
    pl.facing=1;
  };
  const ticks=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  if(swim)place(104.5,28.2);else place(88,11);
  ticks(4);autosave.mockClear();
  return {p,s,input,bubbles,c,place,ticks,autosave,pl};
}
const worldBubbles=(emitter:FannAirBubbles)=>(emitter as unknown as {bubbles:readonly {x:number;y:number;age:number}[]}).bubbles;

test('authored bubble column begins wet, moves, disappears at the actual mouth, and is quiet when drained',()=>{
  const j=fixture();j.ticks(42);
  const first=worldBubbles(j.bubbles);
  expect(first.length).toBeGreaterThan(0);
  expect(first.every(b=>j.p.map.at(b.x,b.y)===T.WATER)).toBe(true);
  const prior=first.map(b=>b.y);
  j.ticks(6);
  expect(worldBubbles(j.bubbles).some(b=>prior.some(y=>y>b.y))).toBe(true);
  for(let i=0;i<95;i++){
    j.ticks(1);
    expect(worldBubbles(j.bubbles).every(b=>b.y>24*TILE&&j.p.map.at(b.x,b.y-1)===T.WATER)).toBe(true);
  }
  expect(worldBubbles(j.bubbles).every(b=>b.age<75)).toBe(true);
  const drawn=vi.fn(),canvas={fillRect:drawn} as unknown as CanvasRenderingContext2D;
  j.bubbles.renderEmit(canvas,j.p,j.bubbles.x,j.bubbles.y);
  expect(drawn).toHaveBeenCalled();
  expect(drawn.mock.calls.every(([x,y])=>j.p.map.at(x,y)===T.WATER)).toBe(true);
  for(let y=24;y<=29;y++)j.p.map.set(104,y,T.EMPTY);
  j.ticks(40);drawn.mockClear();
  j.bubbles.renderEmit(canvas,j.p,j.bubbles.x,j.bubbles.y);
  expect(worldBubbles(j.bubbles)).toHaveLength(0);
  expect(drawn).not.toHaveBeenCalled();
  expect(j.autosave).not.toHaveBeenCalled();
});

test('actual roof and active shutters top bubbles, no emission when body sees water through solid rock',()=>{
  const j=fixture();
  const shutter={x:B.x*TILE,y:25.5*TILE,w:TILE,h:1,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(shutter);j.ticks(80);
  expect(worldBubbles(j.bubbles).length).toBeGreaterThan(0);
  expect(worldBubbles(j.bubbles).every(b=>b.y>shutter.y+shutter.h)).toBe(true);
  shutter.active=false;j.p.map.set(104,25,T.SOLID);j.ticks(60);
  expect(worldBubbles(j.bubbles).every(b=>b.y>26*TILE)).toBe(true);
  j.place(101.4,24);j.ticks(3);
  j.p.map.set(103,24,T.SOLID);j.p.map.set(103,25,T.SOLID);j.p.map.set(103,26,T.SOLID);
  const blank=vi.fn();
  j.bubbles.renderEmit({fillRect:blank} as unknown as CanvasRenderingContext2D,j.p,30,80);
  expect(blank).not.toHaveBeenCalled();
});

test('real low air falls under collision; ordinary Swim into the exact dry mouth gains actual +6 with wet feet, then refills',()=>{
  const stuck=fixture();
  stuck.place(101.5,28.2);stuck.pl.air=130;
  stuck.ticks(23,'up');
  const covered=stuck.pl;
  expect(stuck.p.map.at(covered.cx,covered.y+2)).toBe(T.WATER);
  expect(covered.air).toBe(107);
  expect(stuck.p.hp).toBe(5);
  const j=fixture();
  j.place(104.5,28.2);j.pl.air=130;
  let min=130,gainedAt=-1;
  for(let i=0;i<100&&gainedAt<0;i++){
    const before=j.pl.air;j.ticks(1,'up');min=Math.min(min,j.pl.air);
    if(j.pl.air>before){
      gainedAt=i;
      expect(j.p.map.at(j.pl.cx,j.pl.y+2)).toBe(T.EMPTY);
      expect(j.pl.inWater).toBe(true);
      expect(j.pl.air-before).toBe(6);
    }
  }
  expect(gainedAt).toBeGreaterThan(10);
  expect(min).toBeGreaterThan(50);
  expect(min).toBeLessThan(120);
  // Surface jump onto the real dry lip; staying over the open mouth
  // without a stroke can drop the body back into the water.
  j.ticks(1,'left','jump');
  for(let i=0;i<55&&j.pl.cx/TILE>102.15;i++)j.ticks(1,'left');
  j.ticks(9);
  expect(j.pl.onGround,`x=${j.pl.cx/TILE},f=${j.pl.bottom/TILE},air=${j.pl.air}`).toBe(true);
  expect(j.pl.inWater).toBe(false);
  const beforeDry=j.pl.air;j.ticks(1);
  expect(j.pl.air-beforeDry).toBe(10);
  j.ticks(80);
  expect(j.pl.air).toBe(600);
  expect(j.p.hp).toBe(5);expect(j.s.flags.k_fann_drain_latch).toBeUndefined();
  expect(j.s.coins).toBe(0);expect(j.s.collected).toEqual([]);
  expect(j.autosave).not.toHaveBeenCalled();
});

test('no hidden drift when feet are wet but current sample center is dry; unrelated Classic/current and Siphon unchanged',()=>{
  const j=fixture();
  const broadened=new Current(97,22,15,7,.45,null,null,true);
  j.p.ents.push(broadened); // deliberately ask the same volume for dry and wet samples
  j.place(104.5,24.35);j.ticks(2);
  expect(j.pl.inWater).toBe(true);
  expect(j.p.map.at(j.pl.cx,j.pl.cy)).toBe(T.EMPTY);
  expect(j.p.map.at(j.pl.cx,j.pl.bottom-1)).toBe(T.WATER);
  expect(j.p.current(j.pl.cx,j.pl.cy)).toBe(0);
  expect(j.p.current(j.pl.cx,j.pl.bottom-1)).toBe(.45);
  expect(j.p.sustainedSwimCurrent).toBe(false);
  const old=fixture({room:{...airRoom,id:'k_fann_drain'}});
  expect(old.bubbles).toBeNull();
  old.p.ents.push(new Current(97,22,15,7,.45));
  expect(old.p.current(j.pl.cx,j.pl.cy)).toBe(.45);
  expect(old.p.sustainedSwimCurrent).toBe(false);
  mode.expedition=false;
  try{
    const classic=fixture();
    expect(classic.bubbles).toBeNull();
    const b=spawnEntity({type:'bubbles',...B,w:1},classic.p) as Bubbles;
    const original=vi.spyOn(classic.p.parts,'spawn');
    classic.p.map.set(B.x,B.y,T.EMPTY);b.t=11;b.update(classic.p);
    expect(original).toHaveBeenCalledTimes(1); // untouched legacy animation
  }finally{mode.expedition=true;}
});

test('exact authored emitter only; shorts signs are neutral and no newer destination is announced',()=>{
  const j=fixture({swim:false});
  j.place(88,11);j.ticks(35,'right');
  expect(j.pl.onGround).toBe(true);expect(j.pl.inWater).toBe(false);
  expect(j.s.abilities).toEqual([]);expect(j.p.hp).toBe(5);
  expect(spawnEntity({...em,x:105},j.p)).toBeNull();
  for(const line of Object.values(FANN_AIR_COPY)){
    expect([line.text,line.textTg,line.textEn].every(text=>text.length>20)).toBe(true);
    expect([line.text,line.textTg,line.textEn].join('')).not.toMatch(/Bolt|Negative|засов|изнанк|тайник|калид/iu);
  }
});
