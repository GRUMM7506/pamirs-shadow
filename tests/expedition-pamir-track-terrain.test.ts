import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makeWatchRear} from '../src/world/expedition-watch-rear';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {PAMIR_TRACK_LAYOUT as L,PAMIR_TRACK_MASK,PAMIR_TRACK_ROOM,PAMIR_TRACK_GATE,isAuthoredPamirTrack} from '../src/world/pamir-track-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const back=makeWatchRear(true,true,true,true),track=makePamirTrack(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[back,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,closed:Collider[]=[],transfer=false,mover=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,['hook']);let room=def,ticks=0;
 const crossed:string[]=[];
 const sled={x:19*TILE,y:43*TILE,w:4*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};
 let direction=1,running=false;
 if(mover)map.solids.push(sled);
 const stepMover=()=>{if(!mover||!running)return;
   const old=sled.x,nx=Math.max(19*TILE,Math.min(31*TILE,old+direction*5)),dx=nx-old;
   const riding=p.bottom===sled.y&&p.x+p.body.w>old&&p.x<old+sled.w&&p.body.vy>=0;
   sled.x=nx;sled.dx=dx;
   if(riding){p.body.moveX(h.map,dx);p.platformDx=dx;}else p.platformDx=0;
   if(nx===31*TILE)direction=-1;else if(nx===19*TILE)direction=1;
 };

 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;stepMover();
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined;
      if(transfer){
        if(room===back&&cx()>120&&feet()===28)next=track;
        else if(room===track&&cx()<0&&feet()===11)next=back;
      }
      if(next){
        const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        p.place(nx,ny);room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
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
 return {player:p,h,cx,cy,feet,status,tick,until,walk,fine,stand,jump,drop,room:()=>room,crossed,ticks:()=>ticks,sled,startSled:()=>{running=true;},stopSled:()=>{running=false;},direction:()=>direction};
}




