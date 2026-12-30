import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makePamirTrack04} from '../src/world/expedition-pamir-track04';
import {makePamirTrack05} from '../src/world/expedition-pamir-track05';
import {PAMIR_TRACK05_LAYOUT as L,PAMIR_TRACK05_MASK,PAMIR_TRACK05_ROOM,PAMIR_TRACK05_GATE,isAuthoredPamirTrack05} from '../src/world/pamir-track05-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack04(true,true),track=makePamirTrack05(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook'|'pogo')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];let swing=0,spent=false;const strikes:{x:number,f:number,vx:number}[]=[];
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    h.input.feed(mask(...keys));p.update(h);time++;
    // Native geometry probe: Play updates Player first, a fresh downward
    // Attack stays live for 13 ticks, and a given actor can be hit once
    // per swing. Runtime separately tests the actual actor and combat.
    if(h.input.pressed('attack')){swing=h.input.down('down')&&!p.onGround?13:0;spent=false;}
    if(room===track&&swing>0&&!spent){
      const [l,r,f]=L.facet;
      if(p.cx+12>l*TILE&&p.cx-12<(r+1)*TILE&&p.bottom+20>f*TILE&&p.bottom-4<f*TILE+5){
        spent=true;
        if(h.has('pogo')&&!p.onGround&&p.body.vy>0&&p.body.vx>0&&p.bottom>=f*TILE-20&&p.bottom<=f*TILE+2){
          strikes.push({x:cx(),f:feet(),vx:p.body.vx});p.pogo();
        }
      }
    }
    if(swing>0)swing--;
    let next:RoomDef|undefined;
    if(transfer&&room===prior&&cx()<30&&feet()===62)next=track;
    if(transfer&&room===track&&cx()>90&&feet()===11)next=prior;
    if(next){
      const left=room===prior,ny=p.y+(room.y-next.y)*17*TILE;
      p.place(left?next.w*30*TILE-p.body.w-1:30*TILE+1,ny);
      room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
    }
    if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error('Embedded '+status());
    if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw new Error('Unsafe '+status());
  }};
  const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),status()).toBe(true);return i;};
  const stand=(f:number)=>expect([p.onGround,feet(),p.inWater],status()).toEqual([true,f,false]);
  const fine=(target:number,f:number)=>{for(let i=0;i<420;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f){tick(4);return;}if(Math.abs(cx()-target)<.125)tick(1);else tick(1,cx()<target?'right':'left');}throw Error('fine '+status());};
  const jump=(target:number,f:number)=>{
    tick(2);for(let i=0;i<100;i++){if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Action[]=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(i<24)keys.push('jump');tick(1,...keys);
    }expect([feet(),Math.round(cx())],status()).toEqual([f,Math.round(target)]);
  };
  const walk=(to:number)=>{const dir=cx()<to?'right':'left';until(()=>dir==='right'?cx()>=to:cx()<=to,1000,dir);tick(10);};
  const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,100);stand(f);};
  tick(4);
  return {p,h,cx,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed,strikes};
}
type Traveller=ReturnType<typeof fixture>;
function approach(j:Traveller,hold=9){
 j.until(()=>j.cx()>=43.5,130,'right');j.stand(40);
 expect(j.p.onIce).toBe(true);expect(j.p.body.vx).toBeGreaterThanOrEqual(1.6);
 j.tick(1,'right','jump');j.tick(hold,'right','jump');
}
function exactStrike(j:Traveller,at=47.25){
 j.until(()=>j.cx()>=at,60,'right');j.tick(1,'right','down','attack');
}
function rebound(j:Traveller){
 j.until(()=>j.p.onGround&&j.feet()===37&&j.p.body.vy>=0,100,'left');
 j.stand(37);expect(j.p.body.vx).toBeLessThan(-.4);expect(j.cx()).toBeLessThan(j.strikes[0]!.x);
}
test('actual fast ice takeoff, real descending attack rectangle and native Pogo impulse reverse onto raised ledge',()=>{
 const j=fixture(track,34.5,40,['hook','pogo']);approach(j);exactStrike(j);
 expect(j.strikes).toHaveLength(1);expect(j.strikes[0]!.x).toBe(47.5);expect(j.strikes[0]!.f).toBe(39.125);
 expect(j.p.body.vy).toBe(-5.2);rebound(j);console.info('actual rebound',j.status());j.fine(45.5,37);
});
function recovery(j:Traveller){
 if(j.feet()===47){
   j.until(()=>j.cx()<=47.1,60,'left');j.tick(1,'left','jump');j.until(()=>j.cx()<=45.6,45,'left','jump');
   j.until(()=>j.p.onGround&&j.feet()===44&&j.p.body.vy>=0,80,'jump');j.fine(45.5,44);
 }
 if(j.feet()===44)j.jump(45.5,42);
 if(j.feet()===42){
   j.fine(44.5,42);j.tick(2);j.until(()=>j.feet()<=39.95,45,'jump');j.until(()=>j.cx()<=42.5,60,'left','jump');j.until(()=>j.p.onGround&&j.feet()===40,90);
 }
 j.until(()=>j.cx()<=37.2,130,'left');j.until(()=>j.p.body.vx>=0,60,'right');j.tick(4);
 expect(Math.abs(j.cx()-34.5),j.status()).toBeLessThan(.9);
}
test('early expired swing and late below-facet miss physically catch; genuine intermediate hit with poor approach misses height',()=>{
 const early=fixture(track,34.5,40,['hook','pogo']);approach(early);early.tick(1,'right','down','attack');early.tick(60,'right');early.until(()=>early.p.onGround,90);
 expect(early.strikes).toHaveLength(0);early.stand(43);console.info('early catch',early.status());
 const e0=early.ticks();early.fine(51.5,43);early.tick(2);early.until(()=>early.feet()<=39.95,45,'jump');early.until(()=>early.cx()<=49.5,45,'left','jump');early.until(()=>early.p.onGround&&early.feet()===40,90);early.until(()=>early.cx()<=46.5,90,'left');early.until(()=>early.p.onGround&&early.feet()===42,90);recovery(early);
 console.info('early retry',early.ticks()-e0,early.status());expect(early.ticks()-e0).toBeLessThan(240);
 const late=fixture(track,34.5,40,['hook','pogo']);approach(late,5);exactStrike(late);late.until(()=>late.p.onGround&&late.feet()>=44,90,'right');expect(late.strikes).toHaveLength(0);
 console.info('late catch',late.status());const start=late.ticks();recovery(late);console.info('late retry',late.ticks()-start,late.status());expect(late.ticks()-start).toBeLessThan(240);
 const low=fixture(track,34.5,40,['hook','pogo']);approach(low,7);exactStrike(low);expect(low.strikes).toHaveLength(1);low.until(()=>low.p.onGround&&low.feet()>=42,100,'left');expect(low.feet()).toBe(42);
 const started=low.ticks();recovery(low);console.info('low retry',low.ticks()-started,low.status());expect(low.ticks()-started).toBeLessThan(240);
});
test('exact authored mask, sole strict side seam and future stone',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack05(track)]).toEqual([PAMIR_TRACK05_ROOM,PAMIR_TRACK05_MASK,true]);expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
  const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
  expect(track.rows[y]![x],`${x}/${y}`).toBe(x===89&&y>=6&&y<=10?'.':'#');
 }
 for(const [r,x,y] of [[prior,30,57],[track,89,6]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[1,5,PAMIR_TRACK05_GATE]]);
 expect(makePamirTrack04(true).rows[59]![30]).toBe('#');expect(makePamirTrack05().rows[8]![89]).toBe('#');expect(track.rows[50]!.slice(43,47)).toBe('####');
 for(const [l,r,f] of [L.ice,L.facet])expect(track.rows[f]!.slice(l,r+1)).toBe('I'.repeat(r-l+1));
 expect(track.rows[37]!.slice(44,48)).toBe('====');expect(track.rows[47]!.slice(44,59)).toBe('#'.repeat(15));
 for(let y=41;y<=43;y++)expect(track.rows[y]!.slice(48,51)).toBe('###');
 expect(track.rows[43]!.slice(51,58)).toBe('#'.repeat(7));
 for(let y=44;y<=46;y++)expect(track.rows[y]!.slice(48,59)).toBe('.'.repeat(11));

});
function oldStartToCatch(j:Traveller){
 j.fine(32.5,12);
 for(const f of [15,18,21,24,27,30,33,36,39,42,45,48,51,54,57,60,62])j.drop(f);
 j.fine(32.5,62);
}
function oldCatchToStart(j:Traveller){
 j.fine(32.5,62);
 for(const f of [60,57,54,51,48,45,42,39,36,33,30,27,24,21,18,15,12])j.jump(32.5,f);
 j.fine(20.5,12);j.stand(12);
}
function upperToLower(j:Traveller){
 j.fine(82.5,11);j.fine(74.5,11);j.fine(66.5,13);j.fine(59.5,13);j.jump(57.5,10);
 j.fine(48.5,10);j.fine(44.5,13);j.fine(30.5,13);j.jump(28.5,11);
 j.fine(21.5,11);for(const f of L.shaft.treads.slice(1))j.drop(f);
 j.fine(34.5,40);j.stand(40);
}
function lowerToUpper(j:Traveller){
 j.fine(21.5,40);for(const f of L.shaft.treads.slice(0,-1).reverse())j.jump(21.5,f);
 j.fine(28.5,11);j.fine(32.5,13);j.fine(45.5,13);j.jump(48.5,10);
 j.fine(57.5,10);j.fine(60.5,13);j.fine(70.5,13);j.jump(73.5,11);j.fine(82.5,11);j.stand(11);
}
test('cold actual physical gate both sides stops movement and leaves dry ordinary retreat',()=>{
 const a=fixture(prior,20.5,12,['hook'],[{x:30,y:57,w:1,h:5}]);oldStartToCatch(a);a.tick(60,'left');a.stand(62);expect(a.cx()).toBeGreaterThan(30);oldCatchToStart(a);
 const b=fixture(track,82.5,11,['hook'],[{x:89,y:6,w:1,h:5}]);b.tick(70,'right');b.stand(11);expect(b.cx()).toBeLessThan(89);upperToLower(b);lowerToUpper(b);
});
test('actual native Hook-only reciprocal seam from legal old upper start and lower ice control without required Pogo',()=>{
 const j=fixture(prior,20.5,12,['hook'],[],true);oldStartToCatch(j);
 j.until(()=>j.room()===track,90,'left');j.tick(10);j.stand(11);upperToLower(j);lowerToUpper(j);
 j.until(()=>j.room()===prior,100,'right');j.tick(10);j.stand(62);oldCatchToStart(j);expect(j.crossed).toEqual([PAMIR_TRACK05_ROOM,'p_track_04']);
});

