import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T,Tilemap} from '../src/engine/tilemap';
import {MineHatchLever} from '../src/game/entities/mine-hatch-lever';
import {CoinCache} from '../src/game/entities/items';
import {Gate,Lever,SecretZone} from '../src/game/entities/mech';
import {QuestItem} from '../src/game/entities/quest';
import type {Play} from '../src/game/play';
import {Player,type Ability} from '../src/game/player';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {spawnEntity} from '../src/game/spawn';
import {MINE_HATCH_COPY} from '../src/story/expedition-old-mine';
import {MINE_CACHE,MINE_HATCH,MINE_HATCH_FLAG,MINE_YARD_RULE} from '../src/world/mine-hatch';
import type {RoomDef} from '../src/world/room';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

const M=MINE_HATCH, F=MINE_HATCH_FLAG;
const room:RoomDef={id:'k_exit',zone:'caves',x:0,y:7,w:2,h:5,footprint:['01','01','11','10','11'],rows:[]};
const depot:RoomDef={...room,id:'c_depot',zone:'city',y:6,footprint:undefined};
const classic:RoomDef={...room,x:1,y:7,w:1,h:1,footprint:undefined};
const lever={type:'lever',...M,flag:F,mineHatch:true};
const purse={type:'coins',...MINE_CACHE.purse,purse:true};
const letter={type:'qitem',...MINE_CACHE.letter,concealed:true};
const secret={type:'secret',...MINE_CACHE.zone,concealSense:true};

function fixture(save=newSave(),lang:Lang='ru',def=room){
  const player=new Player(),map=new Tilemap(60,85),host=new TestHost(map,save.abilities);
  const place=(cx:number,foot:number)=>{
    player.place(cx*TILE-player.body.w/2,foot*TILE-player.body.h);
    player.body.vx=player.body.vy=0;
  };
  for(let x=1;x<59;x++)map.set(x,6,T.SOLID);
  for(let x=51;x<58;x++){map.set(x,81,T.SOLID);if(x>=52){map.set(x,79,T.FAKE);map.set(x,80,T.FAKE);}}
  const recorded:string[]=[];
  const state={
    player,map,save,def,rush:false,input:host.input,game:{settings:{lang},input:host.input},modal:null,
    has:(a:Ability)=>save.abilities.includes(a),fakeAlpha:1,shake:vi.fn(),
    parts:{spawn:vi.fn(),burst:vi.fn()},rng:{range:()=>0},vrng:{range:()=>0},
    lightLayer:{add:vi.fn()},toastMsg:vi.fn(),ring:vi.fn(),autosave:()=>recorded.push(serialize(save)),
  };
  const p=state as unknown as Play;
  const move=(bits=0)=>{host.input.feed(bits);player.update(host);};
  place(M.x-.55,6);move();move();
  return {p,state,save,map,host,player,place,move,recorded};
}

test.each(['ru','tg','en'] as const)('%s: body and a fresh Up press are necessary even with the owned ability',lang=>{
  const j=fixture(newSave(),lang);
  const h=spawnEntity(lever,j.p) as MineHatchLever;
  const ticks=(n:number,bits=0)=>{for(let i=0;i<n;i++){j.move(bits);h.update(j.p);}};
  expect(h).toBeInstanceOf(MineHatchLever);
  expect(h.hittable).toBe(false);
  expect(h.onHit(j.p,1,1,'melee')).toBe(false);
  expect(h.onHit(j.p,1,1,'light')).toBe(false);
  expect(h.onHit(j.p,1,0,'pogo')).toBe(false);
  ticks(1,mask('up'));ticks(22,mask('up'));
  expect(j.state.toastMsg).toHaveBeenLastCalledWith(MINE_HATCH_COPY[lang].noDouble,expect.any(String));
  expect(j.state.toastMsg).toHaveBeenCalledTimes(1);
  expect(j.save.flags[F]).toBeUndefined();
  j.save.abilities.push('double');
  ticks(10,mask('up')); // do not reinterpret a previously held input after ability changes
  expect(j.save.flags[F]).toBeUndefined();
  ticks(1);
  j.place(M.x-4,6);ticks(2);ticks(1,mask('up'));
  expect(j.save.flags[F]).toBeUndefined();
  j.place(M.x-.55,6);ticks(2);ticks(11,mask('jump'));
  ticks(1,mask('up'));
  expect(j.save.flags[F]).toBeUndefined();
  j.place(M.x-.55,6);ticks(2);
  const wall={x:(M.x-.06)*TILE,y:M.y*TILE,w:1,h:TILE,active:true,oneWay:false,dx:0,dy:0};
  j.map.solids.push(wall);ticks(1,mask('up'));
  expect(j.save.flags[F]).toBeUndefined();
  wall.active=false;
  ticks(1);ticks(1,mask('up'));
  expect(j.save.flags[F]).toBe(1);
  expect(j.state.toastMsg).toHaveBeenLastCalledWith(MINE_HATCH_COPY[lang].raised,expect.any(String));
  ticks(2);ticks(1,mask('up'));
  expect(j.recorded.map(deserialize).map(s=>s.flags)).toEqual([{[F]:1}]);
  expect(j.save.collected).toEqual([]);
});

