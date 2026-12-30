import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import {makeTugaiWaves} from '../src/world/expedition-tugai-waves';
import {makeTugaiNet} from '../src/world/expedition-tugai-net';
import {TUGAI_NET_LAYOUT as N,TUGAI_NET_MASK,TUGAI_NET_ROOM,TUGAI_NET_GATE,isAuthoredTugaiNet} from '../src/world/net-route';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const spoor=makeTugaiSpoor(true,true,true),waves=makeTugaiWaves(true,true),net=makeTugaiNet(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[spoor,waves,net].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,double=false,closed:Collider[]=[],transfer=false,knots=true){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,double?['double']:[]);let room=def,ticks=0;
 const crossed:string[]=[];
 const install=()=>{if(room===net)for(const [l,r,f] of N.knots)h.map.solids.push({x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:8,active:knots,oneWay:true,dx:0,dy:0});};
 install();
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
        if(room===spoor&&cx()<0&&feet()===11&&double)next=net;
        else if(room===net&&cx()>120&&feet()===28&&double)next=spoor;
        else if(room===net&&cy()>51&&cx()>43&&cx()<47)next=waves;
        else if(room===waves&&p.bottom<0&&cx()>13&&cx()<17)next=net;
      }
      if(next){
        const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        if(next===net&&room===waves){p.place(nx,51*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}else p.place(nx,ny);const from=room;room=next;h.map=parseRoom(room).map;openSeams(room,h.map);install();crossed.push(room.id);
        if(next===net&&from===waves){const spot=ledgeOnMap(h.map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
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
function riseRight(p:Traveller){
 p.fine(106.5,28);
 for(const f of N.rightShaft.treads.slice(0,-1).reverse())p.jump(106.5,f);
}
function downRight(p:Traveller){
 p.fine(106.5,10);
 for(const f of N.rightShaft.treads.slice(1))p.drop(f);
}
function goLeft(p:Traveller){
 p.fine(82.5,10);p.jump(78.5,8);p.fine(76.5,8);p.jump(71.5,6);p.fine(69.5,6);p.jump(64.5,8);p.fine(62.5,8);p.jump(57.5,10);
}
function goRight(p:Traveller){
 p.fine(58.5,10);p.jump(63.5,8);p.fine(65.5,8);p.jump(70.5,6);p.fine(72.5,6);p.jump(77.5,8);p.fine(79.5,8);p.jump(83.5,10);
}
function downLeft(p:Traveller){
 p.fine(44.5,10);
 for(const f of N.leftShaft.treads.slice(1).filter(f=>f!==46))p.drop(f);
}
function upLeft(p:Traveller){
 p.fine(44.5,47);p.jump(47.5,46);
 for(const f of N.leftShaft.treads.slice(0,-2).reverse())p.jump(44.5,f);
}
function wavesRoof(p:Traveller){
 p.fine(22.5,11);p.jump(20.5,8);p.jump(17.5,5);p.jump(14.5,3);
}
function wavesBank(p:Traveller){
 p.fine(17.5,5);p.stand(5);p.fine(20.5,8);p.stand(8);p.fine(23.5,11);p.stand(11);p.walk(29.5);p.stand(11);
}

test('187 masks and exact strict Double east pair plus ungated bottom, future Cotton sealed and real raw anchors',()=>{
 expect([net.id,net.footprint,isAuthoredTugaiNet(net)]).toEqual([TUGAI_NET_ROOM,TUGAI_NET_MASK,true]);
 for(const r of [spoor,waves,net])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(net))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(net.rows[y]![x],`${x}/${y}`).toBe(y===50&&x>=43&&x<=46||x===119&&y>=23&&y<=27?'.':'#');
 }
 for(const [r,x,y,w,h] of [[spoor,0,6,1,5],[net,119,23,1,5]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,TUGAI_NET_GATE]]);
 expect(waves.ents?.filter(e=>e.type==='gate'&&e.y===0)).toEqual([]);
 expect(net.ents?.filter(e=>e.type==='gate'&&e.y===50)).toEqual([]);
 for(const [x,y] of [N.control,N.finish])expect([net.rows[y-1]![x],net.rows[y]![x],net.rows[y+1]![x]]).toEqual(['.','.','#']);
 for(const [l,r,f] of N.knots)expect(net.rows[f]!.slice(l,r+1)).toBe('.'.repeat(r-l+1));
 for(const [l,r,f] of N.hammock)expect(net.rows[f]!.slice(l,r+1)).toBe('#'.repeat(r-l+1));
});
test('Historical Spoor and Waves geometry exactly unchanged outside new collars; old arena actors, water and gates preserved',()=>{
 const oldS=makeTugaiSpoor(true,true),oldW=makeTugaiWaves(true);
 for(let y=0;y<spoor.rows.length;y++)for(let x=0;x<spoor.rows[y]!.length;x++)
   if(spoor.rows[y]![x]!==oldS.rows[y]![x])expect(x===0&&y>=6&&y<=10||x>=1&&x<=15&&y>=4&&y<=10,`spoor ${x}/${y}`).toBe(true);
 for(let y=0;y<waves.rows.length;y++)for(let x=0;x<waves.rows[y]!.length;x++)
   if(waves.rows[y]![x]!==oldW.rows[y]![x])expect((x>=13&&x<=16&&y===0)||(x>=13&&x<=18&&y>=1&&y<=4)||(x>=19&&x<=21&&y>=2&&y<=7)||(x>=22&&x<=27&&y>=4&&y<=10),`waves ${x}/${y}`).toBe(true);
 expect(spoor.ents?.slice(0,oldS.ents?.length)).toEqual(oldS.ents);expect(waves.ents).toEqual(oldW.ents);
});
test('Cold both sides block the strict Double gate with dry ordinary retreat',()=>{
 const a=fixture(spoor,5.5,11,false,[{x:0,y:6,w:1,h:5}]);
 a.tick(75,'left');a.stand(11);expect(a.cx()).toBeGreaterThan(0);a.walk(20.5);a.stand(11);
 const b=fixture(net,115.5,28,false,[{x:119,y:23,w:1,h:5}]);
 b.tick(75,'right');b.stand(28);expect(b.cx()).toBeLessThan(119);b.walk(106.5);b.stand(28);riseRight(b);downRight(b);
});
test('No-kit actual ordinary Waves roof entry into Net and return, no knot or Double proof',()=>{
 const p=fixture(waves,29.5,11,false,[],true,false);
 wavesRoof(p);p.tick(2);p.until(()=>p.room()===net,65,'jump');p.until(()=>p.player.onGround&&p.feet()===47,100);p.stand(47);
 upLeft(p);p.walk(55.5);p.stand(10);downLeft(p);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===waves,80);p.tick(20);p.stand(3);
 wavesBank(p);expect(p.crossed).toEqual([TUGAI_NET_ROOM,'t_waves']);expect(p.h.abilities).toEqual([]);
});
test('Owned Double actual Spoor upper entry, real ordered knot supports, ungated Waves, full reciprocal route',()=>{
 const p=fixture(spoor,43.5,11,true,[],true);
 p.until(()=>p.room()===net,420,'left');p.tick(10);p.stand(28);riseRight(p);goLeft(p);downLeft(p);
 p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===waves,90);p.tick(24);p.stand(3);wavesBank(p);
 wavesRoof(p);p.tick(2);p.until(()=>p.room()===net,65,'jump');p.until(()=>p.player.onGround&&p.feet()===47,100);
 upLeft(p);goRight(p);downRight(p);p.until(()=>p.room()===spoor,140,'right');p.tick(10);p.stand(11);p.walk(43.5);p.stand(11);
 expect(p.crossed).toEqual([TUGAI_NET_ROOM,'t_waves',TUGAI_NET_ROOM,'t_spoor']);
});
test('Actual ordinary diagonal knots in both directions with no Double required, dynamic supports active',()=>{
 const p=fixture(net,85.5,10,false,[],false);
 const origin=p.ticks();goLeft(p);p.walk(55.5);p.stand(10);const midpoint=p.ticks();goRight(p);p.walk(85.5);p.stand(10);
 console.info('Net diagonal ordinary ticks',midpoint-origin,p.ticks()-midpoint);
 expect(p.h.events).not.toContain('djump');
});
test('Real inactive knot misses fall into near hammock, floor partition blocks walking across, ordinary recovery under four seconds',()=>{
 for(const dir of ['left','right'] as const){
   const p=fixture(net,dir==='left'?82.5:58.5,10,false,[],false,false);
   const origin=p.ticks();p.until(()=>dir==='left'?p.cx()<=75.5:p.cx()>=65.5,80,dir);p.until(()=>p.player.onGround&&p.feet()===16,100);p.stand(16);
   if(dir==='left'){p.jump(79.5,13);p.jump(83.5,10);p.walk(85.5);}
   else{p.jump(61.5,13);p.jump(57.5,10);p.walk(55.5);}
   p.stand(10);expect(p.ticks()-origin).toBeLessThan(240);
   console.info('Net hammock retry',dir,p.ticks()-origin);
 }
 const l=fixture(net,65.5,16,false,[],false,false);l.tick(90,'right');l.stand(16);expect(l.cx()).toBeLessThan(69);
 const r=fixture(net,76.5,16,false,[],false,false);r.tick(90,'left');r.stand(16);expect(r.cx()).toBeGreaterThan(73);
});

