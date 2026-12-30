import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player,type PlayerEvent} from '../src/game/player';
import {Camera} from '../src/engine/camera';
import {makePamirTrack06} from '../src/world/expedition-pamir-track06';
import {makePamirTrack07} from '../src/world/expedition-pamir-track07';
import {PAMIR_TRACK07_LAYOUT as L,PAMIR_TRACK07_MASK,PAMIR_TRACK07_ROOM,PAMIR_TRACK07_GATE,isAuthoredPamirTrack07} from '../src/world/pamir-track07-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack06(true,true),track=makePamirTrack07(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook'|'wall'|'pogo')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  h.anchors=()=>room===track?[L.ring].map(([x,y])=>({x:(x+.5)*TILE,y:(y+.5)*TILE,active:true})):[];let swing=0,spent=false;
  const strikes:{x:number,f:number,vy:number}[]=[],wallDirs:number[]=[];
  h.event=(e:PlayerEvent,_x?:number,_y?:number,dir?:number)=>{h.events.push(e);if(e==='walljump'&&dir!==undefined)wallDirs.push(dir);};
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){
    h.input.feed(mask(...keys));p.update(h);time++;
    // Geometry witness of the native hit rectangle/live 13-frame swing;
    // actual Play actor validation is separately covered by runtime and QA.
    if(h.input.pressed('attack')){swing=h.input.down('down')&&!p.onGround?13:0;spent=false;}
    if(room===track&&swing>0&&!spent){
      const [l,r,f]=L.facet;
      if(p.cx+12>l*TILE&&p.cx-12<(r+1)*TILE&&p.bottom+20>f*TILE&&p.bottom-4<f*TILE+5){
        spent=true;
        if(h.has('pogo')&&!p.onGround&&p.body.vy>0&&p.bottom>=f*TILE-20&&p.bottom<=f*TILE+1){
          strikes.push({x:cx(),f:feet(),vy:p.body.vy});p.pogo();
        }
      }
    }
    if(swing>0)swing--;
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
  return {p,h,cx,cy,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed,strikes,wallDirs};
}
type Traveller=ReturnType<typeof fixture>;
function swap(j:Traveller){
 j.tick(1,'right','jump');j.until(()=>j.p.wallDir===1,45,'right','jump');
 expect([j.cx(),j.feet()]).toEqual([25.6875,44.4375]);
 j.tick(1,'right');j.tick(1,'left','jump');j.until(()=>j.p.wallDir===-1,55,'left','jump');
 expect([j.cx(),j.feet()]).toEqual([21.3125,41.9375]);
 j.tick(1,'left');j.tick(1,'right','jump');
}
function hit(j:Traveller){
 j.until(()=>j.cx()>=25.875&&j.p.body.vy>0,70,'right','jump');
 expect(j.feet()).toBe(39.8125);
 j.tick(1,'right','down','attack');expect(j.strikes).toHaveLength(1);
 expect(j.strikes[0]).toMatchObject({x:26.0625,f:40});expect(j.strikes[0]!.vy).toBeCloseTo(3.5);
 expect(j.p.body.vy).toBe(-5.2);
}
test('actual opposed wall jumps, native Pogo impulse, fresh real Hook and hard landing without intermediate ground',()=>{
 const j=fixture(track,23.5,48,['hook','wall','pogo']);
 swap(j);hit(j);j.tick(3,'right');expect(j.feet()).toBe(39.125);expect(j.p.body.vy).toBeLessThan(0);
 expect(j.p.aimAnchor(j.h)).toMatchObject({x:32.5*TILE,y:38.5*TILE});
 j.tick(1,'right','dash');expect(j.p.hookTarget).toMatchObject({x:32.5*TILE,y:38.5*TILE});expect(j.p.state).toBe('hook');
 j.until(()=>j.p.state==='normal',60,'right');j.until(()=>j.p.onGround&&j.feet()===41&&j.p.body.vy>=0,90,'right');
 expect(j.cx()).toBe(37.8125);j.stand(41);expect(j.wallDirs).toEqual([-1,1]);expect(j.h.events.filter(e=>e==='hook')).toHaveLength(1);
 expect(j.h.events.filter(e=>e==='land'||e==='hardland')).toHaveLength(2);
 console.info('whole native chain',j.status());
});
test('early strike expires before facet and late Hook after real bounce lands on catch; short ordinary recovery',()=>{
 const a=fixture(track,23.5,48,['hook','wall','pogo']);swap(a);
 a.tick(1,'right','down','attack');a.until(()=>a.p.onGround&&a.feet()===41&&a.p.body.vy>=0,90,'right');
 expect(a.strikes).toHaveLength(0);console.info('early actual facet landing',a.status());
 const at=a.ticks();a.until(()=>a.cx()<=24.5,90,'left');a.until(()=>a.p.onGround&&a.feet()===48,90);a.fine(23.5,48);expect(a.ticks()-at).toBeLessThan(240);console.info('early retry',a.ticks()-at);
 const b=fixture(track,23.5,48,['hook','wall','pogo']);swap(b);hit(b);
 b.until(()=>b.p.onGround&&b.feet()===48&&b.p.body.vy>=0,120,'right');expect(b.p.aimAnchor(b.h)).toBeNull();
 b.tick(1,'right','dash');expect(b.h.events.filter(e=>e==='hook')).toHaveLength(0);
 const bt=b.ticks();b.fine(23.5,48);b.stand(48);expect(b.ticks()-bt).toBeLessThan(240);console.info('late actual catch/retry',b.ticks()-bt,b.status());
});
test('exact authored shape, actual native ring and mounted facet, one strict vertical gate and both future faces stone',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack07(track)]).toEqual([PAMIR_TRACK07_ROOM,PAMIR_TRACK07_MASK,true]);expect(checkRoomShape(track)).toEqual([]);expect(checkRoomShape(prior)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(track.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=73&&x<=76?'.':'#');
 }
 for(const [r,x,y] of [[prior,73,50],[track,73,0]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,PAMIR_TRACK07_GATE]]);
 expect(makePamirTrack06(true).rows[50]!.slice(73,77)).toBe('####');expect(makePamirTrack07().rows[0]!.slice(73,77)).toBe('####');
 for(let y=40;y<=44;y++)expect(track.rows[y]![0]).toBe('#');for(let y=6;y<=10;y++)expect(track.rows[y]![89]).toBe('#');
 expect(track.ents?.filter(e=>e.type==='anchor').map(e=>[e.x,e.y])).toEqual([L.ring]);
 expect(track.rows[41]!.slice(26,29)).toBe('III');for(let y=42;y<=44;y++)expect(track.rows[y]!.slice(26,29)).toBe('###');
 for(const [x,y] of [L.start,L.control,L.read,L.vista])expect(track.rows[y+1]![x]).toBe('#');
 expect(track.rows[48]!.slice(21,44)).toBe('#'.repeat(23));
});
function oldStartToBottom(j:Traveller){
 j.fine(28.5,12);j.jump(31.5,10);j.fine(36.5,10);j.fine(40.5,12);j.fine(43.5,12);
 j.fine(50.5,16);j.fine(59.5,16);j.jump(59.5,13);j.tick(2);j.until(()=>j.feet()<=10.95,45,'jump');j.until(()=>j.cx()>=62.5,55,'right','jump');j.until(()=>j.p.onGround&&j.feet()===11,90);
 j.fine(81.5,11);for(const f of [14,17,20,23,26,29,32,35,38,41,44,47])j.drop(f);j.fine(74.5,47);
}
function oldBottomToStart(j:Traveller){
 if(j.feet()===50)j.jump(74.5,47);
 j.fine(81.5,47);for(const f of [44,41,38,35,32,29,26,23,20,17,14,11])j.jump(81.5,f);
 j.fine(65.5,11);j.until(()=>j.cx()<=57.5,100,'left');j.until(()=>j.p.onGround&&j.feet()===16,100);
 j.fine(46.5,16);j.jump(46.5,14);j.jump(43.5,12);
 j.fine(38.5,12);j.jump(36.5,10);j.fine(30.5,10);j.fine(28.5,12);j.fine(20.5,12);
}
function roofToControl(j:Traveller){
 for(const f of [6,9,11])j.drop(f);j.fine(82.5,11);j.fine(74.5,11);j.fine(70.5,11);
 j.fine(66.5,13);j.fine(60.5,13);j.jump(58.5,10);j.fine(46.5,10);j.fine(43.5,13);j.fine(30.5,13);j.jump(28.5,11);
 j.fine(13.5,11);for(const f of L.shaft.treads.slice(1))j.drop(f);j.fine(23.5,48);
}
function controlToRoof(j:Traveller){
 j.fine(18.5,48);j.jump(16.5,47);
 for(const f of L.shaft.treads.slice(0,-1).reverse())j.jump(13.5,f);
 j.fine(28.5,11);j.fine(32.5,13);j.fine(43.5,13);j.jump(46.5,10);j.fine(58.5,10);j.fine(61.5,13);j.fine(68.5,13);j.jump(71.5,11);
 j.fine(76.5,11);j.jump(76.5,9);j.jump(76.5,6);j.jump(74.5,3);
}
test('cold physically closed gates both sides have ordinary safe recovery',()=>{
 const a=fixture(prior,74.5,47,['hook'],[{x:73,y:50,w:4,h:1}]);a.drop(50);a.jump(74.5,47);a.stand(47);
 const b=fixture(track,74.5,3,['hook'],[{x:73,y:0,w:4,h:1}]);b.tick(1,'jump');b.tick(60,'jump');b.stand(3);roofToControl(b);b.stand(48);
});
test('actual native Hook-only from old legal upper start through reciprocal hatch, new control and old return without optional rings',()=>{
 const j=fixture(prior,20.5,12,['hook'],[],true);oldStartToBottom(j);
 j.tick(1,'down','jump');j.until(()=>j.room()===track,100,'down','jump');j.tick(70);j.stand(3);
 roofToControl(j);j.stand(48);controlToRoof(j);j.stand(3);
 j.tick(1);j.tick(1,'jump');j.until(()=>j.room()===prior,100,'jump');j.tick(60);console.info('old return arrival',j.status());
 oldBottomToStart(j);j.stand(12);expect(j.crossed).toEqual([PAMIR_TRACK07_ROOM,'p_track_06']);
});

