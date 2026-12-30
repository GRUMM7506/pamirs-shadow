import {EMPTY_NEST_ROOM} from '../src/world/empty-nest-route';
import {makeSplitChannels} from '../src/world/expedition-split-channels';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {SPLIT_SHORE_MARK,SPLIT_SHORE_WORDS,splitShoreMarked} from '../src/story/expedition-split-shore';
import {splitShoreAllowed,splitShoreCheckpoint,splitShoreCrossing,splitShoreLinked} from '../src/story/expedition-split-shore-checkpoint';
import {DialogModal} from '../src/ui/dialog';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {POST_BASKET_ROOM} from '../src/world/expedition-post-basket';
import {TUGAI_CAMP_LAYOUT,TUGAI_CAMP_ROOM} from '../src/world/expedition-tugai-camp';
import {REED_ROOM} from '../src/world/reed-bundles-route';
import {SPLIT_LAYOUT as S,SPLIT_ROOM} from '../src/world/split-route';
import {SURVEY as Q,SURVEY_REWARD} from '../src/world/tugai-survey';
import {getRoom} from '../src/world/world';
import {mask} from './helpers';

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
const live=()=>[getRoom(SPLIT_ROOM)!,getRoom(REED_ROOM)!,getRoom(POST_BASKET_ROOM)!] as const;
function archive():Slot{
  const s=newSave();s.room=SPLIT_ROOM;s.saveId='v_camp';s.visited=['v_camp'];
  s.abilities=['double'];s.coins=42;s.flags={[Q.quest]:1,[Q.bridge]:1,[Q.reeds]:1};
  return s;
}
function run(s:Slot,lang:Lang='en'){
  const input=new Input(),game={input,settings:{lang,shake:false,vibrate:false},setScene:vi.fn(),
    fadeTo:(_n:number,f:()=>void)=>f()} as unknown as Game;
  const p=new Play(game,s,-1),writes:Slot[]=[];
  Object.assign(p,{weather:()=>{},prepareSeamCamera:()=>{},hintOnce:()=>{},autosave:()=>writes.push(deserialize(serialize(s)))});
  vi.spyOn(p.heroView,'update').mockImplementation(()=>{});
  const at=(id:string,[x,y]:readonly [number,number])=>
    p.loadRoom(id,{x:(x+.5)*TILE-p.player.body.w/2,y:(y+1)*TILE-p.player.body.h});
  const tick=(n:number,...actions:Action[])=>{for(let i=0;i<n;i++){input.feed(mask(...actions));p.update();}};
  const up=()=>{tick(8);tick(1,'up');tick(3);};
  return {p,at,up,tick,writes};
}

test('Double is the only live Split permission, both directions match the exact paired aperture, and the Nest face opens only in the linked variant',()=>{
  const [split,reed]=live(),s=archive();
  expect(splitShoreLinked(split,reed)).toBe(true);
  expect(splitShoreCrossing(reed,split,'d',44)).toBe(true);
  expect(splitShoreCrossing(split,reed,'u',74)).toBe(true);
  expect(splitShoreCrossing(split,reed,'d',74)).toBe(false);
  expect(splitShoreCrossing(split,reed,'u',44)).toBe(false);
  expect(splitShoreAllowed(s)).toBe(true);
  s.flags[SPLIT_SHORE_MARK]=1;s.abilities=['swim','hook'];
  expect(splitShoreAllowed(s)).toBe(false);
  expect(roomInfos().get(SPLIT_ROOM)?.doors.map(d=>d.to).sort()).toEqual([REED_ROOM,EMPTY_NEST_ROOM].sort());
  const [x,t,b]=S.nest.split;
  expect(makeSplitChannels(true,false).rows.slice(t,b+1).every(row=>row[x]==='#')).toBe(true);
  expect(split.rows.slice(t,b+1).every(row=>row[x]==='.')).toBe(true);
});

test('safe Continue uses a known Split and real dry return, never a lone local mark, and creates no Travel stop',()=>{
  const rooms=live(),s=archive();
  s.flags[SPLIT_SHORE_MARK]=1;
  expect(splitShoreCheckpoint(s,...rooms)).toBe('v_camp');
  s.visited.push(SPLIT_ROOM);
  expect(splitShoreCheckpoint(s,...rooms)).toBe(SPLIT_ROOM);
  expect(splitShoreCheckpoint(s,rooms[0],undefined,rooms[2])).toBe('v_camp');
  const r=run(deserialize(serialize(s))),[x,y]=S.start;
  r.p.enter();r.tick(8);
  expect([r.p.def.id,r.p.player.cx/TILE,r.p.player.bottom/TILE,r.p.player.onGround,r.p.hp]).toEqual([SPLIT_ROOM,x+.5,y+1,true,5]);
  expect([r.p.save.flags,r.p.save.coins,r.p.save.collected]).toEqual([s.flags,42,s.collected]);
  expect(travelStops(r.p.save.visited).some(room=>room.id===SPLIT_ROOM)).toBe(false);
},65000);

test('native shore mark with the real old map and both observations still cannot turn Arzu in without the Fork',()=>{
  const s=archive(),r=run(s);
  r.at(SPLIT_ROOM,S.shoreMark);r.up();
  expect(r.p.player.onGround).toBe(true);
  expect([s.flags[SPLIT_SHORE_MARK],s.flags[Q.route],s.flags[Q.quest],s.coins]).toEqual([1,undefined,1,42]);
  expect(r.writes.some(w=>w.flags[SPLIT_SHORE_MARK]===1)).toBe(true);
  r.at(TUGAI_CAMP_ROOM,TUGAI_CAMP_LAYOUT.arzu);r.up();
  expect(r.p.modal).toBeNull();
  expect(r.p.toast?.text).toMatch(/Arzu|embankment|fork/i);
  expect([s.flags[Q.route],s.flags[Q.quest],s.coins]).toEqual([undefined,1,42]);
},65000);

test('a saved completed Arzu report remains paid once after adding/revisiting the independent shore mark',()=>{
  const s=archive();s.flags[Q.quest]=2;s.flags[Q.route]=1;s.coins=42+SURVEY_REWARD;
  const r=run(s);
  r.at(SPLIT_ROOM,S.shoreMark);r.up();
  const fresh=run(deserialize(serialize(s)));
  fresh.at(TUGAI_CAMP_ROOM,TUGAI_CAMP_LAYOUT.arzu);fresh.up();
  expect(fresh.p.modal).toBeInstanceOf(DialogModal);
  expect((fresh.p.modal as DialogModal).script).toHaveLength(1);
  for(let i=0;i<3;i++){fresh.tick(12);fresh.tick(1,'confirm');fresh.tick(1);}
  expect([fresh.p.save.flags[SPLIT_SHORE_MARK],fresh.p.save.flags[Q.quest],fresh.p.save.flags[Q.route],fresh.p.save.coins])
    .toEqual([1,2,1,42+SURVEY_REWARD]);
},65000);

test.each(['ru','tg','en'] as const)('%s copy names locally visible evidence, not a survey report or reward',lang=>{
  const words=SPLIT_SHORE_WORDS[lang];
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.inspect)).toBeLessThanOrEqual(180);
  expect(Object.values(words).join(' ')).not.toMatch(/Арзу|Arzu|монет|coins|отчёт|report/iu);
  expect(splitShoreMarked({flags:{[SPLIT_SHORE_MARK]:1}})).toBe(true);
  expect(splitShoreMarked({flags:{[SPLIT_SHORE_MARK]:-1}})).toBe(false);
});
