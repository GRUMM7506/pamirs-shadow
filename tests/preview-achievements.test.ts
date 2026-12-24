import {afterEach,expect,test,vi} from 'vitest';
import {Input} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {newSave,STORE} from '../src/game/save';
import {checkAchievements,resetPending,unlockedSet} from '../src/ui/achievements';
import {spawnBoss} from '../src/game/entities/bosses';
import {rushNext} from '../src/ui/bossrush';
import {sound} from '../src/audio/sound';

vi.mock('../src/world/expedition-mode',()=>({expedition:false,atlas:false}));
vi.mock('../src/gfx/atmos-prebaked',()=>({prepareAtmos:vi.fn(),cancelAtmosPreparation:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
});
afterEach(()=>{resetPending();vi.restoreAllMocks();vi.unstubAllGlobals();});

function fixture(preview:boolean,slot=-1){
  const storage=new Map<string,string>([[STORE.ach,'["tea"]']]),ops:string[]=[];
  vi.stubGlobal('localStorage',{getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>{ops.push(k);storage.set(k,v);},removeItem:(k:string)=>{ops.push(k);storage.delete(k);}});
  vi.spyOn(sound,'sfx').mockImplementation(()=>{});
  vi.spyOn(sound,'music').mockImplementation(()=>{});
  const game={input:new Input(),settings:{shake:false,vibrate:false,lang:'ru',keyHints:2},setScene:vi.fn(),fadeTo:vi.fn()} as unknown as Game;
  const save=newSave();save.abilities=['dash'];
  const p=new Play(game,save,slot,preview);
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{}});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  p.loadRoom('c_roof','save');p.toast=null;ops.length=0;
  return {p,ops,storage};
}

test.each([0,-1])('direct/draft disposable preview at slot %i does not unlock periodic or travel achievement',(slot)=>{
  const {p,ops,storage}=fixture(true,slot);
  checkAchievements(p);p.travel('c_roof');
  expect(p.def.id).toBe('c_roof');
  expect(storage.get(STORE.ach)).toBe('["tea"]');
  expect(ops.filter(k=>k===STORE.ach)).toEqual([]);
  expect(unlockedSet().has('dash')).toBe(false);
  expect(unlockedSet().has('traveller')).toBe(false);
});

test('selected real game earns periodic and travel achievements',()=>{
  const {p,ops}=fixture(false,0);
  checkAchievements(p);p.travel('c_roof');
  expect(unlockedSet().has('dash')).toBe(true);expect(unlockedSet().has('traveller')).toBe(true);
  expect(ops.filter(k=>k===STORE.ach)).toHaveLength(2);
});

test.each([true,false])('flawless native finish event respects explicit preview=%s',(preview)=>{
  const {p,ops}=fixture(preview);
  const boss=spawnBoss(p,'serpent',18,10)!;
  p.hitsTaken=0;
  boss.finish(p);
  expect(p.save.flags['boss:serpent']).toBe(1);
  expect(unlockedSet().has('flawless')).toBe(!preview);
  expect(ops.filter(k=>k===STORE.ach)).toHaveLength(preview?0:1);
});

test('official Rush remains eligible despite its negative slot',()=>{
  const {p,ops}=fixture(false,-1);
  p.rush={i:0,time:0,done:false,arenas:[{room:'c_boss',boss:'serpent',title:'test'}] as unknown as NonNullable<Play['rush']>['arenas'],cfg:{foe:'all',diff:'normal',hp:5,amulets:[]},official:true};
  checkAchievements(p);expect(unlockedSet().has('dash')).toBe(false);
  const boss=spawnBoss(p,'serpent',18,10)!;
  p.hitsTaken=0;
  // Exercise the real native finish event separately from final Rush reward.
  vi.spyOn(p,'rushNext').mockImplementation(()=>{});
  boss.finish(p);expect(unlockedSet().has('flawless')).toBe(true);
  rushNext(p);expect(p.rush.done).toBe(true);expect(unlockedSet().has('rush')).toBe(true);
  expect(ops.filter(k=>k===STORE.ach)).toHaveLength(2);
});
