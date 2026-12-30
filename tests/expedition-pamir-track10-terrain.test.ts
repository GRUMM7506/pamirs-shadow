import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,type PlayerEvent} from '../src/game/player';
import {makePamirTrack09} from '../src/world/expedition-pamir-track09';
import {makePamirTrack10} from '../src/world/expedition-pamir-track10';
import {runSnowTrackInput} from '../src/world/pamir-track10-input';
import {T} from '../src/engine/tilemap';
import {PAMIR_TRACK10_LAYOUT as L,PAMIR_TRACK10_MASK,PAMIR_TRACK10_ROOM,PAMIR_TRACK10_GATE,isAuthoredPamirTrack10} from '../src/world/pamir-track10-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack09(true,true),track=makePamirTrack10(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook'|'pogo'|'double')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  h.anchors=()=>room.id===PAMIR_TRACK10_ROOM?(room.ents??[]).filter(e=>e.type==='anchor').map(e=>({x:(e.x+.5)*TILE,y:(e.y+.5)*TILE,active:true})):[];let swing=0,spent=false;
  const strikes:{x:number,f:number,vy:number}[]=[],wallDirs:number[]=[];
  h.event=(e:PlayerEvent,_x?:number,_y?:number,dir?:number)=>{h.events.push(e);if(e==='walljump'&&dir!==undefined)wallDirs.push(dir);};
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tickMask=(value:number)=>{
    h.input.feed(value);p.update(h);time++;
    // Geometry witness of the native hit rectangle/live 13-frame swing;
    // actual Play actor validation is separately covered by runtime and QA.
    if(h.input.pressed('attack')){swing=h.input.down('down')&&!p.onGround?13:0;spent=false;}
    if(room.id===PAMIR_TRACK10_ROOM&&swing>0&&!spent){
      const [l,r,f]=L.facet;
      if(p.cx+12>l*TILE&&p.cx-12<(r+1)*TILE&&p.bottom+20>f*TILE&&p.bottom-4<f*TILE+5){
        spent=true;
        if(room.ents?.filter(e=>e.type==='pamirTrackSnow'&&e.x===l&&e.y===f).length===1&&Array.from({length:r-l+1},(_,i)=>map.raw(l+i,f)).every(t=>t===T.ICE)&&h.has('pogo')&&!p.onGround&&p.body.vy>0&&p.bottom>=f*TILE-20&&p.bottom<=f*TILE+1){
          strikes.push({x:cx(),f:feet(),vy:p.body.vy});p.pogo();
        }
      }
    }
    if(swing>0)swing--;
    let next:RoomDef|undefined;
    if(transfer&&room===prior&&p.bottom<0)next=track;
    if(transfer&&room===track&&p.y>track.h*17*TILE)next=prior;
    if(next){
      const nx=p.x+(room.x-next.x)*30*TILE;
      const up=room===prior;
      if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}
      else p.place(nx,1);
      room=next;map=parseRoom(room).map;h.map=map;openSeams(room,map);crossed.push(room.id);
      if(up){const spot=ledgeOnMap(map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
    }
    if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error('Embedded '+status());
    if(h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw new Error('Unsafe '+status());
  };
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++)tickMask(mask(...keys));};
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
  return {p,h,cx,cy,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed,strikes,wallDirs,tickMask};
}
type Traveller=ReturnType<typeof fixture>;
function replay(j:Traveller){
 return runSnowTrackInput({player:j.p,step:value=>{try{j.tickMask(value);return true;}catch{return false;}},aimAnchor:()=>j.p.aimAnchor(j.h)});
}
test('shared bounded actual input recording performs all three native snow bands from grounded control to final fresh Up',()=>{
 const j=fixture(track,35.5,45,['hook','pogo','double']);
 expect(replay(j)).toBe(true);expect(j.strikes).toHaveLength(1);expect(j.strikes[0]!.x).toBeCloseTo(42.6875,.5);
 expect(j.h.events.filter(e=>e==='hook')).toHaveLength(2);expect(j.h.events.filter(e=>e==='djump')).toHaveLength(1);
 expect(j.h.input.pressed('up')).toBe(true);j.stand(37);expect(Math.abs(j.cx()-82.5)).toBeLessThan(.5);
 console.info('shared actual input final',j.status(),j.strikes);
});
function pogoStart(j:Traveller,hold=11){
 j.until(()=>j.cx()>=38.5,100,'right');j.tick(1,'right','jump');j.tick(hold,'right','jump');
 j.until(()=>j.p.cx+12>42*TILE&&j.p.bottom>=45*TILE-20&&j.p.bottom<=45*TILE-6&&j.p.body.vy>0,80,'right');
 j.tick(1,'right','down','attack');
}
function band1(j:Traveller){
 pogoStart(j);j.until(()=>j.p.onGround&&j.feet()===42&&j.p.body.vy>=0,100,'right');j.fine(48.5,42);
}
function firstHook(j:Traveller){
 j.tick(1,'right','dash');expect(j.p.hookTarget).toMatchObject({x:53.5*TILE,y:38.5*TILE});j.until(()=>j.p.state==='normal',55,'right');
}
test('actual early low Pogo catch, genuine failed first-only hook catch, and premature/late double catches with local ordinary retries',()=>{
 const a=fixture(track,35.5,45,['hook','pogo','double']);pogoStart(a,5);expect(a.strikes).toHaveLength(1);
 a.until(()=>a.p.onGround&&a.feet()===49,100,'right');console.info('A low bounce catch',a.status());
 const t=a.ticks();a.fine(40.5,49);a.jump(40.5,47);a.tick(2);a.until(()=>a.feet()<=44.95,45,'jump');a.until(()=>a.cx()<=37.5,50,'left','jump');a.until(()=>a.p.onGround&&a.feet()===45,90);a.fine(35.5,45);expect(a.ticks()-t).toBeLessThan(240);console.info('A retry',a.ticks()-t);
 const b=fixture(track,35.5,45,['hook','pogo','double']);band1(b);firstHook(b);
 b.tick(8,'right');expect(b.p.aimAnchor(b.h)).toBeNull();b.tick(1,'right','dash');b.until(()=>b.p.onGround&&b.feet()===49,120,'right');
 console.info('B early missed second, catch',b.status());const t2=b.ticks();
 b.fine(50.5,49);b.jump(50.5,46);b.jump(50.5,44);b.tick(2);b.until(()=>b.feet()<=41.95,45,'jump');b.until(()=>b.cx()<=48.5,55,'left','jump');b.until(()=>b.p.onGround&&b.feet()===42,90);
 b.fine(48.5,42);expect(b.ticks()-t2).toBeLessThan(240);console.info('B retry',b.ticks()-t2);
 for(const delay of [8,35]){
   const c=fixture(track,67.5,43,['hook','pogo','double']);c.until(()=>c.cx()>=70.5,100,'right');c.tick(1,'right','jump');c.tick(delay,'right','jump');c.tick(1,'right');c.tick(1,'right','jump');
   c.until(()=>c.p.onGround&&c.feet()>=44&&c.p.body.vy>=0,130,'right','jump');console.info('C miss',delay,c.status());const t3=c.ticks();
   if(c.feet()===44&&c.cx()>75.7)c.until(()=>c.p.onGround&&c.feet()>=46,100,'left');
   if(c.feet()===49){c.fine(74.5,49);c.jump(74.5,46);}
   if(c.feet()===46)c.jump(74.5,44);
   c.fine(73.5,44);c.tick(2);c.until(()=>c.feet()<=42.95,45,'jump');c.until(()=>c.cx()<=71.5,60,'left','jump');c.until(()=>c.p.onGround&&c.feet()===43,90);
   c.fine(70.5,43);expect(c.ticks()-t3).toBeLessThan(240);console.info('C retry',delay,c.ticks()-t3);
 }
});
test('exact authored mask, two native rings, true hard snow bands, single bottom seam and future Rope stone',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack10(track)]).toEqual([PAMIR_TRACK10_ROOM,PAMIR_TRACK10_MASK,true]);expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
  const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
  expect(track.rows[y]![x],`${x}/${y}`).toBe(y===50&&x>=43&&x<=46?'.':'#');
 }
 for(const [r,x,y] of [[prior,13,0],[track,43,50]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,PAMIR_TRACK10_GATE]]);
 expect(makePamirTrack09(true).rows[0]!.slice(13,17)).toBe('####');expect(makePamirTrack10().rows[50]!.slice(43,47)).toBe('####');expect(track.rows[0]!.slice(13,17)).toBe('####');
 expect(track.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.first,L.second]);
 for(const [l,r,f] of [L.band1,L.band2,L.band3,L.launch,L.ceiling])expect(track.rows[f]!.slice(l,r+1)).toBe('#'.repeat(r-l+1));
 expect(track.rows[45]!.slice(42,45)).toBe('III');expect(track.rows[46]!.slice(42,45)).toBe('###');
 for(const [x,y] of [L.start,L.control,L.retry1,L.retry2,L.rope,L.vista])expect(track.rows[y+1]![x]).toBe('#');
});
function oldStartToRoof(j:Traveller){
 j.fine(20.5,45);j.jump(16.5,44);for(const f of [41,38,35,32,29,26,23,20,17,14,11])j.jump(15.5,f);
 j.fine(16.5,11);j.jump(16.5,9);j.jump(16.5,6);j.jump(14.5,3);
}
function oldRoofToStart(j:Traveller){
 for(const f of [6,9,11])j.drop(f);j.fine(15.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,44])j.drop(f);
 j.fine(26.5,45);j.stand(45);
}
function bottomToControl(j:Traveller){
 j.fine(47.5,49);j.fine(32.5,49);j.jump(32.5,47);j.jump(32.5,44);j.fine(35.5,45);
}
function controlToBottom(j:Traveller){
 j.fine(35.5,45);j.jump(33.5,44);j.drop(47);j.drop(49);j.fine(44.5,49);
}
test('cold physically exact gates and ordinary safe retreat both sides',()=>{
 const a=fixture(prior,14.5,3,['hook'],[{x:13,y:0,w:4,h:1}]);a.tick(1,'jump');a.tick(60,'jump');a.stand(3);oldRoofToStart(a);
 const b=fixture(track,44.5,49,['hook'],[{x:43,y:50,w:4,h:1}]);b.drop(50);b.jump(44.5,49);bottomToControl(b);controlToBottom(b);b.stand(49);
});
test('actual native Hook-only legal old dry left shaft and reciprocal seam without optional Lee or snow proof',()=>{
 const j=fixture(prior,26.5,45,['hook'],[],true);oldStartToRoof(j);j.tick(1);j.tick(1,'jump');
 j.until(()=>j.room()===track,100,'jump');j.tick(70);console.info('actual new arrival',j.status());
 j.stand(49);bottomToControl(j);j.stand(45);controlToBottom(j);
 j.tick(1,'down','jump');j.until(()=>j.room()===prior,100,'down','jump');j.tick(70);j.stand(3);oldRoofToStart(j);expect(j.crossed).toEqual([PAMIR_TRACK10_ROOM,'p_track_09']);
});