test('old paired rings and catch untouched except exact new dry lower hatch',()=>{
 const old=makePamirTrack06(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
   if(prior.rows[y]![x]!==old.rows[y]![x])expect(x>=73&&x<=76&&y>=47&&y<=50,`${x}/${y}`).toBe(true);
 expect(prior.rows[47]!.slice(73,77)).toBe('====');expect(prior.rows[49]!.slice(73,77)).toBe('....');
});
test('base native camera from control actually contains both wall contacts, real facet/ring and successful landing point',()=>{
 const cam=new Camera();cam.setBounds(track.w*30*TILE,track.h*17*TILE);
 cam.snap(23.5*TILE,47.375*TILE);
 for(const [x,y] of [[20.5,41.3],[25.6875,43.8125],[27.5,41],[32.5,38.5],[37.8125,40.375]])
   expect(x*TILE>=cam.x&&x*TILE<cam.x+cam.viewW&&y*TILE>=cam.y&&y*TILE<cam.y+cam.viewH,`${x}/${y}`).toBe(true);
});
test('ordinary visitor can reach true right-side recovery, quiet lookout and return without any trial skill',()=>{
 const j=fixture(track,23.5,48,[]);
 j.fine(42.5,48);j.jump(42.5,45);j.jump(42.5,43);j.tick(2);j.until(()=>j.feet()<=40.95,45,'jump');j.until(()=>j.cx()<=39.5,45,'left','jump');j.until(()=>j.p.onGround&&j.feet()===41,100);j.fine(37.5,41);
 j.fine(42.5,43);j.fine(54.5,43);j.fine(58.5,46);j.fine(64.5,46);j.jump(67.5,44);j.fine(73.5,44);j.stand(44);
 j.fine(66.5,44);j.fine(63.5,46);j.fine(56.5,46);j.jump(54.5,43);j.fine(42.5,43);j.jump(39.5,41);j.fine(37.5,41);
 j.until(()=>j.cx()<=34.5,90,'left');j.until(()=>j.p.onGround&&j.feet()===48,100);j.fine(23.5,48);j.stand(48);
});
test('left shelter shelf and intentional lower shaft catch genuinely reachable and reversible without abilities',()=>{
 const j=fixture(track,13.5,44,[]);j.fine(5.5,44);j.fine(13.5,44);j.drop(47);j.drop(48);j.jump(13.5,47);j.fine(23.5,48);
});

test('missing native Wall, Pogo or Hook never fabricates a continuous chain; all physical misses are safe',()=>{
 const a=fixture(track,23.5,48,['hook','pogo']);a.tick(1,'right','jump');a.tick(25,'right','jump');a.tick(1,'left');a.tick(1,'left','jump');a.tick(60,'left');
 expect(a.wallDirs).toEqual([]);expect(a.strikes).toEqual([]);
 const b=fixture(track,23.5,48,['hook','wall']);swap(b);
 b.until(()=>b.cx()>=25.875&&b.p.body.vy>0,70,'right','jump');b.tick(1,'right','down','attack');
 expect(b.strikes).toEqual([]);b.until(()=>b.p.onGround&&b.feet()===41,90,'right');b.stand(41);
 const c=fixture(track,23.5,48,['wall','pogo']);swap(c);hit(c);c.tick(3,'right');expect(c.p.aimAnchor(c.h)).toBeNull();c.tick(1,'right','dash');
 c.until(()=>c.p.onGround&&c.feet()===48,120,'right');expect(c.h.events).not.toContain('hook');c.stand(48);
});