test('both modelled Depot faces use the existing flag alone; the Yard faces independently require all three',()=>{
  const s=newSave();
  const a=fixture(s),b=fixture(s,'en',depot);
  const one=new Gate(a.p,43,0,1,F,'bars',4),two=new Gate(b.p,13,16,1,F,'bars',4);
  const yardFromMine=new Gate(a.p,59,23,5,MINE_YARD_RULE,'bars');
  const yardFromCity=new Gate(b.p,0,6,5,MINE_YARD_RULE,'bars');
  expect([one.isOpen(a.p),two.isOpen(b.p),yardFromMine.isOpen(a.p),yardFromCity.isOpen(b.p)]).toEqual([false,false,false,false]);
  expect(spawnEntity(lever,b.p)).toBeNull();
  // Archived record from play before Double was enforced remains authoritative.
  s.flags[F]=1;
  expect([one.isOpen(a.p),two.isOpen(b.p),yardFromMine.isOpen(a.p),yardFromCity.isOpen(b.p)]).toEqual([true,true,false,false]);
  expect(s.abilities).not.toContain('double');
  for(const absent of ['boss:dark','k_hatch','c_rating_wheel']){
    for(const key of ['boss:dark','k_hatch','c_rating_wheel'])s.flags[key]=key===absent?0:1;
    expect([yardFromMine.isOpen(a.p),yardFromCity.isOpen(b.p)]).toEqual([false,false]);
  }
  Object.assign(s.flags,{'boss:dark':1,k_hatch:1,c_rating_wheel:1});
  expect([yardFromMine.isOpen(a.p),yardFromCity.isOpen(b.p)]).toEqual([true,true]);
  const archived=fixture(deserialize(serialize(s)));
  const h=spawnEntity(lever,archived.p)!;
  archived.move(mask('up'));h.update(archived.p);
  expect(archived.recorded).toEqual([]);
  expect(archived.save.flags).toEqual(s.flags);
  const c=fixture(newSave(),'ru',classic);
  const old=spawnEntity({type:'lever',x:16,y:3,flag:F},c.p) as Lever;
  expect(old).toBeInstanceOf(Lever);
  expect(old.onHit(c.p,1,1,'melee')).toBe(true);
  expect(c.save.flags[F]).toBe(1);
});

test('cache objects stay quiet from above/side, and actual entry keeps the three original records independent of hatch',()=>{
  const j=fixture(newSave(),'en');
  const bank=spawnEntity(purse,j.p) as CoinCache;
  const msg=spawnEntity(letter,j.p) as QuestItem;
  const zone=spawnEntity(secret,j.p) as SecretZone;
  j.save.equipped.push('sense');
  const above=()=>{j.place(54.5,79);};
  const outside=()=>{j.place(51.5,81);};
  for(const position of [above,outside]){
    position();
    bank.lights(j.p);msg.lights(j.p);
    zone.update(j.p);zone.onTouch(j.p);
    expect(bank.onHit(j.p)).toBe(false);
    bank.onTouch(j.p);msg.onTouch(j.p);
    expect(j.save.collected).toEqual([]);
    expect(j.state.lightLayer.add).not.toHaveBeenCalled();
    expect(j.state.parts.spawn).not.toHaveBeenCalled();
    expect(j.recorded).toEqual([]);
  }
  for(let i=0;i<24&&j.player.cx<53*TILE;i++)j.move(mask('right'));
  expect(j.player.cx).toBeGreaterThanOrEqual(53*TILE);
  zone.onTouch(j.p);zone.onTouch(j.p);
  expect(j.recorded.map(deserialize)[0]?.collected).toEqual([secret.key]);
  j.place(54.5,81);msg.onTouch(j.p);msg.onTouch(j.p);
  expect(j.state.toastMsg).toHaveBeenLastCalledWith(MINE_HATCH_COPY.en.letter,expect.any(String));
  j.place(56.5,81);bank.onTouch(j.p);bank.onTouch(j.p);
  expect(j.save.coins).toBe(15);
  expect(j.save.flags).toEqual({'qi:let_spelunker':1});
  const restored=deserialize(j.recorded.at(-1)!);
  expect(restored.collected).toEqual(['secret:k_exit:18,13','coins:k_exit:23,14']);
  expect(restored.coins).toBe(15);
  const reload=fixture(restored);
  expect(spawnEntity(purse,reload.p)).toBeNull();
  expect(spawnEntity(letter,reload.p)).toBeNull();
  reload.place(54.5,81);spawnEntity(secret,reload.p)!.onTouch(reload.p);
  expect(reload.recorded).toEqual([]);
});

test('exact metadata is fail-closed in Mine, not a requirement for Classic archive',()=>{
  const j=fixture();
  expect(spawnEntity({...lever,x:M.x+1},j.p)).toBeNull();
  expect(spawnEntity({...lever,mineHatch:false},j.p)).toBeNull();
  expect(spawnEntity({...purse,purse:false},j.p)).toBeNull();
  expect(spawnEntity({...letter,concealed:false},j.p)).toBeNull();
  expect(spawnEntity({...secret,concealSense:false},j.p)).toBeNull();
  const old=fixture(newSave(),'ru',classic);
  expect(spawnEntity({type:'coins',x:23,y:14,amount:15},old.p)).toMatchObject({amount:15,key:purse.key,purse:false});
  expect(spawnEntity({type:'qitem',x:21,y:14,id:letter.id},old.p)).toBeInstanceOf(QuestItem);
  expect(spawnEntity({type:'secret',x:18,y:13,w:6,h:2},old.p)).toMatchObject({key:secret.key,concealSense:false});
});
