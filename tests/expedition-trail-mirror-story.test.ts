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
import {TRAIL_MIRROR_COPY,trailMirrorJournal} from '../src/story/expedition-trail-mirror';
import {promptLabel} from '../src/ui/labels';
import {FANN_TRAIL as F} from '../src/world/fann-trail';
import {MIRROR_EMITTER as M,MIRROR_RECEIVERS as D,TRAIL_MIRROR as A} from '../src/world/trail-mirror-ray';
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

const room:RoomDef={id:'k_trail_mirror',zone:'caves',x:-28,y:15,w:3,h:2,footprint:['111','001'],rows:[]};
const spec={type:'fannTrail',part:'mirror',...A};
const refill={type:'crystal',x:65,y:26};
type MirrorState={angle:number;reflectionT:number};
function eligible(){
  const s=newSave();s.abilities.push('light','swim');Object.assign(s.flags,{[F.quest]:1,[F.chalk]:1,[F.rim]:1});return s;
}
function fixture(save=eligible(),lang:Lang='en',def=room){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('k_trail_fault','save');
  p.def=def;p.map=new Tilemap(90,34);
  for(let x=38;x<58;x++)p.map.set(x,11,T.SOLID);
  for(let x=62;x<82;x++)p.map.set(x,27,T.SOLID);
  const prop=spawnExtra(spec,p) as FannTrail,crystal=spawnEntity(refill,p)!;
  p.ents=[prop,crystal];
  const pl=p.player;
  const place=(x:number,feet=11)=>{
    Object.assign(pl.body,{x:x*TILE-pl.body.w/2,y:feet*TILE-pl.body.h,vx:0,vy:0,rx:0,ry:0});
    pl.facing=1;
  };
  const ticks=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const turn=()=>{ticks(1,'up');ticks(2);};
  const check=()=>{ticks(2,'light');ticks(1,'light','up');};
  place(48.4);ticks(3);
  const state=prop as unknown as MirrorState;
  const toast=vi.spyOn(p,'toastMsg');
  return {p,input,save,recorded,prop,state,place,ticks,turn,check,toast};
}

function painting(j:ReturnType<typeof fixture>){
  const strokes:string[]=[];
  const c={
    fillStyle:'',globalAlpha:1,save:vi.fn(),restore:vi.fn(),beginPath:vi.fn(),arc:vi.fn(),fill:vi.fn(),
    moveTo:vi.fn(),lineTo:vi.fn(),stroke:vi.fn(),
    fillRect(){strokes.push(c.fillStyle);},
  };
  j.prop.render(c as unknown as CanvasRenderingContext2D,j.p,160,100);
  return strokes;
}

test.each(['ru','tg','en'] as const)('%s: three native detents and two wrong physical reflections, then exactly one save',lang=>{
  const j=fixture(eligible(),lang),copy=TRAIL_MIRROR_COPY[lang];
  expect(j.state.angle).toBe(0);
  j.check();
  expect(j.toast).toHaveBeenLastCalledWith(copy.wet,expect.any(String));
  expect(j.state.reflectionT).toBe(54);
  expect(j.save.flags[F.aligned]).toBeUndefined();
  j.ticks(2);j.turn();j.check();
  expect(j.state.angle).toBe(1);
  expect(j.toast).toHaveBeenLastCalledWith(copy.single,expect.any(String));
  expect(j.save.flags[F.aligned]).toBeUndefined();
  j.ticks(2);j.turn();
  expect(j.state.angle).toBe(2);
  j.ticks(3,'light'); // pointing the beam alone makes no save
  expect(j.save.flags[F.aligned]).toBeUndefined();
  expect(painting(j)).toContain('#b8ece1');
  j.ticks(1,'light','up');
  expect(j.toast).toHaveBeenLastCalledWith(copy.aligned,expect.any(String));
  expect(j.recorded.map(deserialize).map(s=>s.flags)).toEqual([{[F.quest]:1,[F.chalk]:1,[F.rim]:1,[F.aligned]:1}]);
  j.ticks(1);
  expect(painting(j)).not.toContain('#b8ece1'); // no permanent beam when the charog is extinguished
  const restored=fixture(deserialize(j.recorded[0]!),lang);
  restored.turn();restored.check();
  expect(restored.recorded).toEqual([]);
  expect(restored.save.flags[F.aligned]).toBe(1);
  expect(painting(restored)).toContain('#b8ece1'); // old persisted alignment is effectively position 2
  expect(j.save.flags[F.rope]).toBeUndefined();
  expect(j.save.coins).toBe(0);
});

test('empty Light does not rotate or check; a real hit refills and an interrupted detent is nonpersistent',()=>{
  const j=fixture();
  j.turn();j.turn();expect(j.state.angle).toBe(2);
  const other=fixture(deserialize(serialize(j.save)));
  expect(other.state.angle).toBe(0);
  other.turn();other.turn();other.turn();expect(other.state.angle).toBe(0);
  j.p.light=0;j.check();
  expect(j.toast).toHaveBeenLastCalledWith(TRAIL_MIRROR_COPY.en.empty,expect.any(String));
  expect(j.state.angle).toBe(2);expect(j.state.reflectionT).toBe(0);
  expect(j.save.flags[F.aligned]).toBeUndefined();
  j.place(64.4,27);j.ticks(4);j.ticks(4,'attack');j.ticks(20);
  expect(j.p.light).toBeGreaterThan(.8);
  j.place(48.4);j.ticks(4);j.check();
  expect(j.save.flags[F.aligned]).toBe(1);
});

