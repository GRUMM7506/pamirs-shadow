import {expect,test} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeRimShiftRoad} from '../src/world/expedition-rim-shift-road';
import {RIM_SHIFT_ROAD_LAYOUT as L,RIM_SHIFT_ROAD_GATE,isAuthoredRimShiftRoad} from '../src/world/shift-rim-road-route';
import {parseRoom,checkRoomShape,boundaries,ownsCell,type RoomDef} from '../src/world/room';
import {openSeams,crossing} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
const tools=makeFannTools(true,true,true),road=makeRimShiftRoad(true);
const lookup=(x:number,y:number)=>[tools,road].find(d=>ownsCell(d,x-d.x,y-d.y));
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],transfer=false,cold=false,beams=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let gate:Solid|undefined;
 const addGate=(active:boolean)=>{gate={x:13*TILE,y:16*TILE,w:4*TILE,h:TILE,active,oneWay:false,dx:0,dy:0};map.solids.push(gate);};
 openSeams(room,map,lookup);if(def===tools)addGate(cold);
 const good:Solid[]=[],rotten:Solid[]=[];
 if(beams)for(const [list,solids] of [[L.good,good],[L.rotten,rotten]] as const)
  for(const [a,b,y] of list){const s={x:a*TILE,y:y*TILE,w:(b-a+1)*TILE,h:TILE/2,active:true,oneWay:true,dx:0,dy:0};map.solids.push(s);solids.push(s);}
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.state,p.onGround,h.events.slice(-10)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  const oldX=p.cx,oldY=p.cy;h.input.feed(mask(...keys));p.update(h);time++;
  const seam=crossing(room,oldX,oldY,p.cx,p.cy);let next:RoomDef|undefined;
  if(transfer&&room===tools&&seam?.side==='d'&&p.cy>=17*TILE)next=road;
  if(transfer&&room===road&&p.bottom<0)next=tools;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===road,vx=p.body.vx,vy=p.body.vy;
   p.place(nx,up?17*TILE-p.body.h-2:1);p.body.vx=vx;p.body.vy=up?Math.min(vy,-MOVE.jumpVel*1.25):vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map,lookup);crossed.push(room.id);gate=undefined;
   if(up){addGate(false);const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
  }
  if(gate&&room===tools&&crossed.includes(tools.id)&&p.bottom<=gate.y)gate.active=true;
  if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('embedded '+status());
  if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw Error('unsafe '+status());
 }};
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
 const stand=(f:number)=>expect([p.onGround,feet(),p.inWater],status()).toEqual([true,f,false]);
 const fine=(target:number,f:number)=>{for(let i=0;i<420;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f&&Math.abs(p.body.vx)<.7){tick(4);return;}tick(1,...(Math.abs(cx()-target)<.125?[]:[cx()<target?'right' as const:'left' as const]));}throw Error('fine '+status());};
 const jump=(target:number,f:number)=>{tick(2);for(let i=0;i<110;i++){if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];if(i<24)keys.push('jump');tick(1,...keys);}throw Error('jump '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,100);stand(f);};
 tick(4);return {p,h,cx,feet,status,tick,until,stand,fine,jump,drop,room:()=>room,crossed,ticks:()=>time,good,rotten,gate:()=>gate};
}
type Run=ReturnType<typeof fixture>;
const up=(j:Run,x:number,fs:number[])=>{for(const f of fs)j.jump(x,f);};
function descend(j:Run){j.fine(49.5,11);for(const f of [14,17,20,23])j.drop(f);j.fine(46.5,23);}
function retreat(j:Run){j.fine(56.5,31);up(j,56.5,[29,26,23]);j.fine(49.5,23);up(j,49.5,[20,17,14,11]);j.fine(44.5,11);up(j,44.5,[8,6,3]);j.tick(2);j.until(()=>j.room()===tools,100,'jump');}
function leap(j:Run,target:number,delay:number){
 j.tick(2);j.tick(delay,'left','jump');j.tick(1,'left');j.tick(1,'left','jump');
 for(let i=0;i<130;i++){if(j.p.onGround&&j.feet()===23&&Math.abs(j.cx()-target)<.3){j.tick(4);return;}j.tick(1,...(Math.abs(j.cx()-target)<.2?[]:[j.cx()>target?'left' as const:'right' as const]),...(i<24?['jump' as const]:[]));}
 throw Error('leap '+j.status());
}
test('actual warm Tools descent and free dry no-kit return from lower catch',()=>{
 const j=fixture(tools,8.5,11,['light','double'],true);j.fine(14.5,11);j.drop(14);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.room()===road,100);j.until(()=>j.p.onGround&&j.feet()===3,90);for(const f of [6,8,11])j.drop(f);descend(j);
 const b=fixture(road,13.5,23,[],true);b.until(()=>b.cx()>=20.5,100,'right');b.until(()=>b.p.onGround,90);if(b.feet()===28)b.drop(31);b.stand(31);retreat(b);b.until(()=>b.p.onGround&&b.feet()===14,90);up(b,14.5,[11]);b.fine(18.5,11);expect(b.gate()?.active).toBe(true);
});
test('cold old Tools hatch physically catches and can climb back with no kit',()=>{
 const j=fixture(tools,8.5,11,[],true,true);j.fine(14.5,11);j.drop(14);j.drop(16);expect(j.room()).toBe(tools);up(j,14.5,[14,11]);j.fine(18.5,11);
});
test('actual supported three double jumps land on two good beams and final hard bank',()=>{
 const j=fixture(road,46.5,23,['light','double'],false,false,true);
 leap(j,38.5,26);j.stand(23);j.fine(36.5,23);leap(j,27.5,26);j.stand(23);j.fine(25.5,23);leap(j,17.5,26);j.fine(13.5,23);
 expect(j.h.events.filter(e=>e==='djump')).toHaveLength(3);
});
test('exact boundary, old entities unchanged outside new collar, future exits remain stone',()=>{
 expect(isAuthoredRimShiftRoad(road)).toBe(true);expect(checkRoomShape(road)).toEqual([]);
 for(const d of [road,makeRimShiftRoad(false)])for(const b of boundaries(d))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(d.rows[y]![x]).toBe(d===road&&y===0&&x>=43&&x<=46?'.':'#');}
 const old=makeFannTools(true,true);expect(tools.ents?.filter(e=>e.flag!==RIM_SHIFT_ROAD_GATE)).toEqual(old.ents);
 for(let y=0;y<tools.rows.length;y++)for(let x=0;x<tools.rows[y]!.length;x++)if(tools.rows[y]![x]!==old.rows[y]![x])expect(x>=13&&x<=16&&y>=11&&y<=16).toBe(true);
 expect(road.ents?.some(e=>e.type==='gate')).toBe(false);
 for(const [a,b,f] of [...L.good,...L.rotten])expect(road.rows[f]!.slice(a,b+1)).toBe('.'.repeat(b-a+1));
});

