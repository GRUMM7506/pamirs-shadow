import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {MovingPlatform} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {makePamirTrack08} from '../src/world/expedition-pamir-track08';
import {makePamirTrack09} from '../src/world/expedition-pamir-track09';
import {PAMIR_TRACK08_LAYOUT as Prior} from '../src/world/pamir-track08-route';
import {PAMIR_TRACK09_LAYOUT as L,PAMIR_TRACK09_MASK,PAMIR_TRACK09_ROOM,PAMIR_TRACK09_GATE,isAuthoredPamirTrack09,pamirTrack09Wind,pamirTrack09Lee} from '../src/world/pamir-track09-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
vi.hoisted(()=>{const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});(globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;});
const prior=makePamirTrack08(true,true),track=makePamirTrack09(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook')[]=['hook'],closed:Collider[]=[],transfer=false,phase=0,boots=false,gustOffset=0){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];let leePx=0,leeMinPx=0,leeTicks=0,minimum=Infinity;
  const platformHost=()=>({map,player:p,time} satisfies Pick<Play,'map'|'player'|'time'>) as Play;
  let ph=platformHost(),deck:MovingPlatform|undefined;
  const install=()=>{const {x,y,w,dx,dy,period}=room===track?L.platform:Prior.platform;ph=platformHost();deck=new MovingPlatform(ph,x,y,w,dx,dy,period);if(room===track&&time===0&&phase){deck.t=phase;deck.update(ph);}};
  install();
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    const ox=p.cx,lee=room===track&&pamirTrack09Lee(p.cx,p.cy,deck!.solid.x);h.blow=room===track?pamirTrack09Wind(p.cx,p.cy,time+phase+gustOffset,deck!.solid.x)*(boots ? .25 : 1):0;
    h.input.feed(mask(...keys));p.update(h);if(lee&&keys.includes('left')&&p.cx<ox){leeTicks++;leePx+=ox-p.cx;leeMinPx+=Math.max(0,Math.min(ox,minimum)-p.cx);}minimum=Math.min(minimum,p.cx);time++;
    if(deck){ph.time=time;deck.t++;deck.update(ph);}
    let next:RoomDef|undefined;
    if(transfer&&room===prior&&cx()<0&&feet()===11)next=track;
    if(transfer&&room===track&&cx()>30&&feet()===45)next=prior;
    if(next){
      const left=room===prior,ny=p.y+(room.y-next.y)*17*TILE;
      p.place(left?30*TILE-p.body.w-1:1,ny);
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
  return {p,h,cx,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed,deck:()=>deck,leePx:()=>leePx,leeMinPx:()=>leeMinPx,leeTicks:()=>leeTicks,minimum:()=>minimum/TILE};
}
type Traveller=ReturnType<typeof fixture>;
function brake(j:Traveller){
 j.until(()=>j.cx()<56,550,'left');j.stand(11);const start=j.cx();expect(j.p.body.vx).toBeLessThan(-2);
 j.until(()=>j.p.body.vx>=0,70,'right');j.stand(11);
 expect(j.cx()).toBeLessThan(start);console.info('actual brake',j.status(),j.leePx(),j.leeTicks());
}
test('native headwind in actual moving lee supports same-phase travel then genuine opposite-input ICE brake short of real needles',()=>{
 const j=fixture(track,76.5,11);brake(j);expect(j.leeMinPx()).toBeGreaterThan(12*TILE);expect(j.cx()).toBe(54.125);
 expect(j.p.body.vx).toBeCloseTo(.04);expect(j.cx()).toBeGreaterThan(52);j.tick(5);expect(j.feet()).toBe(11);
 const bad=fixture(track,76.5,11,['hook'],[],false,60);bad.until(()=>bad.cx()<56,550,'left');bad.until(()=>bad.p.body.vx>=0,70,'right');
 expect(bad.leePx()).toBeLessThan(3*TILE);expect(bad.cx()).toBeGreaterThan(56);
});
test('equal native Left input and exact same real carriage/gust phase produce physical lee vs exposed displacement, not only velocity; boots alone no lee evidence',()=>{
 const a=fixture(track,76.5,11),b=fixture(track,69.5,11),c=fixture(track,69.5,11,['hook'],[],false,0,true);
 const xa=a.cx(),xb=b.cx(),xc=c.cx();
 a.tick(60,'left');b.tick(60,'left');c.tick(60,'left');
 expect(a.deck()!.t).toBe(b.deck()!.t);expect(a.deck()!.solid.x).toBe(b.deck()!.solid.x);
 expect(a.p.body.vx).toBeCloseTo(b.p.body.vx);expect((xa-a.cx())*TILE).toBe(78);expect((xb-b.cx())*TILE).toBe(3);
 expect(a.leePx()).toBeGreaterThan(70);expect(b.leePx()).toBe(0);expect(c.leePx()).toBe(0);expect(xc-c.cx()).toBeGreaterThan(xb-b.cx());
 console.info('equal native displacement px', (xa-a.cx())*TILE,(xb-b.cx())*TILE,(xc-c.cx())*TILE);
});
test('unbraked full native ICE overshoot misses real needles on safe lower catch and recovers to dry fallback',()=>{
 const j=fixture(track,76.5,11);j.until(()=>j.p.onGround&&j.feet()===15,500,'left');j.stand(15);
 expect(j.cx()).toBe(45.875);console.info('unbraked catch',j.status());
 const start=j.ticks();j.tick(20,'right');j.stand(15);
 j.until(()=>j.cx()>=47.25,30,'right');j.tick(1,'right','jump');j.until(()=>j.cx()>=47.85,20,'right','jump');
 j.until(()=>j.p.body.vx<=0,20,'left','jump');
 j.until(()=>j.p.onGround&&j.feet()===13,90,'jump');console.info('quick first rise',j.ticks()-start,j.status());
 j.tick(1);j.tick(1,'jump');j.until(()=>j.feet()<=10.95,45,'jump');j.until(()=>j.cx()>=51.5,55,'right','jump');j.until(()=>j.p.onGround&&j.feet()===11,90);
 console.info('quick retry bank',j.ticks()-start,j.status());
 j.until(()=>j.cx()>=73,250,'right');j.until(()=>j.p.body.vx<=0,70,'left');j.tick(3);j.stand(11);
 console.info('overshoot ordinary retry',j.ticks()-start,j.status());expect(j.ticks()-start).toBeLessThan(240);expect(j.cx()).toBeGreaterThan(75);
});
test('exact authored mask and strict internal side seam, true ice/spike/catch and native moving rail, future roof stone',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack09(track)]).toEqual([PAMIR_TRACK09_ROOM,PAMIR_TRACK09_MASK,true]);expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(track.rows[y]![x],`${x}/${y}`).toBe(x===29&&y>=40&&y<=44?'.':'#');
 }
 for(const [r,x,y] of [[prior,0,6],[track,29,40]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[1,5,PAMIR_TRACK09_GATE]]);
 expect(makePamirTrack08(true).rows[8]![0]).toBe('#');expect(makePamirTrack09().rows[42]![29]).toBe('#');expect(track.rows[0]!.slice(13,17)).toBe('####');
 expect(track.ents?.filter(e=>e.type==='platform')).toEqual([{type:'platform',...L.platform}]);
 expect(track.rows[11]!.slice(50,85)).toBe('I'.repeat(35));expect(track.rows[11]!.slice(43,46)).toBe('^^^');expect(track.rows[12]!.slice(43,46)).toBe('###');
 expect(track.rows[11]!.slice(46,50)).toBe('....');expect(track.rows[15]!.slice(45,50)).toBe('#####');
 expect(pamirTrack09Lee(76.5*TILE,10.375*TILE,71*TILE)).toBe(true);
 expect(pamirTrack09Lee(76.5*TILE,10.375*TILE,NaN)).toBe(false);
});
function oldStartToWest(j:Traveller){
 j.fine(109.5,28);j.jump(107.5,25);j.fine(100.5,25);j.fine(97.5,28);j.fine(79.5,28);
 // Use the legitimate dry catch, not the former timed bridge proof.
 j.fine(76.5,30);j.drop(32);j.fine(63.5,32);j.jump(63.5,29);
 const d=j.deck()!;j.until(()=>d.x>=69*TILE&&d.solid.dx>0,250);j.jump(63.5,27);
 j.tick(2);j.until(()=>j.feet()<=24.95,45,'jump');j.until(()=>j.cx()<=59.5,60,'left','jump');j.until(()=>j.p.onGround&&j.feet()===25,100);
 j.fine(55.5,28);j.fine(42.5,28);j.jump(40.5,25);j.fine(31.5,25);j.fine(28.5,28);j.fine(15.5,28);
 for(const f of [26,23,20,17,14,11])j.jump(15.5,f);j.fine(7.5,11);j.fine(2.5,11);
}
function oldWestToStart(j:Traveller){
 j.fine(7.5,11);j.fine(15.5,11);for(const f of [14,17,20,23,26,28])j.drop(f);
 j.fine(28.5,28);j.jump(31.5,25);j.fine(40.5,25);j.fine(43.5,28);j.fine(55.5,28);j.jump(58.5,25);j.fine(59.5,25);
 j.until(()=>j.cx()>=68.5,120,'right');j.until(()=>j.p.onGround&&j.feet()===32,100);
 j.fine(76.5,32);j.jump(76.5,30);j.tick(2);j.until(()=>j.feet()<=27.95,45,'jump');j.until(()=>j.cx()>=79.5,55,'right','jump');j.until(()=>j.p.onGround&&j.feet()===28,90);
 j.fine(98.5,28);j.jump(101.5,25);j.fine(107.5,25);j.fine(110.5,28);j.fine(113.5,28);
}
function eastToControl(j:Traveller){
 j.fine(26.5,45);j.fine(20.5,45);j.jump(16.5,44);
 for(const f of L.shaft.treads.slice(0,-1).reverse())j.jump(15.5,f);
 j.fine(27.5,11);j.drop(13);j.drop(16);
 j.fine(44.5,16);j.jump(47.5,15);j.fine(51.5,16);j.fine(86.5,16);j.jump(86.5,13);j.jump(86.5,11);
 j.until(()=>j.cx()<=76.75,450,'left');j.stand(11);
}
function controlToEast(j:Traveller){
 j.until(()=>j.cx()>=86,250,'right');j.fine(87.5,11);j.drop(13);j.drop(16);
 j.fine(51.5,16);j.jump(48.5,15);j.fine(44.5,16);j.fine(27.5,16);j.jump(27.5,13);j.jump(27.5,11);
 j.fine(15.5,11);for(const f of L.shaft.treads.slice(1))j.drop(f);j.fine(26.5,45);
}
test('actual cold physical gates both sides with ordinary retreat',()=>{
 const a=fixture(prior,7.5,11,['hook'],[{x:0,y:6,w:1,h:5}]);a.tick(70,'left');a.stand(11);expect(a.cx()).toBeGreaterThan(0);a.fine(7.5,11);
 const b=fixture(track,26.5,45,['hook'],[{x:29,y:40,w:1,h:5}]);b.tick(60,'right');b.stand(45);expect(b.cx()).toBeLessThan(29);eastToControl(b);controlToEast(b);b.stand(45);
});
test('actual native Hook-only old full legal start through dry bridge bypass, new internal side seam and return without optional proof',()=>{
 const j=fixture(prior,113.5,28,['hook'],[],true);oldStartToWest(j);
 j.until(()=>j.room()===track,90,'left');j.tick(10);j.stand(45);eastToControl(j);controlToEast(j);
 j.until(()=>j.room()===prior,100,'right');j.tick(10);j.stand(11);oldWestToStart(j);j.stand(28);expect(j.crossed).toEqual([PAMIR_TRACK09_ROOM,'p_track_08']);
});

