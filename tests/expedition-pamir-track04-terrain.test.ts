import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makePamirTrack03} from '../src/world/expedition-pamir-track03';
import {makePamirTrack04} from '../src/world/expedition-pamir-track04';
import {PAMIR_TRACK04_LAYOUT as L,PAMIR_TRACK04_MASK,PAMIR_TRACK04_ROOM,PAMIR_TRACK04_GATE,isAuthoredPamirTrack04} from '../src/world/pamir-track04-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack03(true,true),track=makePamirTrack04(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook'|'double')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    h.input.feed(mask(...keys));p.update(h);time++;
    let next:RoomDef|undefined;
    if(transfer&&room===prior&&p.y>prior.h*17*TILE)next=track;
    if(transfer&&room===track&&p.bottom<0)next=prior;
    if(next){
      const nx=p.x+(room.x-next.x)*30*TILE;
      const up=room===track;
      if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}
      else p.place(nx,1);
      room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
      if(up){const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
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
  return {p,h,cx,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed};
}
type Traveller=ReturnType<typeof fixture>;
function attempt(j:Traveller,delay:number){
 j.until(()=>j.cx()>=43.5,100,'right');j.stand(55);
 j.tick(1,'right','jump');j.tick(delay,'right','jump');j.tick(1,'right');
 const profile=[j.cx(),j.feet(),j.p.body.vy,j.p.doubleAvail];
 j.tick(1,'right','jump');let hitRoof=false;for(let i=0;i<120&&!j.p.onGround;i++){j.tick(1,'right','jump');if(j.p.y===50*TILE&&j.p.x<46*TILE&&j.p.body.vy>=0)hitRoof=true;}
 if(delay===8)expect(hitRoof).toBe(true);else expect(hitRoof).toBe(false);
 expect(j.h.events.filter(e=>e==='djump')).toHaveLength(1);
 console.info('Actual Double',delay,profile,j.status());
}
function retry(j:Traveller){
 if(j.feet()===62){j.fine(48.5,62);j.jump(48.5,59);j.jump(48.5,57);}
 j.fine(47.5,57);j.tick(2);j.until(()=>j.feet()<=54.95,40,'jump');j.until(()=>j.cx()<=44.5,50,'left','jump');
 j.until(()=>j.p.onGround&&j.feet()===55,90);j.fine(40.5,55);
}
test('Native real Double after overhang emerges and lands high dry support, early/late fall and short ordinary retry',()=>{
 for(const delay of [8,20,35]){
   const j=fixture(track,40.5,55,['hook','double']);attempt(j,delay);
   if(delay===20){j.stand(49);j.fine(54.5,49);continue;}
   expect(j.feet()).toBeGreaterThanOrEqual(57);
   const start=j.ticks();retry(j);j.stand(55);expect(j.ticks()-start).toBeLessThan(240);
   console.info('Retry',delay,j.ticks()-start);
 }
});
test('exact authored mask, single strict physical gate and future internal left stone',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack04(track)]).toEqual([PAMIR_TRACK04_ROOM,PAMIR_TRACK04_MASK,true]);
 expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(track.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16?'.':'#');
 }
 for(const [r,x,y] of [[prior,133,33],[track,13,0]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,PAMIR_TRACK04_GATE]]);
 expect(makePamirTrack03(true).rows[33]!.slice(133,137)).toBe('####');expect(makePamirTrack04().rows[0]!.slice(13,17)).toBe('####');
 for(let y=57;y<=61;y++)expect(track.rows[y]![30]).toBe('#');
 for(const [x,y] of [L.start,L.control,L.finish,L.vista])expect(track.rows[y+1]![x]).toBe('#');
 expect(track.rows[52]!.slice(47,51)).toBe('....');
 expect(track.rows[49]!.slice(35,46)).toBe('#'.repeat(11));expect(track.rows[62]!.slice(31,59)).toBe('#'.repeat(28));
});
function oldLowerToVista(j:Traveller){
 j.fine(93.5,15);j.jump(96.5,13);j.jump(98.5,11);j.fine(102.5,11);j.fine(108.5,14);j.fine(116.5,14);j.jump(119.5,11);j.fine(139.5,11);
}
function vistaToOldLower(j:Traveller){
 j.fine(118.5,11);j.fine(115.5,14);j.fine(105.5,14);j.jump(102.5,11);j.fine(97.5,11);j.drop(13);j.drop(15);j.fine(67.5,15);
}
test('native new independent old lower route reaches far vista without old optional glove proof and returns',()=>{
 const j=fixture(prior,67.5,15);oldLowerToVista(j);j.stand(11);vistaToOldLower(j);j.stand(15);
});
function priorBottom(j:Traveller){
 j.fine(134.5,11);for(const f of [14,17,20,23,26,29,32])j.drop(f);
}
function priorClimb(j:Traveller){
 if(j.feet()===32)j.jump(134.5,29);
 for(const f of [26,23,20,17,14,11])j.jump(134.5,f);
 j.fine(139.5,11);j.stand(11);
}
function downToControl(j:Traveller){
 j.fine(32.5,12);for(const f of L.shaft.treads.slice(1).filter(f=>f<=54))j.drop(f);
 j.fine(40.5,55);j.stand(55);
}
function controlToRoof(j:Traveller){
 j.fine(36.5,55);j.jump(33.5,54);
 for(const f of L.shaft.treads.filter(f=>f<54).reverse())j.jump(32.5,f);
 j.fine(16.5,12);j.jump(16.5,9);j.jump(16.5,6);j.jump(14.5,3);
}
test('cold roof and bottom physically closed, ordinary recovery both sides',()=>{
 const a=fixture(prior,139.5,11,['hook'],[{x:133,y:33,w:4,h:1}]);priorBottom(a);a.drop(33);a.jump(134.5,32);priorClimb(a);
 const b=fixture(track,20.5,12,['hook'],[{x:13,y:0,w:4,h:1}]);b.fine(16.5,12);b.jump(16.5,9);b.jump(16.5,6);b.jump(14.5,3);b.tick(1,'jump');b.tick(60,'jump');b.stand(3);
});
test('actual reciprocal seam physical inputs from old Hook-only route then lower control and back without Double',()=>{
 const j=fixture(prior,47.5,30,['hook'],[],true);j.fine(44.5,30);for(const f of [27,24,21,18,15])j.jump(44.5,f);j.fine(67.5,15);oldLowerToVista(j);priorBottom(j);
 j.tick(1,'down','jump');j.until(()=>j.room()===track,100,'down','jump');j.tick(50);j.stand(3);
 for(const f of [6,9,12])j.drop(f);j.fine(20.5,12);
 downToControl(j);controlToRoof(j);j.stand(3);
 j.tick(1);j.tick(1,'jump');j.until(()=>j.room()===prior,90,'jump');j.tick(60);
 console.info('Return arrival',j.status());priorClimb(j);vistaToOldLower(j);j.stand(15);expect(j.crossed).toEqual([PAMIR_TRACK04_ROOM,'p_track_03']);
});

