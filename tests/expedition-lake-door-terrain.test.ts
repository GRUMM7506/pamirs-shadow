import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeWaterlineRock} from '../src/world/expedition-waterline-rock';
import {makeHomeStairs} from '../src/world/expedition-home-stairs';
import {makeLakeDoor} from '../src/world/expedition-lake-door';
import {LAKE_DOOR_LAYOUT as D,LAKE_DOOR_MASK,LAKE_DOOR_ROOM,LAKE_DOOR_GATE,isAuthoredLakeDoor} from '../src/world/lake-door';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const rock=makeWaterlineRock(true,true,true),stairs=makeHomeStairs(true,true),door=makeLakeDoor(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[rock,stairs,door].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,swim=false,closed:Collider[]=[],transfer=false,dash=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,[...(swim?['swim' as const]:[]),...(dash?['dash' as const]:[])]);let room=def,ticks=0,low=600;
 const crossed:string[]=[];
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE,headClear=()=>h.map.at(p.cx,p.y+2)!==T.WATER;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;low=Math.min(low,p.air);
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined;
      if(transfer){
        if(room===rock&&cy()>85&&cx()>103&&cx()<107)next=door;
        else if(room===door&&p.bottom<0&&cx()>13&&cx()<17)next=rock;
        else if(room===door&&cx()>60&&feet()===28)next=stairs;
        else if(room===stairs&&cx()<0&&feet()===11)next=door;
      }
      if(next){
        const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        if(next===rock){p.place(nx,85*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}else p.place(nx,ny);room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
        if(next===rock){const spot=ledgeOnMap(h.map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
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
 const fine=(target:number,f:number)=>{for(let i=0;i<150;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f){tick(4);return;}if(Math.abs(cx()-target)<.125)tick(1);else tick(1,cx()<target?'right':'left');}throw Error('fine '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,75);stand(f);};
 tick(4);
 return {player:p,h,cx,cy,feet,headClear,status,tick,until,walk,fine,stand,jump,drop,room:()=>room,crossed,ticks:()=>ticks,low:()=>low};
}



test('186 exact paired dry faces, strict gates, owned shape and true mounted actors',()=>{
 expect([door.id,door.footprint,isAuthoredLakeDoor(door)]).toEqual([LAKE_DOOR_ROOM,LAKE_DOOR_MASK,true]);
 for(const r of [rock,stairs,door])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(door))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(door.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16||x===59&&y>=23&&y<=27?'.':'#');
 }
 for(const [r,x,y,w,h] of [[rock,103,84,4,1],[door,13,0,4,1],[door,59,23,1,5],[stairs,0,6,1,5]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,LAKE_DOOR_GATE]]);
 for(const [r,x,y] of [[door,...D.start],[door,...D.handle],[door,...D.cord],[door,...D.bedroom],[stairs,...D.hook]] as const)
   expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(door.rows[D.reflection[1]]![D.reflection[0]]).toBe('~');
 for(let y=18;y<=23;y++)expect(door.rows[y]![40]).toBe('.');
 expect(door.rows[24]!.slice(36,54)).toBe('#'.repeat(18));
});

test('Old Rock basin, Spur, Step, Wool, Stairs pool, bell, raft, pin and rubbing are unchanged outside real collars',()=>{
 const oldR=makeWaterlineRock(true,true),oldS=makeHomeStairs(true);
 for(let y=0;y<rock.rows.length;y++)for(let x=0;x<rock.rows[y]!.length;x++)
   if(rock.rows[y]![x]!==oldR.rows[y]![x])expect((x>=102&&x<=111&&y>=27&&y<=83)||(x>=103&&x<=106&&y===84),`rock ${x}/${y}`).toBe(true);
 for(let y=0;y<stairs.rows.length;y++)for(let x=0;x<stairs.rows[y]!.length;x++)
   if(stairs.rows[y]![x]!==oldS.rows[y]![x])expect(x===0&&y>=6&&y<=10||x>=1&&x<=24&&y>=5&&y<=10,`stairs ${x}/${y}`).toBe(true);
 expect(stairs.ents?.slice(0,oldS.ents?.length)).toEqual(oldS.ents);
});

