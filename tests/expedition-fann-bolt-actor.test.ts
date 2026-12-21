import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import type {Game} from '../src/game/game';
import {FannBoltLever} from '../src/game/entities/fann-bolt-lever';
import {Gate,Lever} from '../src/game/entities/mech';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnEntity} from '../src/game/spawn';
import {FANN_BOLT_COPY,FANN_BOLT_SIGNS} from '../src/story/expedition-fann-bolt';
import {promptLabel} from '../src/ui/labels';
import {FANN_BOLT_LEVER} from '../src/world/fann-bolt';
import {FANN_DRAIN_LATCH} from '../src/world/fann-drain';
import {FANN_ECHO_FLAG} from '../src/world/fann-echo';
import type {RoomDef} from '../src/world/room';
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

const A=FANN_BOLT_LEVER,FOOT=A.y+1;
const descriptor={type:'lever',...A,flag:FANN_DRAIN_LATCH};
const authored:RoomDef={id:'k_fann_bolt',zone:'caves',x:-17,y:19,w:4,h:4,footprint:['0111','1101','0001','0001'],rows:[]};

// Geometry here is intentionally bounded to the exact native interaction
// height. The real three reciprocal seams are a separate traversal suite.
function fixture(save=newSave(),lang:Lang='ru'){
  mode.expedition=true;mode.atlas=false;
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('c_roof','save');
  p.def=authored;
  p.map=new Tilemap(75,22);
  for(let x=31;x<75;x++)p.map.set(x,FOOT,T.SOLID);
  const bolt=spawnEntity(descriptor,p) as FannBoltLever;
  const west=new Gate(p,36,FOOT-5,5,FANN_DRAIN_LATCH,'bars');
  const roof=new Gate(p,46,4,1,FANN_DRAIN_LATCH,'shutter',4);
  p.ents=[bolt,west,roof];
  const hero=(x=A.x-.7,foot=FOOT,facing:1|-1=1)=>{
    const b=p.player.body;
    Object.assign(b,{x:x*TILE-b.w/2,y:foot*TILE-b.h,vx:0,vy:0,rx:0,ry:0});
    p.player.facing=facing;
  };
  const ticks=(n:number,...actions:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}
  };
  hero();
  ticks(3);
  return {p,input,save,recorded,bolt,west,roof,hero,ticks,toast:vi.spyOn(p,'toastMsg')};
}

test('one real dry native side hit spends no Light and saves only the old latch; gates then retract and stay open on load',()=>{
  const s=newSave();s.flags[FANN_ECHO_FLAG]=1;
  const j=fixture(s);
  expect(j.bolt).toBeInstanceOf(FannBoltLever);
  expect(j.p.player.onGround).toBe(true);
  expect(j.p.player.bottom).toBe(FOOT*TILE);
  expect(j.p.player.inWater).toBe(false);
  expect([j.west.solid.active,j.roof.solid.active]).toEqual([true,true]);
  j.p.light=0;
  j.ticks(15,'up');j.ticks(12);j.ticks(2,'attack');
  expect(j.save.flags).toEqual({[FANN_ECHO_FLAG]:1,[FANN_DRAIN_LATCH]:1});
  expect(j.recorded).toHaveLength(1);
  expect(j.toast).toHaveBeenLastCalledWith(FANN_BOLT_COPY.ru.released,expect.any(String));
  expect(j.p.light).toBe(0);
  expect(j.save.lightMax).toBe(newSave().lightMax);
  expect(j.save.coins).toBe(0);
  expect(j.save.abilities).toEqual([]);
  expect(j.save.collected).toEqual([]);
  expect(j.west.isOpen(j.p)&&j.roof.isOpen(j.p)).toBe(true);
  j.ticks(40);
  expect([j.west.solid.active,j.roof.solid.active]).toEqual([false,false]);
  j.ticks(2,'attack');j.ticks(20);
  expect(j.recorded).toHaveLength(1);
  const reloaded=fixture(deserialize(j.recorded[0]!));
  expect(reloaded.save.flags[FANN_DRAIN_LATCH]).toBe(1);
  expect([reloaded.west.solid.active,reloaded.roof.solid.active]).toEqual([false,false]);
  reloaded.ticks(2,'attack');
  expect(reloaded.recorded).toEqual([]);
});

test.each(['ru','tg','en'] as const)('prior Dark win and real held Light do not qualify in %s',lang=>{
  const s=newSave();s.flags['boss:dark']=1;s.bosses.push('dark');s.abilities.push('light');s.flags[FANN_ECHO_FLAG]=-1;
  const j=fixture(s,lang);
  j.p.light=4;
  j.ticks(22,'light','up');
  expect(j.p.lighting).toBe(true);
  expect(j.toast).not.toHaveBeenCalled();
  j.ticks(2,'light','attack');
  expect(j.toast).toHaveBeenLastCalledWith(FANN_BOLT_COPY[lang].locked,expect.any(String));
  expect(j.save.flags).toEqual({'boss:dark':1,[FANN_ECHO_FLAG]:-1});
  expect([j.west.solid.active,j.roof.solid.active]).toEqual([true,true]);
  expect(j.recorded).toEqual([]);
});

