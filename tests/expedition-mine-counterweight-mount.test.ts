import './helpers/quiet-passages';
import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import type {Play} from '../src/game/play';
import {MineCounterweight,MineCounterweightGate,ensureMineCounterweightGate} from '../src/game/entities/mine-counterweight';
import {Gate,MovingPlatform} from '../src/game/entities/mech';
import {placeProps} from '../src/game/entities/props';
import {spawnEntity} from '../src/game/spawn';
import {newSave} from '../src/game/save';
import {MINE_COUNTERWEIGHT as A,MINE_HATCH_FLAG as F,mineCounterweightMounted,mineCounterweightRole} from '../src/world/mine-hatch';
import {oldMine,makeOldMine} from '../src/world/expedition-old-mine';
import {parseRoom,type RoomDef,type EntDef} from '../src/world/room';
import {TestHost} from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.mock('../src/audio/sound',()=>({sound:{sfx:vi.fn()}}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
function f(def:RoomDef=oldMine,flag:unknown=0){
  const room=parseRoom(def),{map}=room,save=newSave(),player=new Player(),host=new TestHost(map,[]);
  save.flags[F]=flag as number;
  player.place(22*TILE,49*TILE-player.body.h); // outside the upper grille sweep
  const p={def,room,map,save,player,input:host.input,ents:[],rush:false,shake:vi.fn()} as unknown as Play;
  return {p,room,save,map};
}
const actual=(def:RoomDef,e:EntDef)=>f(def,1).room.ents.find(a=>a.x===e.x&&a.y===e.y&&a.type===e.type)!;
const depot=oldMine.ents!.find(e=>e.type==='gate'&&e.x===43)!;

test('actual spawned grille and cage agree on strict mounted readiness; old Depot semantics are untouched',()=>{
  for(const value of [0,-1,undefined,null,'1',true,Infinity,NaN,1,2]){
    const j=f(oldMine,value);
    const g=spawnEntity(A.hatch,j.p) as MineCounterweightGate,cage=spawnEntity(A.hoist,j.p) as MineCounterweight;
    const external=spawnEntity(depot,j.p) as Gate;
    expect(g).toBeInstanceOf(MineCounterweightGate);expect(cage).toBeInstanceOf(MineCounterweight);
    expect(external).toBeInstanceOf(Gate);expect(external).not.toBeInstanceOf(MineCounterweightGate);
    j.p.ents.push(g,cage,external);ensureMineCounterweightGate(j.p);expect(j.p.ents).toHaveLength(3);
    const earned=typeof value==='number'&&Number.isFinite(value)&&value>0;
    expect(g.isOpen(j.p)).toBe(earned);expect(g.solid.active).toBe(!earned);
    expect(cage.solid.active).toBe(earned);expect(external.isOpen(j.p)).toBe(((value as number|null|undefined)??0)>0);
    j.save.flags[F]=1;
    for(let i=0;i<40;i++){g.update(j.p);cage.update(j.p);}
    expect(g.open).toBe(1);expect(g.solid.active).toBe(false);expect(cage.solid.active).toBe(true);
    j.save.flags[F]='1' as unknown as number;
    g.update(j.p);cage.update(j.p);
    expect(g.isOpen(j.p)).toBe(false);expect(g.solid.active).toBe(true);expect(cage.solid.active).toBe(false);
    expect(external.isOpen(j.p)).toBe(true);
    expect(j.save.collected).toEqual([]);
  }
});

test('private roles are local, exact single descriptors; malformed copies cannot create a cage or open the fallback',()=>{
  const base=makeOldMine(false).ents!;
  for(const additions of [
    [A.hatch],[A.hoist],
    [A.hatch,A.hatch,A.hoist],[A.hatch,A.hoist,A.hoist],
    [A.hatch,{...A.hatch,x:17},A.hoist],[A.hatch,A.hoist,{...A.hoist,x:13}],
    [{...A.hatch,flag:'other'},A.hoist],[{...A.hatch,h:3},A.hoist],
    [A.hatch,{...A.hoist,dy:-26}],[A.hatch,{...A.hoist,period:109}],
    [{type:'gate',x:16,y:45,w:1,h:4,flag:F,style:'bars'},A.hoist],
  ]){
    const def={...oldMine,ents:[...base,...additions]},j=f(def,1);
    expect(mineCounterweightMounted(def)).toBe(false);
    for(const e of additions)expect(spawnEntity(e,j.p)).toBeNull();
    // This is the same canonical closed fallback Play installs for a carved
    // upper mouth with no mounted shutter; it cannot inherit legacy flags.
    ensureMineCounterweightGate(j.p);ensureMineCounterweightGate(j.p);
    expect(j.p.ents).toHaveLength(1);
    const closed=j.p.ents[0] as MineCounterweightGate;
    expect(closed).toBeInstanceOf(MineCounterweightGate);
    expect(closed.isOpen(j.p)).toBe(false);expect(closed.solid.active).toBe(true);
    expect(spawnEntity(depot,j.p)).toBeInstanceOf(Gate);
  }
  const taggedElsewhere={...oldMine,id:'custom_mine'};
  const differentLayout={...oldMine,footprint:undefined};
  for(const def of [taggedElsewhere,differentLayout]){
    const j=f(def,1);
    expect(mineCounterweightRole(def,A.hoist)).toBeNull();
    expect(mineCounterweightRole(def,A.hatch)).toBeNull();
    expect(spawnEntity(A.hoist,j.p)).toBeInstanceOf(MovingPlatform);
    expect(spawnEntity(A.hatch,j.p)).not.toBeInstanceOf(MineCounterweightGate);
    ensureMineCounterweightGate(j.p);expect(j.p.ents).toHaveLength(0);
  }
  const ordinaryAtReserved={type:'platform',x:A.hoist.x,y:A.hoist.y,w:3,dx:3,period:240};
  const old=makeOldMine(false),unmodified={...old,ents:[...old.ents!,ordinaryAtReserved]};
  expect(mineCounterweightRole(unmodified,ordinaryAtReserved)).toBeNull();
  expect(spawnEntity(ordinaryAtReserved,f(unmodified,1).p)).toBeInstanceOf(MovingPlatform);
  const unrelated={type:'platform',x:25,y:74,w:3,dx:3,period:240};
  const def={...oldMine,ents:[...oldMine.ents!,unrelated]},j=f(def,1);
  expect(mineCounterweightMounted(def)).toBe(true);
  expect(spawnEntity(actual(def,unrelated),j.p)).toBeInstanceOf(MovingPlatform);
});

test('the authenticated mounted origin does not displace old deterministic railbed props',()=>{
  const layout=(r:RoomDef)=>placeProps(f(r,1).p).map(p=>[p.key,p.kind.sprite,p.loot,p.x,p.y,p.w,p.h]);
  const baseline=layout(makeOldMine(false)),built=layout(oldMine);
  expect(baseline).toHaveLength(11);
  expect(built).toEqual(baseline);
  expect(built.find(([key])=>key==='k_exit:14,79')?.slice(1,3)).toEqual(['prop_jug',0]);
});
