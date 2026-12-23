import {makeWillow} from '../src/world/expedition-willow';
import {SPOOR_ROOM} from '../src/world/spoor-route';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Gate} from '../src/game/entities/mech';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {SPLIT_SHORE_MARK} from '../src/story/expedition-split-shore';
import {TUGAI_NEST_REPAIRED} from '../src/story/expedition-tugai-nest';
import {willowCheckpoint,willowCrossing,willowGateProof,willowLinked} from '../src/story/expedition-willow-checkpoint';
import {whereNext} from '../src/ui/wherenext';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {EMPTY_NEST_ROOM} from '../src/world/empty-nest-route';
import {previewOpenings} from '../src/world/preview-passages';
import {POST_BASKET_ROOM} from '../src/world/expedition-post-basket';
import {REED_ROOM} from '../src/world/reed-bundles-route';
import {SPLIT_ROOM} from '../src/world/split-route';
import {TUGAI_OXBOW_LAYOUT,TUGAI_OXBOW_ROOM,TUGAI_OXBOW_COINS} from '../src/world/tugai-oxbow-route';
import {SURVEY as Q} from '../src/world/tugai-survey';
import {WILLOW_LAYOUT as W,WILLOW_ROOM,WILLOW_GATE} from '../src/world/willow-route';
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
const willow=()=>getRoom(WILLOW_ROOM)!;
const old=()=>({nest:getRoom(EMPTY_NEST_ROOM)!,oxbow:getRoom(TUGAI_OXBOW_ROOM)!,split:getRoom(SPLIT_ROOM)!,
  reed:getRoom(REED_ROOM)!,basket:getRoom(POST_BASKET_ROOM)!});
function archive():Slot{
  const s=newSave();s.room=WILLOW_ROOM;s.saveId='v_camp';s.visited=['v_camp'];
  s.abilities=['double'];s.coins=42;s.flags={[Q.quest]:1,[Q.bridge]:1,[Q.reeds]:1,[SPLIT_SHORE_MARK]:1};
  s.collected=[TUGAI_OXBOW_COINS];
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

test('the two active Willow door pairs have no Albasty or item proof, and the Spoor face opens only in the linked variant',()=>{
  const room=willow(),{nest,oxbow,reed}=old(),s=archive();
  expect(willowLinked(room,nest,'nest')).toBe(true);
  expect(willowLinked(room,oxbow,'oxbow')).toBe(true);
  expect(willowCrossing(room,nest,'nest','r',89,8)).toBe(true);
  expect(willowCrossing(nest,room,'nest','l',0,8)).toBe(true);
  expect(willowCrossing(room,oxbow,'oxbow','u',14,0)).toBe(true);
  expect(willowCrossing(oxbow,room,'oxbow','d',105,50)).toBe(true);
  expect(willowCrossing(oxbow,room,'oxbow','d',102,50)).toBe(false);
  expect(willowCrossing(nest,room,'nest','l',0,12)).toBe(false);
  expect([room,nest,oxbow,reed].map(r=>willowGateProof(r,WILLOW_GATE,s))).toEqual([true,true,true,undefined]);
  const horizontal=previewOpenings(room,nest,3,0),vertical=previewOpenings(room,oxbow,0,-1);
  expect(horizontal.length).toBeGreaterThan(0);
  expect(vertical.length).toBeGreaterThan(0);
  for(const route of [...horizontal,...vertical]){
    expect(route.gates).toContain(WILLOW_GATE);
    expect(route.gates.every(g=>willowGateProof(room,g,{abilities:[]})===true)).toBe(false);
    expect(route.gates.every(g=>willowGateProof(room,g,s)===true)).toBe(true);
  }
  expect(roomInfos().get(WILLOW_ROOM)?.doors.map(d=>d.to).sort()).toEqual([EMPTY_NEST_ROOM,TUGAI_OXBOW_ROOM,SPOOR_ROOM].sort());
  const [x,t,b]=W.spoor.willow;
  expect(makeWillow(true,true,false).rows.slice(t,b+1).every(row=>row[x]==='#')).toBe(true);
  expect(room.rows.slice(t,b+1).every(row=>row[x]==='.')).toBe(true);
});

test('both physical face styles reject raw Double and Albasty flags; a genuinely owned Double opens without either',()=>{
  const s=archive(),r=run(s);
  const faces=[
    [EMPTY_NEST_ROOM,[[W.nest.nest[0],W.nest.nest[1]]],[2,10]],
    [TUGAI_OXBOW_ROOM,[[W.oxbow.oxbow[0],W.oxbow.oxbow[2]]],TUGAI_OXBOW_LAYOUT.start],
    [WILLOW_ROOM,[[W.nest.willow[0],W.nest.willow[1]],[W.oxbow.willow[0],W.oxbow.willow[2]]],W.start],
  ] as const;
  for(const [room,points,stand] of faces){
    s.abilities=['swim','hook'];s.flags[WILLOW_GATE]=1;s.flags['boss:albasty']=1;
    r.at(room,stand);r.tick(2);
    const gates=points.map(([x,y])=>r.p.ents.find(e=>e instanceof Gate&&e.x===x*TILE&&e.y===y*TILE) as Gate);
    expect(gates.every(g=>g instanceof Gate&&g.solid.active)).toBe(true);
    s.abilities=['double'];s.flags[WILLOW_GATE]=0;s.flags['boss:albasty']=0;
    for(const gate of gates){
      expect(gate.isOpen(r.p)).toBe(true);
      for(let tick=0;tick<36;tick++)gate.update(r.p);
      expect(gate.solid.active).toBe(false);
    }
  }
},150000);

test('native Continue stays dry with a real prior visit and a single live return, preserving old Oxbow and Arzu history',()=>{
  const room=willow(),previous=old(),s=archive();
  s.flags[TUGAI_NEST_REPAIRED]=1;
  expect(willowCheckpoint(s,room,previous)).toBe('v_camp');
  s.visited.push(WILLOW_ROOM);
  expect(willowCheckpoint(s,room,{...previous,nest:undefined})).toBe(WILLOW_ROOM);
  expect(willowCheckpoint(s,room,{...previous,oxbow:undefined})).toBe(WILLOW_ROOM);
  expect(willowCheckpoint(s,room,{...previous,oxbow:undefined,nest:undefined})).toBe('v_camp');
  const r=run(deserialize(serialize(s))),[x,y]=W.start;
  r.p.enter();r.tick(8);
  expect([r.p.def.id,r.p.player.cx/TILE,r.p.player.bottom/TILE,r.p.player.onGround,r.p.hp]).toEqual([WILLOW_ROOM,x+.5,y+1,true,5]);
  expect([r.p.save.flags,r.p.save.coins,r.p.save.collected]).toEqual([s.flags,42,[TUGAI_OXBOW_COINS]]);
  expect(travelStops(r.p.save.visited).some(r=>r.id===WILLOW_ROOM)).toBe(false);
  for(const mode of ['explore','hints','help'] as const){
    s.routeGuidance=mode;
    expect(JSON.stringify(whereNext(s,WILLOW_ROOM))).not.toMatch(/t_spoor|След зверя|animal spoor/i);
  }
},65000);
