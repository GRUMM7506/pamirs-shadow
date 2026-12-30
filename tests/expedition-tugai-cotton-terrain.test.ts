import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Body,T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeTugaiNet} from '../src/world/expedition-tugai-net';
import {makeTugaiCotton} from '../src/world/expedition-tugai-cotton';
import {TUGAI_NET_LAYOUT as N} from '../src/world/net-route';
import {TUGAI_COTTON_LAYOUT as C,TUGAI_COTTON_MASK,TUGAI_COTTON_ROOM,TUGAI_COTTON_GATE,isAuthoredTugaiCotton} from '../src/world/cotton-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const net=makeTugaiNet(true,true,true),cotton=makeTugaiCotton(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[net,cotton].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
        if(room===net&&cx()<0&&feet()===45&&double)next=cotton;
        else if(room===cotton&&cx()>60&&feet()===11&&double)next=net;
      }
      if(next){
        const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        p.place(nx,ny);room=next;h.map=parseRoom(room).map;openSeams(room,h.map);install();crossed.push(room.id);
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
function netDown(p:Traveller,x:number){
 p.fine(x,45);p.stand(45);p.tick(50);p.stand(45);
 for(const f of [...C.netRigging.treads.slice(1),C.netRigging.floor])p.drop(f);
}
function netUp(p:Traveller,x:number){
 p.fine(x,60);
 for(const f of [...C.netRigging.treads].reverse())p.jump(x,f);
}
function netWest(p:Traveller){
 p.walk(35.5);p.stand(45);p.fine(25.5,45);netDown(p,25.5);netUp(p,5.5);
}
function netEast(p:Traveller){
 netDown(p,5.5);netUp(p,25.5);p.walk(35.5);p.stand(45);
}
function descend(p:Traveller){
 p.fine(49.5,11);
 for(const [x,f] of [[35.5,13],[27.5,15],[18.5,17],[11.5,19],[6.5,22],[11.5,25],[16.5,28],[21.5,31],[25.5,34],[28.5,37],[32.5,39],[39.5,40],[46.5,43]] as const)p.fine(x,f);
}
function ascend(p:Traveller){
 for(const [x,f,from,oldF] of [
  [41.5,40,43.5,43],[34.5,39,36.5,40],[28.5,37,30.5,39],[25.5,34,27.5,37],
  [22.5,31,24.5,34],[17.5,28,19.5,31],[12.5,25,14.5,28],[7.5,22,9.5,25],
  [9.5,19,7.5,22],[15.5,17,14.5,19],[23.5,15,22.5,17],[31.5,13,30.5,15],[39.5,11,38.5,13],
 ] as const){p.fine(from,oldF);
  if(f===19){p.tick(2);p.until(()=>p.feet()<=18.95,45,'jump');p.until(()=>p.cx()>=9.5,40,'right','jump');p.until(()=>p.player.onGround&&p.feet()===19,100);}
  else p.jump(x,f);}
 p.walk(49.5);p.stand(11);
}

test('188 exact owned 11/10/11, only paired strict Double seam, future Moor and fare stone, dry actor mounts and wet catch',()=>{
 expect([cotton.id,cotton.footprint,isAuthoredTugaiCotton(cotton)]).toEqual([TUGAI_COTTON_ROOM,TUGAI_COTTON_MASK,true]);
 for(const r of [net,cotton])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(cotton))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(cotton.rows[y]![x],`${x}/${y}`).toBe(x===59&&y>=6&&y<=10?'.':'#');
 }
 for(const [r,x,y,w,h] of [[net,0,40,1,5],[cotton,59,6,1,5]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,TUGAI_COTTON_GATE]]);
 for(const [x,y] of [C.start,C.control,C.origin,C.catch,C.retry])expect([cotton.rows[y-1]![x],cotton.rows[y]![x],cotton.rows[y+1]![x]]).toEqual(['.','.','#']);
 for(const [l,r,f] of C.run)for(let x=l;x<=r;x++)expect(cotton.rows[f]![x],`floor ${x}/${f}`).toBe('#');
 for(let x=52;x<=56;x++)expect([cotton.rows[45]![x],cotton.rows[46]![x]]).toEqual(['~','#']);
 for(const y of [19,20,21,23,24,25,26,27])expect(cotton.rows[y]![0]).toBe('#');
 expect(makeTugaiCotton().rows[8]![59]).toBe('#');expect(makeTugaiNet(true,true).rows[42]![0]).toBe('#');
});
test('Historic Net shape, all upper ropes/knots, repair niche and Waves gate unchanged outside the new actual western repair passage',()=>{
 const old=makeTugaiNet(true,true);
 expect(net.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<net.rows.length;y++)for(let x=0;x<net.rows[y]!.length;x++){
   if(net.rows[y]![x]!==old.rows[y]![x])expect((x===0&&y>=40&&y<=44)||(x>=23&&x<=30&&y>=39&&y<=44)||(x>=1&&x<=8&&y>=39&&y<=44)||(x>=23&&x<=27&&y>=45&&y<=59)||(x>=3&&x<=8&&y>=45&&y<=59)||(x>=3&&x<=27&&y>=54&&y<=59),`net changed ${x}/${y}`).toBe(true);
 }
});
test('Net new dry U passage reaches and retreats from cold strict gate with no kit; lower foundation now has true two-sided footings',()=>{
 const p=fixture(net,35.5,45,false,[{x:0,y:40,w:1,h:5}]);
 netWest(p);p.tick(90,'left');p.stand(45);expect(p.cx()).toBeGreaterThan(0);
 p.fine(5.5,45);netEast(p);expect(p.h.events).not.toContain('djump');
});
test('Cotton cold east gate catches and leaves real dry ordinary retreat before any challenge',()=>{
 const p=fixture(cotton,55.5,11,false,[{x:59,y:6,w:1,h:5}]);
 p.tick(90,'right');p.stand(11);expect(p.cx()).toBeLessThan(59);p.walk(49.5);p.stand(11);
});
test('Owned Double actual reciprocal Net repair niche→Cotton→Net repair before any bale interaction',()=>{
 const p=fixture(net,35.5,45,true,[],true,false);
 netWest(p);p.until(()=>p.room()===cotton,100,'left');p.tick(10);p.stand(11);
 p.walk(49.5);p.stand(11);p.until(()=>p.room()===net,100,'right');p.tick(10);p.stand(45);netEast(p);
 expect(p.crossed).toEqual([TUGAI_COTTON_ROOM,'t_net']);expect(p.h.events).not.toContain('djump');
});
test('True ordinary full Cotton ramp descends across all owned landings and climbs back, no bale required',()=>{
 const p=fixture(cotton,53.5,11);
 descend(p);p.stand(43);ascend(p);p.stand(11);expect(p.h.events).not.toContain('djump');
});
test('Actual shallow missed catch has safe wet footing, ordinary dry recovery and real raised shelf',()=>{
 const p=fixture(cotton,46.5,43);
 p.fine(50.5,44);p.stand(44);p.until(()=>p.cx()>=53.5,100,'right');
 p.until(()=>p.player.onGround&&p.feet()===46,100);
 expect([p.player.inWater,p.player.air,p.player.onGround]).toEqual([true,600,true]);
 p.jump(50.5,44);p.stand(44);p.jump(48.5,43);p.stand(43);p.fine(43.5,43);p.jump(41.5,40);p.stand(40);p.walk(39.5);p.stand(40);
});

