import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T,Tilemap} from '../src/engine/tilemap';
import {SecretZone} from '../src/game/entities/mech';
import {Npc,pickTalk} from '../src/game/entities/npcs';
import {QuestItem} from '../src/game/entities/quest';
import {PamirRoadTruck} from '../src/game/entities/pamir-road-truck';
import type {Game} from '../src/game/game';
import {npcPlace} from '../src/game/lore';
import {Play} from '../src/game/play';
import {FLAG_SPOTS,lettersDelivered,questTalk} from '../src/game/quests';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnEntity} from '../src/game/spawn';
import {MADINA_LETTER_WORDS} from '../src/story/expedition-pamir-road';
import {DialogModal} from '../src/ui/dialog';
import {roomInfos} from '../src/ui/worldmap';
import {OBSERVATORY_MADINA} from '../src/world/expedition-observatory';
import {MADINA_LETTER,MADINA_LETTER_REPORTED,PAMIR_ROAD_CACHE,PAMIR_ROAD_TRUCK,pamirRoadCacheEntered} from '../src/world/pamir-road-letter';
import {parseRoom,type RoomDef} from '../src/world/room';
import {getRoom,putRoom} from '../src/world/world';
import {mask} from './helpers';

const mode=vi.hoisted(()=>({expedition:true,atlas:false}));
vi.mock('../src/world/expedition-mode',()=>mode);
vi.mock('../src/ui/achievements',()=>({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

const letterFlag='qi:'+MADINA_LETTER,cache=PAMIR_ROAD_CACHE;
const letterEnt={type:'qitem',...cache.letter,concealed:true},zoneEnt={type:'secret',...cache.zone,concealSense:true};
const road:RoomDef={id:'p_road',zone:'pamir',x:6,y:3,w:2,h:2,footprint:['01','11'],rows:[],ents:[zoneEnt,letterEnt]};
const postLeopard=(flag=false)=>{
  const s=newSave();
  s.abilities=['hook','double','light'];
  if(flag)s.flags['boss:leopard']=1;
  else s.bosses=['leopard']; // historically stored as a single boss entry
  s.flags[letterFlag]=1;
  return s;
};

function walker(s=newSave(),lang:Lang='en',def='p_peak',at=205.5,f=11){
  const input=new Input();
  const game={input,settings:{shake:false,vibrate:false,lang},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,s,-1),saves:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>saves.push(serialize(s)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(def,{x:at*TILE-p.player.body.w/2,y:f*TILE-p.player.body.h});
  const ticks=(n:number,...actions:Action[])=>{
    for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}
  };
  const x=()=>p.player.cx/TILE,foot=()=>p.player.bottom/TILE;
  const status=()=>p.def.id+' x='+x()+' f='+foot()+' wet='+p.player.inWater+' hp='+p.hp;
  const stand=(f:number)=>expect([foot(),p.player.onGround,p.player.inWater],status()).toEqual([f,true,false]);
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<60;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      ticks(Math.max(1,Math.min(62,Math.floor((Math.abs(d)-tol)*6))),d>0?'right':'left');ticks(7);
    }
    throw Error('walk '+to+' from '+status());
  };
  const step=()=>{ticks(12);ticks(1,'confirm');ticks(1);ticks(1,'confirm');ticks(1);};
  const open=async ()=>{
    ticks(1);ticks(1,'up');
    await vi.waitFor(()=>expect(p.modal).toBeInstanceOf(DialogModal));
    return p.modal as DialogModal;
  };
  const madinas=()=>p.ents.filter((e):e is Npc=>e instanceof Npc&&e.id==='alpinist');
  return {p,s,saves,input,ticks,stand,walk,step,open,madinas,x,foot,status};
}
type Walk=ReturnType<typeof walker>;

function enterExistingObservatory(j:Walk){
  j.ticks(3);j.stand(11);
  expect(j.p.def.id).toBe('p_peak');
  for(let i=0;i<160&&j.p.def.id==='p_peak';i++)j.ticks(1,'right');
  j.ticks(5);
  expect(j.p.def.id,j.status()).toBe('p_star');
  expect(j.x(),j.status()).toBeGreaterThanOrEqual(30);
  j.stand(45);
}
function reachMadina(j:Walk){
  j.walk(44.5);j.stand(45);
  j.ticks(36,'jump');j.ticks(12);j.stand(43);
  j.walk(47.6);
  j.ticks(6,'jump');j.ticks(21,'right','jump');j.ticks(35);j.stand(42);
  j.walk(70.5);j.stand(42);
  expect(j.p.hp).toBe(5);
  expect(j.madinas()).toHaveLength(1);
  expect(j.madinas()[0]!.near(j.p)).toBe(true);
  expect(j.p.ents.filter(e=>e instanceof Npc&&e.id==='astronom')).toHaveLength(1);
}

test.each(['ru','tg','en'] as const)('native %s Madina delivery after real Peak entry, no pay until the last line',async lang=>{
  const j=walker(postLeopard(lang==='tg'),lang);
  enterExistingObservatory(j);
  // Original x10/y14 was in the unowned leading cell, not on the dome floor.
  const old=npcPlace(j.s,'alpinist')!;
  expect(old).toEqual({room:'p_star',x:10,y:14});
  expect(j.p.def.footprint?.[Math.floor(old.y/17)]?.[Math.floor(old.x/30)]).toBe('0');
  expect(j.madinas().map(m=>[m.x/TILE,(m.y+m.h)/TILE])).toEqual([[OBSERVATORY_MADINA.x,OBSERVATORY_MADINA.y+1]]);
  expect([40,41,42].map(y=>j.p.map.get(OBSERVATORY_MADINA.x,y))).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  reachMadina(j);
  const prior=j.saves.length;
  const talk=await j.open();
  expect(talk.script.map(l=>l.speakerName)).toEqual([
    MADINA_LETTER_WORDS[lang].hero,MADINA_LETTER_WORDS[lang].name,MADINA_LETTER_WORDS[lang].name]);
  expect(talk.lines.every(l=>l.length<=4)).toBe(true);
  const initial=j.s.coins;
  j.step();j.step();
  expect(talk.done).toBe(false);
  expect(j.s.flags[MADINA_LETTER_REPORTED]).toBeUndefined();
  expect(j.s.coins).toBe(initial);
  expect(j.saves).toHaveLength(prior);
  j.step();
  expect(talk.done).toBe(true);
  expect(j.s.coins).toBe(initial+25);
  expect(j.saves).toHaveLength(prior+1);
  expect(j.s.flags[letterFlag]).toBe(1);
  expect(lettersDelivered(j.s)).toBe(1);
  const saved=deserialize(j.saves.at(-1)!);
  expect(saved.flags[MADINA_LETTER_REPORTED]).toBe(1);
  expect(saved.coins).toBe(initial+25);
  const next=await j.open();
  expect(next.script).not.toEqual(talk.script);
  expect(j.s.coins).toBe(initial+25);
});

test('ordinary reload of an interrupted scene can deliver, while old Classic receipt stays final even with spent coins',async()=>{
  const s=postLeopard(),j=walker(s);
  enterExistingObservatory(j);reachMadina(j);
  await j.open();j.step();j.step();
  const serialized=serialize(s);
  expect(deserialize(serialized).flags[MADINA_LETTER_REPORTED]).toBeUndefined();
  const replay=walker(deserialize(serialized));enterExistingObservatory(replay);reachMadina(replay);
  const replayed=await replay.open();replay.step();replay.step();replay.step();
  expect(replayed.done).toBe(true);
  expect(replay.s.coins).toBe(25);
  const historical=deserialize(serialize(replay.s));
  historical.coins=0;delete historical.flags['qi:let_alpinist'];
  const settled=walker(historical);enterExistingObservatory(settled);reachMadina(settled);
  const idleOrStory=await settled.open();
  expect(idleOrStory.script).not.toEqual(replayed.script);
  expect(settled.s.coins).toBe(0);
  expect(lettersDelivered(settled.s)).toBe(1);
  settled.p.def=road;
  expect(spawnEntity(letterEnt,settled.p)).toBeNull();
});

test('the live recipient is absent before Leopard; flags and Farhod remain distinct and Classic keeps the original letter talk',()=>{
  const absent=walker(newSave(),'en','p_star',70.5,42);
  expect(absent.madinas()).toEqual([]);
  expect(absent.p.ents.some(e=>e instanceof Npc&&e.id==='astronom')).toBe(true);
  expect(pickTalk(absent.p,'alpinist').key).not.toBe(MADINA_LETTER_REPORTED);
  const invalid=newSave();invalid.flags['boss:leopard']=-1;invalid.flags[letterFlag]=1;
  const invalidVisit=walker(invalid,'en','p_star',70.5,42);
  expect(npcPlace(invalid,'alpinist')).not.toBeNull(); // Classic keeps its historical truthiness
  expect(invalidVisit.madinas()).toEqual([]);
  expect(pickTalk(invalidVisit.p,'alpinist').key).not.toBe(MADINA_LETTER_REPORTED);
  const s=postLeopard();s.flags['q:flags']=1;
  for(const f of FLAG_SPOTS)s.flags['qi:flag_'+f.id]=1;
  const j=walker(s,'en','p_star',70.5,42);
  expect(pickTalk(j.p,'alpinist').key).toBe('talk:q_flags_done');
  expect(pickTalk(j.p,'astronom').key).not.toBe(MADINA_LETTER_REPORTED);
  s.flags['q:flags']=2;
  expect(pickTalk(j.p,'alpinist').key).toBe(MADINA_LETTER_REPORTED);
  j.p.def=road;
  expect(pickTalk(j.p,'alpinist').key).not.toBe(MADINA_LETTER_REPORTED);
  try{
    mode.expedition=false;
    const old=pickTalk(j.p,'alpinist');
    expect(old.key).toBe(MADINA_LETTER_REPORTED);
    expect(old.lines).toEqual(questTalk(s,'alpinist')!.lines);
    expect(old.commitOnFinish).toBeUndefined();
  }finally{mode.expedition=true;}
});

test('Tract note and secret share the canonical slot but each latches only when the hero actually enters the hidden pocket',()=>{
  const s=newSave();s.equipped.push('sense');
  // Local bounded fixture for out-of-pocket view and pickup; room geometry
  // and the deliberately non-obvious actual path are covered separately.
  const j=walker(s,'tg','c_roof',7.5,11),p=j.p;
  p.def=road;p.ents=[];
  p.map=new Tilemap(60,34);
  for(let x=35;x<57;x++)p.map.set(x,32,T.SOLID);
  const letter=spawnEntity(letterEnt,p)! as QuestItem,secret=spawnEntity(zoneEnt,p)! as SecretZone;
  expect(letter).toBeInstanceOf(QuestItem);expect(secret).toBeInstanceOf(SecretZone);
  p.ents=[secret,letter];
  const here=(x:number,f:number)=>{
    const b=p.player.body;
    Object.assign(b,{x:x*TILE-b.w/2,y:f*TILE-b.h,vx:0,vy:0,rx:0,ry:0});
  };
  here(44.8,32);
  expect(pamirRoadCacheEntered(p.player)).toBe(false);
  const draw=vi.fn(),light=vi.spyOn(p.lightLayer,'add'),spark=vi.spyOn(p.parts,'spawn');
  const ctx={drawImage:draw} as unknown as CanvasRenderingContext2D;
  p.fakeAlpha=.2;letter.t=26;secret.t=80;
  letter.update(p);letter.lights(p);letter.render(ctx,p,60,54);secret.update(p);secret.onTouch(p);letter.onTouch(p);
  expect(draw).not.toHaveBeenCalled();expect(light).not.toHaveBeenCalled();expect(spark).not.toHaveBeenCalled();
  expect(j.saves).toEqual([]);expect(s.flags[letterFlag]).toBeUndefined();
  here(46.1,32);
  j.ticks(3);
  expect(s.collected).toContain(cache.zone.key);
  expect(s.flags[letterFlag]).toBeUndefined();
  expect(j.saves).toHaveLength(1);
  letter.render(ctx,p,60,54);expect(draw).toHaveBeenCalledTimes(1);
  j.walk(49.55);
  expect(s.flags[letterFlag]).toBe(1);
  expect(s.coins).toBe(0);
  expect(lettersDelivered(s)).toBe(0);
  expect(j.saves).toHaveLength(2);
  expect(deserialize(j.saves[1]!).collected).toContain(cache.zone.key);
  expect(spawnEntity(letterEnt,p)).toBeNull();
});

test('cartographer and copied props cannot expose the authored Tract secret or replace Classic metadata',()=>{
  const j=walker(newSave(),'en','c_roof',7.5,11),p=j.p;
  const original=getRoom('p_road');
  if(!original)putRoom(road);
  expect(roomInfos().get(road.id)?.secrets).toContain(cache.zone.key);
  expect(roomInfos().get(road.id)?.hintedSecrets).not.toContain(cache.zone.key);
  p.def=road;
  expect(spawnEntity({...letterEnt,x:48},p)).toBeNull();
  expect(spawnEntity({...letterEnt,concealed:false},p)).toBeNull();
  expect(spawnEntity({...zoneEnt,y:28},p)).toBeNull();
  p.def={...road,id:'c_tower'};
  expect(spawnEntity(letterEnt,p)).toBeNull();
  expect(spawnEntity(zoneEnt,p)).toBeNull();
  try{
    mode.expedition=false;
    const old={...road,x:5,y:0,w:1,h:1,footprint:undefined};
    p.def=old;p.map=parseRoom({...old,rows:['#############']}).map;
    expect(spawnEntity({type:'qitem',x:2,y:14,id:MADINA_LETTER},p)).toBeInstanceOf(QuestItem);
    expect(spawnEntity({type:'secret',x:1,y:13,w:4,h:2},p)).toMatchObject({key:cache.zone.key,concealSense:false});
  }finally{mode.expedition=true;}
});


test('roadside truck is purely procedural decoration on its exact roadbed, without light or secret cues',()=>{
  const j=walker(newSave(),'en','c_roof',7.5,11),p=j.p;
  p.def=road;
  const truck=spawnEntity({type:'pamirRoadTruck',...PAMIR_ROAD_TRUCK},p)!;
  expect(truck).toBeInstanceOf(PamirRoadTruck);
  expect(truck.y+truck.h).toBe(27*TILE);
  expect([truck.hittable,truck.touchDamage,truck.enemy]).toEqual([false,0,false]);
  const rect=vi.fn<CanvasRenderingContext2D['fillRect']>(),light=vi.spyOn(p.lightLayer,'add');
  truck.render({fillRect:rect} as unknown as CanvasRenderingContext2D,p,21,15);
  expect(rect.mock.calls.length).toBeGreaterThan(20);
  expect(Math.max(...rect.mock.calls.map(([,y,,h])=>y+h))).toBe(15+truck.h);
  truck.lights(p);truck.onTouch(p);
  expect(light).not.toHaveBeenCalled();
  expect(j.saves).toEqual([]);
  expect(spawnEntity({type:'pamirRoadTruck',x:49,y:31},p)).toBeNull();
});
