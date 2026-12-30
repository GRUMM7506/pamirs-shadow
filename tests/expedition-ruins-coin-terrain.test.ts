import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFannScale,SCALE_LAYOUT} from '../src/world/expedition-fann-scale';
import {makeMeasurePivot} from '../src/world/expedition-measure-pivot';
import {makeRuinsCoin} from '../src/world/expedition-ruins-coin';
import {MovingPlatform} from '../src/game/entities/mech';
import type {Play} from '../src/game/play';
import {RUINS_COIN_LAYOUT as L,RUINS_COIN_MASK,RUINS_COIN_ROOM,RUINS_COIN_ENTRY_GATE,RUINS_COIN_EXIT_GATE,isAuthoredRuinsCoin} from '../src/world/coin-route';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {crossing,openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn(),getRoom:vi.fn(),allRooms:vi.fn(()=>[])}));
vi.hoisted(()=>{const sink:unknown=new Proxy(function(){},{get:(_t,k)=>k===Symbol.toPrimitive?()=>0:k==='length'?0:sink,set:()=>true,apply:()=>sink,construct:()=>sink as object});(globalThis as {OffscreenCanvas?:unknown}).OffscreenCanvas??=sink;});
const scale=makeFannScale(true),pivot=makeMeasurePivot(true),coin=makeRuinsCoin(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[scale,pivot,coin].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
        if(room===pivot&&cx()<0){next=coin;dir='l';}
        else if(room===coin&&cx()>60){next=pivot;dir='r';}
        else if(room===coin&&cx()<0){next=scale;dir='l';}
        else if(room===scale&&crossing(room,px,py,p.cx,p.cy)?.side==='r'){next=coin;dir='r';}
      }
      if(next&&dir){
        let nx=p.x+(room.x-next.x)*30*TILE;
        const ny=p.y+(room.y-next.y)*17*TILE;
        const vx=p.body.vx,vy=p.body.vy;
        if(dir==='l')nx=(next===scale?30:60)*TILE-p.body.w-1;if(dir==='r')nx=1;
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
test('206 exact secret shell, reciprocal gates, old pin and all native cage paths unchanged',()=>{
 expect([coin.id,coin.secret,coin.footprint,isAuthoredRuinsCoin(coin)]).toEqual([RUINS_COIN_ROOM,true,RUINS_COIN_MASK,true]);
 for(const r of [coin,pivot,scale])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(coin))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(coin.rows[y]![x],`${x}/${y}`).toBe(x===59&&y>=23&&y<=27||x===0&&y>=6&&y<=10?'.':'#');
 }
 for(const [r,x,y,flag] of [[pivot,0,6,RUINS_COIN_ENTRY_GATE],[coin,59,23,RUINS_COIN_ENTRY_GATE],[coin,0,6,RUINS_COIN_EXIT_GATE],[scale,29,108,RUINS_COIN_EXIT_GATE]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w??1,e.h,e.flag])).toEqual([[1,5,flag]]);
 for(const [r,x,y] of [[coin,...L.start],[coin,...L.pickup],[coin,...L.read],[coin,...L.measures[0]],[coin,...L.measures[1]],[scale,...L.scaleSafe],[pivot,13,43]] as const)
    expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 for(const [old,next,isPivot] of [[makeMeasurePivot(),pivot,true],[makeFannScale(),scale,false]] as const){
   expect(next.ents?.filter(e=>e.flag!==RUINS_COIN_ENTRY_GATE&&e.flag!==RUINS_COIN_EXIT_GATE)).toEqual(old.ents);
   for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
     expect(isPivot?(x<=24&&y>=6&&y<=10||x>=21&&x<=24&&y>=11&&y<=37):(x>=20&&x<=29&&y>=108&&y<=112||x>=18&&x<=19&&y===113),`${next.id} ${x}/${y}`).toBe(true);
 }
 expect(makeMeasurePivot().rows[6]![0]).toBe('#');expect(makeFannScale().rows[108]![29]).toBe('#');
 expect(makeRuinsCoin().rows[23]![59]).toBe('#');expect(makeRuinsCoin().rows[6]![0]).toBe('#');
 expect(scale.rows[113]!.slice(18,30)).toBe('=='+'#'.repeat(10));
});
function pivotUp(p:Traveller){p.fine(22.5,38);p.jump(21.5,35);for(const f of [32,29,26,23,20,17,14,11])p.jump(22.5,f);}
function pivotDown(p:Traveller){p.fine(22.5,11);for(const f of [14,17,20,23,26,29,32])p.drop(f);p.fine(21.5,32);p.drop(35);p.drop(38);}
function coinUp(p:Traveller){p.fine(30.5,28);p.until(()=>p.cx()<=24.5,100,'left');p.until(()=>p.player.onGround&&p.feet()===31,100);p.fine(5.5,31);for(const f of [29,26,23,20,17,14,11])p.jump(5.5,f);}
function coinDown(p:Traveller){p.fine(5.5,11);for(const f of [14,17,20,23,26,29,31])p.drop(f);p.fine(27.5,31);p.jump(27.5,29);p.jump(31.5,28);}
test('native actual old Pivot legal start, all four dry physical seams and real old f38 return without any abilities',()=>{
 const p=fixture(pivot,56.5,28,[],true);
 p.until(()=>p.cx()<=22.5,400,'left');p.until(()=>p.player.onGround&&p.feet()===38,100);pivotUp(p);
 p.until(()=>p.room()===coin,200,'left');p.tick(10);p.stand(28);p.fine(54.5,28);coinUp(p);
 p.until(()=>p.room()===scale,100,'left');p.tick(10);p.stand(113);p.fine(25.5,113);
 p.until(()=>p.room()===coin,100,'right');p.tick(10);p.stand(11);coinDown(p);
 p.until(()=>p.room()===pivot,300,'right');p.tick(10);p.stand(11);pivotDown(p);
 expect(p.crossed).toEqual(['r_coin','k_scale','r_coin','r_measure_pivot']);
});
test('all four cold physical face colliders block real attempts and allow ordinary dry return',()=>{
 const a=fixture(pivot,3.5,11,[{x:0,y:6,w:1,h:5}]);a.tick(70,'left');a.stand(11);pivotDown(a);
 const b=fixture(coin,55.5,28,[{x:59,y:23,w:1,h:5}]);b.tick(70,'right');b.stand(28);coinUp(b);
 const c=fixture(coin,3.5,11,[{x:0,y:6,w:1,h:5}]);c.tick(70,'left');c.stand(11);coinDown(c);
 const d=fixture(scale,26.5,113,[{x:29,y:108,w:1,h:5}]);d.tick(70,'right');d.stand(113);d.fine(25.5,113);
});
test('actual ordinary loaded cage crest to white shelf, lower position misses and dry recovery',()=>{
 const a=fixture(coin,32.5,28,[],false,[L.cageRest]);a.fine(29.5,28);a.jump(25.5,26);a.stand(26);a.fine(24.5,26);
 const b=fixture(coin,16.5,21,[],false,[L.cageTop]);b.jump(11.5,18);b.stand(18);console.info('white crest',b.status());
 const c=fixture(coin,19.5,23,[],false,[[19,22,23]]);c.tick(24,'left','jump');c.tick(1,'left');c.until(()=>c.player.onGround&&c.feet()===31,120,'left');
 console.info('early physical catch',c.status());const t=c.ticks();c.fine(27.5,31);c.jump(27.5,29);c.jump(31.5,28);expect(c.ticks()-t).toBeLessThan(240);
});
function scaleRide(from:number,feet:number){
 const {map}=parseRoom(scale),p=new Player(),h=new TestHost(map,[]),play={map,player:p,time:0} as Play;
 const [x,y,dy,period]=SCALE_LAYOUT.platforms[2],lift=new MovingPlatform(play,x,y,5,0,dy,period);
 p.place(from*TILE-p.body.w/2,feet*TILE-p.body.h);
 const f=()=>p.bottom/TILE,cx=()=>p.cx/TILE,st=()=>[play.time,cx(),f(),p.body.vy,lift.y/TILE,lift.solid.dy,p.onGround];
 const tick=(n:number,...keys:Action[])=>{for(let i=0;i<n;i++){h.input.feed(mask(...keys));p.update(h);play.time++;lift.t=play.time;lift.update(play);
   if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw Error('embedded '+st());
   if(h.events.some(e=>e==='hazard'||e==='deep'||e==='drown'))throw Error('unsafe '+st());
 }};
 const until=(stop:()=>boolean,n:number,...keys:Action[])=>{let i=0;for(;i<n&&!stop();i++)tick(1,...keys);expect(stop(),JSON.stringify(st())).toBe(true);return i;};
 const fine=(to:number,floor?:number)=>{for(let i=0;i<250;i++){
   if(Math.abs(cx()-to)<.125&&p.onGround&&(floor===undefined||f()===floor)){tick(4);return;}
   tick(1,...Math.abs(cx()-to)<.125?[]:[cx()<to?'right' as const:'left' as const]);
 }throw Error('fine '+st());};
 return {p,h,play,lift,cx,f,st,tick,until,fine};
}
test('real old native Scale cage disembarks onto the new middle bay and boards the descending cage back',()=>{
 const a=scaleRide(17.5,158);a.tick(4);
 a.until(()=>a.lift.y/TILE<=116,500);expect(a.p.bottom).toBe(a.lift.y);console.info('old native upward depart',a.st());
 a.tick(1,'right','jump');a.until(()=>a.cx()>=20.5,65,'right','jump');a.until(()=>a.p.onGround&&a.f()===113,100);a.fine(25.5,113);console.info('actual bay arrival',a.st());
 a.fine(19.5,113);
 a.until(()=>a.lift.solid.dy>0&&a.lift.y/TILE>=111,950);console.info('old descending approach',a.st());
 a.until(()=>a.cx()<=16.5,70,'left');a.until(()=>a.p.bottom===a.lift.y&&a.p.onGround,150);console.info('reboard',a.st());
 a.until(()=>a.lift.y/TILE===158,600);expect(a.f()).toBe(158);
 expect(a.h.events.filter(e=>e==='hazard'||e==='deep')).toEqual([]);
});
test('same middle bay can board the original ascending native cage and ride safely to the next old landing',()=>{
 const a=scaleRide(25.5,113);a.tick(4);a.fine(19.5,113);
 a.until(()=>a.lift.solid.dy<0&&a.lift.y/TILE<=119,500);console.info('ascending board approach',a.st());
 a.until(()=>a.cx()<=16.5,70,'left');a.until(()=>a.p.bottom===a.lift.y&&a.p.onGround,150);console.info('ascending actual reboard',a.st());
 a.until(()=>a.lift.y/TILE===75,600);expect(a.f()).toBe(75);
});
test('all five original native cage trajectories still carry complete cycles in linked Scale',()=>{
 for(const [x,y,dy,cycle] of SCALE_LAYOUT.platforms){
  for(const offset of x===69?[2.5,4.35]:[2.5]){
   const {map}=parseRoom(scale),p=new Player(),h=new TestHost(map,[]),play={map,player:p,time:0} as Play;
   const lift=new MovingPlatform(play,x,y,5,0,dy,cycle);
   p.place((x+offset)*TILE-p.body.w/2,lift.y-p.body.h);
   for(let i=1;i<=cycle;i++){play.time=i;h.input.feed(0);p.update(h);lift.t=i;lift.update(play);
     expect(p.bottom,`shaft x${x} cycle frame ${i}`).toBe(lift.y);if(i===cycle/2)expect(p.bottom/TILE).toBe(y+dy);}
   expect(p.bottom/TILE).toBe(y);expect(h.events.some(e=>e==='hazard'||e==='deep')).toBe(false);
  }
 }
});
test('missed leap can return to the already loaded actual cage rest from catch using ordinary movement only',()=>{
 const p=fixture(coin,10.5,31,[],false,[L.cageRest]);const t=p.ticks();
 p.fine(26.5,31);p.jump(26.5,29);p.jump(25.5,26);p.fine(24.5,26);
 console.info('rest retry ticks',p.ticks()-t);expect(p.ticks()-t).toBeLessThan(240);
});
test('real original descending cage also disembarks at the new bay without any change of speed',()=>{
 const a=scaleRide(17.5,158);a.tick(4);
 a.until(()=>a.lift.solid.dy>0&&a.lift.y/TILE>=110,1000);expect(a.p.bottom).toBe(a.lift.y);
 console.info('descending native depart',a.st());a.tick(1,'right','jump');a.until(()=>a.cx()>=20.5,65,'right','jump');a.until(()=>a.p.onGround&&a.f()===113,120);a.fine(25.5,113);
 expect(a.f()).toBe(113);
});
