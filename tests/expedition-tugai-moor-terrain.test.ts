import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Body,T} from '../src/engine/tilemap';
import {MovingPlatform} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {Player} from '../src/game/player';
import {makeTugaiMoor} from '../src/world/expedition-tugai-moor';
import {makeTugaiCotton} from '../src/world/expedition-tugai-cotton';
import {TUGAI_MOOR_LAYOUT as M,TUGAI_MOOR_MASK,TUGAI_MOOR_ROOM,TUGAI_MOOR_GATE,MOOR_FARE_GATE,isAuthoredTugaiMoor} from '../src/world/moor-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
vi.hoisted(()=>{const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});(globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;});
const moor=makeTugaiMoor(true,true),cotton=makeTugaiCotton(true,true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[moor,cotton].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,double=false,closed:Collider[]=[],transfer=false,ride=false,paid=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,double?['double']:[]);let room=def,ticks=0;
 const crossed:string[]=[];
 const platformHost={map:h.map,player:p,time:0} as Play;
 const platform=ride?new MovingPlatform(platformHost,38,39,3,-11,0,220):undefined;
 let moving=false;
 const install=()=>{};
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;
      if(platform&&moving){platformHost.time=ticks;platform.t=Math.min(110,platform.t+1);platform.update(platformHost);}
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined;
      if(transfer){
        if(room===cotton&&cx()<0&&feet()===28&&double)next=moor;
        else if(room===moor&&cx()>60&&feet()===45&&double)next=cotton;
        else if(room===cotton&&cx()<0&&feet()===22&&double&&paid)next=moor;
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
 return {player:p,h,cx,cy,feet,status,tick,until,walk,fine,stand,jump,drop,room:()=>room,crossed,ticks:()=>ticks,platform,startRide:()=>{moving=true;}};
}




