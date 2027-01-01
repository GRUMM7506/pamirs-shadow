import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import {chasmArchitecture} from '../src/gfx/expedition-chasm';
import type {SceneGlow} from '../src/gfx/scenery';
import {CrystalBug, Wisp} from '../src/game/entities/enemies';
import {Shot} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave} from '../src/game/save';
import {spawnEntity} from '../src/game/spawn';
import {CHASM_NOTES} from '../src/story/expedition-chasm';
import {CHASM_SENTRY as B,CHASM_VOLLEY as V} from '../src/world/chasm-route';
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

const authored:RoomDef={id:'k_chasm',zone:'caves',x:-4,y:13,w:4,h:2,footprint:['1111','0001'],rows:[]};
const bugDef={type:'enemy',kind:'cbug',...B};
function fixture(def=authored){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'en'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const s=newSave();s.flags[SOGD_PUBLIC]=1;
  const p=new Play(game,s,-1);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:vi.fn(),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('k_pool','save');
  p.def=def;p.map=new Tilemap(120,34);
  for(let x=22;x<55;x++)p.map.set(x,14,T.SOLID);
  for(let x=28;x<=36;x++)p.map.set(x,11,T.ONEWAY);
  for(let x=37;x<=48;x++)p.map.set(x,9,T.ONEWAY);
  const bug=spawnEntity(bugDef,p) as CrystalBug;
  p.ents=[bug];
  const pl=p.player;
  const place=(x:number,feet:number)=>{
    Object.assign(pl.body,{x:x*TILE-pl.body.w/2,y:feet*TILE-pl.body.h,vx:0,vy:0,rx:0,ry:0});
    pl.facing=1;
  };
  const ticks=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const shots=()=>p.ents.filter((e):e is Shot=>e instanceof Shot&&!e.dead);
  const tell=()=>{
    for(let i=0;i<150&&bug.windup===0;i++)ticks(1);
    expect(bug.windup).toBe(30);
  };
  place(33.95,14);ticks(3);
  return {p,s,input,bug,place,ticks,tell,shots};
}

test('the genuine lower encounter telegraphs with native light and wind pose before three physical shots',()=>{
  const j=fixture(),light=vi.spyOn(j.p.lightLayer,'add');
  expect(j.bug.chasmSentry).toBe(true);
  expect(j.bug.patrolRadius).toBe(8*TILE);
  j.bug.lights(j.p);expect(light).toHaveBeenLastCalledWith(j.bug.cx,j.bug.y,26,'#a88cff',.3);
  j.tell();
  j.bug.lights(j.p);expect(light).toHaveBeenLastCalledWith(j.bug.cx,j.bug.y,26,'#a88cff',.8);
  expect(j.bug.state).toBe(1);
  expect(j.bug.pose()).toBe(j.bug.lookKit.f.wind![0]);
  j.ticks(29);expect(j.shots()).toHaveLength(0);
  j.ticks(1);expect(j.shots()).toHaveLength(3);
  j.place(25.4,14);
  for(let i=0;i<80;i++){
    j.ticks(1);
    expect(j.shots().every(s=>s.cx>=V.west*TILE&&s.cx<=V.east*TILE&&s.cy>=V.ceiling*TILE)).toBe(true);
  }
  expect([j.p.hp,j.s.coins,j.s.collected]).toEqual([5,0,[]]);
});

test('an ordinary jump into the real overhead tread within the warning window prevents the volley and any warning through it',()=>{
  const j=fixture();
  j.tell();
  j.ticks(19,'jump'); // no Dash, Double Jump, or Light
  expect(j.p.player.bottom/TILE).toBeLessThan(11);
  const light=vi.spyOn(j.p.lightLayer,'add');
  const c={fillRect:vi.fn(),drawImage:vi.fn()} as unknown as CanvasRenderingContext2D;
  j.bug.renderEmit(c,j.p,160,100);j.bug.lights(j.p);
  expect(c.fillRect).not.toHaveBeenCalled();expect(light).not.toHaveBeenCalled();
  j.ticks(35);
  expect(j.p.player.bottom/TILE).toBe(11);
  expect(j.p.player.onGround).toBe(true);
  expect(j.shots()).toEqual([]);
  expect(j.p.hp).toBe(5);
  j.ticks(135);
  expect(j.bug.windup).toBe(0);
  expect(j.s.abilities).toEqual([]);
});

