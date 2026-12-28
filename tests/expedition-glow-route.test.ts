import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { newSave,serialize } from '../src/game/save';
import { GLOW_ROOM,glowGrotto } from '../src/world/expedition-glow';
import { fannDark } from '../src/world/expedition-fann-dark';
import { wingShrine } from '../src/world/expedition-wing';
import {FANN_GLASS_EXIT_GATE} from '../src/world/glass-route';
import { GLOW_CACHE,GLOW_ECHO_ONLY } from '../src/world/glow-canonical';
import { T } from '../src/engine/tilemap';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { previewOpenings } from '../src/world/preview-passages';
import { EXPEDITION } from '../src/world/expedition';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { Gate } from '../src/game/entities/mech';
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
function fixture(save=newSave(),room='k_shrine',px=6.5,py=10.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE,y=()=>p.player.cy/TILE;
  let minAir=600,wetFrames=0;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();minAir=Math.min(minAir,p.player.air);if(p.player.inWater)wetFrames++;
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,y,until,recorded,status,minAir:()=>minAir,wetFrames:()=>wetFrames};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}

function jump(j:Walker,to:number,floor:number,double=false){
  j.tick(2);
  const close=()=>Math.abs(j.x()-to)<.2;
  let used=false;
  for(let i=0;i<55;i++){
    if(i>0&&j.p.player.onGround&&foot(j)===floor&&close()){j.tick(5);return;}
    const steer=close()?[]:j.x()<to?['right' as const]:['left' as const];
    const keys:Action[]=[...steer];
    if(i<24&&(!double||i!==19)){keys.push('jump');}
    if(double&&i===20)used=true;
    if(double&&used&&i>=24&&i<37)keys.push('jump');
    j.tick(1,...keys);
  }
  expect([foot(j),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function drop(j:Walker,floor:number) {
  j.tick(2);
  j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&foot(j)===floor,50);
}





const shrine='k_shrine',dark='k_boss';
function start(echo=0,oldWon=false){
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.flags[FANN_ECHO_FLAG]=echo;
  if(oldWon)s.bosses.push('dark');
  return fixture(s,shrine);
}
function enterGrotto(j:Walker){
  align(j,22.8);jump(j,25.8,9);align(j,27.75);jump(j,33.2,9);
  j.until(()=>j.p.def.id===GLOW_ROOM,680,'right');j.tick(10);
  expect([foot(j),j.p.hp],j.status()).toEqual([11,5]);
}
function toGate(j:Walker){
  align(j,13.6);
  for(const f of [14,17,20,23])drop(j,f);
  align(j,20.1);
  for(const f of [26,29,32,35])drop(j,f);
  align(j,14.4);
  for(const f of [38,41,44,47])drop(j,f);
}
function toShore(j:Walker){
  align(j,14.4);
  for(const f of [47,44,41,38,35])jump(j,14.4,f);
  align(j,20.4);
  for(const f of [32,29,26,23])jump(j,20.4,f);
  align(j,13.4);
  for(const f of [20,17,14,11])jump(j,13.4,f);
}
test('real ungated Shrine round trip needs no ability or proofs',()=>{
  const j=start(0);enterGrotto(j);j.until(()=>j.p.def.id===shrine,80,'left');
  expect([foot(j),j.p.hp,j.p.save.abilities],j.status()).toEqual([11,5,[]]);
});
test('old Dark win alone does not open Glow floor; ordinary shaft return climbs safely',()=>{
  const j=start(-1,true);enterGrotto(j);toGate(j);drop(j,49);
  expect(j.p.ents.some(e=>e instanceof Gate&&e.solid.active)).toBe(true);
  expect(j.p.def.id,j.status()).toBe(GLOW_ROOM);
  toShore(j);j.until(()=>j.p.def.id===shrine,150,'left');
  expect([foot(j),j.p.hp,j.wetFrames()],j.status()).toEqual([11,5,0]);
});
test('historical positive Echo: both dry ways, no wake or unearned fight proof',()=>{
  const j=start(4);enterGrotto(j);toGate(j);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===dark,80);j.tick(24);
  expect(foot(j),j.status()).toBe(2);
  align(j,104.4);j.tick(2);j.until(()=>j.p.def.id===GLOW_ROOM,40,'jump');j.tick(30);
  expect(foot(j),j.status()).toBe(47);
  for(const f of [44,41,38,35])jump(j,14.4,f);
  align(j,20.4);
  for(const f of [32,29,26,23])jump(j,20.4,f);
  align(j,13.4);
  for(const f of [20,17,14,11])jump(j,13.4,f);
  j.until(()=>j.p.def.id===shrine,150,'left');
  expect([foot(j),j.p.hp,j.p.save.flags['boss:dark'],j.wetFrames()],j.status()).toEqual([11,5,undefined,0]);
});

test('east shore wisps stay by native roosts while protagonist sees the fresco and concealed historical cache is paid once',()=>{
  const j=start(0);enterGrotto(j);
  align(j,23.5);
  // Move across the lit band with ordinary repeated attack, not a new ability.
  for(let i=0;i<285&&j.x()<57.45;i++)j.tick(1,'right',...(i%16===0?['attack' as const]:[]));
  j.tick(10);
  expect(j.x(),j.status()).toBeGreaterThan(57);
  expect(!j.p.save.collected.includes('coins:k_glow:24,8')).toBe(true);
  // An unexplored near side does not pay the cache during ordinary passage.
  for(let i=0;i<325&&j.x()<101.25;i++)j.tick(1,'right',...(i%16===0?['attack' as const]:[]));
  j.tick(10);
  expect([foot(j),j.p.save.collected.includes('coins:k_glow:24,8')],j.status()).toEqual([11,false]);
  drop(j,14);drop(j,17);
  align(j,111.5);
  expect(foot(j),j.status()).toBe(20);
  const coins=j.p.save.coins;
  drop(j,23);drop(j,26);
  align(j,114.5);
  j.tick(30);
  expect(j.p.save.collected.includes('coins:k_glow:24,8'),j.status()).toBe(true);
  expect(j.p.save.coins,j.status()).toBe(coins+5);
  jump(j,111.3,23);jump(j,110.5,20);jump(j,107.9,17);
  align(j,101.1);
  jump(j,101.1,14);jump(j,101.1,11);
  expect([foot(j),j.p.save.collected.filter(k=>k==='coins:k_glow:24,8').length,j.p.hp],j.status()).toEqual([11,1,5]);
});

function fromHeartRoof(j:Walker) {
  align(j,104.4);
  for(const f of [5,8,11])drop(j,f);
  align(j,90.55);jump(j,86.25,9);
  align(j,77.15);
  expect(foot(j),j.status()).toBe(11);
}
test('east ledge is actually crossable both ways outside the original arena, and the fresh roof does not wake the boss',()=>{
  const j=start(2);enterGrotto(j);toGate(j);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===dark,60);j.tick(24);
  fromHeartRoof(j);
  align(j,77.95);jump(j,81.35,9);
  align(j,104.45);
  expect([foot(j),j.p.hp,j.p.lockedDoors],j.status()).toEqual([11,5,false]);
  for(const f of [8,5,2])jump(j,104.4,f);
  j.tick(2);j.until(()=>j.p.def.id===GLOW_ROOM,40,'jump');j.tick(30);
  expect([foot(j),j.p.hp,j.p.save.flags['boss:dark']],j.status()).toEqual([47,5,undefined]);
});
test('a historic Dark-only win still leaves the actual new roof locked while west corridor remains the old exit',()=>{
  const s=newSave();s.flags[SOGD_PUBLIC]=1;s.bosses.push('dark');
  const j=fixture(s,dark);walk(j,77.95,590);j.tick(10);jump(j,81.35,9);align(j,104.45);
  for(const f of [8,5])jump(j,104.4,f);
  j.tick(2);j.tick(32,'jump');j.tick(20);
  expect(j.p.def.id,j.status()).toBe(dark);
  // A historic list-only win opens the new internal memorial, but never the
  // unanswered Echo roof. Assert every mounted gate by position and receipt,
  // not a count-only prefix that could silently accept the wrong shutter.
  expect(j.p.ents.filter(e=>e instanceof Gate).map(e=>[e.x/TILE,e.flag,e.solid.active])).toEqual([
    [1,FANN_ECHO_FLAG,false],[20,'boss:dark',false],[61,'boss:dark',false],
    [103,GLOW_ECHO_ONLY,true],[108,'all:boss:dark',false],
  ]);
  for(const f of [8,11])drop(j,f);
  align(j,90.55);jump(j,86.25,9);align(j,77.15);
  j.until(()=>j.p.def.id==='k_root',600,'left');
  expect([foot(j),j.p.hp,j.p.save.flags[FANN_ECHO_FLAG]],j.status()).toEqual([28,5,undefined]);
});

