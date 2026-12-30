import {expect,test} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {makeRimWindEnd} from '../src/world/expedition-rim-wind-end';
import {RIM_WIND_ROAD_LAYOUT as R} from '../src/world/wind-rim-road-route';
import {RIM_WIND_END_LAYOUT as L,RIM_WIND_END_GATE,isAuthoredRimWindEnd} from '../src/world/wind-rim-end-route';
import {parseRoom,checkRoomShape,boundaries,ownsCell,type RoomDef} from '../src/world/room';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
const road=makeRimWindRoad(true,true),end=makeRimWindEnd(true);
const lookup=(x:number,y:number)=>[road,end].find(d=>ownsCell(d,x-d.x,y-d.y));
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],transfer=false,cold=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let gate:Solid|undefined;
 h.anchors=()=>room===end?[{x:(L.ring[0]+.5)*TILE,y:(L.ring[1]+.5)*TILE,active:true}]:[];
 const addGate=(active:boolean)=>{gate={x:59*TILE,y:23*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 openSeams(room,map,lookup);if(def===road)addGate(cold);
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.state,p.onGround,p.hookT,h.events.slice(-10)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  time++;h.input.feed(mask(...keys));p.update(h);
  let next:RoomDef|undefined;if(transfer&&room===road&&p.cx>60*TILE)next=end;
  if(transfer&&room===end&&p.cx<0)next=road;
  if(next){const vx=p.body.vx,vy=p.body.vy;const ny=p.y+(room.y-next.y)*17*TILE;
   p.place(next===end?1:60*TILE-p.body.w-1,ny);p.body.vx=vx;p.body.vy=vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map,lookup);crossed.push(room.id);gate=undefined;if(next===road)addGate(false);
  }
  if(gate&&room===road&&crossed.includes(road.id)&&p.x+p.body.w<=gate.x)gate.active=true;
  if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('embedded '+status());
  if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw Error('unsafe '+status());
 }};
 const g=(f:number)=>p.onGround&&feet()===f&&p.body.vy>=0;
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
 const stand=(f:number)=>expect([g(f),feet(),p.inWater],status()).toEqual([true,f,false]);
 const fine=(target:number,f:number)=>{for(let i=0;i<450;i++){if(Math.abs(cx()-target)<.125&&g(f)&&Math.abs(p.body.vx)<.7){tick(4);return;}tick(1,...(Math.abs(cx()-target)<.125?[]:[cx()<target?'right' as const:'left' as const]));}throw Error('fine '+status());};
 const jump=(target:number,f:number)=>{tick(2);for(let i=0;i<110;i++){if(i>0&&g(f)&&Math.abs(cx()-target)<.26){tick(5);return;}const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];if(i<24)keys.push('jump');tick(1,...keys);}throw Error('jump '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>g(f),100);stand(f);};
 const deploy=()=>{for(const y of L.ladderTreads)map.solids.push({x:L.ladder[0]*TILE,y:y*TILE,w:3*TILE,h:4,active:true,oneWay:true,dx:0,dy:0});};
 tick(4);return {p,h,cx,feet,g,status,tick,until,stand,fine,jump,drop,deploy,room:()=>room,crossed,ticks:()=>time,gate:()=>gate};
}
type Run=ReturnType<typeof fixture>;
const up=(j:Run,x:number,fs:number[])=>{for(const f of fs)j.jump(x,f);};
function approach(j:Run){j.fine(31.5,45);up(j,31.5,[42,39,36,33,30,27]);j.fine(36.5,27);}
function lastRing(j:Run){j.tick(2);j.tick(1,'right','dash');expect(j.p.hookTarget).toMatchObject({x:41.5*TILE,y:22.5*TILE});j.until(()=>j.p.state==='normal',55,'right');expect(j.p.hookT).toBeLessThan(51);expect(j.p.body.vy).toBe(-MOVE.hookPop);j.until(()=>j.g(24),100,'right');j.fine(50.5,24);}
function oldReturn(j:Run){j.fine(8.5,45);j.until(()=>j.room()===road,120,'left');j.fine(52.5,28);expect(j.gate()?.active).toBe(true);}
function retry(j:Run){if(j.g(33)){j.fine(38.5,33);j.jump(38.5,30);}j.fine(38.5,30);j.tick(2);j.until(()=>j.feet()<=26.95,80,'jump');j.until(()=>j.cx()<=36.5,80,'left','jump');j.until(()=>j.g(27),100);j.fine(36.5,27);}
function leftDown(j:Run){j.fine(31.5,27);for(const f of [30,33,36,39,42,45])j.drop(f);oldReturn(j);}
test('actual previous Road lower shelter receipt-only seam and native last Hook landing at supported samovar',()=>{
 const j=fixture(road,52.5,28,['hook'],true);j.until(()=>j.room()===end,100,'right');j.until(()=>j.g(45),90);approach(j);lastRing(j);j.stand(24);
 expect(j.h.events.filter(e=>e==='hook')).toHaveLength(1);expect(j.h.events).not.toContain('djump');
});
test('cold old Road receiving gate physically prevents entrance, no kit reciprocal remains free',()=>{
 const b=fixture(road,52.5,28,[],true,true);b.tick(90,'right');expect(b.room()).toBe(road);b.stand(28);b.fine(52.5,28);
 const j=fixture(end,8.5,45,[],true);oldReturn(j);expect(j.crossed).toEqual([road.id]);
});
test('actual too-early and late missed hook reaches safe catch; ordinary recovery under four seconds',()=>{
 const j=fixture(end,31.5,27,['hook']);expect(j.p.aimAnchor(j.h)).toBeNull();j.tick(1,'right','dash');j.fine(36.5,27);
 j.until(()=>j.cx()>=39.3,90,'right');j.until(()=>j.g(30)||j.g(33),90);let t=j.ticks();retry(j);expect(j.ticks()-t).toBeLessThan(240);expect(j.h.events).not.toContain('hook');
 const k=fixture(end,36.5,27,['hook']);k.until(()=>k.cx()>=41.5,90,'right');k.until(()=>k.g(30)||k.g(33),100);expect(k.p.aimAnchor(k.h)).toBeNull();k.tick(1,'right','dash');k.tick(15);t=k.ticks();retry(k);expect(k.ticks()-t).toBeLessThan(240);expect(k.h.events).not.toContain('hook');
});
test('before ladder lowering, even tea-side no-kit preview can return via real catch and original steps',()=>{
 const j=fixture(end,50.5,24,[],true);j.until(()=>j.cx()<=44.5,100,'left');j.until(()=>j.g(30)||j.g(33),100);retry(j);leftDown(j);expect(j.crossed).toEqual([road.id]);expect(j.h.events).not.toContain('djump');
});
test('actual deployed physical ladder slats, upper lookout and dry no-kit return to old Road',()=>{
 const j=fixture(end,50.5,24,[],true);j.deploy();j.fine(54.5,24);j.jump(56.5,23);up(j,56.5,[20,17,14,11]);j.fine(45.5,11);j.fine(56.5,11);
 for(const f of [14,17,20,23,...L.ladderTreads,45])j.drop(f);oldReturn(j);expect(j.h.events).not.toContain('djump');
});
test('lower service alcove remains meaningful physical ordinary return, independent tea proof',()=>{
 const j=fixture(end,8.5,45,[],true);j.fine(21.5,45);for(const f of [48,51,54,56])j.drop(f);j.fine(16.5,56);j.fine(21.5,56);up(j,21.5,[54,51,48,45]);oldReturn(j);
});
test('exact shape, actual supports, dormant ladder raw air, future cache and historical old geometry unchanged',()=>{
 expect(isAuthoredRimWindEnd(end)).toBe(true);expect(checkRoomShape(end)).toEqual([]);
 for(const d of [end,makeRimWindEnd(false)])for(const b of boundaries(d))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(d.rows[y]![x]).toBe(d===end&&x===0&&y>=40&&y<=44?'.':'#');}
 const old=makeRimWindRoad(true);expect(road.ents?.filter(e=>e.flag!==RIM_WIND_END_GATE)).toEqual(old.ents);
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect(x>=57&&x<=59&&y>=23&&y<=27).toBe(true);
 expect(road.rows[R.cache[2]]!.slice(R.cache[0],R.cache[1]+1)).toBe('####');expect(end.ents?.some(e=>e.type==='gate')).toBe(false);
 for(const y of L.lookoutTreads)expect(end.rows[y]!.slice(55,58)).toBe('===');
 for(const y of L.ladderTreads)expect(end.rows[y]!.slice(55,58)).toBe('...');
 expect(end.rows[45]!.slice(55,58)).toBe('###');
 expect(end.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.ring]);
 for(const [x,y] of [L.control,L.samovar,L.lever,L.vista,L.serviceRead])expect(end.rows[y+1]![x]).toBe('#');
 expect(end.rows[L.ringRoof[1]]![L.ringRoof[0]]).toBe('#');
});