test('same near-start carriage phase with independent global gust offsets remains physically usable',()=>{
 for(const offset of [0,80,160,240]){
   const j=fixture(track,76.5,11,['hook'],[],false,0,false,offset);
   brake(j);expect(j.leeMinPx()).toBeGreaterThan(12*TILE);expect(j.cx()).toBeGreaterThan(52);expect(j.cx()).toBeLessThan(55);console.info('global gust offset',offset,j.leeMinPx(),j.status());
 }
});

test('previous bridge exact geometry/actors unchanged except the true new upper western collar',()=>{
 const old=makePamirTrack08(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(x>=0&&x<=2&&y>=6&&y<=10,`${x}/${y}`).toBe(true);
 expect(prior.rows[11]!.slice(0,12)).toBe('#'.repeat(12));
});
test('ordinary real right maintenance lookout and lower pocket return, left shelter and shaft safe',()=>{
 const j=fixture(track,87.5,11,[]);j.fine(111.5,11);j.fine(105.5,11);
 for(const f of [14,17,20,23,26,29])j.drop(f);
 j.jump(111.5,28);j.fine(114.5,28);j.fine(105.5,29);
 for(const f of [26,23,20,17,14,11])j.jump(105.5,f);j.fine(87.5,11);
 const a=fixture(track,15.5,29,[]);a.fine(6.5,29);a.fine(15.5,29);a.drop(32);a.drop(35);a.drop(38);a.drop(41);a.drop(44);a.drop(45);
 a.jump(15.5,44);a.stand(44);
});
test('actual native near-right carriage sample and lee edges follow collider x, never fictitious time-only position',()=>{
 const j=fixture(track,76.5,11);const d=j.deck()!;
 for(let tick=0;tick<560;tick++){
   expect(d.solid.x).toBe(d.x);
   const back=d.solid.x+(L.platform.w+.25)*TILE;
   if(back>=50*TILE&&back<85*TILE){
     expect(pamirTrack09Lee(back,10.375*TILE,d.solid.x)).toBe(true);
     expect(pamirTrack09Lee(back-1,10.375*TILE,d.solid.x)).toBe(false);
     expect(pamirTrack09Wind(back,10.375*TILE,tick,d.solid.x)).toBeLessThan(pamirTrack09Wind(back-1,10.375*TILE,tick,d.solid.x));
   }
   j.tick(1);
 }
 expect(d.t%560).toBe(4);
});