test('wrong way, air, water, Pogo, cast and a thin stone between actor and bolt never register',()=>{
  const s=newSave();s.flags[FANN_ECHO_FLAG]=1;s.abilities.push('light','pogo');
  const j=fixture(s);
  j.hero(A.x-.7,FOOT,-1);
  j.ticks(2,'attack');j.ticks(23);
  j.hero();j.ticks(5,'jump');j.ticks(2,'attack');j.ticks(28);
  j.hero();j.ticks(14,'jump');j.ticks(8,'down','attack');j.ticks(28);
  j.hero(A.x-1.2);j.ticks(4);j.p.light=4;j.ticks(1,'cast');j.ticks(20);
  expect(j.save.flags[FANN_DRAIN_LATCH]).toBeUndefined();
  for(let x=A.x-2;x<=A.x+1;x++)for(let y=A.y-1;y<=A.y;y++)j.p.map.set(x,y,T.WATER);
  j.hero();j.ticks(3);
  expect(j.p.player.inWater).toBe(true);
  j.ticks(3,'attack');j.ticks(25);
  for(let x=A.x-2;x<=A.x+1;x++)for(let y=A.y-1;y<=A.y;y++)j.p.map.set(x,y,T.EMPTY);
  const solid={x:(A.x-.1)*TILE,y:(A.y-1)*TILE,w:1,h:TILE*2,active:true,oneWay:false,dx:0,dy:0};
  j.p.map.solids.push(solid);
  j.hero();j.ticks(40);
  const strike=vi.spyOn(j.bolt,'onHit');
  j.ticks(2,'attack');j.ticks(35);
  expect(strike).toHaveBeenCalledWith(j.p,expect.any(Number),1,'melee');
  expect(j.save.flags[FANN_DRAIN_LATCH]).toBeUndefined();
  expect(j.recorded).toEqual([]);
  solid.active=false;
  j.hero(A.x+1.4,FOOT,-1);j.ticks(6);j.ticks(2,'attack');
  expect(j.save.flags[FANN_DRAIN_LATCH]).toBe(1);
});

test('an old positive latch with no Echo is not cleared, normalized, replayed or resaved',()=>{
  const s=newSave();s.flags[FANN_DRAIN_LATCH]=2;
  const j=fixture(s);
  expect(j.save.flags[FANN_ECHO_FLAG]).toBeUndefined();
  expect([j.west.solid.active,j.roof.solid.active]).toEqual([false,false]);
  j.ticks(2,'attack');j.ticks(20,'up');
  expect(j.toast).not.toHaveBeenCalled();
  expect(j.save.flags).toEqual({[FANN_DRAIN_LATCH]:2});
  expect(j.recorded).toEqual([]);
});

test('native prompt respects guidance and LOS without removing the actual prop; copy names only existing routes',()=>{
  const s=newSave();s.flags[FANN_ECHO_FLAG]=1;
  const j=fixture(s,'tg');
  const draw=vi.fn(),label=vi.mocked(promptLabel);
  const c={fillRect:draw} as unknown as CanvasRenderingContext2D;
  label.mockClear();
  j.save.routeGuidance='explore';
  j.bolt.render(c,j.p,72,66);
  expect(draw).toHaveBeenCalled();
  expect(label).not.toHaveBeenCalled();
  j.save.routeGuidance='hints';
  j.bolt.render(c,j.p,72,66);
  expect(label).toHaveBeenLastCalledWith(j.p,78,52,FANN_BOLT_COPY.tg.dent,null);
  j.save.routeGuidance='help';
  j.bolt.render(c,j.p,72,66);
  expect(label).toHaveBeenLastCalledWith(j.p,78,52,FANN_BOLT_COPY.tg.strike,expect.any(String));
  j.input.device='touch';
  j.bolt.render(c,j.p,72,66);
  expect(label).toHaveBeenLastCalledWith(j.p,78,52,FANN_BOLT_COPY.tg.strike,null);
  label.mockClear();
  j.p.map.solids.push({x:(A.x-.1)*TILE,y:(A.y-1)*TILE,w:1,h:TILE*2,active:true,oneWay:false,dx:0,dy:0});
  j.bolt.render(c,j.p,72,66);
  const light=vi.spyOn(j.p.lightLayer,'add');
  j.bolt.lights(j.p);
  expect(label).not.toHaveBeenCalled();
  expect(light).not.toHaveBeenCalled();
  expect(JSON.stringify(FANN_BOLT_SIGNS)).not.toMatch(/Negative|Изнан|[’]/);
});

test('other rooms and wrong copies cannot manufacture the latch while Classic gets its native old Lever',()=>{
  const j=fixture();
  expect(spawnEntity({...descriptor,x:A.x-1},j.p)).toBeNull();
  expect(spawnEntity({...descriptor,y:A.y+1},j.p)).toBeNull();
  j.p.def={...authored,id:'k_fann_return'};
  expect(spawnEntity(descriptor,j.p)).toBeNull();
  j.p.def={...authored,x:-4,y:10,w:1,h:1,footprint:undefined};
  expect(spawnEntity(descriptor,j.p)).toBeNull();
  try{
    mode.expedition=false;
    const old=spawnEntity({type:'lever',x:11,y:3,flag:FANN_DRAIN_LATCH},j.p)!;
    expect(old).toBeInstanceOf(Lever);
    expect(old.onHit(j.p,1,1,'melee')).toBe(true);
    expect(j.save.flags[FANN_DRAIN_LATCH]).toBe(1);
    expect(j.save.flags[FANN_ECHO_FLAG]).toBeUndefined();
  }finally{mode.expedition=true;}
});
