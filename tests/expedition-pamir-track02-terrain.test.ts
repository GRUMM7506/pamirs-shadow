import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {Player} from '../src/game/player';
import {makePamirTrack} from '../src/world/expedition-pamir-track';
import {makePamirTrack02} from '../src/world/expedition-pamir-track02';
import {PAMIR_TRACK02_LAYOUT as L,PAMIR_TRACK02_MASK,PAMIR_TRACK02_ROOM,PAMIR_TRACK02_GATE,isAuthoredPamirTrack02,pamirTrack02Wind} from '../src/world/pamir-track02-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const prior=makePamirTrack(true,true),track=makePamirTrack02(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[prior,track].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,closed:Collider[]=[],transfer=false,phase=0,deckOpen=false,advanced=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,advanced?['hook','wall','double']:['hook']);let room=def,ticks=0;
 const crossed:string[]=[];
 const deck={x:45*TILE,y:40*TILE,w:6*TILE,h:8,active:deckOpen,oneWay:true,dx:0,dy:0};
 if(room===prior&&deckOpen)map.solids.push(deck);
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      h.blow=room===track?pamirTrack02Wind(p.cx,p.cy,phase+ticks):0;h.input.feed(mask(...keys));p.update(h);ticks++;
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined;
      if(transfer){
        if(room===prior&&cx()>60&&feet()===45)next=track;
        else if(room===track&&cx()<0&&feet()===28)next=prior;
      }
      if(next){
        const nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        p.place(nx,ny);room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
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
function priorToDoor(p:Traveller){
 p.fine(57.5,43);p.fine(58.5,45);
}
function priorToNet(p:Traveller){
 p.fine(58.5,45);p.jump(57.5,43);p.tick(2);p.until(()=>p.feet()<=39.95,45,'jump');p.until(()=>p.cx()<=55.5,40,'left','jump');p.until(()=>p.player.onGround&&p.feet()===40,100);
 p.until(()=>p.cx()<=48.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===48,100);
 p.until(()=>p.cx()<=25.5,200,'left');p.tick(1,'left','jump');p.until(()=>p.cx()<=21.5,60,'left','jump');p.until(()=>p.player.onGround&&p.feet()===46,100,'jump');
 p.tick(1);p.tick(1,'left','jump');p.until(()=>p.cx()<=17.5,50,'left','jump');p.until(()=>p.player.onGround&&p.feet()===43,100,'jump');p.stand(43);
}
function lowerPassToShaft(p:Traveller){
 p.fine(38.5,28);p.jump(41.5,25);p.fine(52.5,25);p.fine(55.5,28);p.fine(66.5,28);p.jump(69.5,25);p.fine(77.5,25);p.fine(80.5,28);
 p.fine(85.5,28);for(const f of L.shaft.treads.slice(0,-1).reverse())p.jump(85.5,f);
}
function shaftToLower(p:Traveller){
 p.fine(85.5,10);for(const f of L.shaft.treads.slice(1))p.drop(f);
 p.fine(80.5,28);p.jump(77.5,25);p.fine(69.5,25);p.fine(66.5,28);p.fine(54.5,28);p.jump(52.5,25);p.fine(41.5,25);p.fine(38.5,28);
}
test('193 exact owned mask, sole actual Hook+Leopard reciprocal dry gate, future roof/rope sealed and true supports',()=>{
 expect([track.id,track.footprint,isAuthoredPamirTrack02(track)]).toEqual([PAMIR_TRACK02_ROOM,PAMIR_TRACK02_MASK,true]);
 for(const r of [prior,track])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(track))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(track.rows[y]![x],`${x}/${y}`).toBe(x===0&&y>=23&&y<=27?'.':'#');
 }
 for(const [r,x,y,w,h] of [[prior,59,40,1,5],[track,0,23,1,5]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[w,h,PAMIR_TRACK02_GATE]]);
 for(const [x,y] of [L.start,L.first,L.second,L.sail])expect([track.rows[y-1]![x],track.rows[y]![x],track.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(track.rows[28]!.slice(24,27)).toBe('...');expect(track.rows[10]!.slice(95,98)).toBe('...');
 expect(track.rows[32]!.slice(24,27)).toBe('===');expect(track.rows[33]!.slice(24,27)).toBe('###');
 expect(track.rows[15]!.slice(89,118)).toBe('='.repeat(29));expect(track.rows[16]!.slice(89,118)).toBe('#'.repeat(29));
 expect(track.rows[0]!.slice(73,77)).toBe('####');expect(prior.rows[50]!.slice(13,17)).toBe('####');
 expect(makePamirTrack(true).rows[42]![59]).toBe('#');expect(makePamirTrack02().rows[25]![0]).toBe('#');
});
test('Old Track01 genuine trial/catch/marker exact raw geometry untouched outside dry side collar',()=>{
 const old=makePamirTrack(true);
 expect(prior.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 for(let y=0;y<prior.rows.length;y++)for(let x=0;x<prior.rows[y]!.length;x++)
  if(prior.rows[y]![x]!==old.rows[y]![x])expect(x===59&&y>=40&&y<=44||x>=57&&x<=58&&y>=35&&y<=44||x===56&&y>=41&&y<=42,`prior ${x}/${y}`).toBe(true);
});
test('Cold real Hook+Leopard pair gate both sides allows safe physical retreat even with the previous deck reset',()=>{
 const a=fixture(prior,54.5,40,[{x:59,y:40,w:1,h:5}]);priorToDoor(a);a.tick(60,'right');a.stand(45);expect(a.cx()).toBeLessThan(59);priorToNet(a);
 const b=fixture(track,5.5,28,[{x:0,y:23,w:1,h:5}]);b.tick(60,'left');b.stand(28);expect(b.cx()).toBeGreaterThan(0);b.walk(21.5);b.stand(28);
});
test('Already-earned real marker stance reaches the new room; reciprocal entry returns to prior dry net and lever with local deck reset',()=>{
 const p=fixture(prior,54.5,40,[],true);
 priorToDoor(p);p.until(()=>p.room()===track,70,'right');p.tick(10);p.stand(28);p.walk(21.5);p.stand(28);
 p.until(()=>p.room()===prior,160,'left');p.tick(10);p.stand(45);priorToNet(p);expect(p.crossed).toEqual([PAMIR_TRACK02_ROOM,'p_track_01']);
});
function lowerAttempt(phase:number){
 const p=fixture(track,21.5,28,[],false,phase);
 p.until(()=>p.cx()>=23.5,90,'right');const launchTick=p.ticks();
 p.tick(1,'right','jump');p.tick(32,'right','jump');p.until(()=>p.player.onGround,90);
 console.info('lower jump',phase,launchTick,p.status());
 return p;
}
function upperAttempt(phase:number){
 const p=fixture(track,100.5,10,[],false,phase);
 p.until(()=>p.cx()<=98.5,90,'left');const launchTick=p.ticks();
 p.tick(1,'left','jump');p.tick(32,'left','jump');p.until(()=>p.player.onGround,90);
 console.info('upper jump',phase,launchTick,p.status());
 return p;
}
test('Actual native opposing gust: high phase misses, decline succeeds both right and reverse-left without additional movement ability',()=>{
 const a=lowerAttempt(190),b=lowerAttempt(65),c=upperAttempt(33),d=upperAttempt(222);
 expect([a.feet(),a.cx()>27]).toEqual([28,true]);expect(b.feet()).toBeGreaterThan(28);
 expect([c.feet(),c.cx()<95]).toEqual([10,true]);expect(d.feet()).toBeGreaterThan(10);
});
test('Lower and upper true safety-net catches permit ordinary return to the same side, no extra kit',()=>{
 const a=fixture(track,26.5,32);a.jump(24.5,30);a.jump(22.5,28);a.stand(28);
 const b=fixture(track,96.5,15);b.walk(114.5);b.jump(114.5,13);b.tick(2);b.until(()=>b.feet()<=9.95,45,'jump');b.until(()=>b.cx()<=111.5,40,'left','jump');b.until(()=>b.player.onGround&&b.feet()===10,100);b.stand(10);
 const c=fixture(track,96.5,15);c.fine(90.5,15);c.fine(85.5,16);c.jump(85.5,13);c.jump(85.5,10);c.stand(10);
});
test('All real lower terraces, upper ascent/return and upper dry goal are connected by actual ordinary jumps',()=>{
 const p=fixture(track,30.5,28);lowerPassToShaft(p);p.walk(74.5);p.stand(10);shaftToLower(p);p.stand(28);
});

test('Actual ordered first adverse E, second helpful E, second adverse W and safe helpful retreat on a single native clock',()=>{
 const p=fixture(track,5.5,28);
 p.fine(21.5,28);p.tick(1,'up');
 // Wait sheltered, using the same native wind clock as the visible flags.
 p.until(()=>p.ticks()%314===190,650);
 p.until(()=>p.cx()>=23.5,90,'right');p.tick(1,'right','jump');p.tick(32,'right','jump');p.until(()=>p.player.onGround,90);p.stand(28);expect(p.cx()).toBeGreaterThan(27);
 p.walk(33.5);lowerPassToShaft(p);p.fine(94.5,10);p.tick(1,'right','jump');p.tick(32,'right','jump');p.until(()=>p.player.onGround,90);p.stand(10);expect(p.cx()).toBeGreaterThan(98);
 p.fine(100.5,10);p.tick(1,'up');p.until(()=>p.ticks()%314===33,650);
 p.until(()=>p.cx()<=98.5,90,'left');p.tick(1,'left','jump');p.tick(32,'left','jump');p.until(()=>p.player.onGround,90);p.stand(10);expect(p.cx()).toBeLessThan(95);
 p.walk(74.5);p.stand(10);
 shaftToLower(p);p.fine(27.5,28);p.tick(1,'left','jump');p.tick(32,'left','jump');p.until(()=>p.player.onGround,90);p.stand(28);expect(p.cx()).toBeLessThan(24);
 p.walk(5.5);p.stand(28);expect(p.h.abilities).toEqual(['hook']);
});
test('No new plain net route into previous high marker shelf or added collar; old hard foundation remains intact',()=>{
 const p=fixture(prior,49.5,48);
 p.tick(1,'right','jump');p.tick(80,'right','jump');
 expect(p.cx()).toBeLessThan(51);expect(p.feet()).toBe(48);
 for(let y=40;y<=50;y++)for(let x=51;x<=54;x++)expect(prior.rows[y]![x]).toBe('#');
});

test('Strong upper miss still lands actual f15; new near right lip reaches second flag in short ordinary retry',()=>{
 const p=upperAttempt(222);p.stand(15);
 const started=p.ticks();
 p.jump(97.5,13);p.fine(97.2,13);
 for(let i=0;i<45&&p.feet()>9.95;i++){
   if(p.cx()>97.3)p.tick(1,'left','jump');
   else if(p.cx()<97.05)p.tick(1,'right','jump');
   else p.tick(1,'jump');
 }
 expect(p.feet(),p.status()).toBeLessThanOrEqual(9.95);
 p.until(()=>p.cx()>=99.5,50,'right','jump');p.until(()=>p.player.onGround&&p.feet()===10,100);
 p.fine(100.5,10);p.stand(10);expect(p.ticks()-started).toBeLessThan(240);
 console.info('Upper near retry ticks',p.ticks()-started);
});

test('Veteran alternative is actual high-effort Wall+Double movement on the unchanged old shelf, not a Hook-only or floor shortcut',()=>{
 const p=fixture(prior,49.5,48,[],true,0,false,true);
 for(let i=0;i<12;i++){
   p.tick(14,'right','jump');p.tick(1,'right');
   if(p.player.onGround&&p.feet()===40&&p.cx()>51)break;
 }
 p.until(()=>p.player.onGround,120);expect(p.feet()).toBe(45);
 const wall=p.h.events.filter(e=>e==='walljump').length,double=p.h.events.filter(e=>e==='djump').length;
 expect(wall).toBeGreaterThanOrEqual(4);expect(double).toBeGreaterThanOrEqual(5);
 p.until(()=>p.room()===track,90,'right');p.tick(10);p.stand(28);
 expect(p.crossed).toEqual([PAMIR_TRACK02_ROOM]);console.info('Advanced actual prior wall route',wall,double);
 // Geometry witness only. No trial actor was instantiated or marker
 // reward asserted: native runtime separately proves those local actions.
});