test('new previous connector changes only scoped former stone/collar; old wall swap and ice series exact',()=>{
 const old=makePamirTrack03(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(x>=95&&x<=99&&y>=11&&y<=14||x>=130&&x<=138&&y>=11&&y<=32||x>=133&&x<=136&&y===33,`${x}/${y}`).toBe(true);
 expect(prior.rows[11]![139]).toBe('#');
});
test('ordinary visitor can access the real side resting shelves and upper lookout without abilities',()=>{
 const j=fixture(track,20.5,12);j.fine(38.5,12);j.jump(41.5,10);j.fine(46.5,10);j.fine(40.5,10);j.fine(37.5,12);
 j.fine(32.5,12);for(const f of [15,18,21,24,27])j.drop(f);
 j.fine(40.5,27);j.fine(32.5,27);for(const f of [30,33,36,39])j.drop(f);
 j.fine(40.5,39);j.fine(32.5,39);j.stand(39);
});
test('without Double the real high edge is not reached by ordinary jump; closed and deployed catch returns are genuine',()=>{
 const a=fixture(track,40.5,55);a.until(()=>a.cx()>=43.5,100,'right');a.tick(1,'right','jump');a.tick(90,'right','jump');a.until(()=>a.p.onGround,120);expect(a.feet()).toBeGreaterThanOrEqual(57);
 // Real successful Double reaches final support. Simulate the already
 // deployed native one-way collider only to test geometry/physical return;
 // runtime tests own the genuine fresh Up and deployment proof.
 const b=fixture(track,40.5,55,['hook','double']);attempt(b,20);b.fine(54.5,49);
 const [l,r,f]=L.secondNet;
 b.h.map.solids.push({x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:true,oneWay:true,dx:0,dy:0});
 b.until(()=>b.cx()<=48.5,70,'left');b.until(()=>b.p.onGround&&b.feet()===52,90);
 b.fine(48.5,52);b.fine(40.5,55);b.stand(55);
 const c=fixture(track,54.5,49);c.until(()=>c.cx()<=48.5,70,'left');c.until(()=>c.p.onGround,90);expect(c.feet()).toBeGreaterThanOrEqual(57);retry(c);c.stand(55);
});