test('bounded shared recording cannot certify a missing facet, missing actor/ring, displaced ring or destroyed landing, nor missing owned skill',()=>{
 function edit(r:RoomDef,l:number,right:number,y:number,ch:string){r.rows[y]=r.rows[y]!.slice(0,l)+ch.repeat(right-l+1)+r.rows[y]!.slice(right+1);}
 const clone=()=>structuredClone(track);
 const noFacet=clone();edit(noFacet,42,44,45,'.');
 const noActor=clone();noActor.ents=noActor.ents?.filter(e=>e.type!=='pamirTrackSnow');
 const noRing=clone();noRing.ents=noRing.ents?.filter(e=>!(e.type==='anchor'&&e.x===53));
 const movedRing=clone();movedRing.ents=movedRing.ents?.map(e=>e.type==='anchor'&&e.x===62?{...e,x:64}:e);
 const noBand1=clone();edit(noBand1,46,49,42,'.');
 const noBand3=clone();edit(noBand3,78,85,37,'.');
 for(const r of [noFacet,noActor,noRing,movedRing,noBand1,noBand3])expect(replay(fixture(r,35.5,45,['hook','pogo','double']))).toBe(false);
 for(const ab of [['hook','double'],['pogo','double'],['hook','pogo']] as const)
   expect(replay(fixture(track,35.5,45,[...ab]))).toBe(false);
});
test('old native wind/ice/route geometry unchanged outside exact true roof collar',()=>{
 const old=makePamirTrack09(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(y===0&&x>=13&&x<=16||y>=1&&y<=2&&x>=13&&x<=19||L.priorSteps.some(([l,r,f])=>y===f&&x>=l&&x<=r),`${x}/${y}`).toBe(true);
});
test('final rope perch ordinary retreat is real, whole dry catch connects first post and upper lookout without ability',()=>{
 const j=fixture(track,82.5,37,[]);j.until(()=>j.cx()>=86.5,100,'right');j.until(()=>j.p.onGround&&j.feet()===49,100);
 j.fine(40.5,49);j.jump(40.5,47);j.tick(2);j.until(()=>j.feet()<=44.95,45,'jump');j.until(()=>j.cx()<=37.5,50,'left','jump');j.until(()=>j.p.onGround&&j.feet()===45,90);j.fine(35.5,45);
 j.jump(33.5,44);for(const f of [41,38,35,32,29,26,23,20,17,14,11])j.jump(32.5,f);
 j.fine(9.5,11);j.fine(32.5,11);for(const f of [14,17,20,23,26])j.drop(f);
 j.fine(40.5,27);j.fine(35.5,27);j.jump(33.5,26);j.fine(32.5,26);j.stand(26);
});
