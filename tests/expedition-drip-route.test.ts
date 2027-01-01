import './helpers/quiet-passages';
import { expect,test,vi } from 'vitest';
import { TILE } from '../src/config';
import { Input,type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Game } from '../src/game/game';
import { CrystalBug } from '../src/game/entities/enemies';
import { CoinCache, FallingRock } from '../src/game/entities/items';
import { Play } from '../src/game/play';
import { deserialize,newSave,serialize } from '../src/game/save';
import { boundaries,checkRoomShape,parseRoom } from '../src/world/room';
import { drip, DRIP_BRACE_LAYOUT, DRIP_CACHE, DRIP_PURSE, DRIP_ROOM } from '../src/world/expedition-drip';
import { crystalWalk } from '../src/world/expedition-crystal';
import { CAVE_BRACE } from '../src/world/cave-brace';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { roomInfos } from '../src/ui/worldmap';
import { EXPEDITION } from '../src/world/expedition';
import { previewOpenings } from '../src/world/preview-passages';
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
function fixture(save=newSave(),room=crystalWalk.id,px=6.5,py=27.375,checkpoint=true){
  const input=new Input(),game={input,settings:{shake:false,vibrate:false,lang:'ru'},fadeTo:vi.fn(),setScene:vi.fn()} as unknown as Game;
  const p=new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:()=>recorded.push(serialize(save)),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,checkpoint?'save':{x:px*TILE-p.player.body.w/2,y:py*TILE-p.player.body.h/2});
  const x=()=>p.player.cx/TILE;
  const damage:Array<[number,number,number]>=[], hurt=p.damage.bind(p);
  vi.spyOn(p,'damage').mockImplementation((n,from,forced)=>{
    damage.push([x(),p.player.bottom/TILE,from/TILE]);
    hurt(n,from,forced);
  });
  const status=()=>p.def.id+' x='+x()+' feet='+p.player.bottom/TILE+' hp='+p.hp+' damage='+JSON.stringify(damage);
  const tick=(n:number,...keys:Action[])=>{
    for(let i=0;i<n;i++){
      input.feed(mask(...keys));p.update();
    }
  };
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);
    return i;
  };
  return {p,tick,x,until,recorded,status};
}
type Walker=ReturnType<typeof fixture>;

const foot=(j:Walker)=>j.p.player.bottom/TILE;

function walk(j:Walker,target:number,n=400){
  const dir=j.x()<target?'right':'left';
  j.until(()=>dir==='right'?j.x()>=target:j.x()<=target,n,dir);
}
function eligible(){
  const s=newSave();s.flags[SOGD_PUBLIC]=1;return s;
}
function align(j:Walker,x:number){
  walk(j,x);j.tick(10);
}
function down(j:Walker,f:number){
  j.tick(2);
  j.until(()=>foot(j)===f,70,'down');
}
function hop(j:Walker,f:number){
  j.tick(20,'jump');j.tick(25);
  expect(foot(j),j.status()).toBe(f);
}
function crystalBank(j:Walker){
  align(j,36.1);
  for(const f of [25,22,19,16,13])hop(j,f);
  align(j,57.37);
  j.tick(12,'right','jump');j.tick(35);
  expect(foot(j),j.status()).toBe(12);
  walk(j,106.5);j.tick(10);
  expect(foot(j),j.status()).toBe(17);
  align(j,105.45);
  for(const f of [20,23,26,28])down(j,f);
  align(j,147);
}
function creep(j:Walker,dir:'left'|'right',destination:string){
  for(let n=0;n<160&&j.p.def.id!==destination;n++){
    j.tick(1,dir);j.tick(2);
  }
  expect(j.p.def.id,j.status()).toBe(destination);
}
function toBrace(j:Walker){
  align(j,28.4);
  j.tick(20,'right','jump');j.tick(25);
  expect(foot(j),j.status()).toBe(9);
  walk(j,43.5);j.tick(9,'right');
  j.tick(16,'right','jump');j.tick(25);
  expect(foot(j),j.status()).toBe(11);
  walk(j,53.8);j.tick(12);
  expect(foot(j),j.status()).toBe(12);
}
function goBack(j:Walker,dodge=false){
  walk(j,50.55);j.tick(9,'left');
  j.tick(20,'left','jump');j.tick(25);
  expect(foot(j),j.status()).toBe(11);
  walk(j,40.55);j.tick(15);
  expect(foot(j),j.status()).toBe(12);
  j.tick(20,'left','jump');j.tick(25);
  expect(foot(j),j.status()).toBe(9);
  if(dodge){j.tick(26,'left','jump');j.tick(22,'left');}
  j.until(()=>j.p.def.id===crystalWalk.id,360,'left');
}
function deck(j:Walker){
  return j.p.map.solids.find(s=>s.x===DRIP_BRACE_LAYOUT.deck.x*TILE && s.y===DRIP_BRACE_LAYOUT.deck.y*TILE && s.oneWay);
}
function lower(j:Walker){
  align(j,93.3);
  for(const f of [15,18,21,24,27])down(j,f);
}

