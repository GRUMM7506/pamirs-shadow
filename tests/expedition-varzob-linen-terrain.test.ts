import {expect,test,vi} from 'vitest';
import {MOVE,TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makeMillRoof} from '../src/world/expedition-mill-roof';
import {makeVarzobLinen} from '../src/world/expedition-varzob-linen';
import {makeMillDrying} from '../src/world/expedition-mill-drying';
import {VARZOB_LINEN_LAYOUT as L,VARZOB_LINEN_MASK,VARZOB_LINEN_ROOM,VARZOB_LINEN_ENTRY_GATE,VARZOB_LINEN_EXIT_GATE,isAuthoredVarzobLinen} from '../src/world/linen-route';
import {parseRoom,type RoomDef,checkRoomShape,boundaries} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {crossing,openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makeMillDrying(true,true),rope=makeVarzobLinen(true,true),track=makeMillRoof(true,true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,rope,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,abilities:('wall'|'dash'|'double')[]=['double'],closed:Collider[]=[],transfer=false,supports:readonly (readonly [number,number,number])[]=[]){
  let room=def, map=parseRoom(def).map;const p=new Player(),h=new TestHost(map,abilities);let time=0;
  const crossed:string[]=[];
  openSeams(room,map);
  for(const s of closed)map.solids.push({x:s.x*TILE,y:s.y*TILE,w:s.w*TILE,h:s.h*TILE,active:true,oneWay:false,dx:0,dy:0});
  for(const [l,r,f] of supports)map.solids.push({x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,active:true,oneWay:true,dx:0,dy:0});
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
  const status=()=>JSON.stringify([room.id,time,cx(),feet(),p.body.vx,p.body.vy,p.wallDir,p.state,p.onGround,h.events.slice(-8)]);
  const tickMask=(value:number)=>{
    const px=p.cx,py=p.cy;h.input.feed(value);p.update(h);time++;
    let next:RoomDef|undefined;
    const internal=room===prior&&crossing(room,px,py,p.cx,p.cy)?.side==='u';
    const up=p.bottom<0||internal;
    if(transfer&&room===prior&&up)next=rope;
    if(transfer&&room===rope&&p.y>rope.h*17*TILE)next=prior;
    if(transfer&&room===rope&&up)next=track;
    if(transfer&&room===track&&p.y>track.h*17*TILE)next=rope;
    if(next){
      const nx=p.x+(room.x-next.x)*30*TILE;
      if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}
      else p.place(nx,next===prior?17*TILE+1:1);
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
test('authored secret exact shell and safe two pairs without new old route damage',()=>{
 expect([rope.id,rope.secret,rope.footprint,isAuthoredVarzobLinen(rope)]).toEqual([VARZOB_LINEN_ROOM,true,VARZOB_LINEN_MASK,true]);
 for(const r of [prior,rope,track])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(rope))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(rope.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16||y===33&&x>=43&&x<=46?'.':'#');
 }
 for(const [r,x,y,flag] of [[prior,13,17,VARZOB_LINEN_ENTRY_GATE],[rope,43,33,VARZOB_LINEN_ENTRY_GATE],[rope,13,0,VARZOB_LINEN_EXIT_GATE],[track,133,33,VARZOB_LINEN_EXIT_GATE]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,flag]]);
 expect(makeMillDrying(true).rows[17]!.slice(13,17)).toBe('####');expect(makeMillRoof(true,true).rows[33]!.slice(133,137)).toBe('####');
 expect(makeVarzobLinen().rows[0]!.slice(13,17)).toBe('####');expect(makeVarzobLinen().rows[33]!.slice(43,47)).toBe('####');
 for(const [x,y] of [L.start,L.pickup,L.read])expect(rope.rows[y+1]![x]).toBe('#');
 for(const [old,next,dry] of [[makeMillDrying(true),prior,true],[makeMillRoof(true,true),track,false]] as const){
   for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
     expect(dry?x>=13&&x<=16&&y>=17&&y<=31:(x>=133&&x<=136&&y>=5||x>=137&&x<=140&&y>=28&&y<=31),`${next.id} ${x}/${y}`).toBe(true);
 }
});
function dryApproach(j:Traveller){j.until(()=>j.cx()>=12.25,200,'right');j.until(()=>j.p.onGround&&j.feet()===34,100);j.fine(13.5,34);
  for(const f of [31,28,25,22,20])j.jump(14.5,f);
}
function upward(j:Traveller,next:RoomDef,f:number){j.tick(2);j.until(()=>j.room()===next,100,'jump');j.tick(80);j.stand(f);}
function downward(j:Traveller,next:RoomDef,f:number){j.tick(2);j.tick(1,'down','jump');j.until(()=>j.room()===next,100,'down','jump');j.tick(50);j.stand(f);}
test('actual dry old start to Linen entrance, safe ground to exit, reciprocal all four seams',()=>{
 const j=fixture(prior,5.5,28,['double'],[],true);dryApproach(j);upward(j,rope,31);j.fine(54.5,31);
 j.fine(49.5,31);j.jump(49.5,29);j.tick(2);j.until(()=>j.feet()<=26.95,45,'jump');j.until(()=>j.cx()<=45.5,50,'left','jump');j.until(()=>j.p.onGround&&j.feet()===27,90);j.fine(44.5,27);
 j.until(()=>j.cx()<=37.5,100,'left');j.until(()=>j.p.onGround&&j.feet()===31,100);j.fine(14.5,31);j.jump(14.5,30);
 for(const f of [27,24,21,18,15,12,9,6,3])j.jump(14.5,f);
 upward(j,track,32);j.fine(134.5,32);for(const f of L.roofSteps.slice(0,-1).reverse())j.jump(134.5,f);
 j.fine(140.5,11);j.fine(134.5,11);for(const f of L.roofSteps.slice(1))j.drop(f);
 downward(j,rope,3);j.fine(14.5,3);for(const f of L.shaft.treads.slice(1))j.drop(f);
 j.until(()=>j.cx()>=44.5,300,'right');j.until(()=>j.p.onGround&&j.feet()===31,90);j.fine(44.5,31);
 downward(j,prior,20);j.fine(14.5,20);for(const f of [22,25,28,31])j.drop(f);j.fine(13.5,31);j.drop(34);
 expect(j.crossed).toEqual(['v_linen','v_roof','v_linen','v_mill_drying']);
});
test('native one-way near cloth reachable, high far cloth gives actual Double-only ledge with safe low catch',()=>{
 const a=fixture(rope,44.5,27,['double'],[],false,[L.near]);
 a.fine(41.5,27);a.jump(36.5,26);a.stand(26);console.info('near',a.status());
 const b=fixture(rope,31.5,24,['double'],[],false,[L.nearSettled,L.far]);
 b.fine(30.5,24);b.jump(26.5,22);b.stand(22);console.info('far',b.status());
 b.fine(24.5,22);b.tick(2);b.tick(1,'jump');b.tick(21,'jump');b.tick(1);console.info('second before',b.status());
 b.tick(1,'jump');b.until(()=>b.feet()<=15.95,60,'jump');b.until(()=>b.cx()<=20.5,100,'left','jump');b.until(()=>b.p.onGround&&b.feet()===16,100,'jump');console.info('high',b.status());b.fine(20.5,16);
 expect(b.h.events.filter(e=>e==='djump')).toHaveLength(1);
});
test('all four cold gates physically prevent crossing and permit ordinary Jump recovery',()=>{
 const a=fixture(prior,14.5,20,['double'],[{x:13,y:17,w:4,h:1}]);a.tick(1,'jump');a.tick(60,'jump');a.stand(20);
 const b=fixture(rope,14.5,3,['double'],[{x:13,y:0,w:4,h:1}]);b.tick(1,'jump');b.tick(60,'jump');b.stand(3);
 const c=fixture(rope,44.5,31,['double'],[{x:43,y:33,w:4,h:1}]);c.drop(33);c.jump(44.5,31);
 const d=fixture(track,134.5,32,[],[{x:133,y:33,w:4,h:1}]);d.drop(33);d.jump(134.5,32);d.fine(138.5,32);
});
test('far cloth low phase cannot reach high shelf; missed approach lands lower and returns to pickup in under four seconds',()=>{
 const a=fixture(rope,24.5,24,['double'],[],false,[L.farLow]);
 a.tick(1,'jump');a.tick(21,'jump');a.tick(1);a.tick(1,'jump');
 let best=99;
 for(let i=0;i<40;i++){a.tick(1,'jump');best=Math.min(best,a.feet());}
 expect(best).toBeGreaterThan(16);console.info('low phase best',best);
 // Leave the low cloth toward the catch without phantom support.
 a.until(()=>a.cx()<=22.5,70,'left');a.until(()=>a.p.onGround&&a.feet()===31,100);
 const t=a.ticks();a.fine(39.5,31);a.jump(39.5,29);
 a.tick(2);a.until(()=>a.feet()<=26.95,45,'jump');a.until(()=>a.cx()>=42.5,50,'right','jump');a.until(()=>a.p.onGround&&a.feet()===27,90);a.fine(44.5,27);
 console.info('retry ticks',a.ticks()-t);expect(a.ticks()-t).toBeLessThan(240);
});
test('post-load low far miss has genuine rapid ordinary return to settled moving cloth',()=>{
 const a=fixture(rope,24.5,24,['double'],[],false,[L.farLow,L.nearSettled]);
 a.tick(1,'jump');a.tick(21,'jump');a.tick(1);a.tick(1,'jump');a.tick(40,'jump');
 a.until(()=>a.cx()<=22.5,70,'left');a.until(()=>a.p.onGround&&a.feet()===31,100);
 const t=a.ticks();a.fine(28.5,31);a.jump(28.5,28);a.jump(28.5,26);a.jump(31.5,24);a.stand(24);
 console.info('post-load settled retry',a.ticks()-t,a.status());expect(a.ticks()-t).toBeLessThan(240);
 expect(a.h.events.filter(e=>e==='djump')).toHaveLength(1);
});