type Traveller=ReturnType<typeof fixture>;
function cottonLower(p:Traveller){
 p.fine(3.875,22);p.stand(22);p.tick(45);p.stand(22);p.drop(25);p.drop(28);
}
function cottonUpper(p:Traveller){
 p.fine(3.875,28);p.jump(3.875,25);p.jump(3.875,22);p.fine(6.5,22);p.stand(22);
}
function launch(p:Traveller){
 p.fine(46.5,45);p.tick(2);p.until(()=>p.feet()<=41.95,45,'jump');p.until(()=>p.cx()<=44.5,40,'left','jump');p.until(()=>p.player.onGround&&p.feet()===42,100);p.fine(44.5,42);p.jump(41.5,39);
}
function dock(p:Traveller){
 p.fine(41.5,39);p.fine(44.5,42);p.fine(47.5,45);
}
function dryPile(p:Traveller){
 p.fine(43.5,45);p.until(()=>p.cx()<=33.5,130,'left');p.until(()=>p.player.onGround&&p.feet()===46,100);
 p.jump(31.5,44);p.jump(28.5,42);
}
function westBank(p:Traveller){
 p.until(()=>p.cx()<=22.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===46,100);
 p.walk(12.5);p.jump(9.5,45);p.stand(45);
}
function upperRise(p:Traveller){
 p.fine(6.5,45);
 for(const f of [42,39,36,33,30,27,24,21,18,15,12,11]){
   if(f===30)p.fine(9.5,33);
   if(f===18)p.fine(6.5,21);
   p.jump(f===30||f===12?9.5:6.5,f);
 }
 p.fine(27.5,11);p.jump(30.5,8);p.walk(46.5);p.stand(8);
}
function upperReturn(p:Traveller){
 p.fine(28.5,11);p.fine(6.5,11);
 for(const f of [15,18,21,24,27,30,33,36,39,42,45]){
   if(f===18)p.fine(6.5,15);
   if(f===30)p.fine(9.5,27);
   p.drop(f);
   if(f===33)p.fine(6.5,33);
 }
}
test('189 exact owned masks, real free and fare dry faces, distinct physical gates, true actor mounts and closed future rim',()=>{
 expect([moor.id,moor.footprint,isAuthoredTugaiMoor(moor)]).toEqual([TUGAI_MOOR_ROOM,TUGAI_MOOR_MASK,true]);
 for(const r of [moor,cotton])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(moor))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(moor.rows[y]![x],`${x}/${y}`).toBe(x===59&&(y>=36&&y<=38||y>=40&&y<=44)?'.':'#');
 }
 for(const [r,x,y,w,h,flag] of [[cotton,0,23,1,5,TUGAI_MOOR_GATE],[moor,59,40,1,5,TUGAI_MOOR_GATE],[cotton,0,19,1,3,MOOR_FARE_GATE],[moor,59,36,1,3,MOOR_FARE_GATE]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,flag]]);
 for(const [r,x,y] of [[cotton,...M.fareControl],[moor,...M.start],[moor,...M.control],[moor,...M.ribbon],[moor,...M.upper.lookout]] as const)
   expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 for(const [l,t,r,b] of M.water)for(let y=t;y<=b;y++)for(let x=l;x<=r;x++)expect(moor.rows[y]![x]).toBe('~');
 expect(moor.rows[0]!.slice(13,17)).toBe('####');expect(makeTugaiMoor(true).rows[37]![59]).toBe('#');expect(makeTugaiCotton(true,true).rows[20]![0]).toBe('#');
});
test('Historic Cotton complete rolling path, wet basin and all actor mounts unchanged except the true added west dry collar',()=>{
 const old=makeTugaiCotton(true);
 expect(cotton.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<cotton.rows.length;y++)for(let x=0;x<cotton.rows[y]!.length;x++)
   if(cotton.rows[y]![x]!==old.rows[y]![x])expect((x===0&&(y>=19&&y<=21||y>=23&&y<=27))||(x>=1&&x<=4&&y>=19&&y<=27),`cotton ${x}/${y}`).toBe(true);
});
test('Physical cold free and unpaid fare both directions stop movement and safe retreat via ordinary shaft and porch',()=>{
 const a=fixture(cotton,6.5,22,false,[{x:0,y:19,w:1,h:3},{x:0,y:23,w:1,h:5}]);
 a.tick(80,'left');a.stand(22);expect(a.cx()).toBeGreaterThan(0);cottonLower(a);a.tick(80,'left');a.stand(28);expect(a.cx()).toBeGreaterThan(0);cottonUpper(a);
 const b=fixture(moor,55.5,45,false,[{x:59,y:40,w:1,h:5},{x:59,y:36,w:1,h:3}]);
 b.tick(80,'right');b.stand(45);b.fine(52.5,45);b.jump(52.5,42);b.jump(52.5,39);b.tick(80,'right');b.stand(39);expect(b.cx()).toBeLessThan(59);
 b.fine(52.5,39);b.drop(42);b.drop(45);b.walk(47.5);b.stand(45);
});
test('Owned Double true reciprocal free Cotton↔Moor before any fare or local trial',()=>{
 const p=fixture(cotton,6.5,22,true,[],true);
 cottonLower(p);p.until(()=>p.room()===moor,70,'left');p.tick(10);p.stand(45);launch(p);dock(p);
 p.until(()=>p.room()===cotton,120,'right');p.tick(10);p.stand(28);cottonUpper(p);
 expect(p.crossed).toEqual([TUGAI_MOOR_ROOM,'t_cotton']);expect(p.h.events).not.toContain('djump');
});
test('Authorized physical fare geometry enters separate upper porch and ordinary drop returns via free mouth',()=>{
 const p=fixture(cotton,2.5,22,true,[],true,false,true);
 p.until(()=>p.room()===moor,90,'left');p.tick(10);p.stand(39);
 p.fine(52.5,39);p.drop(42);p.drop(45);p.until(()=>p.room()===cotton,90,'right');p.tick(10);p.stand(28);cottonUpper(p);
 expect(p.crossed).toEqual([TUGAI_MOOR_ROOM,'t_cotton']);
});
test('Actual native moving carriage carries ordinary player from nonstatic launch to true middle pile, fresh drop lands dry',()=>{
 const p=fixture(moor,47.5,45,false,[],false,true);
 launch(p);p.fine(39.5,39);p.stand(39);p.startRide();
 p.until(()=>p.platform!.x===27*TILE,130);p.stand(39);expect(p.cx()).toBeGreaterThan(27);expect(p.cx()).toBeLessThan(30);
 p.drop(42);p.stand(42);p.fine(27.5,42);
});
test('Early actual carriage release drops to shallow water and ordinary return via side lip or east launch is safe',()=>{
 const p=fixture(moor,47.5,45,false,[],false,true);
 launch(p);p.fine(39.5,39);p.startRide();p.until(()=>p.cx()<=34.5,110);
 p.tick(2);p.tick(1,'down','jump');p.until(()=>p.player.onGround&&p.feet()===46,100);
 expect([p.player.inWater,p.player.air]).toEqual([true,600]);
 const started=p.ticks();p.jump(31.5,44);p.jump(28.5,42);p.stand(42);
 expect(p.ticks()-started).toBeLessThan(240);
 const q=fixture(moor,34.5,46);expect(q.player.inWater).toBe(true);
 const s=q.ticks();q.until(()=>q.cx()>=41.5,120,'right');q.jump(46.5,45);launch(q);q.stand(39);expect(q.ticks()-s).toBeLessThan(240);
});
test('No-kit shallow basin, true central pile, west dock and upper lookout return without any rope or boat requirement',()=>{
 const p=fixture(moor,47.5,45);dryPile(p);westBank(p);upperRise(p);upperReturn(p);p.stand(45);
 p.fine(9.5,45);p.until(()=>p.cx()>=22.5,140,'right');p.until(()=>p.player.onGround&&p.feet()===46,80);p.jump(24.5,44);p.jump(27.5,42);
 p.until(()=>p.cx()>=33.5,100,'right');p.until(()=>p.player.onGround&&p.feet()===46,100);p.until(()=>p.cx()>=41.5,120,'right');p.jump(46.5,45);p.walk(55.5);p.stand(45);
});

