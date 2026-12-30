import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import {setHeroSkin} from '../src/gfx/hero';
import {FannTrail} from '../src/game/entities/fann-trail';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnExtra} from '../src/game/spawnextra';
import {spawnEntity} from '../src/game/spawn';
import {RIM_COPY,trailFaultJournal} from '../src/story/expedition-trail-fault';
import {promptLabel} from '../src/ui/labels';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {FAULT_RIM as R} from '../src/world/trail-fault-rim';
import type {RoomDef} from '../src/world/room';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.mock('../src/ui/labels',async original=>({
  ...await original<typeof import('../src/ui/labels')>(),promptLabel:vi.fn(),
}));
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

const room:RoomDef={id:'k_trail_fault',zone:'caves',x:-27,y:12,w:3,h:3,footprint:['110','011','010'],rows:[]};
const spec={type:'fannTrail',part:'rim',...R};
const refill={type:'crystal',x:45,y:R.y};
function fixture(save=eligible(),lang:Lang='en',def=room){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('k_trail_marks','save');
  p.def=def;
  p.map=new Tilemap(90,51);
  for(let x=17;x<56;x++){
    p.map.set(x,16,T.SOLID);
    p.map.set(x,45,T.SOLID);
    if(x>=38&&x<=53)for(let y=39;y<=44;y++)p.map.set(x,y,T.WATER);
  }
  const prop=spawnExtra(spec,p) as FannTrail,crystal=spawnEntity(refill,p)!;
  p.ents=[prop,crystal];
  const player=p.player;
  const place=(x:number,feet=16)=>{
    Object.assign(player.body,{x:x*TILE-player.body.w/2,y:feet*TILE-player.body.h,vx:0,vy:0,rx:0,ry:0});
    player.facing=1;
  };
  const ticks=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  place(34.55);ticks(3);
  return {p,input,save,recorded,prop,place,ticks};
}
function eligible(){
  const s=newSave();s.abilities.push('light','swim');Object.assign(s.flags,{[F.quest]:1,[F.chalk]:1});return s;
}
function activeSightBar(j:ReturnType<typeof fixture>){
  const wall={x:34.25*TILE,y:13*TILE,w:1,h:TILE*3,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(wall);return wall;
}

test('consecutive 7+dark never reads; 8 credits only transient sight, no carry through reload',()=>{
  const j=fixture();
  const toast=vi.spyOn(j.p,'toastMsg');
  j.ticks(7,'light');j.prop.update(j.p);
  expect(toast).not.toHaveBeenCalledWith(RIM_COPY.en.glimpse,expect.any(String));
  j.ticks(1);j.ticks(7,'light');
  expect(toast).not.toHaveBeenCalledWith(RIM_COPY.en.glimpse,expect.any(String));
  j.ticks(1,'light');
  expect(toast).toHaveBeenLastCalledWith(RIM_COPY.en.glimpse,expect.any(String));
  expect(j.save.flags[F.rim]).toBeUndefined();
  expect(j.recorded).toEqual([]);
  const loaded=fixture(deserialize(serialize(j.save)));
  loaded.place(39);loaded.ticks(35);
  expect(loaded.save.flags[F.rim]).toBeUndefined();
  expect(loaded.recorded).toEqual([]);
  j.ticks(35,'right'); // stay in room and move to the verified ledge with the light released
  expect(j.p.lighting).toBe(false);
  expect(j.save.flags[F.rim]).toBe(1);
  expect(j.recorded.map(deserialize).map(s=>s.flags)).toEqual([{[F.quest]:1,[F.chalk]:1,[F.rim]:1}]);
  expect(j.save.flags['boss:dark']).toBeUndefined();
  expect(j.save.flags['talk:v3']).toBeUndefined();
  expect(j.save.flags['song:dark']).toBeUndefined();
});

test('neither partial-body edge, airborne movement, the lower pool nor one-way board is a physical proof',()=>{
  const j=fixture();j.ticks(8,'light');
  for(const x of [38.12,39.88]){
    j.place(x);j.ticks(8);expect(j.save.flags[F.rim]).toBeUndefined();
  }
  j.place(39,14.6);j.ticks(3);expect(j.p.player.onGround).toBe(false);
  expect(j.save.flags[F.rim]).toBeUndefined();
  j.place(39,42);j.ticks(7);expect(j.p.player.inWater).toBe(true);
  expect(j.save.flags[F.rim]).toBeUndefined();
  j.p.map.set(38,16,T.ONEWAY);j.place(39);j.ticks(8);
  expect(j.save.flags[F.rim]).toBeUndefined();
  j.p.map.set(38,16,T.SOLID);
  j.p.map.set(38,15,T.WATER);j.place(39);j.ticks(4);
  expect(j.save.flags[F.rim]).toBeUndefined();
  j.p.map.set(38,15,T.EMPTY);j.place(39);j.ticks(4);
  expect(j.save.flags[F.rim]).toBe(1);
  expect(j.recorded).toHaveLength(1);
});

test.each(['ru','tg','en'] as const)('%s: needed scheme/chalk, LoS blocks glows and prompts, old proof replays no reward',lang=>{
  const j=fixture(eligible(),lang),label=vi.mocked(promptLabel),toast=vi.spyOn(j.p,'toastMsg');
  const wall=activeSightBar(j);
  const ctx={
    fillStyle:'',globalAlpha:1,save:vi.fn(),restore:vi.fn(),fillRect:vi.fn(),
    beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),stroke:vi.fn(),
  } as unknown as CanvasRenderingContext2D;
  label.mockClear();j.prop.render(ctx,j.p,55,72);j.ticks(15,'light');
  expect(label).not.toHaveBeenCalled();
  expect(toast).not.toHaveBeenCalledWith(RIM_COPY[lang].glimpse,expect.any(String));
  wall.active=false;
  j.ticks(1);j.save.routeGuidance='explore';label.mockClear();j.prop.render(ctx,j.p,55,72);
  expect(label).not.toHaveBeenCalled();
  j.save.routeGuidance='hints';j.prop.render(ctx,j.p,55,72);
  expect(label).toHaveBeenLastCalledWith(j.p,63,32,RIM_COPY[lang].pale,null);
  j.save.flags[F.chalk]=0;j.ticks(12,'light');
  expect(toast).not.toHaveBeenCalledWith(RIM_COPY[lang].glimpse,expect.any(String));
  j.save.flags[F.chalk]=1;j.save.flags[F.quest]=-1;j.ticks(12,'light');
  expect(toast).not.toHaveBeenCalledWith(RIM_COPY[lang].glimpse,expect.any(String));
  j.save.flags[F.quest]=2;j.ticks(8,'light');
  expect(toast).toHaveBeenLastCalledWith(RIM_COPY[lang].glimpse,expect.any(String));
  j.place(39);j.ticks(4);
  expect(toast).toHaveBeenLastCalledWith(RIM_COPY[lang].read,expect.any(String));
  const restored=fixture(deserialize(j.recorded[0]!),lang);
  restored.place(39);restored.ticks(35,'light');
  const light=vi.spyOn(restored.p.lightLayer,'add');
  const cover={x:38.5*TILE,y:14*TILE,w:1,h:2*TILE,oneWay:false,active:true,dx:0,dy:0};
  restored.p.map.solids.push(cover);
  restored.place(37.5);restored.ticks(1);
  restored.prop.lights(restored.p);
  expect(light).not.toHaveBeenCalled();
  cover.active=false;
  restored.prop.lights(restored.p);
  expect(light).toHaveBeenCalled();
  expect(restored.recorded).toEqual([]);
  expect(restored.save.flags[F.rim]).toBe(1);
});

