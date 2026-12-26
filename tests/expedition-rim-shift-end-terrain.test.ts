import {expect,test} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {makeRimShiftEnd} from '../src/world/expedition-rim-shift-end';
import {RIM_SHIFT_ROAD_LAYOUT as R} from '../src/world/shift-rim-road-route';
import {RIM_SHIFT_END_LAYOUT as L,RIM_SHIFT_END_GATE,isAuthoredRimShiftEnd} from '../src/world/shift-rim-end-route';
import {parseRoom,checkRoomShape,boundaries,ownsCell,type RoomDef} from '../src/world/room';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
const road=makeRimShiftRoad(true,true),end=makeRimShiftEnd(true);
const lookup=(x:number,y:number)=>[road,end].find(d=>ownsCell(d,x-d.x,y-d.y));
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],transfer=false,cold=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let gate:Solid|undefined;
 const addGate=(active:boolean)=>{gate={x:13*TILE,y:33*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 openSeams(room,map,lookup);if(def===road)addGate(cold);
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.state,p.onGround,h.events.slice(-10)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  h.input.feed(mask(...keys));p.update(h);time++;
  let next:RoomDef|undefined;if(transfer&&room===road&&p.y>=34*TILE)next=end;
  if(transfer&&room===end&&p.bottom<0)next=road;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===end,vx=p.body.vx,vy=p.body.vy;
   p.place(nx,up?34*TILE-p.body.h-2:1);p.body.vx=vx;p.body.vy=up?Math.min(vy,-MOVE.jumpVel*1.25):vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map,lookup);crossed.push(room.id);gate=undefined;
   if(up){addGate(false);const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}else p.body.vx=p.facing*1.6;}
  }
  if(gate&&room===road&&crossed.includes(road.id)&&p.bottom<=gate.y)gate.active=true;
  if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('embedded '+status());
  if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw Error('unsafe '+status());
 }};
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
 const stand=(f:number)=>expect([p.onGround,feet(),p.inWater],status()).toEqual([true,f,false]);
 const fine=(target:number,f:number)=>{for(let i=0;i<450;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f&&Math.abs(p.body.vx)<.7){tick(4);return;}tick(1,...(Math.abs(cx()-target)<.125?[]:[cx()<target?'right' as const:'left' as const]));}throw Error('fine '+status());};
 const jump=(target:number,f:number)=>{tick(2);for(let i=0;i<110;i++){if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];if(i<24)keys.push('jump');tick(1,...keys);}throw Error('jump '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,100);stand(f);};
 tick(4);return {p,h,cx,feet,status,tick,until,stand,fine,jump,drop,room:()=>room,crossed,ticks:()=>time,gate:()=>gate};
}
type Run=ReturnType<typeof fixture>;
const up=(j:Run,x:number,fs:number[])=>{for(const f of fs)j.jump(x,f);};
function oldApproach(j:Run){j.until(()=>j.cx()>=19.3,100,'right');j.until(()=>j.p.onGround&&j.p.body.vy>=0&&j.feet()>=28,100);if(j.feet()===28)j.drop(31);j.stand(31);j.fine(14.5,31);}
function lower(j:Run){j.fine(44.5,11);for(const f of L.shaftTreads.filter(f=>f>11))j.drop(f);j.drop(31);j.fine(54.5,31);}
function returnRoof(j:Run){j.fine(44.5,31);up(j,44.5,[...L.shaftTreads].reverse());j.tick(2);j.until(()=>j.room()===road,100,'jump');j.until(()=>j.p.onGround&&j.feet()===31,100);j.fine(18.5,31);expect(j.gate()?.active).toBe(true);}
test('actual warm prior Road lower seam and dry descent to safe control, old receipt-only zero-kit',()=>{
 const j=fixture(road,13.5,23,[],true);oldApproach(j);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.room()===end,100);
 j.until(()=>j.p.onGround&&j.feet()===3,90);for(const f of [6,9,11])j.drop(f);lower(j);j.stand(31);expect(j.crossed).toEqual([end.id]);expect(j.h.events).not.toContain('djump');
});
test('closed unearned physical shutter catches the intentional drop and ordinary retreat',()=>{
 const j=fixture(road,13.5,23,[],true,true);oldApproach(j);j.drop(33);expect(j.room()).toBe(road);up(j,14.5,[31]);j.fine(18.5,31);j.stand(31);
});
test('both genuine tiers and lower corridor are traversable with ordinary jump/drop, including reward-side retreat',()=>{
 const j=fixture(end,54.5,31,[],true);
 j.fine(63.5,31);j.jump(63.5,28);j.stand(28);j.fine(75.5,28);j.drop(31);j.stand(31);j.jump(75.5,28);j.fine(86.5,28);j.drop(31);j.fine(94.5,31);
 returnRoof(j);expect(j.crossed).toEqual([road.id]);expect(j.h.events).not.toContain('djump');
});
test.each([{kit:[] as Ability[]},{kit:['dash'] as Ability[]}])('immediate safe free reciprocal roof return before fight, kit $kit',({kit})=>{
 const j=fixture(end,49.5,11,kit,true);
 if(kit.length)j.tick(1,'left','dash');
 j.fine(44.5,11);up(j,44.5,[9,6,3]);j.tick(2);j.until(()=>j.room()===road,100,'jump');j.until(()=>j.p.onGround&&j.feet()===31,100);j.fine(18.5,31);expect(j.gate()?.active).toBe(true);
});
test('exact authored shape, only prior four mouth columns changed, future Cache still solid, no other gate',()=>{
 expect(isAuthoredRimShiftEnd(end)).toBe(true);expect(checkRoomShape(end)).toEqual([]);expect(end.ents?.some(e=>e.type==='gate')).toBe(false);
 for(const d of [end,makeRimShiftEnd(false)])for(const b of boundaries(d))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(d.rows[y]![x]).toBe(d===end&&y===0&&x>=43&&x<=46?'.':'#');}
 const old=makeRimShiftRoad(true);expect(road.ents?.filter(e=>e.flag!==RIM_SHIFT_END_GATE)).toEqual(old.ents);
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect(x>=13&&x<=16&&y>=31&&y<=33).toBe(true);
 expect(road.rows[31]!.slice(13,17)).toBe('====');expect(road.rows[32]!.slice(13,17)).toBe('....');expect(road.rows[33]!.slice(13,17)).toBe('....');
 expect(road.rows[R.cache[2]]!.slice(R.cache[0],R.cache[1]+1)).toBe('####');
 expect(end.rows[L.upperTier[2]]!.slice(L.upperTier[0],L.upperTier[1]+1)).toBe('='.repeat(29));
 expect(end.rows[L.ceiling[2]]!.slice(L.ceiling[0],L.ceiling[1]+1)).toBe('#'.repeat(29));
 for(const [a,b,f] of [L.stage,L.safeWest,L.safeEast])expect(end.rows[f]!.slice(a,b+1)).toBe('#'.repeat(b-a+1));
});
