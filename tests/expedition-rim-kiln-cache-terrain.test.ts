import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimKilnRoad} from '../src/world/expedition-rim-kiln-road';
import {makeRimKilnCache} from '../src/world/expedition-rim-kiln-cache';
import {RIM_KILN_CACHE_LAYOUT as L,RIM_KILN_CACHE_GATE,isAuthoredRimKilnCache} from '../src/world/kiln-rim-cache-route';
import {replayKilnRoad} from '../src/world/kiln-road-replay';
import {kilnRayClear} from '../src/game/entities/rim-kiln-road-trial';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {previewOpenings} from '../src/world/preview-passages';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const road=makeRimKilnRoad(true,true,true),cache=makeRimKilnCache(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[road,cache].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],closed:Collider[]=[],transfer=false,coldReturn=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let arriving:Solid|undefined;
 openSeams(room,map);
 for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  h.input.feed(mask(...keys));p.update(h);time++;
  let next:RoomDef|undefined;if(transfer&&room===road&&p.x+p.body.w<0)next=cache;if(transfer&&room===cache&&p.x>=60*TILE)next=road;
  if(next){const ny=p.y+(room.y-next.y)*17*TILE,vx=p.body.vx,vy=p.body.vy;
   p.place(next===cache?60*TILE-p.body.w-1:1,ny);p.body.vx=vx;p.body.vy=vy;
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
   if(next===road&&coldReturn){arriving={x:0,y:6*TILE,w:TILE,h:5*TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(arriving);}

  }
  if(arriving&&p.x>=arriving.x+arriving.w)arriving.active=true;
  if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('embedded '+status());
  if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw Error('unsafe '+status());
 }};
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
 const stand=(f:number)=>expect([p.onGround,feet(),p.inWater],status()).toEqual([true,f,false]);
 const fine=(target:number,f:number)=>{for(let i=0;i<420;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f){tick(4);return;}tick(1,...(Math.abs(cx()-target)<.125?[]:[cx()<target?'right' as const:'left' as const]));}throw Error('fine '+status());};
 const jump=(target:number,f:number)=>{tick(2);for(let i=0;i<100;i++){if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];if(i<24)keys.push('jump');tick(1,...keys);}throw Error('jump '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,100);stand(f);};
 tick(4);return {p,h,cx,feet,status,tick,until,stand,fine,jump,drop,room:()=>room,crossed,ticks:()=>time};
}
type Run=ReturnType<typeof fixture>;
function up(j:Run,x:number,fs:number[]){for(const f of fs)j.jump(x,f);}


function riseToMural(j:Run){
 j.fine(41.5,28);j.jump(39.5,27);j.fine(31.5,27);j.jump(29.5,25);j.fine(22.5,25);
 up(j,22.5,[23,20,17,14,11]);j.fine(17.5,11);
}
function descendToMouth(j:Run){
 j.fine(22.5,11);for(const f of [14,17,20,23,25])j.drop(f);
 j.until(()=>j.cx()>=31.5,90,'right');j.until(()=>j.p.onGround&&j.feet()===27,90);
 j.until(()=>j.cx()>=41.5,110,'right');j.until(()=>j.p.onGround&&j.feet()===28,90);
 j.fine(55.5,28);
}
function panels(j:Run){
 return L.panels.map(([x,t,b])=>{const s:Solid={x:x*TILE,y:t*TILE,w:TILE,h:(b-t+1)*TILE,active:true,oneWay:false,dx:0,dy:0};j.h.map.solids.push(s);return s;});
}
test('actual old dry service ascent and native hidden entry, no-kit descent and free physical receiving gate clearance',()=>{
 const j=fixture(road,19.5,27,['light'],[],true);
 j.until(()=>j.cx()<=14.5,90,'left');j.until(()=>j.p.onGround&&j.feet()===29,90);up(j,14.5,[26,23,20,17,14,11]);j.fine(9.5,11);j.until(()=>j.room()===cache,120,'left');j.until(()=>j.p.onGround&&j.feet()===28,90);
 riseToMural(j);
 const b=fixture(cache,17.5,11,[],[],true,true);descendToMouth(b);b.until(()=>b.room()===road,120,'right');b.until(()=>b.p.onGround&&b.feet()===11,90);b.fine(9.5,11);
 expect(b.h.map.solids.some(s=>s.x===0&&s.active)).toBe(true);
});
test('real two removable slab colliders and authentic base ray clearance from side, both needed for grounded passage',()=>{
 const j=fixture(cache,17.5,11);const slabs=panels(j);j.tick(1,'left');j.tick(4);
 const sx=j.p.cx+j.p.facing*3,sy=j.p.cy+2,tx=L.beamEdge[0]*TILE+1;
 expect(j.p.facing).toBe(-1);
 for(const ty of L.beamEdge.slice(1)){const y=ty*TILE;expect(Math.hypot(tx-sx,y-sy)).toBeLessThan(150);expect(kilnRayClear({map:j.h.map},sx,sy,tx,y)).toBe(true);}
 j.fine(11.5,11);j.tick(1,'left');j.tick(4);
 const nearDx=Math.abs(tx-(j.p.cx+j.p.facing*3)),nearDy=Math.abs(L.beamEdge[1]*TILE-(j.p.cy+2));
 expect(nearDx).toBeLessThan(nearDy);expect(Math.abs(tx-sx)).toBeGreaterThanOrEqual(4*TILE);
 j.tick(28,'left');expect(j.cx()).toBeGreaterThan(10.9);
 slabs[0]!.active=false;j.tick(28,'left');expect(j.cx()).toBeGreaterThan(10.9);
 slabs[1]!.active=false;j.fine(7.5,11);j.stand(11);j.fine(17.5,11);descendToMouth(j);
});
test('actual no-kit slow and owned Dash free reverse through dry east mouth before puzzle',()=>{
 for(const kit of [[],['dash']] as Ability[][]){
  const j=fixture(cache,57.5,28,kit,[],true,true);if(kit.length)j.tick(1,'right','dash');j.until(()=>j.room()===road,90,'right');j.until(()=>j.p.onGround&&j.feet()===11,90);j.fine(9.5,11);expect(j.h.map.solids.some(s=>s.x===0&&s.active)).toBe(true);
 }
});
test('cold outgoing shutter physically blocks ordinary and Dash, zero unexpected boundary openings',()=>{
 for(const kit of [[],['dash']] as Ability[][]){
  const j=fixture(road,4.5,11,kit,[{x:0,y:6,w:1,h:5}],true);if(kit.length)j.tick(1,'left','dash');j.tick(60,'left');expect(j.room()).toBe(road);
 }
 expect(isAuthoredRimKilnCache(cache)).toBe(true);expect(cache.secret).toBe(true);expect(checkRoomShape(cache)).toEqual([]);
 for(const b of boundaries(cache))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(cache.rows[y]![x]).toBe(x===59&&y>=23&&y<=27?'.':'#');}
 const old=makeRimKilnRoad(true,true);expect(road.ents?.filter(e=>e.flag!==RIM_KILN_CACHE_GATE)).toEqual(old.ents);
 for(let y=0;y<road.rows.length;y++)for(let x=0;x<road.rows[y]!.length;x++)if(road.rows[y]![x]!==old.rows[y]![x])expect(x<=5&&y>=6&&y<=10).toBe(true);
 expect(cache.ents?.some(e=>e.type==='gate')).toBe(false);expect(previewOpenings(road,cache,-1,0)).toEqual([]);
});

test('old two genuine draft input replay remains valid with the new hidden collar',()=>{
 expect(replayKilnRoad(road,parseRoom(road).map,new Set(['light']))).toBe(true);
});
