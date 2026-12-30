import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {MOVE} from '../src/config';
import {ledgeOnMap} from '../src/world/ledge';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeBird} from '../src/world/expedition-bird';
import {makeLakeHorn} from '../src/world/expedition-lake-horn';
import {makeLakeChime} from '../src/world/expedition-lake-chime';
import {LAKE_CHIME_LAYOUT as C,LAKE_CHIME_MASK,LAKE_CHIME_ROOM,LAKE_CHIME_GATE,isAuthoredLakeChime} from '../src/world/lake-chime-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const bird=makeBird(true,true,true),horn=makeLakeHorn(true,true,true,true),chime=makeLakeChime(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[bird,horn,chime].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,closed:Collider[]=[],transfer=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,[]);let room=def,ticks=0;
 const crossed:string[]=[];

 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined;
      if(transfer){
        if(room===bird&&p.bottom<0&&cx()>43&&cx()<47)next=chime;
        else if(room===horn&&cy()<17&&cx()>13&&cx()<17)next=chime;
        else if(room===chime&&cy()>51&&cx()>103&&cx()<107)next=bird;
        else if(room===chime&&cy()>51&&cx()>163&&cx()<167)next=horn;
      }
      if(next){
        const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        const up=next===chime;
        if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}else p.place(nx,ny);
        room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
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
 return {player:p,h,cx,cy,feet,status,tick,until,walk,fine,stand,jump,drop,room:()=>room,crossed,ticks:()=>ticks};
}




