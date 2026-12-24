import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {T} from '../src/engine/tilemap';
import {Gate} from '../src/game/entities/mech';
import {Sign} from '../src/game/entities/items';
import {TugaiNestBoar} from '../src/game/entities/tugai-nest';
import type {Game} from '../src/game/game';
import {Play} from '../src/game/play';
import {deserialize,newSave,serialize} from '../src/game/save';
import type {Lang} from '../src/game/settings';
import {SPLIT_SHORE_MARK} from '../src/story/expedition-split-shore';
import {TUGAI_NEST_REPAIRED} from '../src/story/expedition-tugai-nest';
import {SPOOR_DEN_NOTE} from '../src/story/expedition-spoor';
import {spoorCheckpoint,spoorCrossing,spoorLinked} from '../src/story/expedition-spoor-checkpoint';
import {whereNext} from '../src/ui/wherenext';
import {roomInfos,travelStops} from '../src/ui/worldmap';
import {SURVEY as Q} from '../src/world/tugai-survey';
import {SPOOR_LAYOUT,SPOOR_ROOM,SPOOR_GATE} from '../src/world/spoor-route';
import {WILLOW_ROOM} from '../src/world/willow-route';
import {WAVES_ROOM} from '../src/world/waves-route';
import {TUGAI_NET_ROOM,TUGAI_NET_GATE,TUGAI_NET_LAYOUT} from '../src/world/net-route';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import {netLinked} from '../src/story/expedition-tugai-net-route';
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
function archive():Slot{
  const s=newSave();s.room=SPOOR_ROOM;s.saveId='v_camp';s.visited=['v_camp'];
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

test('Spoor keeps the exact Willow Double pair and opens authored lower Waves and High Net seams',()=>{
  const w=getRoom(WILLOW_ROOM)!,sp=getRoom(SPOOR_ROOM)!,s=archive();
  expect(spoorLinked(sp,w)).toBe(true);
  expect(spoorCrossing(w,sp,'l',25)).toBe(true);
  expect(spoorCrossing(sp,w,'r',8)).toBe(true);
  expect(spoorCrossing(w,sp,'r',25)).toBe(false);
  expect(spoorCrossing(w,sp,'l',22)).toBe(false);
  const [sx,t,b]=SPOOR_LAYOUT.willow.spoor;
  const torn={...sp,ents:sp.ents?.filter(e=>e.type!=='gate'||e.x!==sx||e.y!==t)};
  expect(spoorLinked(torn,w)).toBe(false);
  expect(roomInfos().get(SPOOR_ROOM)?.doors.map(d=>d.to).sort()).toEqual([WILLOW_ROOM,WAVES_ROOM,TUGAI_NET_ROOM].sort());
  const legacy=makeTugaiSpoor(true,true),[nx,nt,nb]=TUGAI_NET_LAYOUT.spoor;
  for(const y of [6,7,8,9,10]){
    expect(legacy.rows[y]?.[0]).toBe('#');
    expect(sp.rows[y]?.[0]).toBe('.');
  }
  expect(netLinked(getRoom(TUGAI_NET_ROOM),sp,'spoor')).toBe(true);
  expect(sp.ents?.filter(e=>e.type==='gate'&&e.x===nx&&e.y===nt)).toEqual([
    expect.objectContaining({w:1,h:nb-nt+1,flag:TUGAI_NET_GATE}),
  ]);
  for(const y of [40,41,42,43,44])expect(sp.rows[y]?.[0]).toBe('.');
  for(const mode of ['explore','hints','help'] as const){
    s.routeGuidance=mode;
    expect(JSON.stringify(whereNext(s,SPOOR_ROOM))).not.toMatch(/t_net|t_waves|Сеть|Волны/i);
  }
  expect(b-t).toBe(4);
});

test('both actual Gate actors reject raw Double, old Albasty and old regional proofs',()=>{
  const s=archive(),r=run(s);
  s.abilities=['swim','hook'];s.flags[SPOOR_GATE]=1;s.flags['boss:albasty']=1;
  s.flags[Q.quest]=2;s.flags[Q.route]=1;s.flags[TUGAI_NEST_REPAIRED]=1;s.flags[SPLIT_SHORE_MARK]=1;
  for(const [id,face,stand] of [[WILLOW_ROOM,SPOOR_LAYOUT.willow.willow,[2,27]],
    [SPOOR_ROOM,SPOOR_LAYOUT.willow.spoor,SPOOR_LAYOUT.start]] as const){
    s.abilities=['swim','hook'];r.at(id,stand);r.tick(2);
    const gate=r.p.ents.find(e=>e instanceof Gate&&e.x===face[0]*TILE&&e.y===face[1]*TILE) as Gate;
    expect(gate).toBeInstanceOf(Gate);expect(gate.solid.active).toBe(true);
    s.abilities=['double'];s.flags[SPOOR_GATE]=0;s.flags['boss:albasty']=0;
    expect(gate.isOpen(r.p)).toBe(true);
    for(let t=0;t<36;t++)gate.update(r.p);
    expect(gate.solid.active).toBe(false);
  }
},85000);

test('known dry Spoor Continue preserves old history and falls back without actual Double',()=>{
  const s=archive(),sp=getRoom(SPOOR_ROOM),w=getRoom(WILLOW_ROOM);
  const old={nest:getRoom('t_nest'),oxbow:getRoom('t_oxbow'),split:getRoom('t_split'),reed:getRoom('t_reed'),basket:getRoom('t_basket')};
  expect(spoorCheckpoint(s,sp,w,old)).toBe('v_camp');
  s.visited.push(WILLOW_ROOM,SPOOR_ROOM);
  expect(spoorCheckpoint(s,sp,w,old)).toBe(SPOOR_ROOM);
  expect(spoorCheckpoint(s,sp,undefined,old)).toBe('v_camp');
  const r=run(deserialize(serialize(s))),[x,y]=SPOOR_LAYOUT.start;
  r.p.enter();r.tick(8);
  expect([r.p.def.id,r.p.player.cx/TILE,r.p.player.bottom/TILE,r.p.player.onGround,r.p.hp]).toEqual([SPOOR_ROOM,x+.5,y+1,true,5]);
  expect([r.p.save.flags,r.p.save.coins,r.p.save.collected]).toEqual([s.flags,42,s.collected]);
  expect(travelStops(r.p.save.visited).some(room=>room.id===SPOOR_ROOM)).toBe(false);
  s.abilities=[];s.flags[SPOOR_GATE]=1;
  expect(spoorCheckpoint(s,sp,w,old)).toBe('v_camp');
},65000);

test('a real lower boar exists without quest reward; the grounded sketch requires a real opened silt plug',()=>{
  const s=archive(),r=run(s);
  const flags={...s.flags};
  const [px,pt,,pb]=SPOOR_LAYOUT.plug;
  r.at(SPOOR_ROOM,[px+1,pb]);r.tick(8,'left');
  expect(r.p.player.bottom/TILE).toBe(pb+1);
  expect(r.p.map.get(px,pb)).toBe(T.BREAK);
  const sketch=r.p.ents.find(e=>e instanceof Sign&&e.text===SPOOR_DEN_NOTE.textEn) as Sign;
  expect(sketch).toBeInstanceOf(Sign);
  expect(sketch.isVisible(r.p)).toBe(false);
  expect(r.p.ents.some(e=>e instanceof TugaiNestBoar)).toBe(true);
  const save=vi.spyOn(r.p,'autosave');save.mockClear();
  r.tick(1,'attack');r.tick(24);
  expect([r.p.map.get(px,pt),r.p.map.get(px,pb)]).toEqual([T.EMPTY,T.EMPTY]);
  expect(sketch.isVisible(r.p)).toBe(false);
  expect(save).toHaveBeenCalledTimes(1);
  expect(s.collected).toEqual([expect.stringMatching(/^wall:t_spoor:12,2[67]$/)]);
  r.tick(31,'left');r.tick(10);
  expect(r.p.player.onGround).toBe(true);
  expect(sketch.isVisible(r.p)).toBe(true);
  expect([s.flags,s.coins]).toEqual([flags,42]);
  const resumed=run(deserialize(serialize(s)));
  resumed.at(SPOOR_ROOM,SPOOR_LAYOUT.start);resumed.tick(5);
  expect([resumed.p.map.get(px,pt),resumed.p.map.get(px,pb)]).toEqual([T.EMPTY,T.EMPTY]);
},95000);
