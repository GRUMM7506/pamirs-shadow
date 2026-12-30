import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {MOVE} from '../src/config';
import {ledgeOnMap} from '../src/world/ledge';
import {MovingPlatform} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {Player} from '../src/game/player';
import {makeShears,SHEARS_TALLY as TALLY} from '../src/world/expedition-shears';
import {makeBrokenSpur} from '../src/world/expedition-broken-spur';
import {makeAshtWheel} from '../src/world/expedition-asht-wheel';
import {ASHT_WHEEL_LAYOUT as W,ASHT_WHEEL_MASK,ASHT_WHEEL_ROOM,ASHT_WHEEL_GATE,isAuthoredAshtWheel} from '../src/world/asht-wheel-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
vi.hoisted(()=>{const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});(globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;});
const shears=makeShears(true,true,true),spur=makeBrokenSpur(true,true),wheel=makeAshtWheel(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[shears,spur,wheel].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,closed:Collider[]=[],transfer=false,ride=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,[]);let room=def,ticks=0;
 const crossed:string[]=[];
 const platformHost={map:h.map,player:p,time:0} as Play;
 const platform=ride?new MovingPlatform(platformHost,64,9,4,10,0,220):undefined;
 let moving=false;
 const install=()=>{};
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;
      if(platform&&moving){platformHost.time=ticks;platform.t=Math.min(110,platform.t+1);platform.update(platformHost);}
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined;
      if(transfer){
        if(room===shears&&cy()>51&&cx()>103&&cx()<107)next=wheel;
        else if(room===wheel&&p.bottom<0&&cx()>13&&cx()<17)next=shears;
        else if(room===wheel&&cy()>17&&cx()>43&&cx()<47)next=spur;
        else if(room===spur&&p.bottom<0&&cx()>73&&cx()<77)next=wheel;
      }
      if(next){
        const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        const up=next===shears||next===wheel&&room===spur;
        if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}else p.place(nx,ny);
        room=next;h.map=parseRoom(room).map;openSeams(room,h.map);install();crossed.push(room.id);
        if(up){const spot=ledgeOnMap(h.map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
      }
      if(h.map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error('Embedded '+status());
      if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw new Error('Unsafe route '+status());
   }
 };
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{
    let i=0;for(;i<n&&!stop();i++)tick(1,...keys);
    expect(stop(),status()).toBe(true);return i;
 };
 const walk=(to:number)=>{
   const dir=cx()<to?'right':'left';until(()=>dir==='right'?cx()>=to:cx()<=to,1000,dir);tick(10);
 };
 const stand=(f:number)=>expect([p.onGround,feet(),p.inWater],status()).toEqual([true,f,false]);
 const jump=(target:number,f:number)=>{
   tick(2);
   for(let i=0;i<90;i++){
     if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
     const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
     if(i<24)keys.push('jump');tick(1,...keys);
   }
   expect([feet(),Math.round(cx())],status()).toEqual([f,Math.round(target)]);
 };
 const fine=(target:number,f:number)=>{for(let i=0;i<350;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f){tick(4);return;}if(Math.abs(cx()-target)<.125)tick(1);else tick(1,cx()<target?'right':'left');}throw Error('fine '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,75);stand(f);};
 tick(4);
 return {player:p,h,cx,cy,feet,status,tick,until,walk,fine,stand,jump,drop,room:()=>room,crossed,ticks:()=>ticks,platform,startRide:()=>{moving=true;}};
}