type Traveller=ReturnType<typeof fixture>;
function birdUp(p:Traveller){
 p.fine(44.5,11);p.jump(44.5,9);p.jump(44.5,6);p.jump(44.5,3);
}
function birdDown(p:Traveller){
 p.fine(44.5,3);p.drop(6);p.drop(9);
 p.drop(11);p.walk(54.5);p.stand(11);
}
function hornUp(p:Traveller){
 p.fine(14.5,28);p.jump(14.5,26);p.jump(14.5,23);p.jump(14.5,20);
}
function hornDown(p:Traveller){
 p.fine(14.5,20);p.drop(23);p.drop(26);p.drop(28);p.walk(20.5);p.stand(28);
}
function chimeRise(p:Traveller){
 p.fine(104.5,47);
 for(const f of [44,41,38,35,32,29,26,23,20,17,14,11]){
   if(f===35)p.fine(108.5,38);
   if(f===23)p.fine(102.5,26);
   p.jump(f===35||f===32?108.5:f===23?102.5:104.5,f);
 }
}
function chimeDown(p:Traveller){
 p.fine(104.5,11);p.tick(60);p.stand(11);
 for(const f of [14,17,20,23,26,29,32,35,38,41,44,47]){
   if(f===23)p.fine(102.5,20);
   if(f===35)p.fine(108.5,32);
   p.drop(f);
   if(f===38)p.fine(104.5,38);
 }
}
function eastToIsland(p:Traveller){
 p.fine(77.5,13);p.until(()=>p.cx()<=73.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===15,100);expect(p.player.inWater).toBe(true);
 p.until(()=>p.cx()<=64.5,200,'left');p.jump(62.5,13);p.jump(59.5,11);p.fine(57.5,11);
}
function islandToWest(p:Traveller){
 p.until(()=>p.cx()<=50.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===15,100);expect(p.player.inWater).toBe(true);
 p.until(()=>p.cx()<=40.5,200,'left');p.jump(38.5,13);p.jump(34.5,11);p.fine(33.5,11);
}
function westToIsland(p:Traveller){
 p.fine(38.5,13);p.until(()=>p.cx()>=42.5,100,'right');p.until(()=>p.player.onGround&&p.feet()===15,100);
 p.until(()=>p.cx()>=50.5,200,'right');p.jump(52.5,13);p.jump(55.5,11);p.fine(57.5,11);
}
function islandToEast(p:Traveller){
 p.until(()=>p.cx()>=65.5,100,'right');p.until(()=>p.player.onGround&&p.feet()===15,100);
 p.until(()=>p.cx()>=75.5,200,'right');p.jump(77.5,13);p.jump(81.5,11);p.fine(82.5,11);
}
test('191 exact owned mask, four strict Net dry faces, future Rim stone and true grounded pipe/receiver/vista mounts',()=>{
 expect([chime.id,chime.footprint,isAuthoredLakeChime(chime)]).toEqual([LAKE_CHIME_ROOM,LAKE_CHIME_MASK,true]);
 for(const r of [bird,horn,chime])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(chime))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(chime.rows[y]![x],`${x}/${y}`).toBe(y===50&&(x>=103&&x<=106||x>=163&&x<=166)?'.':'#');
 }
 for(const [r,x,y,w,h] of [[bird,43,0,4,1],[chime,103,50,4,1],[chime,163,50,4,1],[horn,13,17,4,1]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,LAKE_CHIME_GATE]]);
 for(const [r,x,y] of [[chime,...C.start],[chime,...C.pipeA],[chime,...C.pipeB],[chime,...C.receiver],[chime,...C.vista],[bird,...C.birdSafe],[horn,...C.hornSafe]] as const)
   expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 for(const [r,l,rr,y,inner] of [[bird,43,46,0,1],[chime,103,106,50,49],[chime,163,166,50,49],[horn,13,16,17,18]] as const){
   expect(r.rows[y]!.slice(l,rr+1)).toBe('....');expect(r.rows[inner]!.slice(l,rr+1)).toBe('....');
 }
 for(const [l,t,r,b] of C.water)for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)expect([chime.rows[y]![x],chime.rows[y+1]![x]]).toEqual(['~','#']);
 expect(chime.rows[0]!.slice(13,17)).toBe('####');expect(makeBird(true,true).rows[0]!.slice(43,47)).toBe('####');expect(makeLakeHorn(true,true,true).rows[17]!.slice(13,17)).toBe('####');
});
test('Old Bird lookout, Horn wheel shoulder/three old gates and tone mounts unchanged outside exact new dry collars',()=>{
 const oldB=makeBird(true,true),oldH=makeLakeHorn(true,true,true);
 expect(bird.ents?.slice(0,oldB.ents?.length)).toEqual(oldB.ents);expect(horn.ents?.slice(0,oldH.ents?.length)).toEqual(oldH.ents);
 for(let y=0;y<bird.rows.length;y++)for(let x=0;x<bird.rows[y]!.length;x++)if(bird.rows[y]![x]!==oldB.rows[y]![x])
   expect(x>=43&&x<=46&&(y<=4||y===6||y===9),`bird ${x}/${y}`).toBe(true);
 for(let y=0;y<horn.rows.length;y++)for(let x=0;x<horn.rows[y]!.length;x++)if(horn.rows[y]![x]!==oldH.rows[y]![x])
   expect(x>=13&&x<=16&&(y>=17&&y<=22||y===23||y===26),`horn ${x}/${y}`).toBe(true);
});
test('Cold Bird and Horn roofs physical stop with safe ordinary return to prior dry banks',()=>{
 const a=fixture(bird,54.5,11,[{x:43,y:0,w:4,h:1}]);birdUp(a);a.tick(60,'jump');a.tick(20);a.stand(3);birdDown(a);
 const b=fixture(horn,20.5,28,[{x:13,y:17,w:4,h:1}]);hornUp(b);b.tick(60,'jump');b.tick(20);b.stand(20);hornDown(b);
});
test('Cold both lower Chime shutters catch intentional drop and ordinary rise restores same dry through route',()=>{
 const p=fixture(chime,136.5,47,[{x:103,y:50,w:4,h:1},{x:163,y:50,w:4,h:1}]);
 for(const x of [104.5,164.5]){p.walk(x);p.fine(x,47);p.tick(60);p.stand(47);p.drop(50);p.jump(x,47);}
 p.walk(136.5);p.stand(47);
});
test('Net-only complete native Bird→Chime→Horn→Chime→Bird with real ordinary input and native upper ledge return',()=>{
 const p=fixture(bird,54.5,11,[],true);
 birdUp(p);p.tick(2);p.until(()=>p.room()===chime,65,'jump');p.until(()=>p.player.onGround&&p.feet()===47,100);p.stand(47);
 p.walk(164.5);p.fine(164.5,47);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===horn,100);p.tick(20);p.stand(20);
 hornDown(p);hornUp(p);p.tick(2);p.until(()=>p.room()===chime,65,'jump');p.until(()=>p.player.onGround&&p.feet()===47,100);
 p.walk(104.5);p.fine(104.5,47);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===bird,100);p.tick(20);p.stand(3);birdDown(p);
 expect(p.crossed).toEqual([LAKE_CHIME_ROOM,'l_horn',LAKE_CHIME_ROOM,'l_bird']);expect(p.h.abilities).toEqual([]);
});
test('Native no-kit upper route supports two pipes, true reflector and both shallow-water recoveries with full air, and returns to lower deck',()=>{
 const p=fixture(chime,136.5,47);p.walk(104.5);chimeRise(p);
 p.fine(82.5,11);p.stand(11);eastToIsland(p);p.stand(11);islandToWest(p);p.stand(11);p.walk(9.5);p.stand(11);
 p.walk(33.5);westToIsland(p);p.stand(11);islandToEast(p);p.stand(11);expect(p.player.air).toBe(600);
 chimeDown(p);p.walk(136.5);p.stand(47);expect(p.h.events).not.toContain('djump');
});
test('actual clear geometric reflection rays',()=>{
 const {map}=parseRoom(makeLakeChime(true,true));
 const center=(x:number)=>(x+.5)*TILE;
 const p=(a:readonly[number,number],height:number)=>[center(a[0]),(a[1]+1)*TILE-height] as const;
 const r=(a:readonly[number,number])=>[center(a[0]),center(a[1])] as const;
 const rec=p(C.receiver,C.receiverPivotHeight);
 for(const [from,to] of [[p(C.pipeA,C.tubePivotHeight),r(C.reflect2)],[r(C.reflect2),rec],[p(C.pipeB,C.tubePivotHeight),r(C.reflect)],[r(C.reflect),rec]] as const){
   const [ax,ay]=from,[bx,by]=to,n=Math.ceil(Math.hypot(bx-ax,by-ay)),bad:string[]=[];
   for(let i=0;i<=n;i++){
      const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n;
      if(map.solidRect(x,y,1,1)||map.at(x,y)===T.ONEWAY&&y%TILE<8)bad.push(`${(x/TILE).toFixed(2)}/${(y/TILE).toFixed(2)}`);
   }
   expect(bad,`${from} → ${to}`).toEqual([]);
 }
});

