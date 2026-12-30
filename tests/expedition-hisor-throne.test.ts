import { expect,test,vi } from 'vitest';
import { TILE,UI_W } from '../src/config';
import type { Action } from '../src/engine/input';
import { T } from '../src/engine/tilemap';
import type { Play } from '../src/game/play';
import { Player } from '../src/game/player';
import { newSave,deserialize,serialize } from '../src/game/save';
import { Gate } from '../src/game/entities/mech';
import { spawnEntity } from '../src/game/spawn';
import { HISOR_DUNGEON_LAYOUT } from '../src/world/expedition-hisor-dungeon';
import {
  HISOR_THRONE_ARENA_X,HISOR_THRONE_DUNGEON_GATE as WATCH,HISOR_THRONE_LAYOUT as a,HISOR_THRONE_MASK,
  HISOR_THRONE_PROOF,isAuthoredHisorThrone,makeHisorThrone,
} from '../src/world/expedition-hisor-throne';
import { boundaries,CELL_H,checkRoomShape,parseRoom } from '../src/world/room';
import { mask,TestHost } from './helpers';

vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{
    get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,
    set:()=>true,apply:()=>sink,construct:()=>sink as object,
  });
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});

function throne(link=true,save=newSave()){
  const def=makeHisorThrone(link),{map,ents}=parseRoom(def),player=new Player(),host=new TestHost(map,save.abilities);
  const context={def,map,save,player,game:{input:host.input,settings:{lang:'ru'}}} as unknown as Play;
  const live=ents.map(d=>spawnEntity(d,context));
  const gate=live.find(e=>e instanceof Gate);
  const tick=(frames:number,...keys:Action[])=>{
    for(let i=0;i<frames;i++){host.input.feed(mask(...keys));player.update(host);}
  };
  const x=()=>player.cx/TILE,f=()=>player.bottom/TILE;
  const walk=(to:number,tol=.24)=>{
    for(let i=0;i<145;i++){
      const d=to-x();if(Math.abs(d)<=tol)return;
      tick(Math.max(1,Math.min(64,Math.floor((Math.abs(d)-tol)*7))),d>0?'right':'left');tick(9);
    }
    throw Error('walk '+to+' from '+x()+' / '+f());
  };
  const stand=(feet:number)=>expect([f(),player.onGround,player.inWater],`x=${x()}`).toEqual([feet,true,false]);
  const place=(px:number,feet:number)=>{player.place(px*TILE-player.body.w/2,feet*TILE-player.body.h);tick(8);};
  const up=()=>{tick(32,'jump');tick(15);};
  const down=()=>{tick(1,'down','jump');tick(30);};
  return{def,map,ents,player,host,context,save,gate,tick,x,f,walk,place,stand,up,down};
}

test('090 authored footprint and exact reciprocal landing offset; all future exits and both default faces are opaque',()=>{
  for(const link of [false,true]){
    const j=throne(link);
    const {def,map,ents}=j;
    expect(isAuthoredHisorThrone(def)).toBe(true);
    expect(isAuthoredHisorThrone({...def,x:-3})).toBe(false);
    expect([def.id,def.x,def.y,def.w,def.h,def.footprint]).toEqual(['h_throne',-4,7,4,3,HISOR_THRONE_MASK]);
    expect(checkRoomShape(def)).toEqual([]);
    expect(a.dungeon).toEqual([0,HISOR_DUNGEON_LAYOUT.throne[1]+2*CELL_H,HISOR_DUNGEON_LAYOUT.throne[2]+2*CELL_H]);
    const holes=[];
    for(const b of boundaries(def))for(let i=0;i<b.length;i++){
      const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
      if(map.get(x,y)!==T.SOLID)holes.push([x,y]);
    }
    expect(holes).toEqual(link?[40,41,42,43,44].map(y=>[0,y]):[]);
    const [l,r,roof]=a.gateRoof;
    for(let x=l;x<=r;x++)for(let y=roof;y<=5;y++)expect(map.get(x,y)).toBe(T.SOLID);
    expect(def.boss).toBeUndefined();
    expect(ents.every(e=>['start','sign','gate'].includes(e.type))).toBe(true);
    expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.h,e.flag])).toEqual(link?[[0,40,5,WATCH]]:[]);
    for(const e of ents.filter(e=>e.type!=='gate')){
      expect(map.get(e.x,e.y-1),JSON.stringify(e)).toBe(T.EMPTY);
      expect(map.get(e.x,e.y)).toBe(T.EMPTY);expect(map.get(e.x,e.y+1)).toBe(T.SOLID);
    }
    for(const d of def.decorations!){
      expect(map.get(d.x,d.y-1)).toBe(T.EMPTY);
      expect([T.ONEWAY,T.SOLID]).toContain(map.get(d.x,d.y));
    }
  }
});

