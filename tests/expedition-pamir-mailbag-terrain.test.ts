import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeWatchBoard} from '../src/world/expedition-watch-board';
import {makePamirScree} from '../src/world/expedition-pamir-scree';
import {makePamirMailbag} from '../src/world/expedition-pamir-mailbag';
import {PAMIR_MAILBAG_LAYOUT as L,PAMIR_MAILBAG_ROOM,PAMIR_MAILBAG_MASK,PAMIR_MAILBAG_ENTRY_GATE,PAMIR_MAILBAG_EXIT_GATE,isAuthoredPamirMailbag} from '../src/world/mailbag-route';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const scree=makePamirScree(true,true,true,true),board=makeWatchBoard(true,true,true),mailbag=makePamirMailbag(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[scree,board,mailbag].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,hook=false,closed:Collider[]=[],transfer=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,hook?['hook']:[]);let room=def,ticks=0,low=600;
 const crossed:string[]=[];
 h.anchors=()=>room.ents?.filter(e=>e.type==='anchor').map(e=>({x:(e.x+.5)*TILE,y:(e.y+.5)*TILE,active:true}))??[];
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE,headClear=()=>h.map.at(p.cx,p.y+2)!==T.WATER;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      ticks++;h.input.feed(mask(...keys));p.update(h);low=Math.min(low,p.air);
      // Observe genuine crossings and preserve motion using the real seam coordinate offset.
      let next:RoomDef|undefined,dir:'l'|'r'|'u'|'d'|undefined;
      if(transfer){
        if(room===board&&p.cx>60*TILE){next=mailbag;dir='r';}
        else if(room===mailbag&&p.cx<0){next=board;dir='l';}
        else if(room===mailbag&&p.y>mailbag.h*17*TILE){next=scree;dir='d';}
        else if(room===scree&&p.bottom<0){next=mailbag;dir='u';}
      }
      if(next&&dir){
        let nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        const vx=p.body.vx,vy=p.body.vy;
        if(dir==='l')nx=next.w*30*TILE-p.body.w-1;
        if(dir==='r')nx=1;
        if(dir==='d')ny=1;
        if(dir==='u')ny=next.h*17*TILE-p.body.h-2;
        p.place(nx,ny);p.body.vx=vx;p.body.vy=dir==='u'?Math.min(vy,-MOVE.jumpVel*1.25):vy;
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
function reachRing(p:Traveller,early=false){
 p.tick(1,'right','jump');p.until(()=>p.player.aimAnchor(p.h)!==null&&!p.player.onGround,60,'right','jump');
 expect(p.player.aimAnchor(p.h)).toEqual(p.h.anchors()[0]);
 p.tick(1,'right','dash');expect(p.player.state).toBe('hook');
 if(early){p.tick(4,'right');p.tick(1,'right','up');expect(p.player.state).toBe('hook');}
 p.until(()=>p.player.state==='normal',70,'right');expect([p.cx(),p.cy(),p.player.body.vy]).toEqual([34.5,24.5,-5]);expect(p.h.events.filter(e=>e==='hook')).toHaveLength(1);
}
function recoverWest(p:Traveller){
 const t=p.ticks();
 if(p.feet()===29){p.until(()=>p.cx()<=39.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===32,80);}
 if(p.feet()===32){p.fine(27.5,32);p.jump(27.5,30);p.fine(27.5,30);}
 p.tick(2);p.until(()=>p.feet()<=27.95,45,'jump');
 p.until(()=>p.cx()<=26.5,55,'left','jump');p.until(()=>p.player.onGround&&p.feet()===28,80);p.fine(24.5,28);p.stand(28);
 console.info('actual ordinary west retry',p.ticks()-t,p.status());expect(p.ticks()-t).toBeLessThan(240);
}
test('210 exact secret geometry, two new dry reciprocal pairs; Board ledger/Turn and Scree original shield/net/basket unchanged',()=>{
 expect([mailbag.id,mailbag.secret,mailbag.footprint,isAuthoredPamirMailbag(mailbag)]).toEqual([PAMIR_MAILBAG_ROOM,true,PAMIR_MAILBAG_MASK,true]);
 for(const r of [board,mailbag,scree])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(mailbag))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(mailbag.rows[y]![x]).toBe((x===0&&y>=6&&y<=10||y===33&&x>=43&&x<=46)?'.':'#');}
 for(const [r,x,y,w,h,flag] of [[board,59,40,1,5,PAMIR_MAILBAG_ENTRY_GATE],[mailbag,0,6,1,5,PAMIR_MAILBAG_ENTRY_GATE],[mailbag,43,33,4,1,PAMIR_MAILBAG_EXIT_GATE],[scree,13,0,4,1,PAMIR_MAILBAG_EXIT_GATE]] as const)
  expect(r.ents?.filter(e=>e.x===x&&e.y===y&&e.flag===flag)).toEqual([{type:'gate',x,y,w,h,flag,style:'stone'}]);
 for(const [old,next,isBoard] of [[makeWatchBoard(true,true),board,true],[makePamirScree(true,true,true),scree,false]] as const){
  expect(next.ents?.filter(e=>e.flag!==PAMIR_MAILBAG_ENTRY_GATE&&e.flag!==PAMIR_MAILBAG_EXIT_GATE)).toEqual(old.ents);
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
   expect(isBoard?(x>=50&&x<=54&&y>=28&&y<=44||x>=55&&x<=59&&y>=40&&y<=44):(x>=13&&x<=16&&y<=10),x+'/'+y).toBe(true);
 }
 expect(mailbag.ents?.filter(e=>e.type==='anchor')).toEqual([{type:'anchor',x:34,y:24}]);
 for(const [r,x,y] of [[mailbag,...L.start],[mailbag,...L.control],[mailbag,...L.read],[board,...L.boardSafe]] as const)
  expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(mailbag.rows[21]!.slice(32,35)).toBe('###');expect(mailbag.rows[22]![35]).toBe('.');expect(mailbag.rows[24]![34]).toBe('.');
 expect(mailbag.rows[27]!.slice(39,43)).toBe('....');expect(mailbag.rows[32]!.slice(27,43)).toBe('#'.repeat(16));
 expect(mailbag.rows[32]!.slice(43,47)).toBe('====');expect(scree.rows[13]!.slice(13,17)).toBe('==##');expect(scree.rows[13]).toBe(makePamirScree(true,true,true).rows[13]);
});
test('native Hook arc reaches real clasp, a temporary physical deck catches whole body after genuine fresh Up',()=>{
 const p=fixture(mailbag,26.125,28,true);reachRing(p);p.tick(6,'right');
 const [cx,cy]=L.clasp;const distance=()=>Math.hypot((cx+.5)*TILE-p.player.cx,(cy+.5)*TILE-p.player.cy);
 expect(distance()).toBeLessThan(12);expect(p.player.onGround).toBe(false);
 p.tick(1,'right','up');expect(distance()).toBeLessThan(8);
 // Standalone terrain witness: animate the real receiving collision after
 // a measured air interaction. Full Play owns the actual actor's proof.
 const [l,r,f]=L.bridge,deck={x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,oneWay:true,active:false,dx:0,dy:0};
 p.h.map.solids.push(deck);p.tick(10,'right');deck.active=true;
 p.until(()=>p.player.onGround&&p.feet()===27,80,'right');
 expect(p.player.x).toBeGreaterThanOrEqual(l*TILE);expect(p.player.x+p.player.body.w).toBeLessThanOrEqual((r+1)*TILE);
 p.until(()=>p.cx()>=44.5,80,'right');p.fine(48.5,27);p.stand(27);console.info('actual physical receiving deck and far shelf',p.status());
});
test('actual early and late fresh Up with native Hook and absent physical deck fall to right safety brace; ordinary retry',()=>{
 for(const when of ['early','late','none'] as const){
  const p=fixture(mailbag,26.125,28,true);reachRing(p,when==='early');
  if(when==='late'){p.tick(20,'right');const d=Math.hypot((L.clasp[0]+.5)*TILE-p.player.cx,(L.clasp[1]+.5)*TILE-p.player.cy);expect(d).toBeGreaterThan(24);p.tick(1,'right','up');}
  p.until(()=>p.player.onGround,90,'right');p.stand(29);recoverWest(p);
 }
});
function boardDown(p:Traveller){p.fine(52.5,28);for(const f of [31,34,37,40,43,45])p.drop(f);}
function boardUp(p:Traveller){p.fine(52.5,45);for(const f of [43,40,37,34,31,28])p.jump(52.5,f);}
function mailbagDown(p:Traveller){p.fine(12.5,11);for(const f of [14,17,20,23,26,28])p.drop(f);}
function mailbagUp(p:Traveller){p.fine(12.5,28);for(const f of [26,23,20,17,14,11])p.jump(12.5,f);}
function toBottom(p:Traveller){p.fine(26.5,28);p.until(()=>p.cx()>=32.5,90,'right');p.until(()=>p.player.onGround&&p.feet()===32,90);p.fine(44.5,32);}
test('actual old Board start, four real reciprocal dry crossings to previous Scree upper dock and return without extra kit',()=>{
 const p=fixture(board,55.5,28,false,[],true);boardDown(p);p.until(()=>p.room()===mailbag,100,'right');p.tick(10);p.stand(11);mailbagDown(p);p.fine(24.5,28);toBottom(p);
 p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===scree,70);p.until(()=>p.player.onGround&&p.feet()===3,90);
 for(const f of [6,8,10,13])p.drop(f);p.fine(44.5,13);for(const f of [10,7,4])p.jump(44.5,f);p.stand(4);
 for(const f of [7,10,13])p.drop(f);p.fine(14.5,13);for(const f of [10,8,6,3])p.jump(14.5,f);
 p.until(()=>p.room()===mailbag,55,'jump');p.until(()=>p.player.onGround&&p.feet()===32,90);recoverWest(p);mailbagUp(p);
 p.until(()=>p.room()===board,100,'left');p.tick(10);p.stand(45);boardUp(p);p.fine(55.5,28);p.stand(28);
 expect(p.crossed).toEqual(['p_mailbag','p_scree','p_mailbag','p_watch_board']);expect(p.low()).toBe(600);
});
test('cold four physical gates catch actual movement and ordinary safe retreat',()=>{
 const a=fixture(board,56.5,45,false,[{x:59,y:40,w:1,h:5}]);a.tick(65,'right');a.stand(45);boardUp(a);
 const b=fixture(mailbag,3.5,11,false,[{x:0,y:6,w:1,h:5}]);b.tick(65,'left');b.stand(11);mailbagDown(b);
 const c=fixture(mailbag,44.5,32,false,[{x:43,y:33,w:4,h:1}]);c.drop(33);c.jump(44.5,32);c.stand(32);recoverWest(c);
 const d=fixture(scree,14.5,3,false,[{x:13,y:0,w:4,h:1}]);d.tick(30,'jump');d.until(()=>d.player.onGround&&d.feet()===3,90);for(const f of [6,8,10,13])d.drop(f);
});
test('ordinary dry far shelf is reachable and retreatable with no Hook and no temporary receiving deck',()=>{
 const p=fixture(mailbag,24.5,28,false);p.fine(26.5,28);p.until(()=>p.cx()>=32.5,90,'right');p.until(()=>p.player.onGround&&p.feet()===32,80);
 p.fine(42.5,32);p.jump(42.5,29);p.fine(42.5,29);
 p.tick(2);p.until(()=>p.feet()<=26.95,45,'jump');p.until(()=>p.cx()>=43.5,55,'right','jump');p.until(()=>p.player.onGround&&p.feet()===27,80);
 p.fine(48.5,27);p.stand(27);p.until(()=>p.cx()<=39.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===32,100);recoverWest(p);expect(p.h.events).not.toContain('hook');
});
