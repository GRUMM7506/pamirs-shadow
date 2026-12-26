import {expect,test} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeRimShiftCache} from '../src/world/expedition-rim-shift-cache';
import {RIM_SHIFT_ROAD_LAYOUT as R} from '../src/world/shift-rim-road-route';
import {RIM_SHIFT_CACHE_LAYOUT as L,RIM_SHIFT_CACHE_GATE,isAuthoredRimShiftCache} from '../src/world/shift-rim-cache-route';
import {parseRoom,checkRoomShape,boundaries,ownsCell,type RoomDef} from '../src/world/room';
import {openSeams,crossing} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
const road=makeRimShiftRoad(true,true,true),cache=makeRimShiftCache(true);
const lookup=(x:number,y:number)=>[road,cache].find(d=>ownsCell(d,x-d.x,y-d.y));
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],transfer=false,cold=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let gate:Solid|undefined;
 const addGate=(active:boolean)=>{gate={x:73*TILE,y:16*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 openSeams(room,map,lookup);if(def===road)addGate(cold);
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.state,p.onGround,h.events.slice(-10)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  const ox=p.cx,oy=p.cy;h.input.feed(mask(...keys));p.update(h);time++;
  const seam=crossing(room,ox,oy,p.cx,p.cy);let next:RoomDef|undefined;
  if(transfer&&room===road&&seam?.side==='d'&&p.cy>=17*TILE)next=cache;
  if(transfer&&room===cache&&p.bottom<0)next=road;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===cache,vx=p.body.vx,vy=p.body.vy;
   p.place(nx,up?17*TILE-p.body.h-2:1);p.body.vx=vx;p.body.vy=up?Math.min(vy,-MOVE.jumpVel*1.25):vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map,lookup);crossed.push(room.id);gate=undefined;
   if(up){addGate(false);const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}else p.body.vx=p.facing*1.6;}
  }
  if(gate&&room===road&&crossed.includes(road.id)&&p.bottom<=gate.y)gate.active=true;
  if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('embedded '+status());
  if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw Error('unsafe '+status());
 }};
 const g=(f:number)=>p.onGround&&feet()===f&&p.body.vy>=0;
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
 const stand=(f:number)=>expect([g(f),feet(),p.inWater],status()).toEqual([true,f,false]);
 const fine=(target:number,f:number)=>{for(let i=0;i<450;i++){if(Math.abs(cx()-target)<.125&&g(f)&&Math.abs(p.body.vx)<.7){tick(4);return;}tick(1,...(Math.abs(cx()-target)<.125?[]:[cx()<target?'right' as const:'left' as const]));}throw Error('fine '+status());};
 const jump=(target:number,f:number)=>{tick(2);for(let i=0;i<110;i++){if(i>0&&g(f)&&Math.abs(cx()-target)<.26){tick(5);return;}const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];if(i<24)keys.push('jump');tick(1,...keys);}throw Error('jump '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>g(f),100);stand(f);};
 tick(4);return {p,h,cx,feet,g,status,tick,until,stand,fine,jump,drop,room:()=>room,crossed,ticks:()=>time,gate:()=>gate};
}
type Run=ReturnType<typeof fixture>;
const up=(j:Run,x:number,fs:number[])=>{for(const f of fs)j.jump(x,f);};
function highBeam(j:Run){
 j.fine(80.5,13);j.tick(2);j.tick(17,'left','jump');j.tick(1,'left');j.tick(1,'left','jump');
 for(let i=0;i<100;i++){if(j.g(8)&&Math.abs(j.cx()-78.5)<.26){j.tick(4);return;}j.tick(1,...(Math.abs(j.cx()-78.5)<.2?[]:[j.cx()>78.5?'left' as const:'right' as const]),...(i<24?['jump' as const]:[]));}
 throw Error('high beam '+j.status());
}
function lower(j:Run){
 j.fine(42.5,13);j.fine(45.5,13);for(const f of [16,19,22,25,28,30])j.drop(f);j.fine(39.5,30);
}
function retreat(j:Run){
 j.fine(45.5,30);up(j,45.5,[28,25,22,19,16,13]);j.fine(42.5,13);j.jump(40.5,11);j.fine(14.5,11);up(j,14.5,[8,6,3]);j.tick(2);j.until(()=>j.room()===road,100,'jump');
 j.until(()=>j.g(16)||j.g(13),90);if(j.g(16)){j.fine(78.5,16);j.jump(78.5,13);}j.fine(80.5,13);expect(j.gate()?.active).toBe(true);
}
test('actual old Road upper rest to high third beam (native Double), deliberate descent and new lower survey shelf',()=>{
 const j=fixture(road,41.5,11,['light','double'],true);highBeam(j);j.stand(8);expect(j.h.events.filter(e=>e==='djump')).toHaveLength(1);
 j.fine(78.5,8);j.drop(13);j.drop(16);j.fine(78.5,16);j.until(()=>j.room()===cache,90,'left');
 j.until(()=>j.g(3),90);for(const f of [6,8,11])j.drop(f);lower(j);j.stand(30);expect(j.crossed).toEqual([cache.id]);
});
test('ordinary jump cannot reach actual high marked beam; closed cold hatch dry catch and recovery',()=>{
 const j=fixture(road,80.5,13,[],true,true);j.tick(2);j.tick(17,'left','jump');j.tick(1,'left');j.tick(24,'left','jump');expect(j.h.events).not.toContain('djump');expect(j.feet()).toBeGreaterThan(8);expect(j.room()).toBe(road);
 // Intentional drop faces real gate rather than the invisible void.
 j.fine(78.5,13);j.drop(16);j.fine(74.5,16);expect(j.room()).toBe(road);j.fine(78.5,16);j.jump(78.5,13);j.fine(80.5,13);
});
test('full lower Cache survey shelf has dry no-kit walking exit, genuine AABB receiving shoulder',()=>{
 const j=fixture(cache,39.5,30,[],true);retreat(j);expect(j.crossed).toEqual([road.id]);expect(j.h.events).not.toContain('djump');
});
test.each([{kit:[] as Ability[]},{kit:['dash'] as Ability[]}])('immediate free Cache roof return with $kit',({kit})=>{
 const j=fixture(cache,19.5,11,kit,true);if(kit.length)j.tick(1,'left','dash');j.fine(14.5,11);up(j,14.5,[8,6,3]);j.tick(2);j.until(()=>j.room()===road,100,'jump');j.until(()=>j.g(16)||j.g(13),90);if(j.g(16)){j.fine(78.5,16);j.jump(78.5,13);}j.fine(80.5,13);expect(j.gate()?.active).toBe(true);
});
test('exact authored shape and hidden boundary, old sign and every other existing face remain unchanged',()=>{
 expect(isAuthoredRimShiftCache(cache)).toBe(true);expect(cache.secret).toBe(true);expect(checkRoomShape(cache)).toEqual([]);
 for(const d of [cache,makeRimShiftCache(false)])for(const b of boundaries(d))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(d.rows[y]![x]).toBe(d===cache&&y===0&&x>=13&&x<=16?'.':'#');}
 const old=makeRimShiftRoad(true,true);expect(road.ents?.filter(e=>e.flag!==RIM_SHIFT_CACHE_GATE&&e.type!=='rimShiftCacheSeam')).toEqual(old.ents);
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect(x>=76&&x<=79&&(y===8||y===13)||x>=73&&x<=79&&y>=14&&y<=15||x>=73&&x<=76&&y===16).toBe(true);
 expect(road.rows[13]!.slice(73,76)).toBe('###');expect(road.rows[13]![R.rest[0]]).toBe('#');
 expect(road.rows[8]!.slice(76,80)).toBe('====');expect(road.rows[13]!.slice(76,80)).toBe('====');expect(road.rows[16]!.slice(73,80)).toBe('....###');expect(cache.ents?.some(e=>e.type==='gate')).toBe(false);
});