test('107 preserves its exact two active dry mouths, grounded objects and masked legacy purse',()=>{
  expect(checkRoomShape(drip)).toEqual([]);
  expect([drip.x,drip.y,drip.footprint]).toEqual([-10,11,['1111','0001']]);
  for(const openings of [previewOpenings(crystalWalk,drip,5,1),previewOpenings(drip,crystalWalk,-1,0)]){
    expect(openings).toHaveLength(4);
    expect(openings.every(o=>o.gates.length===0&&!o.verticalTravel)).toBe(true);
  }
  expect(EXPEDITION.some(r=>r.id==='k_pool')).toBe(true);
  const {map,ents}=parseRoom(drip);
  for(const b of boundaries(drip))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dy?0:i);
    expect(map.get(x,y),x+','+y).toBe((x===0||x===119)&&y>=6&&y<=10?T.EMPTY:T.SOLID);
  }
  expect(ents.filter(e=>e.type==='caveBrace').map(e=>[e.x,e.y,e.span])).toEqual([[54,11,undefined],[57,12,true]]);
  expect(ents.filter(e=>e.type==='enemy')).toEqual([{type:'enemy',kind:'cbug',x:34,y:12}]);
  expect([map.get(34,13),map.get(54,12),map.get(57,12),map.get(57,15),map.get(60,12)])
    .toEqual([T.SOLID,T.SOLID,T.EMPTY,T.SPIKE,T.SOLID]);
  expect(map.get(DRIP_CACHE.x,DRIP_CACHE.y)).toBe(T.FAKE);
  expect(roomInfos().get(DRIP_ROOM)?.hintedSecrets).toEqual([]);
  expect(ents.filter(e=>e.type==='coins')).toEqual([{type:'coins',x:107,y:26,key:DRIP_PURSE,amount:5,purse:true}]);
});

test('from actual Crystal checkpoint an ordinary player can creep both ways without extra powers or gates',()=>{
  const s=eligible(),j=fixture(s);
  crystalBank(j);
  expect(foot(j),j.status()).toBe(28);
  creep(j,'right',DRIP_ROOM);
  expect(foot(j),j.status()).toBe(11);
  walk(j,5);j.tick(10);
  walk(j,2.55);j.tick(10);
  creep(j,'left',crystalWalk.id);
  expect([foot(j),j.p.hp,s.abilities,s.coins,s.collected]).toEqual([28,5,[],0,[]]);
});

test('late Dash crosses each dry face and plants the hero safely on the opposite floor',()=>{
  const s=newSave();s.abilities.push('dash');
  const j=fixture(s,crystalWalk.id,146.9,27.375,false);
  j.tick(8,'right');j.tick(1,'right','dash');
  j.until(()=>j.p.def.id===DRIP_ROOM,24,'right');
  expect(foot(j),j.status()).toBe(11);
  j.tick(55);walk(j,3.7);j.tick(10);
  j.tick(1,'left','dash');j.until(()=>j.p.def.id===crystalWalk.id,24,'left');
  expect([foot(j),j.p.hp,s.deaths]).toEqual([28,5,0]);
});

