import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeUndergroundPool} from '../src/world/expedition-underground-pool';
import {makeGlowGrotto} from '../src/world/expedition-glow';
import {makeFannGlass} from '../src/world/expedition-fann-glass';
import {FANN_GLASS_LAYOUT as L,FANN_GLASS_ROOM,FANN_GLASS_MASK,FANN_GLASS_ENTRY_GATE,FANN_GLASS_EXIT_GATE,isAuthoredFannGlass} from '../src/world/glass-route';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const glow=makeGlowGrotto(true),pool=makeUndergroundPool(true),glass=makeFannGlass(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[glow,pool,glass].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,swim=false,closed:Collider[]=[],transfer=false,double=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,[...(swim?['swim' as const]:[]),...(double?['double' as const]:[])]);let room=def,ticks=0,low=600;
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
        if(room===pool&&p.cy>=17*TILE&&p.cx>=43*TILE&&p.cx<47*TILE)next=glass;
        else if(room===glass&&p.bottom<0)next=pool;
        else if(room===glass&&p.y>glass.h*17*TILE)next=glow;
        else if(room===glow&&p.bottom<0)next=glass;
      }
      if(next){
        const up=p.bottom<0,nx=p.x+(room.x-next.x)*30*TILE;
        if(up){const boundary=next===pool?17*TILE:next.h*17*TILE;p.place(nx,boundary-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}else p.place(nx,1);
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
function dive(p:Traveller){
 p.until(()=>p.cx()>=40.2,150,'right');
 p.until(()=>p.cy()>=30.6,100,'down');p.tick(8,'down');expect(p.headClear()).toBe(false);expect(p.player.air).toBeLessThan(600);
 for(let i=0;i<200;i++){if(Math.abs(p.cx()-40.75)<.15&&Math.abs(p.player.body.vx)<.2)break;p.tick(1,'down',...(p.cx()<40.6?['right' as const]:p.cx()>40.9?['left' as const]:[]));}
 expect(Math.abs(p.cx()-40.75)).toBeLessThan(.15);
 p.until(()=>p.player.inWater&&p.headClear()&&p.feet()<=29.5625,100,'up');p.tick(1,'right');
 expect(p.player.inWater).toBe(true);expect(p.headClear()).toBe(true);
 p.tick(1,'right','jump');expect(p.h.events.filter(x=>x==='jump')).toHaveLength(1);
}
function clearLip(p:Traveller){p.until(()=>p.cx()>=42.3125,50,'right','jump');p.tick(1,'right');expect(p.player.x).toBeGreaterThanOrEqual(42*TILE);expect(p.player.inWater).toBe(false);}
function dryRead(p:Traveller){p.until(()=>p.player.onGround&&p.feet()===25,90,'right','jump');p.fine(48.5,25);p.stand(25);expect(p.player.air).toBe(600);}
function recover(p:Traveller){
 const t=p.ticks();p.until(()=>p.player.inWater,100);
 // Re-enter the same actual basin and surface along the dry left bank.
 p.until(()=>p.cx()<=34.5,160,'left','up');p.until(()=>p.player.inWater&&p.headClear(),100,'up');
 p.tick(1,'left','jump');p.until(()=>p.cx()<=32.5,60,'left','jump');p.until(()=>p.player.onGround&&p.feet()===29&&!p.player.inWater,100);p.fine(31.5,29);p.stand(29);
 console.info('wet retry',p.ticks()-t,p.status());expect(p.ticks()-t).toBeLessThan(240);
}
test('207 exact secret mask, old neighbors and physical gate mouths preserve prior wet/heart/fresco/cache',()=>{
 expect([glass.id,glass.secret,glass.footprint,isAuthoredFannGlass(glass)]).toEqual([FANN_GLASS_ROOM,true,FANN_GLASS_MASK,true]);
 for(const r of [pool,glass,glow])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(glass))for(let i=0;i<b.length;i++){const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);expect(glass.rows[y]![x]).toBe((y===0&&x>=43&&x<=46||y===33&&x>=13&&x<=16)?'.':'#');}
 for(const [r,x,y,flag] of [[pool,43,16,FANN_GLASS_ENTRY_GATE],[glass,43,0,FANN_GLASS_ENTRY_GATE],[glass,13,33,FANN_GLASS_EXIT_GATE],[glow,73,0,FANN_GLASS_EXIT_GATE]] as const)
  expect(r.ents?.filter(e=>e.x===x&&e.y===y&&e.flag===flag)).toEqual([{type:'gate',x,y,w:4,h:1,flag,style:'stone'}]);
 for(const [old,next,oldPool] of [[makeUndergroundPool(),pool,true],[makeGlowGrotto(),glow,false]] as const){
  expect(next.ents?.filter(e=>e.flag!==FANN_GLASS_ENTRY_GATE&&e.flag!==FANN_GLASS_EXIT_GATE)).toEqual(old.ents);
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])expect(oldPool?(x>=43&&x<=46&&y>=11&&y<=16):(x>=73&&x<=76&&y<=8)).toBe(true);
 }
 for(let y=29;y<=32;y++){expect(glass.rows[y]!.slice(34,47)).toBe('~'.repeat(13));expect([glass.rows[y]![33],glass.rows[y]![47]]).toEqual(['#','#']);}
 expect(glass.rows[33]!.slice(34,47)).toBe('#'.repeat(13));
 for(const [x,y] of [L.control,L.read,L.start])expect([glass.rows[y-1]![x],glass.rows[y]![x],glass.rows[y+1]![x]]).toEqual(['.','.','#']);
});
test('actual submerged dive, genuine surface jump, fully cleared lip, delayed owned Double and hard shelf',()=>{
 const p=fixture(glass,31.5,29,true,[],false,true);dive(p);clearLip(p);p.tick(1,'right','jump');expect(p.h.events.filter(x=>x==='djump')).toHaveLength(1);dryRead(p);console.info('success',p.status());
});
test('actual early second hits low lip; late second or no second misses high shelf; all return to dry entrance',()=>{
 for(const when of ['early','late','none'] as const){
  const p=fixture(glass,31.5,29,true,[],false,true);dive(p);
  if(when==='early'){
   p.until(()=>!p.player.inWater&&p.cx()>=41,50,'right','jump');p.tick(1,'right');expect(p.player.x).toBeLessThan(42*TILE);p.tick(1,'right','jump');expect(p.h.events.filter(x=>x==='djump')).toHaveLength(1);p.tick(17,'right','jump');
  }else{
   clearLip(p);p.until(()=>p.feet()>=28.75,40,'right');
   if(when==='late'){p.tick(1,'right','jump');expect(p.h.events.filter(x=>x==='djump')).toHaveLength(1);p.tick(24,'right','jump');}
  }
  expect(p.feet()).not.toBe(25);recover(p);
 }
});
function poolApproach(p:Traveller){p.fine(20.2,11);p.jump(25.5,11);p.fine(44.5,11);}
function glassDown(p:Traveller){p.fine(55.5,11);for(const f of [14,17,20,22])p.drop(f);p.fine(14.5,22);for(const f of [25,28,31])p.drop(f);}
function glassUp(p:Traveller){p.fine(14.5,31);for(const f of [28,25,22])p.jump(14.5,f);p.fine(55.5,22);for(const f of [20,17,14,11])p.jump(55.5,f);p.fine(44.5,11);for(const f of [8,6,3])p.jump(44.5,f);}
test('actual dry old Pool start via all four authored physical thresholds and ordinary reciprocal return',()=>{
 const p=fixture(pool,5.5,11,true,[],true,true);
 poolApproach(p);p.drop(13);p.drop(15);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===glass,70);p.until(()=>p.player.onGround&&p.feet()===3,100);p.stand(3);
 for(const f of [6,8,11])p.drop(f);glassDown(p);
 p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===glow,70);p.until(()=>p.player.onGround&&p.feet()===3,100);p.stand(3);
 for(const f of [6,8,11])p.drop(f);p.fine(79.5,11);
 p.fine(74.5,11);for(const f of [8,6,3])p.jump(74.5,f);
 p.until(()=>p.room()===glass,55,'jump');p.until(()=>p.player.onGround&&p.feet()===31,90);p.stand(31);glassUp(p);
 p.until(()=>p.room()===pool,55,'jump');p.until(()=>p.player.onGround&&p.feet()===11,90);p.stand(11);
 p.fine(25.5,11);p.jump(20.5,11);p.fine(5.5,11);expect(p.crossed).toEqual(['k_glass','k_glow','k_glass','k_pool']);
});
test('cold all four exact physical shutters catch actual input with dry ordinary escape',()=>{
 const a=fixture(pool,44.5,15,false,[{x:43,y:16,w:4,h:1}]);
 a.tick(2);a.tick(1,'down','jump');a.until(()=>a.player.onGround&&a.feet()===16,60);a.jump(44.5,13);a.jump(44.5,11);
 const b=fixture(glass,44.5,3,false,[{x:43,y:0,w:4,h:1}]);b.tick(30,'jump');b.until(()=>b.player.onGround&&b.feet()===3,90);b.drop(6);b.drop(8);b.drop(11);
 const c=fixture(glass,14.5,31,false,[{x:13,y:33,w:4,h:1}]);c.tick(2);c.tick(1,'down','jump');c.until(()=>c.player.onGround&&c.feet()===33,60);c.jump(14.5,31);c.jump(14.5,28);
 const d=fixture(glow,74.5,3,false,[{x:73,y:0,w:4,h:1}]);d.tick(30,'jump');d.until(()=>d.player.onGround&&d.feet()===3,90);d.drop(6);d.drop(8);d.drop(11);
});
test('discovered dry Grotto side permits same ordinary reciprocals without Swim or Double; dry bypass reaches upper support',()=>{
 const p=fixture(glow,79.5,11,false,[],true);
 p.fine(74.5,11);for(const f of [8,6,3])p.jump(74.5,f);p.until(()=>p.room()===glass,55,'jump');p.until(()=>p.player.onGround&&p.feet()===31,90);glassUp(p);
 for(const f of [6,8,11])p.drop(f);p.fine(49.5,11);glassDown(p);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===glow,70);p.until(()=>p.player.onGround&&p.feet()===3,90);p.stand(3);
 for(const f of [6,8,11])p.drop(f);p.fine(79.5,11);
 expect(p.crossed).toEqual(['k_glass','k_glow']);expect(p.low()).toBe(600);
});
test('actual dry from upper collar to dive control and safe ordinary ascent before local proof',()=>{
 const p=fixture(glass,49.5,11,false);
 p.fine(55.5,11);for(const f of [14,17,20,22])p.drop(f);p.fine(28.5,22);for(const f of [25,27,29])p.drop(f);p.fine(31.5,29);
 p.fine(28.5,29);for(const f of [27,25,22])p.jump(28.5,f);p.fine(55.5,22);for(const f of [20,17,14,11])p.jump(55.5,f);p.fine(49.5,11);p.stand(11);
});
