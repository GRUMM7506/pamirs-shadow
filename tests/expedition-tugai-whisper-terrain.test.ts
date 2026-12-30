import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeReedSea} from '../src/world/expedition-reed-sea';
import {makeTugaiCamp} from '../src/world/expedition-tugai-camp';
import {makeTugaiSwamp} from '../src/world/expedition-tugai-swamp';
import {makeTugaiWhisper} from '../src/world/expedition-tugai-whisper';
import {TUGAI_WHISPER_LAYOUT as L,TUGAI_WHISPER_ROOM,TUGAI_WHISPER_MASK,TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_EXIT_GATE,TUGAI_WHISPER_CAMP_GATE,isAuthoredTugaiWhisper} from '../src/world/whisper-route';
import type {Ability} from '../src/game/player';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const reed=makeReedSea(true,true,true,true),camp=makeTugaiCamp(true,true,true,true),swamp=makeTugaiSwamp(true,true,true,true),whisper=makeTugaiWhisper(true,true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[reed,camp,swamp,whisper].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
        if(room===reed&&p.cx>150*TILE){next=whisper;dir='r';}
        else if(room===whisper&&p.cx<0){next=reed;dir='l';}
        else if(room===whisper&&p.y>34*TILE){next=swamp;dir='d';}
        else if(room===swamp&&p.bottom<0){next=whisper;dir='u';}
        else if(room===camp&&p.cy>17*TILE&&p.cx<30*TILE){next=whisper;dir='d';}
        else if(room===whisper&&p.bottom<0){next=camp;dir='u';}
      }
      if(next&&dir){
        let nx=p.x+(room.x-next.x)*30*TILE,ny=p.y+(room.y-next.y)*17*TILE;
        const vx=p.body.vx,vy=p.body.vy;
        if(dir==='l')nx=next.w*30*TILE-p.body.w-1;
        if(dir==='r')nx=1;
        if(dir==='d')ny=1;
        if(dir==='u')ny=(next===camp?17:next.h*17)*TILE-p.body.h-2;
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
function up(p:Traveller,fs:number[]){for(const f of fs)p.jump(14.5,f);}
test('211 secret geometry: all six true exact mouths, prior entities and untouched tiles preserved',()=>{
 expect([whisper.id,whisper.secret,whisper.footprint,isAuthoredTugaiWhisper(whisper)]).toEqual([TUGAI_WHISPER_ROOM,true,TUGAI_WHISPER_MASK,true]);
 for(const r of [reed,camp,swamp,whisper])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(whisper))for(let i=0;i<b.length;i++){
  const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
  expect(whisper.rows[y]![x]).toBe((x===0&&y>=6&&y<=10||(y===0||y===33)&&x>=13&&x<=16)?'.':'#');
 }
 for(const [r,x,y,w,h,flag] of [[reed,149,40,1,5,TUGAI_WHISPER_ENTRY_GATE],[whisper,0,6,1,5,TUGAI_WHISPER_ENTRY_GATE],[camp,13,16,4,1,TUGAI_WHISPER_CAMP_GATE],[whisper,13,0,4,1,TUGAI_WHISPER_CAMP_GATE],[whisper,13,33,4,1,TUGAI_WHISPER_EXIT_GATE],[swamp,13,0,4,1,TUGAI_WHISPER_EXIT_GATE]] as const)
  expect(r.ents?.filter(e=>e.x===x&&e.y===y&&e.flag===flag)).toEqual([{type:'gate',x,y,w,h,flag,style:'stone'}]);
 for(const [old,next] of [[makeReedSea(true,true,true),reed],[makeTugaiCamp(true,true,true),camp],[makeTugaiSwamp(true,true,true),swamp]] as const){
  expect(next.ents?.filter(e=>!([TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_EXIT_GATE,TUGAI_WHISPER_CAMP_GATE] as readonly string[]).includes(String(e.flag)))).toEqual(old.ents);
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x])
   expect(next===reed?x>=147&&x<=149&&y>=40&&y<=44:next===camp?x>=13&&x<=16&&y>=11&&y<=16:x>=13&&x<=16&&y<=8,x+'/'+y).toBe(true);
 }
 for(const [x,y] of [L.start,L.root,L.fence])expect([whisper.rows[y-1]![x],whisper.rows[y]![x],whisper.rows[y+1]![x]]).toEqual(['.','.','#']);
 expect(whisper.rows[12]!.slice(39,42)).toBe('###');expect(whisper.rows[13]!.slice(39,42)).toBe('~~~');expect(whisper.rows[16]!.slice(33,50)).toBe('#'.repeat(17));
 expect(camp.rows[15]!.slice(13,17)).toBe('====');expect(whisper.rows[32]!.slice(13,17)).toBe('====');
});
test('actual dry shaft six old and new warm physical crossings, dry ordinary no-kit retreat',()=>{
 const p=fixture(reed,146.5,28,['double','swim'],[],true);
 p.fine(141.5,28);down(p,[31,34,37,40,43]);p.fine(145.5,43);
 p.until(()=>p.cx()>=147.5,80,'right');p.until(()=>p.player.onGround&&p.feet()===45,80);
 p.until(()=>p.room()===whisper,80,'right');p.tick(10);p.stand(11);p.fine(23.5,11);p.stand(11);
 p.fine(14.5,11);down(p,[14,17,20,23,26,29,32]);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===swamp,80);p.until(()=>p.player.onGround&&p.feet()===3,90);
 down(p,[6,8,11]);p.fine(14.5,11);up(p,[8,6,3]);p.until(()=>p.room()===whisper,65,'jump');p.until(()=>p.player.onGround&&p.feet()===32,80);
 up(p,[29,26,23,20,17,14,11,8,6,3]);p.until(()=>p.room()===camp,65,'jump');p.until(()=>p.player.onGround&&p.feet()===11,80);p.fine(24.5,11);p.stand(11);
 p.fine(14.5,11);down(p,[13,15]);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===whisper,80);p.until(()=>p.player.onGround&&p.feet()===3,90);down(p,[6,8,11]);
 p.until(()=>p.room()===reed,150,'left');p.tick(10);p.stand(45);
 p.fine(147.5,45);p.tick(2);p.until(()=>p.feet()<=42.95,45,'jump');p.until(()=>p.cx()<=145.5,55,'left','jump');p.until(()=>p.player.onGround&&p.feet()===43,80);p.fine(141.5,43);
 for(const f of [40,37,34,31,28])p.jump(141.5,f);
 p.fine(146.5,28);p.stand(28);expect(p.crossed).toEqual(['t_whisper','t_swamp','t_whisper','t_camp','t_whisper','t_reeds']);
});
test('no-kit receipt-side dry shaft traverses from actual Swamp walkway and returns',()=>{
 const p=fixture(swamp,20.5,11,[],[],true);p.fine(14.5,11);up(p,[8,6,3]);p.until(()=>p.room()===whisper,65,'jump');p.until(()=>p.player.onGround&&p.feet()===32,80);up(p,[29,26,23,20,17,14,11]);p.fine(23.5,11);p.fine(14.5,11);down(p,[14,17,20,23,26,29,32]);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===swamp,80);p.until(()=>p.player.onGround&&p.feet()===3,90);down(p,[6,8,11]);p.fine(20.5,11);expect(p.low()).toBe(600);
});
test('physical cold mouths catch ordinary retreats on all six faces',()=>{
 const a=fixture(reed,147.5,45,[],[{x:149,y:40,w:1,h:5}]);a.tick(65,'right');a.stand(45);
 const b=fixture(whisper,3.5,11,[],[{x:0,y:6,w:1,h:5}]);b.tick(65,'left');b.stand(11);
 const c=fixture(whisper,14.5,32,[],[{x:13,y:33,w:4,h:1}]);c.drop(33);up(c,[32,29]);
 const d=fixture(swamp,14.5,3,[],[{x:13,y:0,w:4,h:1}]);d.tick(30,'jump');d.until(()=>d.player.onGround&&d.feet()===3,90);down(d,[6,8,11]);
 const e=fixture(camp,14.5,15,[],[{x:13,y:16,w:4,h:1}]);e.drop(16);up(e,[13,11]);
 const f=fixture(whisper,14.5,3,[],[{x:13,y:0,w:4,h:1}]);f.tick(30,'jump');f.until(()=>f.player.onGround&&f.feet()===3,90);down(f,[6,8,11]);
});
test('native supported walkway and genuine far-side submerged passage, ordinary and low-air recovery at the dry fence',()=>{
 for(const wait of [0,400]){
 const p=fixture(whisper,23.5,11,['double','swim']);
 p.tick(48);p.stand(11);p.fine(30.5,11);p.jump(30.5,8);p.fine(31.5,8);p.jump(34.5,6);
 p.until(()=>p.cx()>=51.5,150,'right');p.until(()=>p.player.onGround&&p.feet()===8,90);p.fine(51.5,8);p.drop(11);p.fine(50.5,11);
 p.until(()=>p.cx()<=46.5,100,'left');p.until(()=>p.player.inWater&&!p.headClear()&&p.cy()>=14.3,100,'down');p.tick(5,'down');console.info('far wet',p.status());
 expect(p.player.inWater&&!p.headClear()).toBe(true);expect(p.cx()).toBeGreaterThan(44);if(wait)p.tick(wait,'down');
 p.until(()=>p.cx()<=35,160,'down','left');console.info('under partition',p.status());expect(p.player.inWater&&!p.headClear()).toBe(true);expect(p.player.x+p.player.body.w).toBeLessThan(39*TILE);
 p.until(()=>p.cx()<=34.5,90,'up','left');p.until(()=>p.player.inWater&&p.headClear()&&p.feet()<=11.5625,100,'up');
 console.info('surface',p.status());p.tick(1,'left');p.until(()=>p.cx()<=31.5,90,'left','jump');p.until(()=>p.player.onGround&&p.feet()===8,100);p.drop(11);p.fine(31.5,11);p.stand(11);expect(p.player.air).toBe(600);console.info('dry fence',p.status(),'low',p.low());if(wait)expect(p.low()).toBeLessThan(70);
 }
});
test('Swim-only actual Camp return uses dry treads independently of Double and old NPCs',()=>{
 const p=fixture(camp,24.5,11,['swim'],[],true);p.fine(14.5,11);down(p,[13,15]);p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===whisper,80);p.until(()=>p.player.onGround&&p.feet()===3,90);down(p,[6,8,11]);p.fine(23.5,11);p.fine(14.5,11);up(p,[8,6,3]);p.until(()=>p.room()===camp,65,'jump');p.until(()=>p.player.onGround&&p.feet()===11,80);p.fine(24.5,11);expect(p.low()).toBe(600);
});
test('early shallow traverse hits actual root partition; direct near dive has safe return but never crosses far side',()=>{
 const p=fixture(whisper,31.5,11,['double','swim']);p.until(()=>p.cx()>=34.5,90,'right');p.until(()=>p.player.inWater&&!p.headClear()&&p.cy()>=12.3,90,'down');
 // Try the shallow horizontal route against the root. Keep the head below
 // the water but above the actual root foot: the AABB cannot enter wood.
 for(let i=0;i<100;i++){
  if(p.cy()>12.2)p.tick(1,'right','up');else p.tick(1,'right','down');
 }
 expect(p.cx()).toBeLessThan(39);expect(p.player.x+p.player.body.w).toBeLessThanOrEqual(39*TILE);
 p.until(()=>p.cx()<=34.5,120,'left','up');p.until(()=>p.player.inWater&&p.headClear()&&p.feet()<=11.5625,100,'up');p.tick(1,'left');p.until(()=>p.cx()<=31.5,90,'left','jump');p.until(()=>p.player.onGround&&p.feet()===8,100);p.drop(11);p.fine(31.5,11);p.stand(11);expect(p.player.air).toBe(600);
});