test('bracing is a real hit, not Up; live hazard stops, then ordinary return and original hidden +5',()=>{
  const s=eligible(),j=fixture(s,crystalWalk.id,147,27.375,false);
  j.until(()=>j.p.def.id===DRIP_ROOM,90,'right');
  toBrace(j);
  const bug=j.p.ents.find((e):e is CrystalBug=>e instanceof CrystalBug);
  expect(bug?.dead).toBe(false);
  expect(deck(j)?.active).toBe(false);
  j.tick(49,'up');j.tick(2);
  expect(s.flags[CAVE_BRACE]).toBeUndefined();
  expect(j.p.ents.some(e=>e instanceof FallingRock)).toBe(true);
  j.tick(1,'attack');
  j.until(()=>s.flags[CAVE_BRACE]===1,12);
  expect(deck(j)?.active).toBe(false);
  j.until(()=>deck(j)?.active===true,40);
  expect(deserialize(j.recorded.at(-1)!).flags[CAVE_BRACE]).toBe(1);
  j.tick(150);
  expect(j.p.ents.filter(e=>e instanceof FallingRock)).toHaveLength(0);
  walk(j,110);j.tick(22,'right');
  expect(j.p.def.id).toBe(DRIP_ROOM);
  expect(s.coins).toBe(0);
  lower(j);align(j,100);
  expect(s.coins).toBe(0);
  walk(j,107.5);j.tick(9);
  expect([s.coins,s.collected]).toEqual([5,[DRIP_PURSE]]);
  const saved=deserialize(j.recorded.at(-1)!);
  expect([saved.coins,saved.collected]).toEqual([5,[DRIP_PURSE]]);
  align(j,93.3);
  for(const f of [24,21,18,15,12])hop(j,f);
  goBack(j);
  expect([foot(j),j.p.hp,s.deaths,s.abilities]).toEqual([28,5,0,[]]);
  const resumed=fixture(saved,DRIP_ROOM);
  expect(resumed.p.ents.some(e=>e instanceof CoinCache&&e.key===DRIP_PURSE)).toBe(false);
  expect(deck(resumed)?.active).toBe(true);
});

test('a warning leaves time for an ordinary jump over the unbraced gap and the same west return',()=>{
  const s=eligible(),j=fixture(s,crystalWalk.id,148,27.375,false);
  j.until(()=>j.p.def.id===DRIP_ROOM,90,'right');
  toBrace(j);
  walk(j,56.2);j.tick(10);
  const fresh=()=>j.p.ents.some(e=>e instanceof FallingRock&&e.warn>=46);
  j.until(fresh,110);
  j.tick(28,'right','jump');j.tick(24);
  expect(foot(j),j.status()).toBe(12);
  expect(j.x(),j.status()).toBeGreaterThan(60);
  expect(j.p.hp,j.status()).toBe(5);
  walk(j,60.65);j.tick(11);
  j.until(fresh,105);
  j.tick(28,'left','jump');j.tick(24);
  expect(foot(j),j.status()).toBe(12);
  expect(j.x(),j.status()).toBeLessThan(57);
  expect(j.p.hp,j.status()).toBe(5);
  goBack(j,true); // jump again from the rack, above the beetle's upward volley
  expect([foot(j),s.flags[CAVE_BRACE],j.p.hp,s.deaths,s.abilities],j.status()).toEqual([28,undefined,5,0,[]]);
});

test('late abilities and braced floor use the same real east mouth, not a flag-only passage',()=>{
  const s=eligible();s.abilities.push('dash','wall','double','hook','light','pogo');
  s.flags[CAVE_BRACE]=1;
  const j=fixture(s,crystalWalk.id,147.9,27.375,false);
  j.until(()=>j.p.def.id===DRIP_ROOM,90,'right');toBrace(j);
  walk(j,110);j.tick(40,'right');
  expect(j.p.map.get(119,9)).toBe(T.EMPTY);
  expect(foot(j),j.status()).toBe(12);
  j.tick(19,'right','jump');j.tick(23);
  expect(foot(j),j.status()).toBe(11);
  j.tick(7,'right');j.tick(1,'right','dash');
  j.until(()=>j.p.def.id==='k_pool',45,'right');
  expect([j.p.def.id,foot(j),j.p.hp]).toEqual(['k_pool',11,5]);
});

test('an archived purse and latched brace stay intact on ordinary Continue',()=>{
  const old=newSave();old.room=DRIP_ROOM;old.saveId=DRIP_ROOM;
  old.collected.push(DRIP_PURSE);old.coins=17;old.flags[CAVE_BRACE]=1;
  const j=fixture(old,DRIP_ROOM);
  expect([j.p.def.id,foot(j),j.p.hp]).toEqual([DRIP_ROOM,11,5]);
  expect(deck(j)?.active).toBe(true);
  expect(j.p.ents.some(e=>e instanceof CoinCache&&e.key===DRIP_PURSE)).toBe(false);
  expect([old.coins,old.flags[CAVE_BRACE],old.collected]).toEqual([17,1,[DRIP_PURSE]]);
});
