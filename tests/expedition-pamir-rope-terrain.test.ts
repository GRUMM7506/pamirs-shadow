import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {makePamirRope} from '../src/world/expedition-pamir-rope';
import {makePamirTrack10} from '../src/world/expedition-pamir-track10';
import {PAMIR_ROPE_LAYOUT as L,PAMIR_ROPE_MASK,PAMIR_ROPE_ROOM,PAMIR_ROPE_GATE,isAuthoredPamirRope} from '../src/world/pamir-rope-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack10(true,true),rope=makePamirRope(true,true),track=makePamirTrack(true,true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,rope,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('hook'|'pogo'|'double')[]=['hook'],closed:Collider[]=[],transfer=false){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tickMask=(value:number)=>{
    h.input.feed(value);p.update(h);time++;
    let next:RoomDef|undefined;
    const up=p.bottom<0;
    if(transfer&&room===prior&&up)next=rope;
    if(transfer&&room===rope&&p.y>rope.h*17*TILE)next=prior;
    if(transfer&&room===rope&&up)next=track;
    if(transfer&&room===track&&p.y>track.h*17*TILE)next=rope;
    if(next){
      const nx=p.x+(room.x-next.x)*30*TILE;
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
  return {p,h,cx,cy,feet,status,tick,until,stand,fine,jump,walk,drop,ticks:()=>time,room:()=>room,crossed,tickMask};
}
type Traveller=ReturnType<typeof fixture>;
function snowToRoof(j:Traveller){
 j.fine(40.5,49);j.jump(40.5,47);j.tick(2);j.until(()=>j.feet()<=44.95,45,'jump');j.until(()=>j.cx()<=37.5,50,'left','jump');j.until(()=>j.p.onGround&&j.feet()===45,90);j.fine(35.5,45);
 j.jump(33.5,44);for(const f of [41,38,35,32,29,26,23,20,17,14,11])j.jump(32.5,f);
 j.fine(16.5,11);j.jump(16.5,8);j.jump(16.5,6);j.jump(14.5,3);
}
function upward(j:Traveller,next:RoomDef,f:number){j.tick(2);j.until(()=>j.room()===next,100,'jump');j.tick(80);j.stand(f);}
function downward(j:Traveller,next:RoomDef,f:number){j.tick(2);j.tick(1,'down','jump');j.until(()=>j.room()===next,100,'down','jump');j.tick(70);j.stand(f);}
function climbRope(j:Traveller){j.fine(14.5,48);for(const f of L.shaft.treads.slice(0,-1).reverse())j.jump(14.5,f);}
function descendRope(j:Traveller){j.fine(14.5,3);for(const f of L.shaft.treads.slice(1))j.drop(f);}
function climbOld(j:Traveller){j.fine(14.5,49);j.jump(14.5,46);j.jump(14.5,43);j.jump(14.5,41);}
function descendOld(j:Traveller){j.fine(14.5,41);j.drop(43);j.drop(46);j.drop(49);}
test('exact dry reciprocal gate collars, attached hard signs and original masks are preserved',()=>{
 expect([rope.id,rope.footprint,isAuthoredPamirRope(rope)]).toEqual([PAMIR_ROPE_ROOM,PAMIR_ROPE_MASK,true]);
 for(const r of [prior,rope,track])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(rope))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(rope.rows[y]![x],`${x}/${y}`).toBe((y===0||y===50)&&x>=13&&x<=16?'.':'#');
 }
 for(const [r,y] of [[prior,0],[rope,0],[rope,50],[track,50]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===13&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,PAMIR_ROPE_GATE]]);
 expect(makePamirTrack10(true).rows[0]!.slice(13,17)).toBe('####');
 expect(makePamirTrack(true,true).rows[50]!.slice(13,17)).toBe('####');
 expect(makePamirRope().rows[0]!.slice(13,17)).toBe('####');expect(makePamirRope().rows[50]!.slice(13,17)).toBe('####');
 for(const [x,y] of [L.start,L.lookout,L.lowerSign,L.middleRest])expect(rope.rows[y+1]![x]).toBe('#');
});
test('only exact old collars change, prior three snow bands and first sled/control/markers remain exact',()=>{
 for(const [old,next,isSnow] of [[makePamirTrack10(true),prior,true],[makePamirTrack(true,true),track,false]] as const){
   expect(next.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
   for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x]){
     expect(isSnow?(x>=13&&x<=16&&y<=3||L.upperSteps.some(([l,r,f])=>y===f&&x>=l&&x<=r)):(x>=13&&x<=16&&y>=43),`${next.id} ${x}/${y}`).toBe(true);
   }
 }
});
test('actual native four transfers from final rope release perch through 202 shortcut and back, via ordinary dry supports',()=>{
 const j=fixture(prior,82.5,37,['hook'],[],true);
 j.until(()=>j.cx()>=86.5,100,'right');j.until(()=>j.p.onGround&&j.feet()===49,100);
 snowToRoof(j);upward(j,rope,48);console.info('new lower arrival',j.status());j.fine(20.5,48);
 climbRope(j);upward(j,track,49);console.info('201 to 192 arrival',j.status());climbOld(j);j.fine(17.5,43);
 j.jump(14.5,41);descendOld(j);downward(j,rope,3);
 descendRope(j);downward(j,prior,3);for(const f of [6,8,11])j.drop(f);j.fine(9.5,11);
 expect(j.crossed).toEqual(['p_rope','p_track_01','p_rope','p_track_10']);expect(j.h.events.filter(e=>e==='hook'||e==='djump')).toEqual([]);
});
test('all four cold gates physically stop native body and allow ordinary retreat',()=>{
 for(const [r,f,y] of [[prior,3,0],[rope,3,0],[rope,48,50],[track,49,50]] as const){
   const j=fixture(r,14.5,f,['hook'],[{x:13,y,w:4,h:1}]);
   if(y===0){j.tick(1,'jump');j.tick(60,'jump');j.stand(f);}
   else{j.drop(50);j.jump(14.5,f);}
 }
});
test('old first legal upper start can reach shortcut and return without sled witness or any movement ability beyond Hook',()=>{
 const j=fixture(track,5.5,11,['hook'],[],true);j.fine(14.5,11);
 for(const f of [14,17,20,23,26,29,32,35,38,41])j.drop(f);
 descendOld(j);downward(j,rope,3);upward(j,track,49);climbOld(j);
 for(const f of [38,35,32,29,26,23,20,17,14,11])j.jump(14.5,f);
 j.fine(5.5,11);expect(j.crossed).toEqual(['p_rope','p_track_01']);
});
test('real upper lookout, middle rest and lower guide station are dry reachable side shelves, with ordinary return',()=>{
 const j=fixture(rope,20.5,48,[]);
 climbRope(j);j.drop(6);j.drop(9);j.until(()=>j.cx()>=20.5,100,'right');j.until(()=>j.p.onGround&&j.feet()===11,60);j.fine(44.5,11);
 j.fine(20.5,11);j.jump(14.5,9);for(const f of [12,15,18,21,24,27,30])j.drop(f);
 j.fine(8.5,30);j.fine(14.5,30);for(const f of [33,36,39,42,45,48])j.drop(f);j.fine(21.5,48);
 expect(j.h.events.filter(e=>e==='hook'||e==='djump')).toEqual([]);
});
