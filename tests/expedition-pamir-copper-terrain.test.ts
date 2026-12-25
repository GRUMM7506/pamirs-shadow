import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player,windGust} from '../src/game/player';
import {makeObservatoryShutter} from '../src/world/expedition-observatory-shutter';
import {makePamirReturnVane} from '../src/world/expedition-return-vane';
import {makePamirCopper} from '../src/world/expedition-pamir-copper';
import {PAMIR_COPPER_LAYOUT as L,PAMIR_COPPER_ROOM,PAMIR_COPPER_MASK,PAMIR_COPPER_ENTRY_GATE,PAMIR_COPPER_EXIT_GATE,isAuthoredPamirCopper,pamirCopperWind} from '../src/world/copper-route';
import {OBSERVATORY_SHUTTER_SHELTERS} from '../src/world/observatory-shutter-route';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const vane=makePamirReturnVane(true,true,true),shutter=makeObservatoryShutter(true,true),copper=makePamirCopper(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[vane,shutter,copper].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
      ticks++;h.blow=room===copper?pamirCopperWind(p.cx,p.cy,ticks):room===shutter&&!OBSERVATORY_SHUTTER_SHELTERS.some(([l,r,t])=>cx()>=l&&cx()<r&&cy()>t)&&!(cx()>=13&&cx()<17&&cy()>=28)?(room.wind??0)*windGust(ticks):0;h.input.feed(mask(...keys));p.update(h);low=Math.min(low,p.air);
      // Genuine threshold observations; translate the same body coordinate
      // to the physically adjacent room, never restart at a checkpoint.
      let next:RoomDef|undefined;
      if(transfer){
        if(room===shutter&&p.cy>=34*TILE&&p.cx>=13*TILE&&p.cx<17*TILE)next=copper;
        else if(room===copper&&p.bottom<0)next=shutter;
        else if(room===copper&&p.y>copper.h*17*TILE)next=vane;
        else if(room===vane&&p.bottom<0)next=copper;
      }
      if(next){
        const up=p.bottom<0,nx=p.x+(room.x-next.x)*30*TILE;
        if(up){const boundary=next===shutter?34*TILE:next.h*17*TILE;p.place(nx,boundary-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}else p.place(nx,1);
        room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
        if(up){const spot=ledgeOnMap(h.map,p.x,p.y,p.body.w,p.body.h,p.facing);if(spot){p.place(spot.x,spot.y);p.body.vx=0;p.body.vy=-1.5;}}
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
function takeHook(p:Traveller,phase:number){
 p.tick(phase-p.ticks());
 p.tick(1,'right','jump');
 p.until(()=>p.player.aimAnchor(p.h)!==null&&!p.player.onGround,60,'right','jump');
 const sample=pamirCopperWind(p.player.cx,p.player.cy,p.ticks()+1);
 expect(p.player.aimAnchor(p.h)).toEqual(p.h.anchors()[0]);
 p.tick(1,'right','dash');expect(p.player.state).toBe('hook');expect(p.h.events.filter(e=>e==='hook')).toHaveLength(1);
 p.until(()=>p.player.state==='normal',70,'right');
 expect([p.cx(),p.cy(),p.player.body.vy]).toEqual([34.5,24.5,-5]);
 p.until(()=>p.player.onGround,80,'right');console.info('hook result',phase,sample,p.ticks(),p.status());
 return sample;
}
function recoverWest(p:Traveller){
 const begin=p.ticks();
 if(p.feet()===29){p.until(()=>p.cx()<=38.5,150,'left');p.until(()=>p.player.onGround&&p.feet()===32,100);}
 if(p.feet()===32){p.fine(27.5,32);p.jump(27.5,30);p.fine(27.5,30);}
 p.tick(2);
 p.until(()=>p.feet()<=27.95,45,'jump');
 p.until(()=>p.cx()<=26.5,70,'left','jump');p.until(()=>p.player.onGround&&p.feet()===28,100);
 p.fine(24.5,28);p.stand(28);console.info('west recovery',p.ticks()-begin,p.status());expect(p.ticks()-begin).toBeLessThan(240);
}
test('209 exact secret four reciprocal collar faces preserve old station, return ring/window, old gate and all other terrain',()=>{
 expect([copper.id,copper.secret,copper.footprint,isAuthoredPamirCopper(copper)]).toEqual([PAMIR_COPPER_ROOM,true,PAMIR_COPPER_MASK,true]);
 for(const r of [shutter,copper,vane])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(copper))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(copper.rows[y]![x]).toBe((y===0||y===33)&&x>=13&&x<=16?'.':'#');}
 for(const [r,x,y,flag] of [[shutter,13,33,PAMIR_COPPER_ENTRY_GATE],[copper,13,0,PAMIR_COPPER_ENTRY_GATE],[copper,13,33,PAMIR_COPPER_EXIT_GATE],[vane,43,0,PAMIR_COPPER_EXIT_GATE]] as const)
  expect(r.ents?.filter(e=>e.x===x&&e.y===y&&e.flag===flag)).toEqual([{type:'gate',x,y,w:4,h:1,flag,style:'stone'}]);
 for(const [old,next,isShutter] of [[makeObservatoryShutter(true),shutter,true],[makePamirReturnVane(true,true),vane,false]] as const){
  expect(next.ents?.filter(e=>e.flag!==PAMIR_COPPER_ENTRY_GATE&&e.flag!==PAMIR_COPPER_EXIT_GATE)).toEqual(old.ents);
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
   expect(isShutter?(x>=13&&x<=16&&y>=28&&y<=33):(x>=43&&x<=46&&y<=8),x+'/'+y).toBe(true);
 }
 expect(copper.ents?.filter(e=>e.type==='anchor')).toEqual([{type:'anchor',x:34,y:24}]);
 for(const [r,x,y] of [[copper,...L.start],[copper,...L.control],[copper,...L.read],[vane,...L.vaneSafe]] as const)
  expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(copper.rows[21]![34]).toBe('#');expect(copper.rows[24]![34]).toBe('.');
 expect(copper.rows[32]!.slice(27,42)).toBe('#'.repeat(15));expect(copper.rows[28]!.slice(27,42)).toBe('.'.repeat(15));
});
test('real native lower Hook during genuine reverse gust opens physical landing window across broad phase range',()=>{
 for(const phase of [35,75]){
  const p=fixture(copper,26.125,28,true);
  expect(takeHook(p,phase)).toBeGreaterThan(.18);p.stand(27);p.fine(47.5,27);p.stand(27);
 }
});
test('actual late reverse and adverse native Hook land in lower catch; both retries return ordinarily',()=>{
 for(const phase of [120,180]){
  const p=fixture(copper,26.125,28,true),sample=takeHook(p,phase);
  expect(phase===120?sample>0:sample<0).toBe(true);expect([29,32]).toContain(p.feet());recoverWest(p);
 }
});
test('actual early adverse failed launch cannot enter native Hook range; catches safely',()=>{
 const p=fixture(copper,26.125,28,true);p.tick(200-p.ticks());p.tick(1,'right','jump');p.tick(32,'right','jump');
 expect(p.player.aimAnchor(p.h)).toBeNull();p.tick(1,'right','dash');p.until(()=>p.player.onGround,100,'right');
 expect([28,30,32]).toContain(p.feet());expect(p.h.events).not.toContain('hook');if(p.feet()!==28)recoverWest(p);
});
function downCopper(p:Traveller){p.fine(14.5,3);for(const f of [6,8,11,14,17,20,23,26,28])p.drop(f);}
function upCopper(p:Traveller){p.fine(14.5,31);for(const f of [28,26,23,20,17,14,11,8,6,3])p.jump(14.5,f);}
test('actual old Shutter grounded lawful start through reciprocal dry Copper and Vane, all four thresholds with no Hook',()=>{
 const p=fixture(shutter,4.5,28,false,[],true);
 p.fine(14.5,28);p.drop(31);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===copper,65);p.until(()=>p.player.onGround&&p.feet()===3,80);p.stand(3);
 downCopper(p);p.fine(24.5,28);p.fine(14.5,28);p.drop(31);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===vane,65);p.until(()=>p.player.onGround&&p.feet()===3,80);p.stand(3);
 for(const f of [6,8,11])p.drop(f);p.fine(49.5,11);
 p.fine(44.5,11);for(const f of [8,6,3])p.jump(44.5,f);
 p.until(()=>p.room()===copper,55,'jump');p.until(()=>p.player.onGround&&p.feet()===31,90);p.stand(31);upCopper(p);
 p.until(()=>p.room()===shutter,55,'jump');p.until(()=>p.player.onGround&&[28,31].includes(p.feet()),90);if(p.feet()===31)p.jump(14.5,28);p.stand(28);p.fine(4.5,28);
 expect(p.crossed).toEqual(['p_copper','p_return_vane','p_copper','p_star_shutter']);expect(p.low()).toBe(600);
});
test('cold all four physical hatches catch with ordinary dry retreat',()=>{
 const a=fixture(shutter,14.5,31,false,[{x:13,y:33,w:4,h:1}]);a.drop(33);a.jump(14.5,31);a.jump(14.5,28);
 const b=fixture(copper,14.5,3,false,[{x:13,y:0,w:4,h:1}]);b.tick(30,'jump');b.until(()=>b.player.onGround&&b.feet()===3,90);downCopper(b);
 const c=fixture(copper,14.5,31,false,[{x:13,y:33,w:4,h:1}]);c.drop(33);c.jump(14.5,31);c.jump(14.5,28);
 const d=fixture(vane,44.5,3,false,[{x:43,y:0,w:4,h:1}]);d.tick(30,'jump');d.until(()=>d.player.onGround&&d.feet()===3,90);for(const f of [6,8,11])d.drop(f);
});
test('far frame has ordinary dry lower access and retreat without a Hook or positive gust receipt',()=>{
 const p=fixture(copper,47.5,27,false);
 p.until(()=>p.cx()<=38.5,180,'left');p.until(()=>p.player.onGround&&p.feet()===32,100);
 recoverWest(p);
 p.fine(26.5,28);p.until(()=>p.cx()>=32.5,150,'right');p.until(()=>p.player.onGround&&p.feet()===32,100);
 p.fine(41.5,32);p.jump(41.5,29);p.fine(41.5,29);
 p.tick(2);p.until(()=>p.feet()<=26.95,45,'jump');
 p.until(()=>p.cx()>=42.5,70,'right','jump');p.until(()=>p.player.onGround&&p.feet()===27,100);
 p.fine(47.5,27);p.stand(27);expect(p.h.events).not.toContain('hook');
});