type Traveller=ReturnType<typeof fixture>;
function shearsFromStart(p:Traveller){
 p.fine(22.5,14);p.jump(25.5,12);p.jump(29.5,11);p.walk(102.5);p.fine(104.5,11);
}
function shearsDown(p:Traveller){
 p.fine(104.5,11);p.tick(45);p.stand(11);
 for(const f of W.shearsShaft.treads.filter(f=>f!==47)){
  if(f===41)p.fine(108.5,38);
  if(f===48)p.fine(104.5,44);
  p.drop(f);
 }
}
function shearsUp(p:Traveller){
 p.fine(104.5,48);p.jump(108.5,47);p.jump(108.5,44);
 for(const f of [41,38,35,32,29,26,23,20,17,14,11]){
  if(f===35)p.fine(104.5,38);
  if(f===29)p.fine(104.5,32);
  p.jump(f===41||f===38?108.5:104.5,f);
 }
}
function roofDown(p:Traveller){
 p.fine(14.5,3);p.drop(6);p.drop(9);p.drop(12);
}
function roofUp(p:Traveller){
 p.fine(14.5,12);p.jump(14.5,9);p.jump(14.5,6);p.jump(14.5,3);
}
function bottomDown(p:Traveller){
 p.fine(44.5,12);p.drop(14);
}
function spurDown(p:Traveller){
 p.fine(74.5,3);p.drop(6);p.drop(9);p.drop(11);p.walk(82.5);p.stand(11);
}
function spurUp(p:Traveller){
 p.fine(78.5,11);p.jump(75.5,9);p.jump(74.5,6);p.jump(74.5,3);
}
function launch(p:Traveller){
 p.fine(56.5,12);p.tick(2);p.until(()=>p.feet()<=8.95,45,'jump');p.until(()=>p.cx()>=60.5,45,'right','jump');p.until(()=>p.player.onGround&&p.feet()===9,100);p.fine(61.5,9);
}
test('190 exact owned shape, four actual dry West faces, supported actor mounts and no extra openings',()=>{
 expect([wheel.id,wheel.footprint,isAuthoredAshtWheel(wheel)]).toEqual([ASHT_WHEEL_ROOM,ASHT_WHEEL_MASK,true]);
 for(const r of [wheel,shears,spur])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(wheel))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(wheel.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16||y===16&&x>=43&&x<=46?'.':'#');
 }
 for(const [r,x,y,w,h] of [[shears,103,50,4,1],[wheel,13,0,4,1],[wheel,43,16,4,1],[spur,73,0,4,1]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,ASHT_WHEEL_GATE]]);
 for(const [r,x,y] of [[wheel,...W.start],[wheel,...W.control],[wheel,...W.pickup],[wheel,...W.returnPole],[shears,...W.rackNote],[shears,...W.shearsSafe],[spur,...W.spurSafe]] as const)
   expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 for(const [r,l,rr,y,inner] of [[shears,103,106,50,49],[wheel,13,16,0,1],[wheel,43,46,16,15],[spur,73,76,0,1]] as const){
   expect(r.rows[y]!.slice(l,rr+1)).toBe('....');expect(r.rows[inner]!.slice(l,rr+1)).toBe('....');
 }
 expect(wheel.rows[15]!.slice(64,78)).toBe('#'.repeat(14));
 expect(makeShears(true,true).rows[50]!.slice(103,107)).toBe('####');expect(makeBrokenSpur(true).rows[0]!.slice(73,77)).toBe('####');
});
test('Historic Shears flock, station, strict Wall and Cloud, old Spur wind/steps/threads preserved outside exact new dry cuts',()=>{
 const oldS=makeShears(true,true),oldP=makeBrokenSpur(true);
 expect(shears.ents?.slice(0,oldS.ents?.length)).toEqual(oldS.ents);
 expect(spur.ents?.filter(e=>!(e.type==='gate'&&e.y===0&&e.x===73))).toEqual(oldP.ents);
 let tallyTiles=0;
 for(let y=0;y<shears.rows.length;y++)for(let x=0;x<shears.rows[y]!.length;x++){
   const inTally=x>=TALLY.left&&x<=TALLY.wall&&y>=TALLY.top&&y<=TALLY.bottom;
   if(inTally){
     expect(oldS.rows[y]![x],`old tally rock ${x}/${y}`).toBe('#');
     expect(shears.rows[y]![x],`new tally cut ${x}/${y}`).toBe(x===TALLY.wall?'%':'?');
     tallyTiles++;
   }else if(shears.rows[y]![x]!==oldS.rows[y]![x])expect(x>=100&&x<=111&&y>=11&&y<=49||x>=103&&x<=106&&y===50||x>=82&&x<=99&&y>=38&&y<=43,`Shears ${x}/${y}`).toBe(true);
 }
 expect(tallyTiles).toBe(21);
 for(let y=0;y<spur.rows.length;y++)for(let x=0;x<spur.rows[y]!.length;x++)
   if(spur.rows[y]![x]!==oldP.rows[y]![x])expect(x>=73&&x<=76&&(y<=3||y===6||y===9),`Spur ${x}/${y}`).toBe(true);
});
test('Actual no-kit cold Shears lower shutter catches and returns to old start, local staging rack grounded',()=>{
 const p=fixture(shears,20.5,14,[{x:103,y:50,w:4,h:1}]);
 shearsFromStart(p);shearsDown(p);p.fine(104.5,48);p.drop(50);p.jump(104.5,48);p.jump(108.5,47);p.jump(108.5,44);
 p.walk(88.5);p.stand(44);p.fine(108.5,44);
 for(const f of [41,38,35,32,29,26,23,20,17,14,11]){
   if(f===35)p.fine(104.5,38);if(f===29)p.fine(104.5,32);p.jump(f===41||f===38?108.5:104.5,f);
 }
 p.walk(43.5);p.stand(11);
});
test('Cold Wheel roof/bottom and Spur roof deny crossing but each is a safe ordinary dry retry',()=>{
 const p=fixture(wheel,23.5,12,[{x:13,y:0,w:4,h:1},{x:43,y:16,w:4,h:1}]);
 roofUp(p);p.tick(60,'jump');p.tick(20);p.stand(3);roofDown(p);bottomDown(p);p.drop(16);p.jump(44.5,14);p.jump(44.5,12);
 const q=fixture(spur,82.5,11,[{x:73,y:0,w:4,h:1}]);spurUp(q);q.tick(60,'jump');q.tick(20);q.stand(3);spurDown(q);
});
test('West-only native physical roundtrip Shears→Wheel→Spur→Wheel→Shears, with actual Play ledge helper and no movement abilities',()=>{
 const p=fixture(shears,20.5,14,[],true);
 shearsFromStart(p);shearsDown(p);p.fine(104.5,48);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===wheel,100);p.tick(20);p.stand(3);
 roofDown(p);bottomDown(p);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===spur,100);p.tick(20);p.stand(3);
 spurDown(p);spurUp(p);p.tick(2);p.until(()=>p.room()===wheel,65,'jump');p.until(()=>p.player.onGround&&(p.feet()===12||p.feet()===14),100);console.info('Wheel upward arrival native floor',p.feet());if(p.feet()===14)p.jump(44.5,12);
 roofUp(p);p.tick(2);p.until(()=>p.room()===shears,65,'jump');p.until(()=>p.player.onGround&&p.feet()===48,100);
 shearsUp(p);p.walk(43.5);p.stand(11);expect(p.crossed).toEqual([ASHT_WHEEL_ROOM,'l_spur',ASHT_WHEEL_ROOM,'a_shears']);expect(p.h.abilities).toEqual([]);
});
test('Native actual moving bridge boards from launch, carries toward far dock and allows real pole-rack stance and dry return',()=>{
 const p=fixture(wheel,23.5,12,[],false,true);
 launch(p);p.fine(65.5,9);p.stand(9);p.startRide();p.until(()=>p.platform!.x===74*TILE,125);p.stand(9);expect(p.cx()).toBeGreaterThan(74);
 p.walk(82.5);p.stand(9);p.platform!.solid.active=false;
 p.until(()=>p.cx()<=76.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===15,100);
 const retry=p.ticks();p.fine(65.5,15);p.jump(65.5,12);p.jump(62.5,9);p.stand(9);expect(p.ticks()-retry).toBeLessThan(240);
});
test('Early or late inactive bridge drop onto genuine f15, ordinary short return to pole and no direct floor bypass',()=>{
 for(const x of [67.5,75.5]){
   const p=fixture(wheel,x,15);const begin=p.ticks();
   p.fine(65.5,15);p.jump(65.5,12);p.jump(62.5,9);p.stand(9);
   expect(p.ticks()-begin).toBeLessThan(240);console.info('Wheel catch retry ticks',x,p.ticks()-begin);
 }
 const q=fixture(wheel,76.5,15);q.tick(100,'right','jump');expect(q.feet()).toBe(15);expect(q.cx()).toBeLessThan(78);
});

test('Early and late genuine moving bridge releases fall into actual dry catch and recover within four seconds',()=>{
 for(const x of [67.5,75.5]){
   const p=fixture(wheel,23.5,12,[],false,true);
   launch(p);p.fine(65.5,9);p.startRide();p.until(()=>p.cx()>=x-.125,125);
   const begin=p.ticks();p.tick(2);p.tick(1,'down','jump');
   p.until(()=>p.player.onGround&&p.feet()===15,100);
   p.fine(65.5,15);p.jump(65.5,12);p.jump(62.5,9);p.stand(9);
   expect(p.ticks()-begin).toBeLessThan(240);
   console.info('Wheel true moving release recovery ticks',x,p.ticks()-begin);
 }
});
test('West-only new alternate Shears start walks across intentional upper mouth and back without accidental drop',()=>{
 const p=fixture(shears,20.5,14);
 shearsFromStart(p);p.walk(115.5);p.stand(11);p.walk(104.5);p.stand(11);p.tick(90);p.stand(11);
 p.walk(43.5);p.stand(11);p.walk(29.5);p.stand(11);p.fine(25.5,12);p.fine(20.5,14);p.stand(14);
});