test('090 actual west gate needs positive WATCH even for old Shadow history and no witness substitutes',()=>{
  for(const watch of [0,-1,1,7]){
    const save=newSave();
    save.flags[WATCH]=watch;save.flags['boss:shadow']=1;
    save.flags.hisor_finale_ready=1;save.flags.h_hatch=1;
    save.flags['hall:open']=1;save.flags.h_ledger_witnessed=1;
    save.bosses.push('shadow');save.visited.push('h_gate','h_throne');
    const j=throne(true,deserialize(serialize(save)));
    expect(j.gate?.isOpen(j.context)).toBe(watch>0);
    expect(j.gate?.solid.active).toBe(watch<=0);
    j.place(2,45);j.tick(38,'left');
    expect(j.x()<0).toBe(watch>0);
    // These old values cannot carve the future roof, select an ending or create a Keeper.
    expect(j.map.get(44,0)).toBe(T.SOLID);expect(j.save.ending).toBeNull();
    expect(j.ents.some(e=>e.type==='boss'||e.type==='finaleKeeper')).toBe(false);
  }
  expect(HISOR_THRONE_PROOF).toEqual(['hisor_watch_kept','h_ledger_witnessed','hall:open']);
});

test('090 the dry lower entry, protected pre-arena retreat and empty upper arena and nook all work without abilities',()=>{
  const save=newSave();save.flags[WATCH]=1;
  const j=throne(true,save);
  j.place(.68,45);j.stand(45);j.walk(44.5);j.stand(45);
  for(const f of [42,39,36,33,30,27,24,21,18,15,12]){j.up();j.stand(f);}
  j.walk(a.rest[0]+.5);j.stand(12);expect(j.x()).toBeLessThan(a.arena.wakeWest);
  // Retreat before committing to the wide floor.
  j.walk(44.5);
  for(const f of [15,18,21,24,27,30,33,36,39,42,45]){j.down();j.stand(f);}
  j.walk(2.5);j.tick(33,'left');expect(j.x()).toBeLessThan(0);

  // Only the body is under test: crossing the reserved waking floor and standing on the reserved mark has no side effects.
  const before=serialize(j.save);
  j.place(.68,45);j.walk(44.5);
  for(const f of [42,39,36,33,30,27,24,21,18,15,12]){j.up();j.stand(f);}
  j.walk(64.5);j.stand(12);j.walk(87.5);j.stand(12);
  j.walk(a.keeper.entity[0]+.5);j.stand(a.keeper.floor);j.tick(90);
  j.tick(1,'up');j.tick(10);expect(serialize(j.save)).toBe(before);
  j.walk(44.5);j.stand(12);
  for(const f of [15,18,21,24,27,30,33,36,39,42,45]){j.down();j.stand(f);}
  j.walk(2.5);j.tick(35,'left');expect(j.x()).toBeLessThan(0);
  expect(j.host.abilities).toEqual([]);
  expect(j.host.events).not.toContain('hazard');expect(j.host.events).not.toContain('deep');
});

test('090 attack volume has one flat supported viewport and a separate body-high approach and Keeper alcove',()=>{
  const {map}=throne();
  const {arena,keeper}=a;
  expect(HISOR_THRONE_ARENA_X[1]-HISOR_THRONE_ARENA_X[0]).toBe(UI_W);
  expect(arena.focusX*TILE).toBe((HISOR_THRONE_ARENA_X[0]+HISOR_THRONE_ARENA_X[1])/2);
  for(let x=arena.west;x<=arena.east;x++){
    expect(map.get(x,arena.floor)).toBe(T.SOLID);
    for(let y=arena.shutterTop;y<arena.floor;y++)expect(map.get(x,y),`${x},${y}`).toBe(T.EMPTY);
  }
  for(const x of [arena.west,arena.east])for(let y=1;y<arena.shutterTop;y++)expect(map.get(x,y)).toBe(T.SOLID);
  expect(map.get(arena.shadow[0],2)).toBe(T.EMPTY);
  for(let x=keeper.standing[0];x<=keeper.standing[1];x++){
    expect(map.get(x,keeper.floor)).toBe(T.SOLID);
    expect(map.get(x,keeper.floor-1)).toBe(T.EMPTY);
    expect(map.get(x,keeper.floor-2)).toBe(T.EMPTY);
  }
  expect(keeper.standing[0]).toBeGreaterThan(arena.east+2);
  const cx=(keeper.entity[0]+.5)*TILE,foot=keeper.floor*TILE;
  expect(map.solidRect(cx-29,foot-87,58,87)).toBe(false);
});
