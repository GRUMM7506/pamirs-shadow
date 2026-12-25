import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {MovingPlatform} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {Camera} from '../src/engine/camera';
import {Rng} from '../src/engine/rng';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {makePamirTrack08} from '../src/world/expedition-pamir-track08';
import {PAMIR_TRACK08_LAYOUT as L,PAMIR_TRACK08_MASK,PAMIR_TRACK08_ROOM,PAMIR_TRACK08_GATE,isAuthoredPamirTrack08} from '../src/world/pamir-track08-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
vi.hoisted(()=>{const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});(globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;});
const prior=makePamirTrack07(true,true),track=makePamirTrack08(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  const platformHost=()=>({map,player:p,time} satisfies Pick<Play,'map'|'player'|'time'>) as Play;
  let ph=platformHost(),deck:MovingPlatform|undefined;
  const install=()=>{if(room===track){const {x,y,w,dx,dy,period}=L.platform;ph=platformHost();deck=new MovingPlatform(ph,x,y,w,dx,dy,period);}else deck=undefined;};
  install();
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    h.input.feed(mask(...keys));p.update(h);time++;
    if(deck){ph.time=time;deck.t++;deck.update(ph);}
    let next:RoomDef|undefined;
    if(transfer&&room===prior&&cx()<0&&feet()===45)next=track;
    if(transfer&&room===track&&cx()>120&&feet()===28)next=prior;
    if(next){
      const left=room===prior,ny=p.y+(room.y-next.y)*17*TILE;
      p.place(left?next.w*30*TILE-p.body.w-1:1,ny);
      room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);install();crossed.push(room.id);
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
  return {p,h,cx,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed,deck:()=>deck};
}
type Traveller=ReturnType<typeof fixture>;
function attempt(j:Traveller,phase:number){
 const d=j.deck()!;j.until(()=>d.t%L.platform.period===phase,250);
 j.tick(1,'left','jump');j.until(()=>j.p.onGround&&j.p.body.vy>=0,100,'left','jump');
}
test('real periodic native moving platform boards in shadow window, carries left and releases onto actual higher far shelf',()=>{
 const j=fixture(track,78.5,28);attempt(j,204);const d=j.deck()!;
 j.stand(26);expect(j.cx()).toBe(73.5625);expect(d.x/TILE).toBe(72.0625);
 expect(j.p.platformDx).toBe(d.solid.dx);expect(j.p.platformDx).toBeLessThan(0);
 const start=d.x;j.until(()=>d.x<=63.5*TILE,130);j.stand(26);
 const carried=start-d.x;expect(carried).toBe(138);expect(j.p.platformDx).toBe(d.solid.dx);expect(j.cx()).toBe(64.625);
 j.tick(1,'left','jump');j.until(()=>j.p.onGround&&j.p.body.vy>=0,100,'left','jump');j.stand(25);expect(j.cx()).toBe(58.875);
 console.info('native bridge success',j.status(),'actual carried px',carried);j.fine(59.5,25);
});
function retry(j:Traveller){
 j.fine(76.5,32);j.jump(76.5,30);j.tick(2);j.until(()=>j.feet()<=27.95,45,'jump');j.until(()=>j.cx()>=79.5,55,'right','jump');j.until(()=>j.p.onGround&&j.feet()===28,90);j.fine(79.5,28);
}
test('early and late phase both physically miss moving deck and return ordinary quickly',()=>{
 for(const phase of [134,24]){
   const j=fixture(track,78.5,28);attempt(j,phase);j.stand(32);expect(j.cx()).toBe(71.25);
   const start=j.ticks();retry(j);j.stand(28);expect(j.ticks()-start).toBeLessThan(240);console.info('miss/retry',phase,j.ticks()-start,j.status());
 }
});
test('exact mask, actual native platform, mounted shadow plane and future upper west stone',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack08(track)]).toEqual([PAMIR_TRACK08_ROOM,PAMIR_TRACK08_MASK,true]);expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(track.rows[y]![x],`${x}/${y}`).toBe(x===119&&y>=23&&y<=27?'.':'#');
 }
 for(const [r,x,y] of [[prior,0,40],[track,119,23]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[1,5,PAMIR_TRACK08_GATE]]);
 expect(makePamirTrack07(true).rows[42]![0]).toBe('#');expect(makePamirTrack08().rows[25]![119]).toBe('#');
 for(let y=6;y<=10;y++)expect(track.rows[y]![0]).toBe('#');
 expect(track.ents?.filter(e=>e.type==='platform')).toEqual([{type:'platform',...L.platform}]);
 for(const [x,y] of [L.start,L.control,L.read,L.vista])expect(track.rows[y+1]![x]).toBe('#');
 expect(track.rows[32]!.slice(62,78)).toBe('#'.repeat(16));
 for(let y=17;y<=20;y++)expect(track.rows[y]!.slice(62,77)).toBe('#'.repeat(15));
});
function oldToShelter(j:Traveller){
 j.fine(74.5,11);j.fine(70.5,11);j.fine(66.5,13);j.fine(60.5,13);j.jump(58.5,10);j.fine(46.5,10);j.fine(43.5,13);j.fine(30.5,13);j.jump(28.5,11);
 j.fine(13.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44])j.drop(f);j.fine(5.5,44);j.fine(2.5,45);
}
function oldShelterToStart(j:Traveller){
 j.fine(2.5,45);j.jump(5.5,44);j.fine(13.5,44);
 for(const f of [41,38,35,32,29,26,23,20,17,14,11])j.jump(13.5,f);
 j.fine(28.5,11);j.fine(32.5,13);j.fine(43.5,13);j.jump(46.5,10);j.fine(58.5,10);j.fine(61.5,13);j.fine(68.5,13);j.jump(71.5,11);j.fine(82.5,11);
}
function eastToControl(j:Traveller){
 j.fine(113.5,28);j.fine(109.5,28);j.jump(107.5,25);j.fine(100.5,25);j.fine(97.5,28);j.fine(79.5,28);
}
function controlToEast(j:Traveller){
 j.fine(97.5,28);j.fine(98.5,28);j.jump(101.5,25);j.fine(107.5,25);j.fine(110.5,28);j.fine(113.5,28);
}
test('cold gates physically stop at real faces, ordinary safe recovery both sides',()=>{
 const a=fixture(prior,5.5,44,['hook'],[{x:0,y:40,w:1,h:5}]);a.fine(2.5,45);a.tick(55,'left');a.stand(45);expect(a.cx()).toBeGreaterThan(0);oldShelterToStart(a);
 const b=fixture(track,113.5,28,['hook'],[{x:119,y:23,w:1,h:5}]);b.tick(60,'right');b.stand(28);expect(b.cx()).toBeLessThan(119);eastToControl(b);controlToEast(b);b.stand(28);
});
test('actual native Hook-only old legal start through shelter side seam to control and genuine reverse without trial proof',()=>{
 const j=fixture(prior,82.5,11,['hook'],[],true);oldToShelter(j);
 j.until(()=>j.room()===track,90,'left');j.tick(10);j.stand(28);eastToControl(j);j.stand(28);controlToEast(j);
 j.until(()=>j.room()===prior,90,'right');j.tick(10);j.stand(45);oldShelterToStart(j);j.stand(11);expect(j.crossed).toEqual([PAMIR_TRACK08_ROOM,'p_track_07']);
});