test('Both actual old lawful dry starts reach the new mouths with the original ordinary stair routes intact',()=>{
 const p=fixture(bird,49.5,65,[],true);
 for(const [x,fs] of [[44.5,[62,59,56,53,50,47]],[77.5,[44,41,38]],[36.5,[35,32,29,26]],[47.5,[23,20,17,14,11]]] as const){
   p.walk(x);for(const f of fs)p.jump(x,f);
 }
 p.walk(54.5);p.stand(11);birdUp(p);p.tick(2);p.until(()=>p.room()===chime,65,'jump');p.until(()=>p.player.onGround&&p.feet()===47,100);
 const q=fixture(horn,20.5,48,[],true);
 q.walk(14.5);
 for(const f of [45,42,39,36,33,30,28])q.jump(14.5,f);
 q.walk(20.5);q.stand(28);hornUp(q);q.tick(2);q.until(()=>q.room()===chime,65,'jump');q.until(()=>q.player.onGround&&q.feet()===47,100);
});
test('No-kit wet miss reaches true pier and dry island support in both shallow basins without needing Swim',()=>{
 for(const [x,step,island] of [[49.5,52.5,55.5],[67.5,62.5,59.5]] as const){
   const p=fixture(chime,x,15);expect([p.player.inWater,p.player.air,p.player.onGround]).toEqual([true,600,true]);
   p.jump(step,13);p.stand(13);p.jump(island,11);p.stand(11);
 }
 const a=fixture(chime,45.5,12);a.tick(2);a.tick(1,'down','jump');a.until(()=>a.player.onGround&&a.feet()===15,100);expect(a.player.inWater).toBe(true);
 a.jump(45.5,12);a.stand(12);
 const b=fixture(chime,69.5,12);b.tick(2);b.tick(1,'down','jump');b.until(()=>b.player.onGround&&b.feet()===15,100);expect(b.player.inWater).toBe(true);
 b.jump(69.5,12);b.stand(12);
});
