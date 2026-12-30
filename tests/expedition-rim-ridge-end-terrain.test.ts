import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,windGust,type Ability} from '../src/game/player';
import type {Solid} from '../src/engine/tilemap';
import type {Action} from '../src/engine/input';
import {makeRimRidgeRoad} from '../src/world/expedition-rim-ridge-road';
import {makeRimRidgeEnd} from '../src/world/expedition-rim-ridge-end';
import {RIM_RIDGE_LAYOUT as R} from '../src/world/ridge-route';
import {RIM_RIDGE_END_LAYOUT as L,RIM_RIDGE_END_GATE,RIM_RIDGE_END_MASK,isAuthoredRimRidgeEnd} from '../src/world/ridge-end-route';
import {parseRoom,checkRoomShape,boundaries,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makeRimRidgeRoad(true,true),end=makeRimRidgeEnd(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,end].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:Ability[]=[],closed:Collider[]=[],transfer=false,coldReturn=false){
 let room=def,map=parseRoom(def).map,time=0;const p=new Player(),h=new TestHost(map,abilities),crossed:string[]=[];let arriving:Solid|undefined;
 h.wind=()=>windGust(time)*(room.wind??0);openSeams(room,map);
 for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
 p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
  h.input.feed(mask(...keys));p.update(h);time++;
  let next:RoomDef|undefined;if(transfer&&room===prior&&p.bottom<0)next=end;if(transfer&&room===end&&p.y>=end.h*17*TILE)next=prior;
  if(next){const nx=p.x+(room.x-next.x)*30*TILE,up=room===prior,vx=p.body.vx,vy=p.body.vy;
   if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(vy,-MOVE.jumpVel*1.25);}else{p.place(nx,1);p.body.vx=vx;p.body.vy=vy;}
   room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
   if(!up&&coldReturn){arriving={x:73*TILE,y:0,w:4*TILE,h:TILE,active:false,oneWay:false,dx:0,dy:0};map.solids.push(arriving);}
   if(up){const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
  }
  if(arriving&&p.y>=arriving.y+arriving.h)arriving.active=true;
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
function down(j:Run,fs:number[]){for(const f of fs)j.drop(f);}
function endUpper(j:Run){
 j.fine(74.5,30);up(j,74.5,[27,24,21,18,15,12]);j.fine(73.5,12);j.tick(2);j.until(()=>j.feet()<=10.95,45,'jump');j.until(()=>j.cx()<=71.5,55,'left','jump');j.until(()=>j.p.onGround&&j.feet()===11,80);j.fine(68.5,11);
}
function endLower(j:Run){j.until(()=>j.cx()>=74.5,100,'right');j.until(()=>j.p.onGround&&j.feet()===12,80);j.fine(74.5,12);down(j,[15,18,21,24,27,30,32]);}
function fromRoad(j:Run){j.fine(74.5,8);up(j,74.5,[5,3]);j.tick(2);j.until(()=>j.room()===end,65,'jump');j.until(()=>j.p.onGround&&j.feet()===30,85);}
test('exact asymmetric linked arena owns only intended mask, old Road read headroom and all past geometry unchanged outside roof',()=>{
 expect([end.footprint,isAuthoredRimRidgeEnd(end)]).toEqual([RIM_RIDGE_END_MASK,true]);for(const r of [prior,end])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(end))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(end.rows[y]![x]).toBe(y===33&&x>=73&&x<=76?'.':'#');}
 expect(prior.ents?.filter(e=>e.flag===RIM_RIDGE_END_GATE)).toEqual([{type:'gate',x:73,y:0,w:4,h:1,flag:RIM_RIDGE_END_GATE,style:'stone'}]);expect(end.ents?.some(e=>e.type==='gate')).toBe(false);
 const old=makeRimRidgeRoad(true);expect(prior.ents?.filter(e=>e.flag!==RIM_RIDGE_END_GATE)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)if(prior.rows[y]![x]!==old.rows[y]![x])expect(x>=73&&x<=76&&[0,1,2,3,5].includes(y)).toBe(true);
 expect([prior.rows[6]![74],prior.rows[7]![74],prior.rows[8]![74]]).toEqual(['.','.','#']);
 for(const [x,y] of [L.start,L.control,L.boss,L.claim,L.shelter])expect([end.rows[y-1]![x],end.rows[y]![x],end.rows[y+1]![x]]).toEqual(['.','.','#']);
});
test('actual receipt-side Road roof both directions before combat, physical cold gate and no additional ability',()=>{
 const j=fixture(prior,74.5,8,[],[],true);fromRoad(j);endUpper(j);endLower(j);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.room()===prior,80);j.until(()=>j.p.onGround&&j.feet()===3,90);down(j,[5,8]);j.fine(74.5,8);expect(j.crossed).toEqual([end.id,prior.id]);
 const cold=fixture(prior,74.5,3,[],[{x:73,y:0,w:4,h:1}]);cold.tick(30,'jump');cold.until(()=>cold.p.onGround&&cold.feet()===3,90);down(cold,[5,8]);cold.stand(8);
});
test('actual no-kit End lower free return with receiving closed outbound gate body clearance',()=>{
 const j=fixture(end,77.5,30,[],[],true,true);j.fine(74.5,30);j.drop(32);j.tick(2);j.tick(1,'down','jump');j.until(()=>j.room()===prior,80);j.until(()=>j.p.onGround&&j.feet()===3,90);expect(j.h.map.solids.some(s=>s.x===73*TILE&&s.y===0&&s.active)).toBe(true);down(j,[5,8]);j.stand(8);
});
test('actual old Wall trial after corrected roof tread, and physical approach into linked arena',()=>{
 const j=fixture(prior,47.5,30,['wall'],[],true);j.fine(44.5,30);up(j,44.5,[27,24,21,18,15]);j.fine(55.5,15);
 const [l,r,f]=R.crumble;j.h.map.solids.push({x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,active:true,oneWay:true,dx:0,dy:0});
 j.tick(1,'right','jump');j.until(()=>j.p.wallDir===1,40,'right','jump');j.tick(4,'right');j.tick(1,'left','jump');j.until(()=>j.p.wallDir===-1,60,'left','jump');j.tick(4,'left');j.tick(1,'right','jump');j.until(()=>j.p.onGround,80,'right','jump');j.stand(8);
 j.fine(61.5,8);j.until(()=>j.cx()>=64.5,100,'right');j.tick(2,'right','jump');j.until(()=>j.p.onGround,100,'right','jump');j.stand(8);j.fine(74.5,8);fromRoad(j);endUpper(j);j.stand(11);
});
test('actual shelf supports native descending Pogo strike box at crack; dry ordinary sword arena and same refuge',()=>{
 const j=fixture(end,68.5,11,['pogo']);j.fine(41.5,11);j.jump(41.5,8);j.fine(41.5,8);
 j.until(()=>j.cx()>=43.5&&!j.p.onGround&&j.p.body.vy>0,90,'right');j.tick(1,'right','down','attack');
 const b={x:j.p.cx-12,y:j.p.bottom-4,w:24,h:24},target={x:44*TILE,y:9*TILE,w:3*TILE,h:2*TILE};
 expect(j.p.body.vy).toBeGreaterThan(0);expect(j.p.onGround).toBe(false);expect(b.x<target.x+target.w&&b.x+b.w>target.x&&b.y<target.y+target.h&&b.y+b.h>target.y).toBe(true);
 j.p.pogo();expect(j.p.body.vy).toBe(-MOVE.pogoVel);j.until(()=>j.p.onGround,100,'right');j.stand(11);j.fine(61.5,11);
 const a=fixture(end,68.5,11,[]);a.fine(45.5,11);a.tick(1,'attack');a.fine(61.5,11);a.stand(11);
});
test('actual safe lower catch, ordinary retry to f11 and distinct lower return path',()=>{
 const j=fixture(end,39.5,11,[]);j.until(()=>j.cx()<=34.25,100,'left');j.until(()=>j.p.onGround,90);if(j.feet()===14)j.drop(16);j.stand(16);
 j.fine(34.5,16);const started=j.ticks();j.jump(34.5,14);j.fine(35.5,14);j.tick(2);j.until(()=>j.feet()<=10.95,45,'jump');j.until(()=>j.cx()>=36.5,55,'right','jump');j.until(()=>j.p.onGround&&j.feet()===11,80);j.fine(39.5,11);expect(j.ticks()-started).toBeLessThan(240);
 j.until(()=>j.cx()<=34.25,100,'left');j.until(()=>j.p.onGround,90);if(j.feet()===14)j.drop(16);j.stand(16);j.until(()=>j.cx()>=74.5,350,'right');j.until(()=>j.p.onGround&&j.feet()===18,90);j.fine(74.5,18);down(j,[21,24,27,30,32]);j.stand(32);
});
test('real left shelter and ordinary return to arena without ability',()=>{
 const j=fixture(end,27.5,11,[]);down(j,[13,16,19,22,25,28,30]);j.fine(22.5,30);j.stand(30);j.fine(27.5,30);up(j,27.5,[28,25,22,19,16,13,11]);j.stand(11);
});