test('old authentic Grotto pairs and historical rock; live Glass remains separate and hidden',()=>{
  expect(checkRoomShape(glowGrotto)).toEqual([]);
  expect([glowGrotto.x,glowGrotto.y,glowGrotto.footprint]).toEqual([-8,14,['11111','10010','10010']]);
  for(const edges of [previewOpenings(wingShrine,glowGrotto,3,0),previewOpenings(glowGrotto,wingShrine,-1,0)]){
    expect(edges).toHaveLength(4);
    expect(edges.every(e=>!e.verticalTravel&&e.gates.length===0)).toBe(true);
  }
  for(const edges of [previewOpenings(glowGrotto,fannDark,0,3),previewOpenings(fannDark,glowGrotto,3,-1)]){
    expect(edges).toHaveLength(3);
    expect(edges.every(e=>e.verticalTravel&&e.gates.length===1&&e.gates[0]===GLOW_ECHO_ONLY)).toBe(true);
  }
  const {map,ents}=parseRoom(glowGrotto);
  for(const b of boundaries(glowGrotto))for(let k=0;k<b.length;k++){
    const x=b.x+(b.dy?k:0),y=b.y+(b.dx?k:0);
    expect(map.get(x,y),x+','+y).toBe((x===0&&y>=6&&y<=10||y===50&&x>=13&&x<=16||y===0&&x>=133&&x<=136)?T.EMPTY:T.SOLID);
  }
  const live=EXPEDITION.find(r=>r.id===GLOW_ROOM)!,glass=EXPEDITION.find(r=>r.id==='k_glass')!;
  expect(glass.secret).toBe(true);
  const liveMap=parseRoom(live).map;
  for(let x=73;x<=76;x++)expect([map.get(x,0),liveMap.get(x,0),liveMap.get(x,3)]).toEqual([T.SOLID,T.EMPTY,T.ONEWAY]);
  expect(live.ents?.filter(e=>e.type==='gate'&&e.flag===FANN_GLASS_EXIT_GATE)).toEqual([{type:'gate',x:73,y:0,w:4,h:1,flag:FANN_GLASS_EXIT_GATE,style:'stone'}]);
  expect(live.ents?.filter(e=>e.flag!==FANN_GLASS_EXIT_GATE)).toEqual(glowGrotto.ents);
  expect(previewOpenings(live,glass,2,-1)).toEqual([]);
  const reverse=previewOpenings(glass,live,0,2);
  expect(reverse).toHaveLength(3);
  expect(reverse.every(o=>o.verticalTravel&&o.gates.length===1&&o.gates[0]===FANN_GLASS_EXIT_GATE)).toBe(true);
  expect(ents.filter(e=>e.type==='coins')).toEqual([{
    type:'coins',x:GLOW_CACHE.x,y:GLOW_CACHE.y,amount:GLOW_CACHE.amount,key:GLOW_CACHE.key,purse:true,concealed:true,
  }]);
  for(let x=105;x<=107;x++)for(let y=14;y<=16;y++)expect(map.get(x,y)).toBe(T.FAKE);
});
test('entering real east roof does not wake Dark early and does not bypass active shutters',()=>{
  const j=start(1);enterGrotto(j);toGate(j);
  j.tick(2);j.tick(1,'down','jump');j.until(()=>j.p.def.id===dark,60);j.tick(24);
  fromHeartRoof(j);align(j,63.4);
  expect(j.p.lockedDoors,j.status()).toBe(false);
  j.until(()=>j.p.lockedDoors,140,'left');
  expect(j.x(),j.status()).toBeGreaterThan(50);
  j.tick(45,'right');
  expect([j.p.def.id,j.p.lockedDoors],j.status()).toEqual([dark,true]);
  expect(j.x(),j.status()).toBeLessThan(61);
});
