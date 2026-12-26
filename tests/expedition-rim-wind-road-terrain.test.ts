import {expect,test} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makeRimWindRoad} from '../src/world/expedition-rim-wind-road';
import {RIM_WIND_ROAD_LAYOUT as L,RIM_WIND_ROAD_GATE,isAuthoredRimWindRoad,rimWindRoadPhase,rimWindRoadWind} from '../src/world/wind-rim-road-route';
import {parseRoom,checkRoomShape,boundaries,ownsCell,type RoomDef} from '../src/world/room';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
const track=makePamirTrack07(true,true,true),road=makeRimWindRoad(true);
const lookup=(x:number,y:number)=>[track,road].find(d=>ownsCell(d,x-d.x,y-d.y));
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],transfer=false,cold=false,startTime=0){
 let room=def,map=parseRoom(def).map,time=startTime;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let gate:Solid|undefined;
 h.anchors=()=>room===road?[L.first,L.second].filter((_,i)=>rimWindRoadPhase(time)===i+1).map(([x,y])=>({x:(x+.5)*TILE,y:(y+.5)*TILE,active:true})):[];
 h.wind=()=>room===road?rimWindRoadWind(p.cx,p.cy,time):0;
 const addGate=(active:boolean)=>{gate={x:89*TILE,y:6*TILE,w:TILE,h:5*TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 openSeams(room,map,lookup);if(def===track)addGate(cold);
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.state,p.onGround,p.hookT,h.events.slice(-10)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  time++;h.input.feed(mask(...keys));p.update(h);
  let next:RoomDef|undefined;if(transfer&&room===track&&p.cx>90*TILE)next=road;
  if(transfer&&room===road&&p.cx<0)next=track;
  if(next){const vx=p.body.vx,vy=p.body.vy;const ny=p.y+(room.y-next.y)*17*TILE;
   p.place(next===road?1:90*TILE-p.body.w-1,ny);p.body.vx=vx;p.body.vy=vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map,lookup);crossed.push(room.id);gate=undefined;if(next===track)addGate(false);
  }
  if(gate&&room===track&&crossed.includes(track.id)&&p.x+p.body.w<=gate.x)gate.active=true;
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
function launch(j:Run){
 j.fine(12.5,11);for(const f of [14,17,20,22,24])j.drop(f);j.fine(16.5,24);
}
function latch(j:Run,i:1|2){
 j.until(()=>rimWindRoadPhase(j.ticks()+1)===i,350);
 j.tick(1,'right','dash');const point=i===1?L.first:L.second;
 expect(j.p.hookTarget).toMatchObject({x:(point[0]+.5)*TILE,y:(point[1]+.5)*TILE});
 j.until(()=>j.p.state==='normal',55,'right');expect(j.p.hookT).toBeLessThan(51);expect(j.p.body.vy).toBe(-MOVE.hookPop);
}
function returnWest(j:Run){
 j.fine(12.5,24);up(j,12.5,[22,20,17,14,11]);j.fine(4.5,11);j.until(()=>j.room()===track,100,'left');j.fine(82.5,11);expect(j.gate()?.active).toBe(true);
}
test('actual old lawful Hook-only start, first native ring in lull, supported pocket, second in falling gust and hard reading',()=>{
 const j=fixture(track,82.5,11,['hook'],true);j.until(()=>j.room()===road,100,'right');j.until(()=>j.g(11),90);launch(j);
 latch(j,1);j.until(()=>j.g(21),100,'right');j.fine(28.5,21);j.stand(21);
 expect(j.h.events.filter(e=>e==='hook')).toHaveLength(1);expect(rimWindRoadWind(j.p.cx,j.p.cy,j.ticks())).toBe(0);
 latch(j,2);j.until(()=>j.g(18),100,'right');j.fine(39.5,18);
 expect(j.h.events.filter(e=>e==='hook')).toHaveLength(2);expect(j.h.events).not.toContain('djump');
});
test('wrong phase cannot native latch each ring, actual ring windows never overlap',()=>{
 const j=fixture(road,16.5,24,['hook'],false,false,80);
 expect(rimWindRoadPhase(j.ticks()+1)).not.toBe(1);j.tick(1,'right','dash');j.tick(20);expect(j.h.events).not.toContain('hook');j.stand(24);
 const b=fixture(road,28.5,21,['hook'],false,false,215);
 expect(rimWindRoadPhase(b.ticks()+1)).toBe(1);b.tick(1,'right','dash');b.tick(20);expect(b.h.events).not.toContain('hook');b.stand(21);
});
test('no-kit free return before trial, cold old physical gate leaves ordinary dry shelf',()=>{
 const j=fixture(road,6.5,11,[],true);launch(j);returnWest(j);
 const b=fixture(track,82.5,11,[],true,true);b.tick(90,'right');expect(b.room()).toBe(track);b.stand(11);b.fine(82.5,11);
});
test.each([{kit:[] as Ability[]},{kit:['dash'] as Ability[]}])('immediate free no proof return with $kit',({kit})=>{
 const j=fixture(road,6.5,11,kit,true);if(kit.length)j.tick(1,'left','dash');j.until(()=>j.room()===track,100,'left');j.fine(82.5,11);expect(j.gate()?.active).toBe(true);
});
function recoverFirst(j:Run){
 if(j.g(29)){j.fine(19.5,29);j.jump(19.5,27);}
 j.fine(19.5,27);j.tick(2);j.until(()=>j.feet()<=23.95,80,'jump');j.until(()=>j.cx()<=16.5,80,'left','jump');j.until(()=>j.g(24),90);j.fine(16.5,24);
}
function recoverSecond(j:Run){
 if(j.g(29)){j.fine(30.5,29);j.jump(30.5,27);}
 if(j.g(27)){j.fine(30.5,27);j.jump(30.5,24);}
 if(j.g(24)){j.fine(30.5,24);j.jump(30.5,22);}
 j.fine(30.5,22);j.jump(28.5,21);j.fine(28.5,21);
}
test('wrong-phase lower and upper oversteps physically catch and retry in under four seconds',()=>{
 const j=fixture(road,16.5,24,['hook'],false,false,80);
 j.tick(1,'right','dash');j.until(()=>j.cx()>=19.3,90,'right');j.until(()=>j.g(27)||j.g(29),90);let t=j.ticks();recoverFirst(j);
 expect(j.ticks()-t).toBeLessThan(240);expect(j.h.events).not.toContain('hook');
 const k=fixture(road,28.5,21,['hook'],false,false,215);
 k.tick(1,'right','dash');k.until(()=>k.cx()>=31.3,90,'right');k.until(()=>k.g(22)||k.g(24)||k.g(27)||k.g(29),100);t=k.ticks();recoverSecond(k);
 expect(k.ticks()-t).toBeLessThan(240);expect(k.h.events).not.toContain('hook');
});
test('far supported landing, right vista and lower service rest remain safely reachable and retreatable without ability',()=>{
 const j=fixture(road,39.5,18,[],true);
 j.fine(42.5,18);j.jump(45.5,17);up(j,45.5,[14,11]);j.fine(51.5,11);j.fine(45.5,11);
 for(const f of [14,17,20,23,26,28])j.drop(f);j.fine(52.5,28);
 j.fine(45.5,28);j.until(()=>j.cx()<=42.5,100,'left');j.until(()=>j.g(29),90);recoverFirst(j);returnWest(j);
});
test('exact authored shape, two mounted real rings and only outgoing old boundary changed, future exits hard',()=>{
 expect(isAuthoredRimWindRoad(road)).toBe(true);expect(checkRoomShape(road)).toEqual([]);
 for(const d of [road,makeRimWindRoad(false)])for(const b of boundaries(d))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(d.rows[y]![x]).toBe(d===road&&x===0&&y>=6&&y<=10?'.':'#');}
 const old=makePamirTrack07(true,true);expect(track.ents?.filter(e=>e.type!=='gate'||e.x!==89||e.y!==6)).toEqual(old.ents);
 for(let y=0;y<track.rows.length;y++)for(let x=0;x<track.rows[y]!.length;x++)if(track.rows[y]![x]!==old.rows[y]![x])expect(x===89&&y>=6&&y<=10).toBe(true);
 expect(track.ents?.filter(e=>e.type==='gate'&&e.x===89&&e.y===6)).toMatchObject([{w:1,h:5,flag:RIM_WIND_ROAD_GATE}]);
 expect(road.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.first,L.second]);
 for(const [x,y] of [L.first,L.second])expect(road.rows[y]![x]).toBe('.');
 for(const [x,y] of [L.firstRoof,L.secondRoof])expect(road.rows[y]![x]).toBe('#');
 for(const [x,y] of [L.start,L.control,L.stop,L.read])expect(road.rows[y+1]![x]).toBe('#');
 expect(road.ents?.some(e=>e.type==='gate')).toBe(false);
});