test('Owned Double cannot walk through unpaid fare in either direction; ordinary free route remains open',()=>{
 const p=fixture(cotton,2.5,22,true,[{x:0,y:19,w:1,h:3}],true);
 p.tick(120,'left');p.stand(22);expect(p.room()).toBe(cotton);expect(p.cx()).toBeGreaterThan(0);
 cottonLower(p);p.until(()=>p.room()===moor,90,'left');p.tick(10);p.stand(45);
 const q=fixture(moor,56.5,39,true,[{x:59,y:36,w:1,h:3}],true);
 q.tick(120,'right');q.stand(39);expect(q.room()).toBe(moor);expect(q.cx()).toBeLessThan(59);
 q.fine(52.5,39);q.drop(42);q.drop(45);q.until(()=>q.room()===cotton,90,'right');q.tick(10);q.stand(28);
});
test('Current linked Cotton full original physical bale course and run remain exact after lower collar',()=>{
 const p=fixture(cotton,49.5,11),started=p.ticks();
 p.until(()=>p.cx()<=6.5,500,'left');p.until(()=>p.player.onGround&&p.feet()===22,100);
 p.until(()=>p.cx()>=46.5,500,'right');p.until(()=>p.player.onGround&&p.feet()===43,100);
 const playerTicks=p.ticks()-started;
 const {map}=parseRoom(cotton),bale=new Body(22,22);
 bale.x=Math.round(44.5*TILE-bale.w/2);bale.y=11*TILE-bale.h;
 let turn=false,catchTick=0,wetTick=0;
 for(let tick=1;tick<=1400;tick++){
   bale.moveX(map,turn?1.8:-1.8);bale.vy=Math.min(7,bale.vy+.35);if(bale.moveY(map,bale.vy))bale.vy=0;
   if(!turn&&bale.cx/TILE<=6.5&&bale.onGround(map)&&(bale.y+bale.h)/TILE===22)turn=true;
   if(turn&&!catchTick&&bale.cx/TILE>=46.5)catchTick=tick;
   if(turn&&map.at(bale.cx,bale.y+bale.h-1)===T.WATER){wetTick=tick;break;}
 }
 expect([playerTicks,catchTick,wetTick]).toEqual([596,698,761]);
});
test('Delayed genuine carriage release with lateral miss remains a real wet retreat to the middle pile',()=>{
 const p=fixture(moor,47.5,45,false,[],false,true);
 launch(p);p.fine(39.5,39);p.startRide();p.until(()=>p.platform!.x===27*TILE,130);p.stand(39);p.tick(20);
 p.tick(2);p.tick(1,'down','jump','left');p.until(()=>p.cx()<=22.5,130,'left');p.until(()=>p.player.onGround&&p.feet()===46,100);
 expect([p.player.inWater,p.player.air]).toEqual([true,600]);
 const started=p.ticks();p.jump(24.5,44);p.jump(27.5,42);p.stand(42);
 expect(p.ticks()-started).toBeLessThan(240);
 console.info('Moor late wet recovery ticks',p.ticks()-started);
});