test('true Star ambient alone at the solved angle rotates and does not check, and an unowned ability is not inherited',()=>{
  try{
    setHeroSkin('star');
    const s=eligible();s.abilities=['swim'];const j=fixture(s);
    j.turn();j.turn();expect(j.state.angle).toBe(2);
    j.ticks(5);
    expect(j.p.lighting).toBe(true);
    expect(j.input.down('light')).toBe(false);
    expect(painting(j)).not.toContain('#b8ece1');
    j.check();
    expect(j.toast).toHaveBeenLastCalledWith(TRAIL_MIRROR_COPY.en.needLight,expect.any(String));
    expect(j.save.flags[F.aligned]).toBeUndefined();
    j.ticks(2);j.turn();
    expect(j.state.angle).toBe(0);
    expect(j.save.flags[F.aligned]).toBeUndefined();
    s.abilities.push('light');j.turn();j.turn();j.check();
    expect(j.save.flags[F.aligned]).toBe(1);
  }finally{setHeroSkin('courier');}
});

test('true grounded close body and unobstructed outgoing ray matter, not Explore or a hidden third control',()=>{
  const j=fixture(),labels=vi.mocked(promptLabel);
  j.save.routeGuidance='explore';
  j.input.setDevice('touch');labels.mockClear();painting(j);
  expect(labels).toHaveBeenLastCalledWith(j.p,168,73,TRAIL_MIRROR_COPY.en.touchTurn,null);
  j.ticks(3,'light');painting(j);
  expect(labels).toHaveBeenLastCalledWith(j.p,168,73,TRAIL_MIRROR_COPY.en.touchTest,null);
  j.ticks(2);
  const fromX=A.x*TILE+M.x,fromY=A.y*TILE+M.y;
  const bodyLine={x:fromX+6,y:fromY-8,w:1,h:24,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(bodyLine);labels.mockClear();painting(j);j.turn();
  expect(labels).not.toHaveBeenCalled();expect(j.state.angle).toBe(0);
  bodyLine.active=false;
  j.place(48.4,9.5);j.turn();expect(j.state.angle).toBe(0);
  j.place(52);j.ticks(4);j.turn();expect(j.state.angle).toBe(0);
  j.place(48.4);j.ticks(4);j.turn();j.turn();
  const target=D[2];
  const stop={x:fromX+(target.x-M.x)/2,y:fromY+(target.y-M.y)/2-5,w:1,h:10,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(stop);
  j.check();
  expect(j.toast).toHaveBeenLastCalledWith(TRAIL_MIRROR_COPY.en.blocked,expect.any(String));
  expect(j.state.reflectionT).toBe(0);expect(j.recorded).toEqual([]);
  expect(painting(j)).not.toContain('#b8ece1');
  stop.active=false;
  j.p.map.set(Math.floor((A.x*TILE+target.x)/TILE),Math.floor((A.y*TILE+target.y)/TILE),T.SOLID);
  j.check();expect(j.recorded).toEqual([]);
  j.p.map.set(Math.floor((A.x*TILE+target.x)/TILE),Math.floor((A.y*TILE+target.y)/TILE),T.EMPTY);
  j.check();expect(j.save.flags[F.aligned]).toBe(1);
});

test('both previous canonical proofs are necessary; Classic still uses the original interaction',()=>{
  for(const lacking of [F.chalk,F.rim]){
    const s=eligible();s.flags[lacking]=-1;
    const j=fixture(s);
    j.turn();j.check();
    expect(j.toast).toHaveBeenLastCalledWith(TRAIL_MIRROR_COPY.en.missing,expect.any(String));
    expect(j.state.angle).toBe(0);
    expect(s.flags[F.aligned]).toBeUndefined();
  }
  mode.expedition=false;
  try{
    const old=fixture();
    old.turn();old.turn();old.check();
    expect(old.save.flags[F.aligned]).toBe(1);
    expect(old.toast).toHaveBeenLastCalledWith(expect.stringContaining('Закрепи верёвку'),expect.any(String));
  }finally{mode.expedition=true;}
});

test('imported alignment and even Rope flag do not make journal promise a currently sealed neighbor',()=>{
  const previous=getRoom(room.id);
  putRoom({...room,rows:Array.from({length:34},()=> '#'.repeat(90))});
  try{
    const s=eligible();s.flags[F.aligned]=1;s.flags[F.rope]=1;
    for(const lang of ['ru','tg','en'] as const){
      s.routeGuidance='help';
      expect(trailMirrorJournal(s,lang)).toBe(TRAIL_MIRROR_COPY[lang].logged);
      s.routeGuidance='explore';
      expect(trailMirrorJournal(s,lang)).toBe(TRAIL_MIRROR_COPY[lang].known);
    }
  }finally{if(previous)putRoom(previous);}
});