test('old overhang geometry changes only exact side collar and leaves former catch, second-net raw gap and all other rows untouched',()=>{
 const old=makePamirTrack04(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(x===30&&y>=57&&y<=61||x===31&&(y===57||y===60),`${x}/${y}`).toBe(true);
 expect(prior.rows[62]!.slice(30,59)).toBe('#'.repeat(29));expect(prior.rows[52]!.slice(47,51)).toBe('....');
});
test('unowned Pogo cannot cause native bounce and ordinary high approach alone produces no strike witness',()=>{
 const a=fixture(track,34.5,40);approach(a);exactStrike(a);expect(a.strikes).toHaveLength(0);expect(a.p.body.vy).toBeGreaterThan(0);a.tick(70,'right');
 const b=fixture(track,34.5,40);approach(b,20);b.until(()=>b.p.onGround&&b.feet()===37&&b.p.body.vy>=0,70,'left');b.stand(37);
 expect(b.strikes).toHaveLength(0);b.fine(45.5,37);
 b.until(()=>b.cx()<=42.5,70,'left');b.until(()=>b.p.onGround&&b.feet()===40,90,'left');recovery(b);b.stand(40);
});
test('ordinary upper vista and genuine lower repair shelf can be visited and returned without abilities',()=>{
 const j=fixture(track,21.5,11);j.fine(8.5,11);j.fine(21.5,11);
 for(const f of [14,17,20,23,26,29])j.drop(f);
 j.fine(9.5,29);j.fine(21.5,29);j.stand(29);
 for(const f of [32,35,38,40])j.drop(f);
 j.fine(13.5,40);j.fine(21.5,40);j.stand(40);
});
