import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFrescoHall} from '../src/world/expedition-frescoes';
import {makeShrine} from '../src/world/expedition-shrine';
import {makeRuinsPalm} from '../src/world/expedition-ruins-palm';
import {RUINS_PALM_LAYOUT as L,RUINS_PALM_MASK,RUINS_PALM_ROOM,RUINS_PALM_ENTRY_GATE,RUINS_PALM_EXIT_GATE,isAuthoredRuinsPalm} from '../src/world/palm-route';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {crossing,openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const hall=makeFrescoHall(true),shrine=makeShrine(true),palm=makeRuinsPalm(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[hall,shrine,palm].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,light=true,closed:Collider[]=[],transfer=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,light?['light']:[]);let room=def,ticks=0,low=600;
 const crossed:string[]=[];
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE,headClear=()=>h.map.at(p.cx,p.y+2)!==T.WATER;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      const px=p.cx,py=p.cy;h.input.feed(mask(...keys));p.update(h);ticks++;low=Math.min(low,p.air);
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined,dir:'l'|'r'|'u'|'d'|undefined;
      if(transfer){
        if(room===shrine&&cx()<0){next=palm;dir='l';}
        else if(room===palm&&cx()>60){next=shrine;dir='r';}
        else if(room===palm&&crossing(room,px,py,p.cx,p.cy)?.side==='d'){next=hall;dir='d';}
        else if(room===hall&&p.bottom<0){next=palm;dir='u';}
      }
      if(next&&dir){
        let nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        const vx=p.body.vx,vy=dir==='u'?Math.min(p.body.vy,-MOVE.jumpVel*1.25):p.body.vy;
        if(dir==='l')nx=60*TILE-p.body.w-1;if(dir==='r')nx=1;
        if(dir==='u')ny=17*TILE-p.body.h-2;if(dir==='d')ny=1;
        p.place(nx,ny);p.body.vx=vx;p.body.vy=vy;
        room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
        if(dir==='u'){const spot=ledgeOnMap(h.map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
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
 const fine=(target:number,f:number)=>{for(let i=0;i<420;i++){if(Math.abs(cx()-target)<.125&&p.onGround&&feet()===f){tick(4);return;}if(Math.abs(cx()-target)<.125)tick(1);else tick(1,cx()<target?'right':'left');}throw Error('fine '+status());};
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,75);stand(f);};
 tick(4);
 return {player:p,h,cx,cy,feet,headClear,status,tick,until,walk,fine,stand,jump,drop,room:()=>room,crossed,ticks:()=>ticks,low:()=>low};
}



type Traveller=ReturnType<typeof fixture>;
test('205 exact authored secret boundary, reciprocal independent gates and old fresco/lamp/cache geometry',()=>{
 expect([palm.id,palm.secret,palm.footprint,isAuthoredRuinsPalm(palm)]).toEqual([RUINS_PALM_ROOM,true,RUINS_PALM_MASK,true]);
 for(const r of [shrine,palm,hall])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(palm))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(palm.rows[y]![x],`${x}/${y}`).toBe(x===59&&y>=23&&y<=27||y===16&&x>=13&&x<=16?'.':'#');
 }
 for(const [r,x,y,w,h,flag] of [[shrine,0,6,1,5,RUINS_PALM_ENTRY_GATE],[palm,59,23,1,5,RUINS_PALM_ENTRY_GATE],[palm,13,16,4,1,RUINS_PALM_EXIT_GATE],[hall,73,0,4,1,RUINS_PALM_EXIT_GATE]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,flag]]);
 const oldS=makeShrine(),oldH=makeFrescoHall();
 for(const [old,next,isShrine] of [[oldS,shrine,true],[oldH,hall,false]] as const){
   expect(next.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
   for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
     expect(isShrine?x===0&&y>=6&&y<=10:x>=73&&x<=76&&y<=3||x>=73&&x<=75&&(y===6||y===8),`${next.id} ${x}/${y}`).toBe(true);
 }
 expect(palm.rows[28]!.slice(58,60)).toBe('##');expect(shrine.rows[11]!.slice(0,2)).toBe('##');
 expect(palm.rows[11]!.slice(17,22)).toBe('#####');
 expect(makeRuinsPalm().rows[16]!.slice(13,17)).toBe('####');
 expect(makeShrine().rows[6]![0]).toBe('#');expect(makeFrescoHall().rows[0]!.slice(73,77)).toBe('####');
 for(const [r,x,y] of [[palm,...L.start],[palm,...L.control],[palm,...L.stance],[palm,...L.bowl],[palm,...L.read],[hall,76,10],[hall,...L.hallSafe]] as const)
    expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
});
function rise(p:Traveller){p.fine(40.5,28);for(const f of [26,23,20,17,14,11])p.jump(40.5,f);}
function downShaft(p:Traveller){p.fine(40.5,11);for(const f of [14,17,20,23,26,28])p.drop(f);}
function oldHallRise(p:Traveller){p.fine(74.5,11);for(const f of [8,6,3])p.jump(74.5,f);}
test('actual native Shrine old start through secret east, grounded alignment and both reciprocal seams with only Light',()=>{
 const p=fixture(shrine,7.5,11,true,[],true);p.until(()=>p.room()===palm,100,'left');p.tick(10);p.stand(28);
 p.fine(54.5,28);rise(p);p.fine(33.5,11);p.fine(19.5,11);p.fine(9.5,11);p.fine(14.5,11);p.drop(14);
 p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===hall,90);p.tick(60);p.stand(3);
 for(const f of [6,8,11])p.drop(f);p.fine(76.5,11);
 oldHallRise(p);p.tick(2);p.until(()=>p.room()===palm,100,'jump');p.tick(70);console.info('actual Hall upward arrival',p.status());p.stand(14);p.jump(14.5,11);
 downShaft(p);p.until(()=>p.room()===shrine,200,'right');p.tick(10);p.stand(11);p.fine(7.5,11);
 expect(p.crossed).toEqual(['r_palm','r_frescoes','r_palm','r_shrine']);
});
test('cold physical side and vertical faces remain shut and provide ordinary retry',()=>{
 const a=fixture(shrine,3.5,11,false,[{x:0,y:6,w:1,h:5}]);a.tick(65,'left');a.stand(11);a.fine(7.5,11);
 const b=fixture(palm,55.5,28,false,[{x:59,y:23,w:1,h:5}]);b.tick(65,'right');b.stand(28);rise(b);
 const c=fixture(palm,14.5,14,true,[{x:13,y:16,w:4,h:1}]);c.drop(16);c.jump(14.5,14);c.jump(14.5,11);
 const d=fixture(hall,74.5,3,true,[{x:73,y:0,w:4,h:1}]);d.tick(70,'jump');d.stand(3);
 for(const f of [6,8,11])d.drop(f);d.fine(76.5,11);
});
test('actual dry alignment position has a genuine low ray through the baffle, while the upper ray and wrong stance differ',()=>{
 const p=fixture(palm,54.5,28,true);rise(p);p.fine(33.5,11);p.fine(19.5,11);
 for(let i=0;i<180;i++){if(Math.abs(p.cx()-19.5)<.08&&Math.abs(p.player.body.vx)<.12)break;p.tick(1,...Math.abs(p.cx()-19.5)<.08?[]:[p.cx()<19.5?'right' as const:'left' as const]);}
 const [lx,ly]=L.lamp,sx=(lx+.5)*TILE,sy=(ly+.5)*TILE,screen=Math.round(L.screenY*TILE);
 const project=(hx:number,hy:number)=>sx+(hx-sx)*(screen-sy)/(hy-sy);
 const clear=(x:number,y:number)=>{const n=Math.ceil(Math.hypot(x-sx,y-sy));for(let i=1;i<=n;i++){if(p.h.map.at(sx+(x-sx)*i/n,sy+(y-sy)*i/n)===T.SOLID)return false;}return true;};
 const hand=[p.player.cx-7,p.player.y+6] as const,target=project(19.5*TILE-7,11*TILE-p.player.body.h+6);
 const actual=project(...hand);
 console.info('alignment settled',p.status(),p.player.body.vx,actual,target);expect(Math.abs(actual-target)).toBeLessThan(3);expect(clear(...hand)).toBe(true);expect(clear(actual,screen)).toBe(true);
 expect(clear(19.5*TILE,5*TILE)).toBe(false); // physically blocked by the real upper baffle
 expect(palm.rows[L.baffle[1]-1]![L.baffle[0]]).toBe('#');
 p.fine(21.5,11);const wrong=project(p.player.cx-7,p.player.y+6);expect(Math.abs(wrong-target)).toBeGreaterThan(20);
 console.info('actual shadow ray and distinct wrong stance',actual,target,wrong);
});
