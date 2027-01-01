import './helpers/quiet-passages';
import { expect, test, vi } from 'vitest';
import { TILE } from '../src/config';
import { Input, type Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import { CoinCache, SavePoint, Shot, Sign } from '../src/game/entities/items';
import { ASH, Echo, RED } from '../src/game/entities/under';
import type { Game } from '../src/game/game';
import { Play } from '../src/game/play';
import { deserialize, newSave, serialize } from '../src/game/save';
import { UNDER_HALL_WALL_NOTE } from '../src/story/expedition-under-hall';
import { UNDER_HALL_CACHE_SKIN, UNDER_HALL_LAYOUT, UNDER_HALL_PURSE, underHallCacheOpeningKnown, underHallCacheSkin } from '../src/world/under-hall-route';
import { getRoom } from '../src/world/world';
import { roomInfos } from '../src/ui/worldmap';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';
import { mask } from './helpers';

vi.mock('../src/world/expedition-mode', () => ({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements', () => ({unlockAchievement:vi.fn(),checkAchievements:vi.fn()}));
vi.hoisted(() => {
  const sink:unknown = new Proxy(function(){}, {
    get: (_target,key) => key === Symbol.toPrimitive ? () => 0 : key === 'length' ? 0 : sink,
    set: () => true, apply: () => sink, construct: () => sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas ??= sink;
  (globalThis as {document?:unknown}).document ??= sink;
  (globalThis as {ImageData?:unknown}).ImageData ??= class {
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number, readonly height:number) {this.data = new Uint8ClampedArray(width*height*4);}
  };
});

function field(earlierPurse=false,lightAndSense=false,archive?:string,room='x_drop') {
  const old = newSave();
  old.room = old.saveId = 'x_drop';
  old.visited = ['k_root','x_drop'];
  old.coins = 20;
  old.flags[SOGD_PUBLIC] = 1;
  if(earlierPurse||lightAndSense){
    old.abilities=['light'];
    old.equipped=['sense'];
    old.amulets=['sense'];
  }
  if(earlierPurse)old.collected=[UNDER_HALL_PURSE];
  const save = deserialize(archive??serialize(old));
  const input = new Input();
  const game = {input,settings:{shake:false,vibrate:false,flashes:false,lang:'tg'},
    fadeTo:(_frames:number,fn:()=>void)=>fn(),setScene:vi.fn()} as unknown as Game;
  const p = new Play(game,save,-1),recorded:string[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},autosave:vi.fn(()=>recorded.push(serialize(save))),hintOnce:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom(room,'save');
  const x = () => p.player.cx/TILE, floor = () => p.player.bottom/TILE;
  const tick = (n:number,...actions:Action[]) => {
    for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}
  };
  const status = () => `${p.def.id}: x=${x()} feet=${floor()} hp=${p.hp}`;
  const until = (condition:()=>boolean,max:number,...actions:Action[]) => {
    for(let i=0;i<max&&!condition();i++)tick(1,...actions);
    expect(condition(),status()).toBe(true);
  };
  return {p,x,floor,tick,until,status,recorded};
}
type Walk = ReturnType<typeof field>;

function walk(j:Walk,to:number,settle=10){
  const dir = j.x() < to ? 'right' : 'left';
  j.until(() => dir==='right'?j.x()>=to:j.x()<=to,420,dir);
  j.tick(settle);
}

function drop(j:Walk,to:number){
  j.tick(2);j.tick(1,'down','jump');
  j.until(()=>j.p.player.onGround&&j.floor()===to,80);
}

function jump(j:Walk,to:number,floor:number){
  j.tick(2);
  for(let i=0;i<65;i++){
    const close=Math.abs(j.x()-to)<.23;
    if(i>0&&j.p.player.onGround&&j.floor()===floor&&close){j.tick(5);return;}
    const controls:Action[]=close?[]:j.x()<to?['right']:['left'];
    if(i<24)controls.push('jump');
    j.tick(1,...controls);
  }
  expect([j.floor(),Math.round(j.x())],j.status()).toEqual([floor,Math.round(to)]);
}


function enter(j:Walk){
  j.tick(110);
  walk(j,56.6,12);
  expect(j.floor(),j.status()).toBe(25);
  j.tick(24,'right','jump');
  walk(j,66.4,18);
  j.until(()=>j.p.def.id==='x_hall',235,'right');
  j.tick(16);
  expect([j.floor(),j.p.hp],j.status()).toEqual([11,5]);
}
function echo(j:Walk):Echo{
  const foes=j.p.ents.filter((e):e is Echo=>e instanceof Echo);
  expect(foes).toHaveLength(1);
  return foes[0]!;
}
function hallCache(j:Walk):CoinCache|undefined{
  return j.p.ents.find((e):e is CoinCache=>e instanceof CoinCache&&e.key===UNDER_HALL_PURSE);
}
function outsidePurse(j:Walk){
  walk(j,14.5);
  for(const f of [14,17,20,23])drop(j,f);
  walk(j,11.55);
}
function leave(j:Walk) {
  j.until(()=>j.p.def.id==='x_drop',320,'left');
  j.tick(16);
  expect([j.floor(),j.p.hp],j.status()).toEqual([28,5]);
}

test('one grounded scratch and samovar stay quiet in the real Hall and the original dry seam returns',()=>{
  const j=field(); enter(j);
  const e=echo(j);
  walk(j,8.25);j.tick(100);
  const sign=j.p.ents.find(o=>o instanceof Sign) as Sign;
  expect([sign.text,sign.show>.8,sign.dir]).toEqual([UNDER_HALL_WALL_NOTE.textTg,true,null]);
  walk(j,20.5);j.tick(105);
  const samovar=j.p.ents.find(o=>o instanceof SavePoint);
  expect(samovar).toBeDefined();
  expect([j.p.hp,e.windup,e.state,j.p.save.coins,j.p.save.collected]).toEqual([5,0,0,20,[]]);
  leave(j);
});

test('the real Echo keeps a stable warning with flashes off and actual paired attacks are avoidable on the dry return',()=>{
  const j=field(); enter(j);
  const e=echo(j);
  walk(j,27.5,18);
  jump(j,33.4,11);
  walk(j,49.9,0);
  j.until(()=>e.windup>0,150);
  const ringShades:string[]=[];
  const ctx={strokeStyle:'',fillStyle:'',lineWidth:0,globalAlpha:1,
    strokeRect(){ringShades.push(this.strokeStyle);},fillRect(){}};
  for(let i=0;i<4;i++){
    expect(e.windup,j.status()).toBeGreaterThan(0);
    ringShades.length=0;
    e.render(ctx as unknown as CanvasRenderingContext2D,j.p,200,120);
    expect(ringShades).toContain(RED);
    if(i<3)j.tick(1);
  }
  j.until(()=>j.p.ents.some(o=>o instanceof Shot&&!o.dead&&o.color===ASH[4]),35);
  j.until(()=>j.p.ents.some(o=>o instanceof Shot&&!o.dead&&o.color===RED),22);
  walk(j,41.6,0);jump(j,38.4,11);
  walk(j,27.4,0);j.tick(18);jump(j,22.6,11);
  leave(j);
  expect([j.p.save.abilities,j.p.save.deaths,j.p.save.coins]).toEqual([[],0,20]);
});

test('the Hall skin is physical until a real sword swing; old +15 and opening save separately exactly once',()=>{
  const j=field(false,true); enter(j);
  const cache=hallCache(j)!;
  expect([cache.amount,cache.purse,cache.cx/TILE]).toEqual([15,true,UNDER_HALL_LAYOUT.purse[0]+.5]);
  outsidePurse(j);
  j.tick(20,'light');
  expect(j.p.lighting).toBe(true);
  const drawImage=vi.fn(),fillRect=vi.fn(),add=vi.spyOn(j.p.lightLayer,'add');
  const ctx={drawImage,fillRect} as unknown as CanvasRenderingContext2D;
  cache.render(ctx,j.p,60,40);
  cache.lights(j.p);
  expect([drawImage.mock.calls.length,add.mock.calls.length,cache.onHit(j.p),j.p.save.coins]).toEqual([0,0,false,20]);
  expect(j.p.save.collected).not.toContain(UNDER_HALL_PURSE);
  const skin=UNDER_HALL_CACHE_SKIN;
  const broken=()=>[skin.top,skin.top+1,skin.bottom].every(y=>j.p.map.get(skin.x,y)===T.EMPTY);
  expect([skin.top,skin.top+1,skin.bottom].every(y=>j.p.map.get(skin.x,y)===T.BREAK)).toBe(true);
  j.p.save.abilities.push('dash');
  j.tick(1,'left','dash');j.tick(18,'left');j.tick(12);
  expect(j.x()).toBeGreaterThanOrEqual(11);
  expect(broken()).toBe(false);
  expect(j.recorded).toHaveLength(0);
  j.tick(1,'attack');j.until(broken,40);
  expect([j.p.save.coins,j.p.save.collected]).toEqual([20,[expect.stringMatching(/^wall:x_hall:10,2[0-2]$/)]]);
  expect(j.recorded).toHaveLength(1);
  const snapshot=j.recorded[0]!;
  const archived=field(false,false,snapshot,'x_hall');
  archived.tick(6);
  expect([archived.p.def.id,archived.floor(),archived.p.hp]).toEqual(['x_hall',11,5]);
  expect([skin.top,skin.top+1,skin.bottom].every(y=>archived.p.map.get(skin.x,y)===T.EMPTY)).toBe(true);
  expect([hallCache(archived)?.key,archived.p.save.coins,archived.recorded.length]).toEqual([UNDER_HALL_PURSE,20,0]);
  walk(j,9.85,10);
  expect(j.p.save.coins,j.status()).toBe(20);
  cache.render(ctx,j.p,60,40);
  cache.lights(j.p);
  expect([drawImage.mock.calls.length,add.mock.calls.length]).toEqual([1,1]);
  add.mockRestore();
  j.until(()=>j.p.save.collected.includes(UNDER_HALL_PURSE),110,'left');j.tick(12);
  expect([j.p.save.coins,j.p.save.collected.filter(k=>k===UNDER_HALL_PURSE)]).toEqual([35,[UNDER_HALL_PURSE]]);
  expect(j.recorded.filter(raw=>deserialize(raw).collected.includes(UNDER_HALL_PURSE))).toHaveLength(1);
  walk(j,14.5);
  for(const f of [20,17,14,11])jump(j,14.5,f);
  leave(j);
  j.until(()=>j.p.def.id==='x_hall',85,'right');j.tick(16);
  outsidePurse(j);walk(j,8.5);
  expect([hallCache(j),j.p.save.coins,j.p.save.collected.filter(k=>k===UNDER_HALL_PURSE)]).toEqual([undefined,35,[UNDER_HALL_PURSE]]);
},120000);

test('legacy real payout or raw wall proof reopens only this exact authored skin without adding receipts',()=>{
  const hall=getRoom('x_hall')!,skin=UNDER_HALL_CACHE_SKIN;
  expect(underHallCacheSkin(hall)).toBe(true);
  expect(underHallCacheOpeningKnown(['secret:x_hall:31,7','wall:x_hall:9,22','wall:x_hall:10,23'])).toBe(false);
  expect(underHallCacheOpeningKnown(['wall:x_drop:10,22'])).toBe(false);
  for(const y of [20,21,22])expect(underHallCacheOpeningKnown([`wall:x_hall:10,${y}`])).toBe(true);
  const old=field(true);enter(old);
  expect(old.p.map.get(skin.x,skin.bottom)).toBe(T.EMPTY);
  expect(old.p.save.collected).toEqual([UNDER_HALL_PURSE]);
  expect([hallCache(old),old.p.save.coins,old.recorded.length]).toEqual([undefined,20,0]);
  expect(roomInfos().get('x_hall')?.hintedSecrets).toEqual([]);
  expect(roomInfos().get('x_hall')?.doors.map(d=>d.to).sort()).toEqual(['x_drop','x_frame','x_stage']);
},65000);

test('a serialized older +15 Hall receipt is not paid or drawn again in the same physical recess',()=>{
  const j=field(true);enter(j);outsidePurse(j);walk(j,8.5,30);
  expect([hallCache(j),j.p.save.coins,j.p.save.collected]).toEqual([undefined,20,[UNDER_HALL_PURSE]]);
});

test('ordinary bait and low traverses cross the Hall with a live Echo in both directions',()=>{
  const j=field();enter(j);
  const e=echo(j);
  walk(j,27.5,18);jump(j,33.4,11);
  walk(j,55.55,0);
  j.until(()=>j.p.ents.some(o=>o instanceof Shot&&!o.dead&&o.color===RED),35);
  walk(j,67.5,0);
  expect([j.floor(),j.p.hp],j.status()).toEqual([14,5]);
  jump(j,72.25,11);
  walk(j,77.45);
  expect([j.floor(),j.p.hp,j.p.save.abilities,e.dead],j.status()).toEqual([11,5,[],false]);
  walk(j,72.65,0);
  // Keep the second lead pointed at the far terrace, then leave below the shot.
  const reds=()=>j.p.ents.filter((o):o is Shot=>o instanceof Shot&&!o.dead&&o.color===RED);
  const prior=new Set(reds());
  j.until(()=>reds().some(o=>!prior.has(o)),250);
  walk(j,41.6,0);
  expect([j.floor(),j.p.hp],j.status()).toEqual([14,5]);
  jump(j,38.4,11);
  walk(j,27.4,0);j.tick(18);jump(j,22.6,11);
  leave(j);

});