test('native rotten beams and final shortfall safely catch, local ordinary retries under four seconds',()=>{
 for(const [x,index,edge,landing] of [[43.5,0,44.5,46.5],[32.5,1,34.5,36.5],[22.5,2,23.5,25.5]] as const){
  const j=fixture(road,index===0?46.5:index===1?36.5:25.5,23,['light','double'],false,false,true);
  if(index<2){j.jump(x,23);j.stand(23);j.rotten[index]!.active=false;}else j.jump(x,28);
  j.until(()=>j.p.onGround&&j.feet()===28,100);
  const t=j.ticks(),before=j.h.events.filter(e=>e==='djump').length;j.fine(edge,28);j.jump(edge,26);
  if(index===0){j.tick(2);j.until(()=>j.feet()<=22.95,80,'jump');j.until(()=>j.cx()>=46.5,90,'right','jump');j.until(()=>j.p.onGround&&j.feet()===23,90);j.fine(landing,23);}
  else j.jump(landing,23);
  expect(j.ticks()-t).toBeLessThan(240);expect(j.h.events.filter(e=>e==='djump')).toHaveLength(before);
  console.log('retry',index,j.ticks()-t);
 }
});
test('explicit supplied reciprocal collar never opens a solid destination from another world',()=>{
 const altered=structuredClone(road);altered.rows[0]=altered.rows[0]!.slice(0,44)+'#'+altered.rows[0]!.slice(45);
 const map=parseRoom(tools).map;
 openSeams(tools,map,(x,y)=>[tools,altered].find(d=>ownsCell(d,x-d.x,y-d.y)));
 expect(map.raw(13,17)).toBe(0);expect(map.raw(14,17)).toBe(1);expect(map.raw(15,17)).toBe(0);expect(map.raw(16,17)).toBe(0);
 expect(map.raw(12,17)).toBe(1);expect(map.raw(17,17)).toBe(1);
});
test.each(['early','late'] as const)('mistimed real Double (%s) reaches rotten before the strong beam and safely falls',kind=>{
 const j=fixture(road,46.5,23,['light','double'],false,false,true);
 j.tick(2);
 if(kind==='early'){j.tick(5,'left','jump');j.tick(1,'left');j.tick(1,'left','jump');j.until(()=>j.p.onGround&&j.feet()===23&&j.p.body.vy>=0,90,'left','jump');expect(j.h.events).toContain('djump');}
 else {j.tick(1,'left','jump');j.until(()=>j.p.onGround&&j.feet()===23&&j.p.body.vy>=0,90,'left','jump');expect(j.h.events).not.toContain('djump');}
 j.stand(23);expect(j.cx()).toBeGreaterThan(41.5);expect(j.cx()).toBeLessThan(44.5);
 // Geometry uses a real one-way Solid; the actual actor controls its collapse.
 // Let momentum settle while it bears genuine weight, then remove exactly that support.
 j.tick(6);j.rotten[0]!.active=false;j.until(()=>j.p.onGround&&j.feet()===28,90);
 j.stand(28);
});