test('zero ordinary fuel can recharge from actual same-face crystal, and real Star aura remains valid',()=>{
  const j=fixture(),toast=vi.spyOn(j.p,'toastMsg');
  j.p.light=0;j.ticks(26,'light');
  expect(toast).not.toHaveBeenCalledWith(RIM_COPY.en.glimpse,expect.any(String));
  j.place(44);j.ticks(4);j.ticks(4,'attack');j.ticks(25);
  expect(j.p.light).toBeGreaterThan(.8);
  j.place(34.55);j.ticks(3);j.ticks(8,'light');
  expect(toast).toHaveBeenLastCalledWith(RIM_COPY.en.glimpse,expect.any(String));
  const s=eligible();s.abilities=['swim'];
  try{
    setHeroSkin('star');
    const star=fixture(s);
    const st=vi.spyOn(star.p,'toastMsg');
    star.p.light=0;
    star.ticks(8);
    expect(st).toHaveBeenLastCalledWith(RIM_COPY.en.glimpse,expect.any(String));
    expect(star.input.down('light')).toBe(false);
    expect(star.save.abilities).toEqual(['swim']);
    star.place(39);star.ticks(4);
    expect(star.save.flags[F.rim]).toBe(1);
  }finally{setHeroSkin('courier');}
});

test('Classic legacy rim still surveys independently of authored chalk; no dialogue/mover files changed',()=>{
  mode.expedition=false;
  try{
    const s=eligible();
    s.flags[F.chalk]=0;
    const old=fixture(s);activeSightBar(old);
    const toast=vi.spyOn(old.p,'toastMsg');
    old.ticks(9,'light');
    expect(toast).toHaveBeenLastCalledWith(expect.stringContaining('Блик выдаёт'),expect.any(String));
    old.place(39);old.ticks(5);
    expect(old.save.flags[F.rim]).toBe(1);
  }finally{mode.expedition=true;}
  const j=fixture();
  expect(spawnExtra({...spec,x:R.x+1},j.p)).toBeNull();
  expect(spawnExtra({...spec,part:'mirror'},j.p)).toBeNull();
});

test('journal honours existing chalk/rim even if future Rope/Mirror flags are imported but mouths still stone',()=>{
  const previous=getRoom(room.id);
  // The sealed 112 situation remains a regression after a real Mirror is linked.
  putRoom({...room,rows:Array.from({length:51},()=> '#'.repeat(90))});
  try{
    for(const lang of ['ru','tg','en'] as const){
      const s=eligible();
      s.flags[F.aligned]=1;s.flags[F.rope]=1;
      expect(trailFaultJournal(s,lang)).toBe(RIM_COPY[lang].approach);
      s.flags[F.rim]=1;
      expect(trailFaultJournal(s,lang)).toBe(RIM_COPY[lang].logged);
      s.routeGuidance='explore';
      expect(trailFaultJournal(s,lang)).toBe(RIM_COPY[lang].known);
    }
  }finally{if(previous)putRoom(previous);}
});
