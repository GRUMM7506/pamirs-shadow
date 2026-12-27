import {expect,test,vi} from 'vitest';
import {getRoom} from '../src/world/world';
import {parseRoom} from '../src/world/room';
import {newSave} from '../src/game/save';
import {Player} from '../src/game/player';
import {Gate,gateOpen} from '../src/game/entities/mech';
import {spawnEntity} from '../src/game/spawn';
import {neonCallArchiveStand,neonRoadArchive} from '../src/story/expedition-neon-road-route';
import {RIM_NEON_ROAD_GATE as G} from '../src/world/neon-rim-road-route';
import {roomInfos} from '../src/ui/worldmap';
import type {Play} from '../src/game/play';
vi.mock('../src/world/expedition-mode',()=>({expedition:true,atlas:false}));
vi.hoisted(()=>{
 const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
 (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
 (globalThis as {document?:unknown}).document??=sink;
 (globalThis as {ImageData?:unknown}).ImageData??=class {readonly data:Uint8ClampedArray;constructor(readonly width:number,readonly height:number){this.data=new Uint8ClampedArray(width*height*4);}};
});
test('actual scoped gate stays open for overlapping no-kit return and physically closes after clearing',()=>{
 const old=getRoom('c_last_call')!,road=getRoom('rim_neon_road')!,save=newSave();save.visited=[old.id,road.id];save.flags.c_dispatch_done=1;save.abilities=['dash','double'];
 const p={def:old,map:parseRoom(old).map,save,player:new Player(),rush:false,neonRoadReturnArrival:false,shake:()=>{},has:(a:string)=>save.abilities.includes(a as never)}as unknown as Play;
 const gate=new Gate(p,59,6,5,G,'bars',1);expect(gate.solid.active).toBe(false);expect(gateOpen(p,G)).toBe(true);expect(gateOpen(p,G,[54,18])).toBe(false);
 save.flags.c_dispatch_done=0;save.abilities=[];p.neonRoadReturnArrival=true;expect(gate.isOpen(p)).toBe(true);
 p.neonRoadReturnArrival=false;p.player.place(59*16+1,8*16);gate.update(p);expect(gate.solid.active).toBe(false);
 p.player.place(53*16,21*16);gate.update(p);expect(gate.solid.active).toBe(true);
 const q={...p,def:road,map:parseRoom(road).map}as Play,actor=road.ents!.find(e=>e.type==='rimNeonRoadTrial')!;
 expect(spawnEntity(actor,q)?.constructor.name).toBe('RimNeonRoadTrial');expect(spawnEntity({...actor,x:actor.x+1},q)).toBeNull();
 const infos=roomInfos();expect(infos.get(old.id)!.doors.some(d=>d.to===road.id)).toBe(true);expect(infos.get(road.id)!.doors.some(d=>d.to===old.id)).toBe(true);
});
test('old archived call restores only genuine supported crank or west floor; no grant',()=>{
 const old=getRoom('c_last_call')!,road=getRoom('rim_neon_road')!,save=newSave();save.visited=[old.id,road.id];save.flags.c_dispatch_done=1;save.abilities=['dash','double'];
 const before=structuredClone(save);expect(neonCallArchiveStand(save,old,road)).toEqual({x:46.5,floor:22});expect(neonRoadArchive(save,road,old)).toBe(true);expect(save).toEqual(before);
 for(const v of [0,2,'1',true]){const s={...save,flags:{c_dispatch_done:v}}as typeof save;expect(neonCallArchiveStand(s,old,road)).toEqual({x:3.5,floor:28});expect(neonRoadArchive(s,road,old)).toBe(false);}
 expect(neonCallArchiveStand({...save,visited:[]},old,road)).toBeUndefined();
});
