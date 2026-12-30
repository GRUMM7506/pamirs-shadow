import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Input,type Action} from '../src/engine/input';
import {Player,type Ability,type PlayerEvent} from '../src/game/player';
import {Play} from '../src/game/play';
import {newSave,deserialize,serialize} from '../src/game/save';
import {spawnEntity} from '../src/game/spawn';
import {Anchor,RearAscentAnchor} from '../src/game/entities/items';
import {makeWatchRear,watchRearAscentClear,watchRearAscentMounted,watchRearAscentReserved,WATCH_REAR_ASCENT_RINGS,WATCH_REAR_LAYOUT as B} from '../src/world/expedition-watch-rear';
import {parseRoom,type RoomDef} from '../src/world/room';
import {trackAllows} from '../src/story/expedition-pamir-track-route';
import {mask,run,TestHost} from './helpers';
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
    constructor(readonly w:number,readonly h:number){this.data=new Uint8ClampedArray(w*h*4);}
  };
});
const authored=()=>makeWatchRear(true,true,true,true,true);
const tagged=(r:RoomDef)=>(r.ents??[]).filter(e=>e.type==='anchor'&&e.watchRearAscent===true);
const liveSave=()=>{
  const s=newSave();s.abilities=['dash','double','hook'];s.bosses=['dark','leopard'];return s;
};
test('only the nine mounted rings differ; every old tile, exit gate, prop and reward remains',()=>{
  const old=makeWatchRear(true,true,true,true),r=authored();
  expect(r.rows).toEqual(old.rows);expect(r.footprint).toEqual(old.footprint);
  expect((r.ents??[]).filter(e=>e.watchRearAscent!==true)).toEqual(old.ents);
  expect(r.decorations).toEqual(old.decorations);
  expect(tagged(r).map(e=>[e.x,e.y])).toEqual(WATCH_REAR_ASCENT_RINGS);
  expect(watchRearAscentMounted(r)).toBe(true);
  const absent={...r,ents:r.ents?.filter(e=>e.y!==117)};
  const moved={...r,ents:r.ents?.map(e=>e.watchRearAscent===true&&e.y===117?{...e,x:e.x+1}:e)};
  const blocked={...r,rows:r.rows.map((row,y)=>y===98?row.slice(0,47)+'#'+row.slice(48):row)};
  expect(watchRearAscentMounted(absent)).toBe(false);expect(watchRearAscentMounted(moved)).toBe(false);
  expect(watchRearAscentMounted(blocked)).toBe(false);
  expect(watchRearAscentMounted({...r,x:r.x+1})).toBe(false);
});
test('real spawn and existing Play.anchors require authored room, real owned Hook and Leopard, and explicit upward input',()=>{
  const s=liveSave(),def=authored(),input=new Input();
  const p={def,save:s,input,rush:null,ents:[],map:parseRoom(def).map,player:{cx:47.5*TILE,cy:123.375*TILE}} as unknown as Play;
  const mount=()=>{p.ents=tagged(def).flatMap(e=>{const a=spawnEntity(e,p);return a?[a]:[];});};
  mount();expect(p.ents).toHaveLength(9);expect(p.ents.every(e=>e instanceof RearAscentAnchor)).toBe(true);
  for(const keys of [[],['left'],['right'],['down'],['dash'],['down','up']] as Action[][]){
    input.feed(mask(...keys));
    expect(Play.prototype.anchors.call(p).some(a=>a.active)).toBe(false);
  }
  input.feed(mask('up'));expect(Play.prototype.anchors.call(p).filter(a=>a.active)).toEqual([{x:47.5*TILE,y:117.5*TILE,active:true}]);
  s.abilities=['dash','double'];s.flags['ab:hook']=1;
  expect(Play.prototype.anchors.call(p).some(a=>a.active)).toBe(false);mount();expect(p.ents).toHaveLength(0);
  s.abilities.push('hook');s.bosses=['dark'];
  for(const bad of ['1',false,0,-1,NaN,Infinity]){
    (s.flags as Record<string,unknown>)['boss:leopard']=bad;mount();expect(p.ents).toHaveLength(0);
  }
  s.flags['boss:leopard']=1;mount();expect(p.ents).toHaveLength(9);
  p.save=deserialize(serialize(s));mount();expect(p.ents).toHaveLength(9);
  try{
    mode.atlas=true;mount();expect(p.ents).toHaveLength(0);
    mode.atlas=false;mode.expedition=false;mount();expect(p.ents).toHaveLength(0);
    mode.expedition=true;p.rush={} as NonNullable<Play['rush']>;mount();expect(p.ents).toHaveLength(0);
  }finally{mode.atlas=false;mode.expedition=true;}
});
test('reserved positions reject untagged/cross-kind duplicates, moved and malformed mounts; custom room anchors retain ordinary behavior',()=>{
  const def=authored(),[ring]=tagged(def);
  if(!ring)throw Error('Missing candidate ring');
  const plain={type:'anchor',x:ring.x,y:ring.y};
  const duplicate={...def,ents:[...(def.ents??[]),plain]};
  const rescueDuplicate={...def,ents:[...(def.ents??[]),{...plain,type:'rescueAnchor'}]};
  const missingTag={...def,ents:def.ents?.map(e=>e===ring?plain:e)};
  const moved={...def,ents:def.ents?.map(e=>e===ring?{...ring,y:ring.y-1}:e)};
  const malformed={...def,ents:[...(def.ents??[]),{...ring,x:ring.x+1,watchRearAscent:'true'}]};
  const other={...def,id:'editor_unrelated',ents:[ring]};
  const p={def,save:liveSave(),rush:null} as unknown as Play;
  // The same narrow helper is used by spawnEntity and validator.buildVRoom.
  for(const broken of [duplicate,rescueDuplicate,missingTag,moved,malformed,{...def,w:1},{...def,x:def.x+1}]){
    p.def=broken;
    expect(watchRearAscentMounted(broken)).toBe(false);
    for(const e of broken.ents??[])if(watchRearAscentReserved(broken,e))expect(spawnEntity(e,p)).toBeNull();
  }
  p.def=other;
  expect(watchRearAscentReserved(other,ring)).toBe(false);
  expect(spawnEntity(ring,p)).toBeInstanceOf(Anchor);
  expect(spawnEntity(ring,p)).not.toBeInstanceOf(RearAscentAnchor);
  p.def=def;
  const unrelated={type:'anchor',x:45,y:123};
  expect(watchRearAscentReserved(def,unrelated)).toBe(false);
  expect(spawnEntity(unrelated,p)).toBeInstanceOf(Anchor);
  expect(watchRearAscentReserved(def,plain)).toBe(true);
  expect(spawnEntity(plain,p)).toBeNull();
});
test('only new ring aim checks live full-solid obstructions; one-way and inactive platforms remain usable',()=>{
  const def=authored(),map=parseRoom(def).map,input=new Input(),s=liveSave();
  const cx=47.5*TILE,cy=123.375*TILE;
  const p={def,save:s,input,rush:null,ents:[],map,player:{cx,cy}} as unknown as Play;
  p.ents=tagged(def).flatMap(e=>{const anchor=spawnEntity(e,p);return anchor?[anchor]:[];});
  const generic=new Anchor(46,117);p.ents.push(generic);
  input.feed(mask('up'));
  const selected=()=>Play.prototype.anchors.call(p).find(e=>e.x===cx&&e.y===117.5*TILE)?.active;
  const ordinary=()=>Play.prototype.anchors.call(p).find(e=>e.x===generic.cx&&e.y===generic.cy)?.active;
  expect(selected()).toBe(true);expect(ordinary()).toBe(true);
  const gate={x:46*TILE,y:120*TILE,w:3*TILE,h:TILE,active:true,oneWay:false,dx:0,dy:0};
  map.solids.push(gate);
  expect(selected()).toBe(false);expect(ordinary()).toBe(true);
  gate.active=false;expect(selected()).toBe(true);
  gate.active=true;gate.oneWay=true;expect(selected()).toBe(true);
  map.set(47,120,1);expect(selected()).toBe(false);expect(ordinary()).toBe(true);
  expect(watchRearAscentClear(map,cx,cy,cx,cy-500)).toBe(false);
});
function setup(abilities:Ability[],enable:boolean,x=47.3){
  const s=liveSave();s.abilities=abilities;
  const def=authored(),map=parseRoom(def).map,p=new Player(),h=new TestHost(map,abilities);
  const hooks:number[]=[];
  h.event=(e:PlayerEvent,_x?:number,y?:number)=>{h.events.push(e);if(e==='hook'&&y!==undefined)hooks.push(y/TILE);};
  h.anchors=()=>enable&&watchRearAscentMounted(def)&&trackAllows(s)?tagged(def).map(e=>({
    x:(e.x+.5)*TILE,y:(e.y+.5)*TILE,active:h.input.axisY()===-1&&watchRearAscentClear(map,p.cx,p.cy,(e.x+.5)*TILE,(e.y+.5)*TILE),
  })):[];
  let time=0;
  const tick=(n:number,...acts:Action[])=>{run(p,h,n,()=>mask(...acts));time+=n;};
  const feet=()=>p.bottom/TILE,center=()=>p.cx/TILE;
  const dry=()=>expect([p.inWater,map.solidRect(p.x,p.y,p.body.w,p.body.h),h.events.filter(e=>['hazard','deep','drown'].includes(e))]).toEqual([false,false,[]]);
  p.place(x*TILE-p.body.w/2,124*TILE-p.body.h);tick(4);
  return {p,h,tick,time:()=>time,feet,center,dry,hooks};
}
type Runner=ReturnType<typeof setup>;
function oldAscent(j:Runner,delay:number){
  for(const floor of [...B.middle].reverse()){
    j.tick(delay,'jump');j.tick(1);j.tick(1,'jump');
    for(let i=0;i<80&&!(j.p.onGround&&j.feet()===floor);i++)j.tick(1,'jump');
    if(!j.p.onGround||j.feet()!==floor)return false;
    j.tick(1);
  }
  return true;
}
function hookAscent(j:Runner){
  let last=Infinity;j.tick(1,'up');
  for(let i=0;i<700;i++){
    if(j.p.onGround&&j.feet()===70)return;
    const a=j.p.aimAnchor(j.h);
    if(a&&a.y/TILE<last&&a.y<j.p.cy){
      last=a.y/TILE;j.tick(1,'up','dash');j.tick(1,'up');continue;
    }
    const dx=47.5-j.center();j.tick(1,...(Math.abs(dx)>.5?[dx>0?'right':'left'] as Action[]:[]),'up');
  }
  throw Error('did not reach original f70 with actual upward hooks');
}
test('late upward hook chain beats the fastest sampled ordinary Double route by at least one third, no kit/position/reward changes',()=>{
  const times:number[]=[];
  for(let delay=13;delay<=28;delay++){
    const old=setup(['dash','double','hook'],false);
    if(oldAscent(old,delay)){old.dry();expect(old.hooks).toEqual([]);times.push(old.time()-4);}
  }
  expect(times.length).toBeGreaterThan(0);
  const a=setup(['dash','double','hook'],true);
  hookAscent(a);a.dry();expect(a.feet()).toBe(70);expect(a.p.onGround).toBe(true);
  expect(a.hooks).toEqual(WATCH_REAR_ASCENT_RINGS.map(([,y])=>y+.5));
  expect(a.time()-4).toBeLessThanOrEqual(Math.min(...times)*2/3);
  const noDouble=setup(['dash','hook'],true);hookAscent(noDouble);noDouble.dry();
  expect(noDouble.feet()).toBe(70);expect(noDouble.h.events).not.toContain('djump');
});
test('missed sideways dash and deliberately broken upward chain catch existing shelf, then real retry reaches f70',()=>{
  const j=setup(['dash','double','hook'],true,39.5);
  j.tick(1,'left','dash');j.tick(30);
  expect(j.hooks).toEqual([]);expect(j.feet()).toBe(124);j.dry();
  for(let i=0;i<80&&j.center()<47.1;i++)j.tick(1,'right');j.tick(7);
  expect(Math.abs(j.center()-47.5)).toBeLessThan(.8);
  j.tick(1,'up','dash');j.tick(80);
  expect(j.hooks).toHaveLength(1);expect(j.feet()).toBe(118);expect(j.p.onGround).toBe(true);j.dry();
  hookAscent(j);j.dry();expect(j.feet()).toBe(70);
});
