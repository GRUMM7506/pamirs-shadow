import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {MovingPlatform} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {fannBucket,makeFannBucket,BUCKET_LAYOUT as B} from '../src/world/expedition-fann-bucket';
import {makeFannChain} from '../src/world/expedition-fann-chain';
import {FANN_CHAIN_LAYOUT as C,FANN_CHAIN_MASK,FANN_CHAIN_ROOM,isAuthoredFannChain} from '../src/world/fann-chain';
import {FANN_BUCKET_ROOM,FANN_BUCKET_MASK} from '../src/world/fann-bucket';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
vi.hoisted(()=>{
  const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});
  (globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;
});
const bucket=makeFannBucket(true),chain=makeFannChain(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[bucket,chain].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));

function fixture(def:RoomDef,x:number,f:number,dash=false,transfer=false,movingPhase?:number){
 const map=parseRoom(def).map,p=new Player(),h=new TestHost(map,dash?['dash']:[]);
 let room=def,ticks=0,wet=0;
 const crossed:string[]=[];
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 let platform:MovingPlatform|undefined,platformHost:Play|undefined;
 const mountBucket=()=>{
   platform=undefined;platformHost=undefined;
   if(movingPhase===undefined||room.id!==FANN_BUCKET_ROOM)return;
   const [x,y,w,dy,period]=B.buckets[0];
   platformHost={map:h.map,player:p,time:ticks} as Play;
   platform=new MovingPlatform(platformHost,x,y,w,0,dy,period);platform.t=movingPhase;platform.update(platformHost);
 };
 mountBucket();
 const cx=()=>p.cx/TILE,feet=()=>p.bottom/TILE;
 const status=()=>`${room.id} x${cx()} f${feet()} state${p.state} events${h.events.slice(-9)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
     h.input.feed(mask(...keys));p.update(h);ticks++;if(p.inWater)wet++;
     if(platform&&platformHost){platformHost.time=ticks;platform.t++;platform.update(platformHost);}
     let next:RoomDef|undefined;
     if(transfer){
       if(room.id===FANN_BUCKET_ROOM&&cx()<60&&feet()===113)next=chain;
       else if(room.id===FANN_CHAIN_ROOM&&cx()>60&&feet()===11)next=bucket;
     }
     if(next){
       // Same moving body in physically adjacent room coordinates; no
       // reset, checkpoint relocation, or injected movement state.
       const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
       p.place(nx,ny);room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);mountBucket();
     }
     if(h.map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error('Embedded '+status());
     if(p.swimming||h.events.some(e=>e==='deep'||e==='hazard'||e==='drown'))throw Error('Unsafe '+status());
   }
 };
 const until=(accept:()=>boolean,n:number,...keys:Action[])=>{
   let i=0;for(;i<n&&!accept();i++)tick(1,...keys);
   expect(accept(),status()).toBe(true);return i;
 };
 const walk=(to:number)=>{
   const dir=cx()<to?'right':'left';until(()=>dir==='right'?cx()>=to:cx()<=to,900,dir);tick(10);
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
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,75);stand(f);};
 tick(4);
 return {player:p,h,cx,feet,tick,until,walk,stand,jump,drop,room:()=>room,crossed,wet:()=>wet,ticks:()=>ticks};
}

test('184 exact owned Chain mask, real ungated dry Bucket inset, no future Waves opening or incidental hole',()=>{
 expect([chain.id,chain.footprint,isAuthoredFannChain(chain)]).toEqual([FANN_CHAIN_ROOM,FANN_CHAIN_MASK,true]);
 expect(checkRoomShape(bucket)).toEqual([]);expect(checkRoomShape(chain)).toEqual([]);
 for(const b of boundaries(chain))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(chain.rows[y]![x],`${x}/${y}`).toBe(x===59&&y>=6&&y<=10?'.':'#');
 }
 for(let y=108;y<=112;y++)expect(bucket.rows[y]!.slice(60,67)).toBe('.......');
 expect(bucket.rows[113]!.slice(60,67)).toBe('#######');
 expect(chain.rows[11]!.slice(58,60)).toBe('##');
 expect(chain.ents).toEqual([{type:'start',x:C.start[0],y:C.start[1]},{type:'fannChainTrial',x:C.control[0],y:C.control[1]}]);
 const gates=bucket.ents?.filter(e=>e.type==='gate');expect(gates).toEqual(fannBucket.ents?.filter(e=>e.type==='gate'));
 expect(makeFannChain().rows[8]![59]).toBe('#');
});

test('Historical Bucket entities/geometry unchanged except the precise dry collar inside the owned bottom cell',()=>{
 expect(bucket.ents).toEqual(fannBucket.ents);
 for(let y=0;y<bucket.rows.length;y++)for(let x=0;x<bucket.rows[y]!.length;x++){
   const actual=bucket.rows[y]![x];
   if(FANN_BUCKET_MASK[Math.floor(y/17)]?.[Math.floor(x/30)]==='0')expect(actual,`unowned ${x}/${y}`).toBe('#');
   if(actual!==fannBucket.rows[y]![x])expect(x>=60&&x<=65&&y>=108&&y<=112,`changed ${x}/${y}`).toBe(true);
 }
 expect(bucket.ents?.find(e=>e.type==='start')?.x).toBe(B.entry[0]);
});

test('No-kit ordinary walking from real prior Bucket Continue uses same dry world-coordinate inset and returns',()=>{
 const p=fixture(bucket,B.entry[0]+.5,113,false,true);
 p.walk(70.4);p.stand(114);p.jump(68.5,113);
 p.until(()=>p.room().id===FANN_CHAIN_ROOM,300,'left');p.tick(10);p.stand(11);p.walk(50.5);p.stand(11);
 p.until(()=>p.room().id===FANN_BUCKET_ROOM,140,'right');p.tick(12);p.stand(113);
 p.walk(76.6);p.stand(114);p.jump(78.5,113);p.walk(B.entry[0]+.5);p.stand(113);
 expect(p.crossed).toEqual([FANN_CHAIN_ROOM,FANN_BUCKET_ROOM]);expect(p.h.abilities).toEqual([]);
 expect(p.h.events).not.toContain('djump');
});

test('Reciprocal live Dash with owned Dash ability crosses the same dry seam instead of an adjacent wall',()=>{
 const p=fixture(bucket,63.5,113,true,true);
 p.tick(2,'left');p.tick(1,'left','dash');p.until(()=>p.room().id===FANN_CHAIN_ROOM,40,'left');
 p.tick(30);p.stand(11);p.walk(56.5);p.tick(2,'right');p.tick(1,'right','dash');
 p.until(()=>p.room().id===FANN_BUCKET_ROOM,40,'right');p.tick(25);p.stand(113);
 expect(p.crossed).toEqual([FANN_CHAIN_ROOM,FANN_BUCKET_ROOM]);
 expect(p.h.events.filter(e=>e==='dash')).toHaveLength(2);
});

function descend(p:ReturnType<typeof fixture>){
 p.walk(14.5);p.stand(11);p.tick(60);p.stand(11);p.drop(14);
 for(const [x,f] of [[16.5,17],[14.5,20],[16.5,23],[14.5,26]] as const){p.walk(x);p.stand(f);}
 p.walk(10.5);p.stand(26);p.tick(50);p.stand(26);p.drop(29);
 for(const [x,f] of [[16.5,32],[14.5,35],[16.5,38],[14.5,41],[16.5,44]] as const){p.walk(x);p.stand(f);}
 p.walk(22.5);p.stand(44);p.tick(50);p.stand(44);p.drop(47);
 for(const [x,f] of [[16.5,50],[18.5,53],[16.5,56],[18.5,59],[16.5,62]] as const){p.walk(x);p.stand(f);}
}
function ascend(p:ReturnType<typeof fixture>){
 p.walk(16.5);p.stand(62);
 for(const [x,f] of [[18.5,59],[16.5,56],[18.5,53],[16.5,50],[18.5,47]] as const){p.jump(x,f);p.stand(f);}
 p.walk(22.5);p.jump(22.5,44);p.stand(44);
 p.walk(14.5);p.jump(14.5,41);
 for(const [x,f] of [[16.5,38],[14.5,35],[16.5,32],[14.5,29]] as const){p.jump(x,f);p.stand(f);}
 p.walk(10.5);p.jump(10.5,26);p.stand(26);
 p.walk(16.5);p.jump(16.5,23);
 for(const [x,f] of [[14.5,20],[16.5,17],[14.5,14],[14.5,11]] as const){p.jump(x,f);p.stand(f);}
}
test('Three separate dry staircase sections use actual staggered moves, true landings, and ordinary return without any kit',()=>{
 const p=fixture(chain,50.5,11);
 descend(p);p.walk(12.5);p.stand(62);ascend(p);p.walk(50.5);p.stand(11);
 expect(p.wet()).toBe(0);expect(p.h.events).not.toContain('djump');
});

test('Actual grounded winch and engraved-link stances; shallow damp film can be crossed both ways by an ordinary no-Swim hero',()=>{
 const {map}=parseRoom(chain);
 for(const [x,y] of [C.control,C.read,C.dry])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 expect(map.get(C.wet[0],C.wet[1])).toBe(T.WATER);expect(map.get(C.wet[0],C.wet[1]+1)).toBe(T.SOLID);
 const p=fixture(chain,12.5,62);p.stand(62);p.walk(41.5);p.stand(62);
 expect(p.wet()).toBeGreaterThan(0);
 p.walk(12.5);p.stand(62);expect(p.h.abilities).toEqual([]);expect(p.h.events).not.toContain('deep');
 p.walk(41.5);p.tick(180,'right');p.stand(62);expect(p.cx()).toBeLessThan(59); // future Waves solid
 p.walk(41.5);p.stand(62);
});

test.each([0,107,215,322,420])('Actual moving lower Bucket at phase %s leaves old ungated passage available in both directions',phase=>{
 const p=fixture(bucket,85.5,113,false,true,phase);
 // Normal direction strokes. Only use a genuine ordinary jump after the
 // former hard catch stops the horizontal walk. The native bucket keeps
 // its old phase, travel and rider collision through this test.
 function travel(direction:'left'|'right',accept:()=>boolean){
   let previous=Number.NaN,stuck=0,hold=0;
   for(let i=0;i<500&&!accept();i++){
     stuck=p.cx()===previous?stuck+1:0;previous=p.cx();
     if(stuck===3&&p.player.onGround)hold=18;
     p.tick(1,...(hold>0?[direction,'jump'] as const:[direction]));
     hold=Math.max(0,hold-1);
   }
   expect(accept()).toBe(true);
 }
 travel('left',()=>p.room().id===FANN_CHAIN_ROOM);
 p.tick(15);p.stand(11);p.walk(50.5);p.stand(11);
 travel('right',()=>p.room().id===FANN_BUCKET_ROOM);
 travel('right',()=>p.cx()>=85.5);
 p.tick(30);p.stand(113);
 expect(p.crossed).toEqual([FANN_CHAIN_ROOM,FANN_BUCKET_ROOM]);
 expect(p.h.events).not.toContain('djump');expect(p.wet()).toBe(0);
});

test('Shallow damp floor is genuinely wet but only wading, without submersion or air loss even with Swim owned',()=>{
 for(const swim of [false,true]){
   const p=fixture(chain,12.5,62);if(swim)p.h.abilities=['swim'];
   p.walk(27.5);p.tick(20);
   expect([p.player.inWater,p.player.wading,p.player.swimming,p.player.onGround,p.feet(),p.player.air]).toEqual([true,true,false,true,62,600]);
   p.walk(41.5);p.stand(62);
   p.walk(12.5);p.stand(62);
 }
});