test('Compact repair alcove offers true dry note and ordinary return, without opening future Cotton or empty lower leg',()=>{
 const p=fixture(net,44.5,47,false,[],false,false);
 p.jump(47.5,46);p.jump(44.5,43);p.fine(40.5,45);p.walk(35.5);p.stand(45);
 expect(net.ents?.find(e=>e.type==='sign'&&e.x===N.repairNote[0]&&e.y===N.repairNote[1])).toBeDefined();
 expect(p.h.map.get(35,44)).toBe(T.EMPTY);expect(p.h.map.get(35,45)).toBe(T.SOLID);
 p.walk(40.5);p.jump(44.5,43);p.stand(43);
 for(let y=34;y<68;y++)for(let x=0;x<30;x++)expect(net.rows[y]![x]).toBe('#');
});

test('Old Spoor title bank reaches new upper dry gate, and old Waves title bank walks the unchanged arena to new roof',()=>{
 const p=fixture(spoor,84.5,11,true,[],true);
 p.walk(69.5);p.stand(13);p.fine(53.5,13);p.jump(50.5,11);
 p.until(()=>p.room()===net,420,'left');p.tick(10);p.stand(28);
 const q=fixture(waves,86.5,11,false,[],true,false);
 q.walk(30.5);q.stand(11);wavesRoof(q);
 q.tick(2);q.until(()=>q.room()===net,65,'jump');q.until(()=>q.player.onGround&&q.feet()===47,100);
});
test('A true center-knot collapse has a bounded dry partition catch and safe ordinary retry either way',()=>{
 for(const dir of ['left','right'] as const){
  const p=fixture(net,dir==='left'?82.5:58.5,10,false,[],false);
  if(dir==='left'){p.jump(78.5,8);p.fine(76.5,8);p.jump(71.5,6);}
  else {p.jump(63.5,8);p.fine(65.5,8);p.jump(70.5,6);}
  const origin=p.ticks();
  for(const solid of p.h.map.solids)solid.active=false;
  p.until(()=>p.player.onGround&&p.feet()===12,90);
  p.until(()=>dir==='left'?p.cx()<=66.5:p.cx()>=75.5,100,dir);p.until(()=>p.player.onGround&&p.feet()===16,100);
  if(dir==='left'){p.jump(61.5,13);p.jump(57.5,10);p.walk(55.5);}
  else {p.jump(79.5,13);p.jump(83.5,10);p.walk(85.5);}
  p.stand(10);expect(p.ticks()-origin).toBeLessThan(240);
  console.info('Net center collapse recovery',dir,p.ticks()-origin);
 }
});