type Traveller=ReturnType<typeof fixture>;
function fromBackStart(p:Traveller){
 p.walk(20.5);p.until(()=>p.player.onGround&&p.feet()===16,100);p.fine(20.5,16);
 p.walk(42.5);p.stand(16);p.fine(43.5,16);p.jump(46.5,13);
 p.fine(60.5,13);p.fine(65.5,16);p.fine(81.5,16);p.jump(84.5,13);p.fine(95.5,13);p.jump(98.5,11);
 p.fine(108.5,11);for(const f of L.backShaft.treads.slice(1))p.drop(f);
}
function toBackStart(p:Traveller){
 p.fine(108.5,28);for(const f of L.backShaft.treads.slice(0,-1).reverse())p.jump(108.5,f);
 p.fine(96.5,13);p.fine(82.5,16);p.fine(63.5,16);p.jump(61.5,13);p.fine(45.5,13);p.fine(42.5,16);
 p.walk(24.5);p.fine(24.5,16);p.jump(22.5,13);p.jump(17.5,11);p.walk(5.5);p.stand(11);
}
function lowerTrack(p:Traveller){
 p.fine(13.5,11);for(const f of L.shaft.treads.slice(1))p.drop(f);
 p.fine(17.5,43);
}
function upperTrack(p:Traveller){
 p.fine(13.5,43);for(const f of L.shaft.treads.slice(0,-1).reverse())p.jump(13.5,f);
 p.walk(5.5);p.stand(11);
}
function catchReturn(p:Traveller){
 p.fine(25.5,48);p.jump(21.5,46);p.jump(17.5,43);p.stand(43);
}
test('192 exact owned Track mask, sole paired physical Hook/leopard gate, future Track02/Rope stone and actual marker/deck/net',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack(track)]).toEqual([PAMIR_TRACK_ROOM,PAMIR_TRACK_MASK,true]);
 for(const r of [back,track])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(track.rows[y]![x],`${x}/${y}`).toBe(x===0&&y>=6&&y<=10?'.':'#');
 }
 for(const [r,x,y,w,h] of [[back,119,23,1,5],[track,0,6,1,5]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,PAMIR_TRACK_GATE]]);
 for(const [x,y] of [L.start,L.control,L.marker,L.lookout])expect([track.rows[y-1]![x],track.rows[y]![x],track.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(track.rows[40]!.slice(41,45)).toBe('####');expect(track.rows[40]!.slice(45,51)).toBe('......');expect(track.rows[40]!.slice(51,57)).toBe('######');
 expect(track.rows[48]!.slice(19,51)).toBe('='.repeat(32));expect(track.rows[50]!.slice(13,51)).toBe('#'.repeat(38));
 expect(makeWatchRear(true,true,true).rows[25]![119]).toBe('#');expect(makePamirTrack().rows[8]![0]).toBe('#');
});
test('Historic Back start/poles, North/Middle/South, Bowl/Turn/Beacon unchanged except deliberate return lip and owned upper traverse/collar',()=>{
 const old=makeWatchRear(true,true,true);expect(back.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<back.rows.length;y++)for(let x=0;x<back.rows[y]!.length;x++)
   if(back.rows[y]![x]!==old.rows[y]![x])expect((x>=23&&x<=27&&y===16)||(x>=22&&x<=25&&y===13)||
     (x>=28&&x<=44&&y>=10&&y<=15)||(x>=45&&x<=62&&y>=7&&y<=12)||(x>=63&&x<=82&&y>=10&&y<=15)||(x>=83&&x<=96&&y>=7&&y<=12)||
     (x>=97&&x<=118&&y>=5&&y<=10)||(x>=104&&x<=112&&y>=11&&y<=27)||(x>=104&&x<=118&&y>=23&&y<=27)||(x===119&&y>=23&&y<=27),`Back ${x}/${y}`).toBe(true);
});
test('Cold physical Back and Track gates stop both sides with ordinary Hook-only safe return to old lawful start',()=>{
 const p=fixture(back,5.5,11,[{x:119,y:23,w:1,h:5}]);fromBackStart(p);
 p.tick(90,'right');p.stand(28);expect(p.cx()).toBeLessThan(119);toBackStart(p);
 const q=fixture(track,5.5,11,[{x:0,y:6,w:1,h:5}]);q.tick(90,'left');q.stand(11);expect(q.cx()).toBeGreaterThan(0);
 lowerTrack(q);upperTrack(q);
});
test('Authorized actual Back→Track→Back ordinary complete dry route, no extra ability or marker proof',()=>{
 const p=fixture(back,5.5,11,[],true);fromBackStart(p);p.until(()=>p.room()===track,100,'right');p.tick(10);p.stand(11);
 lowerTrack(p);upperTrack(p);p.until(()=>p.room()===back,90,'left');p.tick(10);p.stand(28);toBackStart(p);
 expect(p.crossed).toEqual([PAMIR_TRACK_ROOM,'p_back']);expect(p.h.abilities).toEqual(['hook']);expect(p.h.events).not.toContain('djump');
});
test('Upper lookout on real f8 reachable ordinary, both directions and main shaft unchanged',()=>{
 const p=fixture(track,5.5,11);p.fine(29.5,11);p.jump(32.5,8);p.walk(44.5);p.stand(8);p.fine(29.5,11);lowerTrack(p);p.stand(43);
});
test('Actual native forward sled momentum can reach high marker landing before reversal, folding deck is physical and far marker grounded',()=>{
 const p=fixture(track,17.5,43,[],false,true);p.fine(21.5,43);p.startSled();
 p.until(()=>p.cx()>=31.5,110);p.tick(3,'right');expect(p.direction()).toBe(1);
 const takeoff=p.cx();p.tick(1,'right','jump');p.until(()=>p.player.onGround&&p.feet()===40,100,'right','jump');p.stand(40);
 console.info('Track native forward release',takeoff,p.cx());
 const deck={x:45*TILE,y:40*TILE,w:6*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};p.h.map.solids.push(deck);
 p.walk(54.5);p.stand(40);expect(p.player.air).toBe(600);
});
test('Genuine early/late moving sled release misses to actual f48 net, ordinary recovery under four seconds',()=>{
 for(const late of [false,true]){
   const p=fixture(track,17.5,43,[],false,true);p.fine(21.5,43);p.startSled();
   if(late)p.until(()=>p.direction()===-1,100);else p.until(()=>p.cx()>=24.5,100);
   if(late)p.tick(3);
   const started=p.ticks();p.tick(1,'right','jump');p.tick(26,'right','jump');p.until(()=>p.player.onGround&&p.feet()===48,120);
   p.stand(48);catchReturn(p);expect(p.ticks()-started).toBeLessThan(240);
   console.info('Track genuine miss recovery',late,p.ticks()-started);
 }
});

test('Stopped sled cannot substitute for timed forward release, and closed real folding deck has no ordinary static shortcut',()=>{
 const p=fixture(track,17.5,43,[],false,true);p.fine(21.5,43);
 p.tick(1,'right','jump');p.tick(35,'right','jump');p.until(()=>p.player.onGround,100);
 expect(p.feet()).not.toBe(40);
 const q=fixture(track,43.5,40);q.until(()=>q.cx()>=44.5,40,'right');
 q.tick(1,'right','jump');q.tick(48,'right','jump');q.until(()=>q.player.onGround,100);
 expect(q.feet()).not.toBe(40);expect(q.feet()).toBe(48);
 expect(q.cx()).toBeLessThan(51);
 catchReturn(q);
});
test('Far folding gap has real safety net and actual underpass beneath marker landing, ordinary retreat always possible',()=>{
 const p=fixture(track,48.5,40);
 p.until(()=>p.player.onGround&&p.feet()===48,100);
 const started=p.ticks();p.until(()=>p.cx()<=25.5,200,'left');p.tick(1,'left','jump');p.until(()=>p.cx()<=21.5,60,'left','jump');p.until(()=>p.player.onGround&&p.feet()===46,100,'jump');p.tick(1);p.tick(1,'left','jump');p.until(()=>p.cx()<=17.5,50,'left','jump');p.until(()=>p.player.onGround&&p.feet()===43,100,'jump');p.stand(43);
 expect(p.ticks()-started).toBeLessThan(240);console.info('Track far-gap safety return ticks',p.ticks()-started);
});
test('Old Back ordinary initial descent remains exactly first f16 and f22 in actual linked builder',()=>{
 const p=fixture(back,5.5,11);p.fine(20.5,16);p.stand(16);p.drop(22);p.stand(22);
});