test('grounded shelter and a blocked line stay quiet; stepping back into the lower sightline restores the encounter',()=>{
  const j=fixture();
  j.place(53.5,14);j.ticks(150);
  expect(j.bug.windup).toBe(0);expect(j.shots().length).toBe(0);
  const wall={x:37*TILE,y:11*TILE,w:1,h:3*TILE,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(wall);
  j.place(40.8,14);j.ticks(20);
  expect(j.bug.windup).toBe(0);expect(j.shots().length).toBe(0);
  wall.active=false;
  j.ticks(4);expect(j.bug.windup).toBeGreaterThan(0);
  j.place(53.5,14);j.ticks(45);
  expect(j.shots().length).toBe(0);expect(j.p.hp).toBe(5);
});

test('exact anchor only; existing Pool and Glow enemy classes remain independent, Classic fires as before',()=>{
  const j=fixture();
  const away=spawnEntity({...bugDef,x:B.x-1},j.p) as CrystalBug;
  expect(away.chasmSentry).toBe(false);
  const other=fixture({...authored,id:'k_pool'});
  expect(other.bug.chasmSentry).toBe(false);
  expect(j.bug.coins).toBe(other.bug.coins);
  const nearGlow=fixture({...authored,id:'k_glow',x:-8,y:14,w:5,h:3,footprint:['11111','10010','10010']});
  const flier=spawnEntity({type:'enemy',kind:'wisp',x:34,y:7},nearGlow.p) as Wisp;
  expect(flier.grottoRoost).toBe(true);
  mode.expedition=false;
  try{
    const old=fixture();
    expect(old.bug.chasmSentry).toBe(false);
    old.place(33.95,11);
    old.tell(); // legacy aiming still includes higher treads
    old.ticks(30);
    expect(old.shots().length).toBeGreaterThan(0);
  }finally{mode.expedition=true;}
});

test('survey rail stops where real boards stop, lamps only sit over physical pads, and no hints mention a future area',()=>{
  const tiles=Array.from({length:34},()=>Array.from({length:120},()=>'.'));
  for(let x=28;x<=36;x++)tiles[11]![x]='=';
  for(let x=37;x<=48;x++)tiles[9]![x]='=';
  tiles[11]![25]='#';tiles[14]![53]='#';
  tiles[11]![29]='.'; // scratch editor deletes a tread: its old line must not float
  const room={...authored,rows:tiles.map(r=>r.join(''))};
  const paints:number[][]=[],glows:SceneGlow[]=[];
  const c={fillRect:(...r:number[])=>paints.push(r)} as unknown as CanvasRenderingContext2D;
  chasmArchitecture(room)!(c,glows);
  expect(paints.some(([x,y,w])=>x===28*TILE&&y===11*TILE+1&&w===TILE)).toBe(true);
  expect(paints.some(([x,y,w])=>x===29*TILE&&y===11*TILE+1&&w===TILE)).toBe(false);
  expect(glows.map(g=>[Math.floor(g.x/TILE),g.y+18])).toEqual([[25,11*TILE],[53,14*TILE]]);
  expect(chasmArchitecture({...room,id:'k_pool'})).toBeUndefined();
  expect(chasmArchitecture({...room,footprint:undefined})).toBeUndefined();
  for(const s of Object.values(CHASM_NOTES)){
    expect([s.text,s.textEn,s.textTg].every(line=>line.length>10)).toBe(true);
    expect([s.text,s.textEn,s.textTg].join('')).not.toMatch(/Glass|Стекл|шиша|secret|тайник/u);
  }
});
