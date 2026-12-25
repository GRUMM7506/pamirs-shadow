import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFannAir} from '../src/world/expedition-fann-air';
import {makeFrame} from '../src/world/expedition-frame';
import {makeUnderNegative} from '../src/world/expedition-under-negative';
import {UNDER_NEGATIVE_LAYOUT as L,UNDER_NEGATIVE_ROOM,UNDER_NEGATIVE_MASK,UNDER_NEGATIVE_ENTRY_GATE,UNDER_NEGATIVE_EXIT_GATE,isAuthoredUnderNegative} from '../src/world/negative-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {crossing,openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn(),getRoom:vi.fn(),allRooms:vi.fn(()=>[])}));
vi.hoisted(()=>{const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});(globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;});
const air=makeFannAir(true),frame=makeFrame(true,true,true,true),negative=makeUnderNegative(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[air,frame,negative].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,closed:Collider[]=[],transfer=false,supports:readonly (readonly [number,number,number])[]=[]){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,[]);let room=def,ticks=0,low=600;
 const crossed:string[]=[];
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 for(const [l,r,f] of supports)map.solids.push({x:l*TILE,y:f*TILE,w:(r-l+1)*TILE,h:4,active:true,oneWay:true,dx:0,dy:0});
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
        if(room===air&&cx()>120){next=negative;dir='r';}
        else if(room===negative&&cx()<0){next=air;dir='l';}
        else if(room===negative&&cx()>60){next=frame;dir='r';}
        else if(room===frame&&crossing(room,px,py,p.cx,p.cy)?.side==='l'){next=negative;dir='l';}
      }
      if(next&&dir){
        let nx=p.x+(room.x-next.x)*30*TILE;
        const ny=p.y+(room.y-next.y)*17*TILE;
        const vx=p.body.vx,vy=p.body.vy;
        if(dir==='l')nx=(next===air?120:60)*TILE-p.body.w-1;if(dir==='r')nx=next===frame?30*TILE+1:1;
        p.place(nx,ny);p.body.vx=vx;p.body.vy=vy;
        room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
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

test('208 exact secret four reciprocal faces, old native Air wet/map and old Frame preserved',()=>{
 expect([negative.id,negative.secret,negative.footprint,isAuthoredUnderNegative(negative)]).toEqual([UNDER_NEGATIVE_ROOM,true,UNDER_NEGATIVE_MASK,true]);
 for(const r of [air,negative,frame])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(negative))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(negative.rows[y]![x]).toBe((x===0&&y>=23&&y<=27||x===59&&y>=6&&y<=10)?'.':'#');}
 for(const [r,x,y,flag] of [[air,119,6,UNDER_NEGATIVE_ENTRY_GATE],[negative,0,23,UNDER_NEGATIVE_ENTRY_GATE],[negative,59,6,UNDER_NEGATIVE_EXIT_GATE],[frame,30,6,UNDER_NEGATIVE_EXIT_GATE]] as const)
  expect(r.ents?.filter(e=>e.x===x&&e.y===y&&e.flag===flag)).toEqual([{type:'gate',x,y,w:1,h:5,flag,style:'stone'}]);
 for(const [old,next,isAir] of [[makeFannAir(),air,true],[makeFrame(true,true,true),frame,false]] as const){
  expect(next.ents?.filter(e=>e.flag!==UNDER_NEGATIVE_ENTRY_GATE&&e.flag!==UNDER_NEGATIVE_EXIT_GATE)).toEqual(old.ents);
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
   expect(isAir?(x===119&&y>=6&&y<=10):(x>=30&&x<=42&&y>=6&&y<=10),x+'/'+y).toBe(true);
 }
 for(const [r,x,y] of [[negative,...L.control],[negative,...L.start],[negative,...L.read],[frame,...L.frameSafe]] as const)
  expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(negative.rows[11]!.slice(24,33)).toBe('.'.repeat(9));expect(negative.rows[16]!.slice(24,33)).toBe('#'.repeat(9));
 expect(negative.rows[14]!.slice(24,33)).toBe('=.......=');
});
function airEast(p:Traveller){
 p.fine(22.2,11);p.jump(25.4,9);p.fine(48.35,11);p.jump(51.3,10);p.fine(71.1,11);p.jump(74.45,9);p.fine(116.5,11);
}
function airWest(p:Traveller){
 p.fine(85.3,11);p.jump(81.05,9);p.fine(60.1,11);p.jump(56.25,10);p.fine(36.95,11);p.jump(33.1,9);p.fine(5.5,11);
}
function riseLower(p:Traveller){p.fine(10.5,28);for(const f of [26,23,20,17,14,11])p.jump(10.5,f);}
function descendLower(p:Traveller){p.fine(10.5,11);for(const f of [14,17,20,23,26,28])p.drop(f);}
function sideRise(p:Traveller,left:boolean){
 const target=left?24.5:32.5;
 p.until(()=>p.player.onGround&&(p.feet()===16||p.feet()===14),90);
 if(p.feet()===16){p.fine(target,16);p.jump(target,14);}
 p.fine(target,14);p.tick(2);p.until(()=>p.feet()<=10.95,36,'jump');
 p.until(()=>left?p.cx()<=22.5:p.cx()>=34.5,45,left?'left':'right','jump');
 p.until(()=>p.player.onGround&&p.feet()===11,90);p.stand(11);
}
function crossGap(p:Traveller,right:boolean){
 p.fine(right?23.5:33.5,11);p.until(()=>right?p.cx()>=28.5:p.cx()<=28.5,90,right?'right':'left');
 p.until(()=>p.player.onGround&&(p.feet()===16||p.feet()===14),90);
 sideRise(p,!right);
}
test('actual old Air eastern dry route traverses reciprocal Negative, safe fall and dry ordinary Frame return',()=>{
 const p=fixture(air,4.5,11,[],true);
 airEast(p);p.until(()=>p.room()===negative,100,'right');p.tick(10);p.stand(28);riseLower(p);
 crossGap(p,true);p.fine(56.5,11);p.until(()=>p.room()===frame,100,'right');p.tick(10);p.stand(11);p.fine(80.5,11);
 p.until(()=>p.room()===negative,500,'left');p.tick(10);p.stand(11);
 crossGap(p,false);descendLower(p);p.until(()=>p.room()===air,150,'left');p.tick(10);p.stand(11);airWest(p);
 expect(p.crossed).toEqual(['x_negative','x_frame','x_negative','k_fann_air']);
});
test('true temporary solid makes native walk on negative possible, actual 96px signed traversal before far bank',()=>{
 const p=fixture(negative,20.5,11,[],false,[L.gap]);
 const start=p.ticks();p.until(()=>p.cx()>=24.5,80,'right');p.stand(11);
 const x=p.cx();p.until(()=>p.cx()>=30.5,80,'right');p.stand(11);expect(p.cx()-x).toBeGreaterThanOrEqual(6);
 p.until(()=>p.cx()>=34.5,80,'right');p.stand(11);expect(p.ticks()-start).toBeLessThan(108);
 console.info('actual support walk ticks',p.ticks()-start);
});
test('early and late absence of negative support causes true lower dry catch; no-kit short retry both ways',()=>{
 for(const left of [true,false]){
  const p=fixture(negative,left?23.5:33.5,11);const start=p.ticks();
  p.until(()=>left?p.cx()>=28.5:p.cx()<=28.5,90,left?'right':'left');
  p.until(()=>p.player.onGround&&p.feet()===16,90);sideRise(p,left);expect(p.ticks()-start).toBeLessThan(240);
  console.info('actual lower retry',left,p.ticks()-start,p.status());
 }
});
test('cold all four physical shutter rectangles catch actual side approach and allow dry retreat',()=>{
 const a=fixture(air,116.5,11,[{x:119,y:6,w:1,h:5}]);a.tick(60,'right');a.stand(11);airWest(a);
 const b=fixture(negative,3.5,28,[{x:0,y:23,w:1,h:5}]);b.tick(60,'left');b.stand(28);riseLower(b);
 const c=fixture(negative,56.5,11,[{x:59,y:6,w:1,h:5}]);c.tick(60,'right');c.stand(11);crossGap(c,false);
 const d=fixture(frame,34.5,11,[{x:30,y:6,w:1,h:5}]);d.tick(60,'left');d.stand(11);d.fine(80.5,11);
});
test('when temporary collider disappears under the actual player, the same lower support and ordinary retry remain',()=>{
 const p=fixture(negative,23.5,11,[],false,[L.gap]);
 const deck=p.h.map.solids.find(s=>s.oneWay&&s.x===24*TILE&&s.y===11*TILE&&s.w===9*TILE);
 expect(deck).toBeDefined();
 p.until(()=>p.cx()>=26.5,90,'right');p.stand(11);
 deck!.active=false;
 p.until(()=>p.cx()>=28.5,90,'right');p.until(()=>p.player.onGround&&p.feet()===16,90);
 const start=p.ticks();sideRise(p,true);expect(p.ticks()-start).toBeLessThan(240);
 console.info('actual expiry catch recovery',p.ticks()-start);
});
