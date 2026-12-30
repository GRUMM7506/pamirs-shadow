import {SPLIT_ROOM} from '../src/world/split-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input} from '../src/engine/input';
import {Sign} from '../src/game/entities/items';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {REED_BINDINGS_NOTE,REED_RIVER_DRAWING} from '../src/story/expedition-reed-bundles';
import {reedBundlesAllowed,reedBundlesCheckpoint,reedBundlesCrossing,reedBundlesLinked} from '../src/story/expedition-reed-bundles-checkpoint';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {POST_BASKET_FLAG,POST_BASKET_ROOM} from '../src/world/expedition-post-basket';
import {REED_GATE,REED_LAYOUT as R,REED_ROOM} from '../src/world/reed-bundles-route';
import {getRoom} from '../src/world/world';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/ui/achievements',()=>({checkAchievements:vi.fn(),unlockAchievement:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
  (globalThis as {document?:unknown}).document??=sink;
  (globalThis as {ImageData?:unknown}).ImageData??=class{
    readonly data:Uint8ClampedArray;
    constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}
  };
});

type Slot=ReturnType<typeof newSave>;
const live=()=>[getRoom(REED_ROOM)!,getRoom(POST_BASKET_ROOM)!] as const;
function archive():Slot{
  const s=newSave();s.room=REED_ROOM;s.saveId='v_camp';s.visited=['v_camp'];
  s.abilities=['double'];s.coins=42;s.flags={[POST_BASKET_FLAG]:1,'q:mill_flour':2};
  return s;
}
function enter(s:Slot,lang:Lang='en',at?:readonly [number,number]){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const play=new Play(game,s,-1);
  Object.assign(play,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>{}});
  vi.spyOn(play.heroView,'update').mockImplementation(()=>{});
  if(at)play.loadRoom(REED_ROOM,{x:(at[0]+.5)*TILE-play.player.body.w/2,y:(at[1]+1)*TILE-play.player.body.h});
  else play.enter();
  for(let i=0;i<8;i++){input.feed(0);play.update();}
  return play;
}

test('the only actual Reed opening is a reciprocal exact Double gate, not a Hook or survey result',()=>{
  const [reed,basket]=live(),s=archive();
  expect(reedBundlesLinked(reed,basket)).toBe(true);
  expect(reedBundlesCrossing(reed,basket,'u',14)).toBe(true);
  expect(reedBundlesCrossing(basket,reed,'d',14)).toBe(true);
  expect(reedBundlesCrossing(reed,basket,'u',17)).toBe(false);
  expect(reedBundlesCrossing(reed,basket,'d',14)).toBe(false);
  expect(reedBundlesAllowed(s)).toBe(true);
  s.flags[POST_BASKET_FLAG]=0;expect(reedBundlesAllowed(s)).toBe(true);
  s.abilities=['swim','hook'];expect(reedBundlesAllowed(s)).toBe(false);
  const torn={...basket,ents:basket.ents?.filter(e=>e.flag!==REED_GATE)};
  expect(reedBundlesLinked(reed,torn)).toBe(false);
  expect(roomInfos().get(REED_ROOM)?.doors.map(d=>d.to).sort()).toEqual([POST_BASKET_ROOM,SPLIT_ROOM].sort());
  expect(getRoom(SPLIT_ROOM)).toBeDefined();
});

test('the archive needs known reeds and its genuine dry reciprocal return, not the old survey marker',()=>{
  const [reed,basket]=live(),s=archive();
  expect(reedBundlesCheckpoint(s,reed,basket)).toBe('v_camp');
  s.visited.push(REED_ROOM);s.flags[POST_BASKET_FLAG]=0;
  expect(reedBundlesCheckpoint(s,reed,basket)).toBe(REED_ROOM);
  expect(reedBundlesCheckpoint(s,reed,undefined)).toBe('v_camp');
  const [x,y]=R.start,rows=[...reed.rows];
  rows[y+1]=rows[y+1]!.slice(0,x)+'.'+rows[y+1]!.slice(x+1);
  expect(reedBundlesCheckpoint(s,{...reed,rows},basket)).toBe('v_camp');
});

test('native Continue lands safely with only Double and preserves the old Basket flag, funds and history',()=>{
  const s=archive();s.visited.push(REED_ROOM);
  const first=enter(deserialize(serialize(s))),[x,y]=R.start;
  expect([first.def.id,first.player.cx/TILE,first.player.bottom/TILE,first.player.onGround,first.hp]).toEqual([REED_ROOM,x+.5,y+1,true,5]);
  expect([first.save.flags,first.save.coins,first.save.collected]).toEqual([s.flags,42,s.collected]);
  expect(travelStops(first.save.visited).some(r=>r.id===REED_ROOM)).toBe(false);
  s.abilities=['hook','swim'];
  const stale=enter(deserialize(serialize(s)));
  expect([stale.def.id,stale.player.onGround,stale.hp]).toEqual(['v_camp',true,5]);
  expect([stale.save.flags,stale.save.coins,stale.save.collected]).toEqual([s.flags,42,s.collected]);
},65000);

test.each([['ru','text'],['tg','textTg'],['en','textEn']] as const)('%s dry drawing displays native readable local evidence, not a new quest', (lang,key)=>{
  const s=archive(),prior={...s.flags};
  const p=enter(s,lang,R.drawing);
  const drawing=p.ents.filter(e=>e instanceof Sign).find(e=>e.text===REED_RIVER_DRAWING[key]);
  expect(drawing?.dir).toBeNull();
  expect(drawing?.show).toBeGreaterThan(.5);
  expect(p.player.onGround).toBe(true);
  expect(drawing!.lines.every(line=>textWidth(line)<=170)).toBe(true);
  expect([...REED_RIVER_DRAWING[key],...REED_BINDINGS_NOTE[key]].filter(ch=>!hasGlyph(ch))).toEqual([]);
  expect([s.flags,s.coins,s.collected]).toEqual([prior,42,[]]);
},65000);