type Traveller=ReturnType<typeof fixture>;
function descendRock(p:Traveller){
 p.fine(104.5,27);p.stand(27);p.tick(60);p.stand(27);
 for(const f of D.rockShaft.treads.filter(f=>f!==81)){if(f===63)p.fine(108.5,60);if(f===82)p.fine(104.5,78);if(f===66)p.fine(108.5,63);p.drop(f);if(f===66)p.fine(106.5,66);}
}
function riseRock(p:Traveller){
 for(const f of D.rockShaft.treads.slice(0,-1).reverse()){
   if(f===63)p.fine(108.5,66);if(f===78)p.fine(108.5,81);
   if(f===60)p.fine(108.5,63);
   if(f===45)p.fine(104.5,48);
   if(f===42)p.fine(104.5,45);
   p.jump(f===81||f===63||f===60?108.5:104.5,f);
 }
 p.jump(104.5,27);p.stand(27);
}
function descendDoor(p:Traveller){
 p.fine(14.5,3);
 for(const f of [6,9,12,15,18,21,24,28])p.drop(f);
}
function riseDoor(p:Traveller){
 p.jump(22.5,25);p.jump(18.5,24);
 for(const f of [21,18,15,12,9,6,3])p.jump(14.5,f);
}
test('Cold Rock lower gate catches a deliberate descent and ordinary ascent restores prior dry floor',()=>{
 const p=fixture(rock,104.5,27,false,[{x:103,y:84,w:4,h:1}]);
 descendRock(p);p.fine(104.5,82);p.drop(84);p.jump(104.5,82);riseRock(p);
});
test('Real dry reciprocal Rock to Door and Stairs with no movement skills; local bedroom not needed',()=>{
 const p=fixture(rock,104.5,27,false,[],true);
 descendRock(p);p.fine(104.5,82);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===door,80);p.tick(20);p.stand(3);
 descendDoor(p);p.until(()=>p.room()===stairs,400,'right');p.tick(10);p.stand(11);
 p.walk(12.5);p.stand(11);p.until(()=>p.room()===door,150,'left');p.tick(10);p.stand(28);
 p.walk(23.5);riseDoor(p);p.tick(2);p.until(()=>p.room()===rock,65,'jump');p.until(()=>p.player.onGround&&p.feet()===82,100);
 riseRock(p);expect(p.crossed).toEqual([LAKE_DOOR_ROOM,'l_home_stairs',LAKE_DOOR_ROOM,'l_rock']);
});
test('Cold side gates and cold Door roof prevent travel but have ordinary dry retry and retreat',()=>{
 const a=fixture(stairs,3.5,11,false,[{x:0,y:6,w:1,h:5}]);a.tick(60,'left');a.stand(11);a.walk(12.5);
 const b=fixture(door,55.5,28,false,[{x:59,y:23,w:1,h:5},{x:13,y:0,w:4,h:1}]);b.tick(60,'right');b.stand(28);b.walk(23.5);riseDoor(b);b.tick(60,'jump');b.tick(20);b.stand(3);descendDoor(b);
});
test('Actual old Stairs bell dry spawn reaches hook through real water, returns and refills',()=>{
 const p=fixture(stairs,52.5,8,true);
 p.until(()=>p.cx()<=49.5,100,'left');p.until(()=>p.cy()>=9.6,100,'down');p.until(()=>p.cx()<=21.5,350,'left');
 p.until(()=>p.cy()<=6.8,120,'up');p.until(()=>p.cx()<=19.5,100,'left','up');
 p.until(()=>p.player.onGround&&p.feet()===8&&!p.player.inWater,100);
 p.walk(12.5);p.stand(11);expect(p.player.air).toBe(600);
 p.fine(17.5,11);p.jump(19.5,8);p.until(()=>p.cx()>=22.5,100,'right');p.until(()=>p.cy()>=9.6,100,'down');for(let i=0;i<350&&p.cx()<49.5;i++){if(p.cy()<10.2)p.tick(1,'down','right');else if(p.cy()>10.5)p.tick(1,'up','right');else p.tick(1,'right');}expect(p.cx(),p.status()).toBeGreaterThanOrEqual(49.5);p.until(()=>p.headClear(),100,'up');p.until(()=>p.player.air===600,180,'up');
});

test('Old Rock legal gauge landing reaches new optional mouth via old two banks with Swim only',()=>{
 const p=fixture(rock,15.5,30,true);
 p.walk(22.5);p.stand(30);p.jump(27.5,29);p.jump(33.5,27);
 p.until(()=>p.cx()>=50.5,160,'right');p.until(()=>p.cy()>=30.5,120,'down');
 p.until(()=>p.cx()>=62,160,'right','down');p.until(()=>p.cy()<=27.3,100,'up');
 p.until(()=>p.cx()>=66,100,'right','jump');p.until(()=>p.player.onGround&&!p.player.inWater&&p.feet()===27,100);
 p.walk(97.5);p.stand(27);p.fine(104.5,27);p.stand(27);p.tick(60);p.stand(27);
});

test('Separate bedroom shutter has true inaccessible chamber until actual solid removed; main corridor remains dry',()=>{
 const p=fixture(door,26.5,28);
 const shutter={x:40*TILE,y:18*TILE,w:TILE,h:6*TILE,active:true,oneWay:false,dx:0,dy:0};
 p.h.map.solids.push(shutter);
 p.walk(55.5);p.stand(28);p.walk(30.5);p.stand(28);
 p.jump(34.5,25);p.jump(38.5,24);p.tick(70,'right');p.stand(24);expect(p.cx()).toBeLessThan(40);
 shutter.active=false;p.walk(46.5);p.stand(24);p.tick(60,'right');p.stand(24);expect(p.cx()).toBeLessThan(54);
 p.walk(34.5);p.stand(25);p.walk(26.5);p.stand(28);
});

test('False reflection has reachable real water and Swim-only safe return to the real dry handle',()=>{
 const p=fixture(door,12.5,28,true);
 p.until(()=>p.cx()<=9.5,100,'left');p.until(()=>p.cy()>=29.5,100,'down');expect(p.player.inWater).toBe(true);
 p.until(()=>p.h.map.at(p.player.cx,p.player.y+4)!==T.WATER,100,'up');
 p.until(()=>p.cx()>=12.5,100,'right','jump');p.until(()=>p.player.onGround&&!p.player.inWater&&p.feet()===28,100);
 p.fine(12.5,28);p.stand(28);expect(p.player.air).toBe(600);
});