test('Continuous native sprint beats physical 22px bale through the dry switchback; local recovery has real crane clearance',()=>{
 const p=fixture(cotton,49.5,11);
 const start=p.ticks();p.until(()=>p.cx()<=6.5,500,'left');p.until(()=>p.player.onGround&&p.feet()===22,100);
 p.until(()=>p.cx()>=46.5,500,'right');p.until(()=>p.player.onGround&&p.feet()===43,100);
 const playerTicks=p.ticks()-start;
 const {map}=parseRoom(cotton),bale=new Body(22,22);
 bale.x=Math.round(44.5*TILE-bale.w/2);bale.y=11*TILE-bale.h;
 let direction=-1,turn=false,atCatch=0,atWater=0;
 const seen=new Set<number>();
 for(let tick=1;tick<=1400;tick++){
   bale.moveX(map,direction*1.8);bale.vy=Math.min(7,bale.vy+.35);
   if(bale.moveY(map,bale.vy))bale.vy=0;
   if(bale.onGround(map))seen.add((bale.y+bale.h)/TILE);
   if(!turn&&bale.cx/TILE<=6.5&&bale.onGround(map)&&(bale.y+bale.h)/TILE===22){turn=true;direction=1;}
   if(turn&&!atCatch&&bale.cx/TILE>=46.5)atCatch=tick;
   if(turn&&map.at(bale.cx,bale.y+bale.h-1)===T.WATER){atWater=tick;break;}
   expect(map.solidRect(bale.x,bale.y,bale.w,bale.h)).toBe(false);
 }
 expect(turn).toBe(true);expect(atCatch).toBeGreaterThan(playerTicks);expect(atWater).toBeGreaterThan(atCatch);
 expect(seen).toContain(22);expect(seen).toContain(43);
 // The crane first raises the wet bale's whole body above the dry shelf, then
 // traverses the genuinely empty lower chamber, then sets it onto f40.
 while(bale.cy/TILE>38.5)expect(bale.moveY(map,-1)).toBe(false);
 while(bale.cx/TILE>39.5)expect(bale.moveX(map,-1)).toBe(false);
 for(let i=0;i<160&&!bale.onGround(map);i++)expect(bale.moveY(map,1)).toBe(false);
 expect(bale.onGround(map)).toBe(true);
 expect((bale.y+bale.h)/TILE).toBe(40);
 console.info('Cotton movement ticks player/bale catch/water',playerTicks,atCatch,atWater);
});

test('Local retry starts on genuine raised shelf and player can outrun a physical bale without the entrance trek',()=>{
 const p=fixture(cotton,39.5,40),start=p.ticks();
 p.until(()=>p.cx()>=46.5,120,'right');p.until(()=>p.player.onGround&&p.feet()===43,100);
 const playerTicks=p.ticks()-start;
 const {map}=parseRoom(cotton),bale=new Body(22,22);
 bale.x=Math.round(39.5*TILE-bale.w/2);bale.y=40*TILE-bale.h;
 let catchTick=0,waterTick=0;
 for(let i=1;i<240;i++){
   bale.moveX(map,1.8);bale.vy=Math.min(7,bale.vy+.35);if(bale.moveY(map,bale.vy))bale.vy=0;
   if(!catchTick&&bale.cx/TILE>=46.5)catchTick=i;
   if(map.at(bale.cx,bale.y+bale.h-1)===T.WATER){waterTick=i;break;}
 }
 expect(catchTick).toBeGreaterThan(playerTicks);expect(waterTick).toBeGreaterThan(catchTick);
 console.info('Cotton local retry ticks player/bale catch/water',playerTicks,catchTick,waterTick);
});
