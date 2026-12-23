import {makeEmptyNest} from '../src/world/expedition-empty-nest';
import {WILLOW_ROOM} from '../src/world/willow-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {hasGlyph,textWidth} from '../src/gfx/font';
import {SPLIT_SHORE_MARK} from '../src/story/expedition-split-shore';
import {TUGAI_NEST_REPAIRED,TUGAI_NEST_WORDS,tugaiNestRepaired} from '../src/story/expedition-tugai-nest';
import {emptyNestCheckpoint,emptyNestCrossing,emptyNestGateProof,emptyNestLinked} from '../src/story/expedition-tugai-nest-checkpoint';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {EMPTY_NEST_GATE,EMPTY_NEST_LAYOUT as N,EMPTY_NEST_ROOM} from '../src/world/empty-nest-route';
import {POST_BASKET_ROOM} from '../src/world/expedition-post-basket';
import {REED_ROOM} from '../src/world/reed-bundles-route';
import {SPLIT_ROOM} from '../src/world/split-route';
import {SURVEY as Q} from '../src/world/tugai-survey';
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
const live=()=>[getRoom(EMPTY_NEST_ROOM)!,getRoom(SPLIT_ROOM)!,getRoom(REED_ROOM)!,getRoom(POST_BASKET_ROOM)!] as const;
function archive():Slot{
  const s=newSave();s.room=EMPTY_NEST_ROOM;s.saveId='v_camp';s.visited=['v_camp'];
  s.abilities=['double'];s.coins=42;s.flags={[Q.quest]:1,[Q.bridge]:1,[Q.reeds]:1,[SPLIT_SHORE_MARK]:1};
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

test('strict reciprocal Double proof is scoped to the actual dry horizontal arena and the Willow face is live only for the linked builder',()=>{
  const [nest,split,reed]=live(),s=archive();
  expect(emptyNestLinked(nest,split)).toBe(true);
  expect(emptyNestCrossing(nest,split,'r',26)).toBe(true);
  expect(emptyNestCrossing(split,nest,'l',26)).toBe(true);
  expect(emptyNestCrossing(split,nest,'r',26)).toBe(false);
  expect(emptyNestCrossing(split,nest,'l',20)).toBe(false);
  expect([nest,split,reed].map(r=>emptyNestGateProof(r,EMPTY_NEST_GATE,s))).toEqual([true,true,undefined]);
  s.abilities=['hook','swim'];s.flags[TUGAI_NEST_REPAIRED]=1;
  expect([nest,split].map(r=>emptyNestGateProof(r,EMPTY_NEST_GATE,s))).toEqual([false,false]);
  expect(roomInfos().get(EMPTY_NEST_ROOM)?.doors.map(d=>d.to).sort()).toEqual([SPLIT_ROOM,WILLOW_ROOM].sort());
  const [x,t,b]=N.willow.nest;
  expect(makeEmptyNest(true,false).rows.slice(t,b+1).every(row=>row[x]==='#')).toBe(true);
  expect(nest.rows.slice(t,b+1).every(row=>row[x]==='.')).toBe(true);
});

test('the two actual horizontal Gate colliders do not open for Hook, swimming or raw quest receipts',()=>{
  for(const ownDouble of [false,true]){
    const s=archive(),r=run(s);
    s.abilities=ownDouble?['double']:['swim','hook'];
    Object.assign(s.flags,{[EMPTY_NEST_GATE]:1,[TUGAI_NEST_REPAIRED]:1,[Q.route]:1});
    for(const [room,face,feet] of [[SPLIT_ROOM,N.split.split,[2,27]],[EMPTY_NEST_ROOM,N.split.nest,N.start]] as const){
      r.at(room,feet);r.tick(2);
      const gate=r.p.ents.find(e=>e instanceof Gate&&e.x===face[0]*TILE&&e.y===face[1]*TILE);
      expect(gate).toBeInstanceOf(Gate);
      expect((gate as Gate).solid.active).toBe(!ownDouble);
    }
  }
},150000);

test('native Continue respects the prior visit and cannot use a repaired perch as permission',()=>{
  const rooms=live(),s=archive();
  s.flags[TUGAI_NEST_REPAIRED]=1;
  expect(emptyNestCheckpoint(s,...rooms)).toBe('v_camp');
  s.visited.push(EMPTY_NEST_ROOM);
  expect(emptyNestCheckpoint(s,...rooms)).toBe(EMPTY_NEST_ROOM);
  const loaded=run(deserialize(serialize(s))),[x,y]=N.start;loaded.p.enter();loaded.tick(8);
  expect([loaded.p.def.id,loaded.p.player.cx/TILE,loaded.p.player.bottom/TILE,loaded.p.player.onGround,loaded.p.hp]).toEqual([EMPTY_NEST_ROOM,x+.5,y+1,true,5]);
  expect([loaded.p.save.flags,loaded.p.save.coins,loaded.p.save.collected]).toEqual([s.flags,42,[]]);
  expect(travelStops(loaded.p.save.visited).some(r=>r.id===EMPTY_NEST_ROOM)).toBe(false);
},65000);

test.each(['ru','tg','en'] as const)('%s text shows a repaired rim without claiming a quest, a payout, or a future exit',lang=>{
  const words=TUGAI_NEST_WORDS[lang];
  expect(Object.values(words).flatMap(w=>[...w].filter(ch=>!hasGlyph(ch)))).toEqual([]);
  expect(textWidth(words.place)).toBeLessThanOrEqual(190);
  expect(Object.values(words).join(' ')).not.toMatch(/Арзу|Arzu|Ива|Willow|Стариц|Oxbow|монет|coins/iu);
  expect(tugaiNestRepaired({flags:{[TUGAI_NEST_REPAIRED]:1}})).toBe(true);
  expect(tugaiNestRepaired({flags:{[TUGAI_NEST_REPAIRED]:-1}})).toBe(false);
});