test('old aerial chamber and shelter sign remain exact except necessary dry side collar',()=>{
 const old=makePamirTrack07(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(x>=0&&x<=2&&y>=40&&y<=44,`${x}/${y}`).toBe(true);
 expect(prior.rows[44]!.slice(3,10)).toBe('#'.repeat(7));expect(prior.rows[45]!.slice(0,3)).toBe('###');
});
test('actual native moving collider remains above true shadow plane throughout full repetition; camera approach sees near and far shadow centers',()=>{
 const j=fixture(track,88.5,28);const d=j.deck()!;
 const cam=new Camera(),rng=new Rng(42);cam.setBounds(track.w*30*TILE,track.h*17*TILE);cam.snap(j.p.cx,j.p.cy);
 const step=(...keys:Action[])=>{j.tick(1,...keys);cam.update(j.p.cx,j.p.cy,j.p.facing,j.p.body.vx,rng);};
 for(let i=0;i<110&&j.cx()>79.5;i++)step('left');for(let i=0;i<30;i++)step();
 const [l,r,f]=L.shadow;
 for(let i=0;i<220;i++){
   step();expect(d.solid.x).toBe(d.x);expect(d.solid.y).toBe(d.y);expect(d.x).toBeGreaterThanOrEqual(l*TILE);
   expect(d.x+d.w).toBeLessThanOrEqual((r+1)*TILE);
   const projected=d.x+d.w/2;expect(projected).toBeGreaterThanOrEqual(cam.x);expect(projected).toBeLessThan(cam.x+cam.viewW);
   expect((f-1)*TILE).toBeGreaterThanOrEqual(cam.y);expect((f-1)*TILE).toBeLessThan(cam.y+cam.viewH);
 }
});
test('far side returns via real catch, and lower ordinary route can climb far shelf without artificial gate',()=>{
 const a=fixture(track,78.5,28);attempt(a,204);
 const d=a.deck()!;a.until(()=>d.x<=63.5*TILE,130);a.tick(1,'left','jump');a.until(()=>a.p.onGround&&a.feet()===25&&a.p.body.vy>=0,100,'left','jump');
 a.fine(59.5,25);a.until(()=>a.cx()>=68.5,120,'right');a.until(()=>a.p.onGround&&a.feet()===32,100);retry(a);a.stand(28);
 const b=fixture(track,71.25,32);b.fine(63.5,32);b.jump(63.5,29);
 const deck=b.deck()!;b.until(()=>deck.x>=69*TILE&&deck.solid.dx>0,250);b.jump(63.5,27);
 b.tick(2);b.until(()=>b.feet()<=24.95,45,'jump');b.until(()=>b.cx()<=59.5,60,'left','jump');b.until(()=>b.p.onGround&&b.feet()===25,100);b.stand(25);
});
test('real ordinary west terraces and upper shelter are reachable and returnable, no future stone preview',()=>{
 const j=fixture(track,59.5,25);
 j.fine(55.5,28);j.fine(42.5,28);j.jump(40.5,25);j.fine(31.5,25);j.fine(28.5,28);j.fine(15.5,28);
 for(const f of L.shaft.treads.slice(0,-1).reverse())j.jump(15.5,f);
 j.fine(7.5,11);j.fine(15.5,11);for(const f of L.shaft.treads.slice(1))j.drop(f);
 j.fine(28.5,28);j.jump(31.5,25);j.fine(40.5,25);j.fine(43.5,28);j.fine(55.5,28);j.jump(58.5,25);j.fine(59.5,25);
});
