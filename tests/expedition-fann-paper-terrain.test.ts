import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {caveMouth,makeCaveMouth} from '../src/world/expedition-cave-mouth';
import {makeHisorOpenLedger} from '../src/world/expedition-hisor-ledger';
import {makeFannPaper} from '../src/world/expedition-fann-paper';
import {FANN_PAPER_LAYOUT as L,FANN_PAPER_ROOM,FANN_PAPER_MASK,FANN_PAPER_ENTRY_GATE,FANN_PAPER_EXIT_GATE,isAuthoredFannPaper} from '../src/world/paper-route';
import type {Ability} from '../src/game/player';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const cave=makeCaveMouth(true),ledger=makeHisorOpenLedger(true,true,true),paper=makeFannPaper(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[cave,ledger,paper].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,ab:Ability[]=[],closed:Collider[]=[],transfer=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,ab);let room=def,ticks=0,low=600;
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
        if(room===paper&&p.cx>60*TILE){next=ledger;dir='r';}
        else if(room===ledger&&p.cx<0){next=paper;dir='l';}
        else if(room===paper&&p.y>34*TILE){next=cave;dir='d';}
        else if(room===cave&&p.bottom<0){next=paper;dir='u';}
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
function down(p:Traveller,fs:number[]){for(const f of fs)p.drop(f);}
function up(p:Traveller,x:number,fs:number[]){for(const f of fs)p.jump(x,f);}
test('212 secret geometry: exact four authored dry gates and all previous cave/ledger entities and unchanged tiles',()=>{
 expect([paper.id,paper.secret,paper.footprint,isAuthoredFannPaper(paper)]).toEqual([FANN_PAPER_ROOM,true,FANN_PAPER_MASK,true]);
 for(const r of [cave,ledger,paper])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(paper))for(let i=0;i<b.length;i++){
  const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
  expect(paper.rows[y]![x]).toBe((x===59&&y>=6&&y<=10||y===33&&x>=13&&x<=16)?'.':'#');
 }
 for(const [r,x,y,w,h,flag] of [[cave,73,0,4,1,FANN_PAPER_ENTRY_GATE],[paper,13,33,4,1,FANN_PAPER_ENTRY_GATE],[paper,59,6,1,5,FANN_PAPER_EXIT_GATE],[ledger,0,6,1,5,FANN_PAPER_EXIT_GATE]] as const)
  expect(r.ents?.filter(e=>e.x===x&&e.y===y&&e.flag===flag)).toEqual([{type:'gate',x,y,w,h,flag,style:'stone'}]);
 expect(makeCaveMouth()).toEqual(caveMouth);
 for(const [old,next] of [[caveMouth,cave],[makeHisorOpenLedger(true,true),ledger]] as const){
  expect(next.ents?.filter(e=>e.flag!==FANN_PAPER_ENTRY_GATE&&e.flag!==FANN_PAPER_EXIT_GATE)).toEqual(old.ents);
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
   expect(next===cave?x>=73&&x<=76&&[0,3,6,8].includes(y):x<=13&&y>=6&&y<=10||x>=14&&x<=16&&y===11,x+'/'+y).toBe(true);
 }
 for(const [x,y] of [L.start,L.lamp,L.page,L.latch])expect([paper.rows[y-1]![x],paper.rows[y]![x],paper.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(paper.rows[8]![35]).toBe('#');expect(paper.rows[9]![35]).toBe('.');expect(paper.rows[32]!.slice(13,17)).toBe('====');
 for(let i=0;i<=20;i++){
  const f=i/20,x=24.5+10*f,y=9.5-f;
  expect(paper.rows[Math.floor(y)]![Math.floor(x)]).toBe('.');
 }
});
function reachCaveHatch(p:Traveller){
 p.fine(61.5,11);p.jump(64.5,9);p.until(()=>p.cx()>=73.5,100,'right');p.until(()=>p.player.onGround&&p.feet()===11,90);
 p.fine(74.5,11);up(p,74.5,[8,6,3]);
}
function paperUp(p:Traveller){p.fine(14.5,32);up(p,14.5,[29,26,23,20,17,14,11]);}
function paperDown(p:Traveller){p.fine(14.5,11);down(p,[14,17,20,23,26,29,32]);}
function ledgerEast(p:Traveller){p.until(()=>p.cx()>=19.5,175,'right');p.until(()=>p.player.onGround&&p.feet()===13,90);p.fine(20.5,13);p.tick(2);p.until(()=>p.feet()<=10.95,45,'jump');p.until(()=>p.cx()>=22.5,55,'right','jump');p.until(()=>p.player.onGround&&p.feet()===11,80);p.fine(29.5,11);}
function ledgerWest(p:Traveller){p.until(()=>p.cx()<=19.5,120,'left');p.until(()=>p.player.onGround&&p.feet()===13,80);p.fine(17.5,13);p.tick(2);p.until(()=>p.feet()<=10.95,45,'jump');p.until(()=>p.cx()<=15.5,55,'left','jump');p.until(()=>p.player.onGround&&p.feet()===11,80);p.fine(7.5,11);}
test('actual ordinary old Cave samovar, all four warm real links and old Ledger duty deck, return with no kit',()=>{
 const p=fixture(cave,24.5,11,[],[],true);reachCaveHatch(p);p.until(()=>p.room()===paper,65,'jump');p.until(()=>p.player.onGround&&p.feet()===32,80);
 paperUp(p);p.fine(24.5,11);p.fine(41.5,11);p.until(()=>p.room()===ledger,150,'right');p.tick(10);p.stand(11);ledgerEast(p);p.stand(11);
 ledgerWest(p);p.until(()=>p.room()===paper,100,'left');p.tick(10);p.stand(11);paperDown(p);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===cave,80);p.until(()=>p.player.onGround&&p.feet()===3,90);down(p,[6,8,11]);
 p.fine(72.5,11);p.tick(2);p.until(()=>p.feet()<=8.95,45,'jump');p.until(()=>p.cx()<=69.5,55,'left','jump');p.until(()=>p.player.onGround&&p.feet()===9,80);p.until(()=>p.cx()<=61.5,90,'left');p.until(()=>p.player.onGround&&p.feet()===11,80);p.fine(24.5,11);
 expect(p.crossed).toEqual(['k_paper','h_open_ledger','k_paper','k_entry']);expect(p.low()).toBe(600);
});
test('native dry carry path from lamp to clean corner to lower latch and real same-room return',()=>{
 const p=fixture(paper,19.5,29);
 p.fine(14.5,29);up(p,14.5,[26,23,20,17,14,11]);p.fine(24.5,11);p.stand(11);p.fine(41.5,11);p.stand(11);
 p.fine(14.5,11);down(p,[14,17,20,23,26,29]);p.fine(23.5,29);p.stand(29);
 p.fine(14.5,29);up(p,14.5,[26,23,20,17,14,11]);p.fine(24.5,11);p.stand(11);
});
test('four physically closed gate mouths allow real safe ordinary retreats',()=>{
 const a=fixture(cave,74.5,3,[],[{x:73,y:0,w:4,h:1}]);a.tick(30,'jump');a.until(()=>a.player.onGround&&a.feet()===3,90);down(a,[6,8,11]);
 const b=fixture(paper,14.5,32,[],[{x:13,y:33,w:4,h:1}]);b.drop(33);up(b,14.5,[32,29,26,23,20,17,14,11]);
 const c=fixture(paper,56.5,11,[],[{x:59,y:6,w:1,h:5}]);c.tick(65,'right');c.stand(11);c.fine(24.5,11);
 const d=fixture(ledger,3.5,11,[],[{x:0,y:6,w:1,h:5}]);d.tick(65,'left');d.stand(11);ledgerEast(d);ledgerWest(d);
});
