import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import {AuthoredCaveChock,AuthoredCaveDeck} from '../src/game/entities/authored-cave-brace';
import {CaveBrace} from '../src/game/entities/cave-brace';
import {RockSpawner} from '../src/game/entities/mech';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnExtra} from '../src/game/spawnextra';
import {promptLabel} from '../src/ui/labels';
import {CAVE_BRACE,DRIP_BRACE} from '../src/world/cave-brace';
import type {RoomDef} from '../src/world/room';
import {mask} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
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

const {chock:A,deck:B,rockMouth:R}=DRIP_BRACE;
// Local fixture deliberately contains no seams, secret or enemies. Actual routes
// and encounter are tested separately. Input, player, combat and objects run natively.
const authored:RoomDef={id:'k_drip',zone:'caves',x:-10,y:11,w:4,h:2,footprint:['1111','0001'],rows:[]};
function fixture(save=newSave(),lang:Lang='ru') {
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1), recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('c_roof','save');
  p.def=authored;
  p.map=new Tilemap(120,34);
  for(let x=0;x<120;x++)if(x<B.x||x>=B.x+B.width)p.map.set(x,B.y,T.SOLID);
  const chock=spawnExtra({type:'caveBrace',...A,authored:true},p) as AuthoredCaveChock;
  const span=spawnExtra({type:'caveBrace',...B,authored:true,span:true},p) as AuthoredCaveDeck;
  const rocks=new RockSpawner(R.x,R.y,R.width,95,CAVE_BRACE);
  p.ents=[chock,span,rocks];
  const player=p.player;
  const hero=(x:number,foot=B.y)=>{
    Object.assign(player.body,{x:x*TILE-player.body.w/2,y:foot*TILE-player.body.h,vx:0,vy:0,rx:0,ry:0});
    player.facing=1;
  };
  hero(A.x-0.55);
  const ticks=(n:number,...actions:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}
  };
  ticks(3);
  return {p,input,save,recorded,chock,span,rocks,hero,ticks};
}

test('from the dry bank real side Attack releases only the canonical flag, stops the emitter and spans the visible gap',()=>{
  const j=fixture();
  const plank=j.p.map.solids[0]!;
  expect(j.chock).toBeInstanceOf(AuthoredCaveChock);
  expect(j.span).toBeInstanceOf(AuthoredCaveDeck);
  expect(plank).toMatchObject({x:B.x*TILE,y:B.y*TILE,w:B.width*TILE,active:false,oneWay:true});
  expect(j.p.player.onGround).toBe(true);
  j.rocks.t=95;
  j.rocks.update(j.p);
  expect(j.p.ents).toHaveLength(4);
  // No access to puzzle reward is created by observation, held Up or passive Light.
  j.save.abilities.push('light');j.p.light=3;j.ticks(50,'up','light');
  expect(j.save.flags[CAVE_BRACE]).toBeUndefined();
  j.ticks(2);
  j.hero(A.x-2.9);j.ticks(3,'attack');j.ticks(25);
  expect(j.save.flags[CAVE_BRACE]).toBeUndefined();
  j.hero(A.x-.55);j.ticks(3);
  const before={...j.save.flags};
  j.p.light=0;
  j.ticks(2,'attack');
  expect(j.save.flags).toEqual({...before,[CAVE_BRACE]:1});
  expect(j.recorded.map(deserialize).map(s=>s.flags[CAVE_BRACE])).toEqual([1]);
  expect(plank.active).toBe(false);
  const count=j.p.ents.length;
  j.rocks.t=190;j.rocks.update(j.p);
  expect(j.p.ents).toHaveLength(count);
  j.ticks(28);
  expect(plank.active).toBe(true);
  j.ticks(2,'attack');j.ticks(20);
  expect(j.recorded).toHaveLength(1);
  expect(j.save.coins).toBe(0);
  const resumed=fixture(deserialize(j.recorded[0]!));
  expect(resumed.p.map.solids[0]?.active).toBe(true);
  expect(resumed.recorded).toEqual([]);
  expect(resumed.save.collected).toEqual([]);
});

test('left/wrong aim, midair, cast, Pogo and a solid obstruction cannot release the chock',()=>{
  const j=fixture();
  j.p.player.facing=-1;j.ticks(2,'attack');j.ticks(28);
  expect(j.save.flags[CAVE_BRACE]).toBeUndefined();
  j.hero(A.x-.55);j.ticks(5,'jump');j.ticks(2,'attack');j.ticks(35);
  expect(j.save.flags[CAVE_BRACE]).toBeUndefined();
  j.save.abilities.push('pogo');j.hero(A.x-.55);j.ticks(15,'jump');j.ticks(12,'down','attack');j.ticks(30);
  expect(j.save.flags[CAVE_BRACE]).toBeUndefined();
  j.p.light=3;j.hero(A.x-1.6);j.ticks(3);j.ticks(1,'cast');j.ticks(30);
  expect(j.save.flags[CAVE_BRACE]).toBeUndefined();
  const thin={x:(A.x-.06)*TILE,y:A.y*TILE,w:1,h:TILE,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(thin);
  j.hero(A.x-.55);j.ticks(3);j.ticks(2,'attack');j.ticks(12);
  expect(j.save.flags[CAVE_BRACE]).toBeUndefined();
  expect(j.recorded).toEqual([]);
});

test.each([
  ['ru','На клине следы ударов','Прочитать зарубки','«Я перепрыгнул. Не жди».'],
  ['tg','Дар фона изи зарба ҳаст','Нишонаҳоро хондан','«Ҷаҳида гузаштам. Интизор нашав».'],
  ['en','Strike marks on the wedge','Read the notches','“I jumped across. Don’t wait.”'],
] as const)('localized %s observation stays local and reading does not award again', (lang,observation,read,note)=>{
  const j=fixture(newSave(),lang);
  const canvas={fillRect:vi.fn()} as unknown as CanvasRenderingContext2D;
  const draws=vi.mocked(promptLabel);draws.mockClear();
  j.save.routeGuidance='explore';
  j.chock.render(canvas,j.p,60,70);
  expect(draws).not.toHaveBeenCalled();
  j.save.routeGuidance='hints';
  j.chock.render(canvas,j.p,60,70);
  expect(draws).toHaveBeenLastCalledWith(j.p,68,55,observation,null);
  j.ticks(2,'attack');j.ticks(24);
  j.chock.render(canvas,j.p,60,70);
  expect(draws).toHaveBeenLastCalledWith(j.p,68,55,read,'↑');
  const toast=vi.spyOn(j.p,'toastMsg');
  j.ticks(1,'up');
  expect(toast).toHaveBeenLastCalledWith(expect.stringContaining(note),expect.any(String));
  expect(j.recorded).toHaveLength(1);
  expect(j.save.coins).toBe(0);
});

test('the exact metadata is required in Expedition; a retained Classic location still holds Up',()=>{
  const j=fixture();
  expect(spawnExtra({type:'caveBrace',...A},j.p)).toBeNull();
  expect(spawnExtra({type:'caveBrace',x:A.x-1,y:A.y,authored:true},j.p)).toBeNull();
  j.p.def={id:'k_drip',zone:'caves',x:-2,y:7,w:1,h:1,rows:[]};
  const classic=spawnExtra({type:'caveBrace',x:A.x,y:A.y},j.p)!;
  expect(classic).toBeInstanceOf(CaveBrace);
  expect(classic.hittable).toBe(false);
  j.p.ents=[classic];
  j.ticks(38,'up');
  expect(j.save.flags[CAVE_BRACE]).toBe(1);
  expect(j.recorded).toHaveLength(1);
});
