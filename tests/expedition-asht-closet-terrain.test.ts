import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeAshtSalt} from '../src/world/expedition-asht-salt';
import {makeHomeStairs} from '../src/world/expedition-home-stairs';
import {makeAshtCloset} from '../src/world/expedition-asht-closet';
import {ASHT_CLOSET_LAYOUT as L,ASHT_CLOSET_MASK,ASHT_CLOSET_ROOM,ASHT_CLOSET_ENTRY_GATE,ASHT_CLOSET_EXIT_GATE,isAuthoredAshtCloset} from '../src/world/asht-closet-route';
import {ASHT_SALT_LAYOUT as A,ASHT_SALT_PURSE,ASHT_SALT_VESSEL} from '../src/world/asht-salt-route';
import {MOVE} from '../src/config';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {ledgeOnMap} from '../src/world/ledge';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const salt=makeAshtSalt(true,true,true),stairs=makeHomeStairs(true,true,true),closet=makeAshtCloset(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[salt,stairs,closet].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,swim=false,closed:Collider[]=[],transfer=false,dash=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,[...(swim?['swim' as const]:[]),...(dash?['dash' as const]:[])]);let room=def,ticks=0,low=600;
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
        if(room===stairs&&p.bottom<0)next=closet;
        else if(room===closet&&p.y>closet.h*17*TILE)next=stairs;
        else if(room===closet&&p.bottom<0)next=salt;
        else if(room===salt&&p.y>salt.h*17*TILE)next=closet;
      }
      if(next){
        const up=p.bottom<0,nx=p.x+(room.x-next.x)*30*TILE;
        if(up){p.place(nx,next.h*17*TILE-p.body.h-2);p.body.vy=Math.min(p.body.vy,-MOVE.jumpVel*1.25);}else p.place(nx,1);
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
test('204 exact secret mask and two reciprocally guarded dry apertures; old cache and old hook unchanged',()=>{
 expect([closet.id,closet.secret,closet.footprint,isAuthoredAshtCloset(closet)]).toEqual([ASHT_CLOSET_ROOM,true,ASHT_CLOSET_MASK,true]);
 for(const r of [stairs,closet,salt])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(closet))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(closet.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16||y===33&&x>=43&&x<=46?'.':'#');
 }
 for(const [r,x,y,flag] of [[stairs,13,0,ASHT_CLOSET_ENTRY_GATE],[closet,43,33,ASHT_CLOSET_ENTRY_GATE],[closet,13,0,ASHT_CLOSET_EXIT_GATE],[salt,13,50,ASHT_CLOSET_EXIT_GATE]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,flag]]);
 for(const [r,x,y] of [[closet,...L.start],[closet,...L.hinge],[closet,...L.light],[closet,...L.chest],[salt,...L.saltSafe],[stairs,12,10]] as const)expect([r.rows[y-1]![x],r.rows[y]![x],r.rows[y+1]![x]]).toEqual(['.','.','#']);
 const oldS=makeHomeStairs(true,true),oldA=makeAshtSalt(true,true);
 for(const [old,next,isStairs] of [[oldS,stairs,true],[oldA,salt,false]] as const){
   expect(next.ents?.filter(e=>e.flag!==ASHT_CLOSET_ENTRY_GATE&&e.flag!==ASHT_CLOSET_EXIT_GATE)).toEqual(old.ents);
   for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++)if(old.rows[y]![x]!==next.rows[y]![x]){
     expect(isStairs?(x>=13&&x<=16&&y<=6||x>=14&&x<=16&&y===8):(x>=3&&x<=20&&y>=47&&y<=48||x>=13&&x<=16&&y>=49||x>=3&&x<=6&&y>=28&&y<=48),`${next.id} ${x}/${y}`).toBe(true);
   }
 }
 for(const key of [ASHT_SALT_PURSE,ASHT_SALT_VESSEL])expect(salt.ents?.find(e=>e.key===key)).toEqual(oldA.ents?.find(e=>e.key===key));
 for(let x=13;x<=22;x++)expect(salt.rows[46]![x]).toBe('#');
 for(let y=31;y<=46;y++)expect(salt.rows[y]![7]).toBe('#');
 for(let y=A.blind[1];y<=A.blind[3];y++)expect(salt.rows[y]!.slice(A.blind[0],A.blind[2]+1)).toEqual(oldA.rows[y]!.slice(A.blind[0],A.blind[2]+1));
 for(let y=22;y<=25;y++)expect(closet.rows[y]!.slice(18,22)).toBe('....');
 expect(closet.rows[26]!.slice(18,22)).toBe('~~~~');
});
function oldBellToShoulder(p:Traveller){
 p.until(()=>p.cx()<=49.5,100,'left');p.until(()=>p.cy()>=9.6,100,'down');p.until(()=>p.cx()<=21.5,350,'left');
 p.until(()=>p.cy()<=6.8,120,'up');p.until(()=>p.cx()<=19.5,100,'left','up');p.until(()=>p.player.onGround&&p.feet()===8&&!p.player.inWater,100);p.walk(12.5);p.stand(11);
}
function riseStairs(p:Traveller){p.fine(15.5,11);p.jump(15.5,8);p.jump(15.5,6);p.jump(14.5,3);}
function riseShore(p:Traveller){p.fine(54.5,31);p.jump(54.5,28);p.jump(54.5,26);p.tick(2);p.until(()=>p.feet()<=23.95,45,'jump');p.until(()=>p.cx()<=50.5,60,'left','jump');p.until(()=>p.player.onGround&&p.feet()===24,90);p.fine(48.5,24);}
function riseChest(p:Traveller){p.fine(23.5,24);p.jump(22.5,21);p.fine(20.5,21);}
function upward(p:Traveller,r:RoomDef,f:number){p.tick(2);p.until(()=>p.room()===r,100,'jump');p.tick(70);p.stand(f);}
function downward(p:Traveller,r:RoomDef,f:number){p.tick(2);p.tick(1,'down','jump');p.until(()=>p.room()===r,100,'down','jump');p.tick(70);p.stand(f);}
test('native old lawful dry bell through its own water to secret dry roof, both old and new real seams',()=>{
 const p=fixture(stairs,52.5,8,true,[],true);oldBellToShoulder(p);riseStairs(p);upward(p,closet,31);p.fine(53.5,31);
 riseShore(p);riseChest(p);p.fine(14.5,21);for(const f of [18,15,12,9,6,3])p.jump(14.5,f);
 upward(p,salt,49);p.fine(18.5,49);p.fine(5.5,49);for(const f of [46,43,40,37,34,31])p.jump(5.5,f);p.fine(8.5,31);
 p.fine(5.5,31);for(const f of [34,37,40,43,46,49])p.drop(f);p.fine(14.5,49);downward(p,closet,3);
 for(const f of [6,9,12,15,18,21])p.drop(f);p.fine(14.5,21);
 p.jump(20.5,21);p.until(()=>p.cx()>=24.5,100,'right');p.until(()=>p.player.onGround&&p.feet()===24,100);
 p.until(()=>p.cx()>=55.5,350,'right');p.until(()=>p.player.onGround&&p.feet()===26,100);p.drop(28);p.drop(31);
 p.fine(44.5,31);downward(p,stairs,3);for(const f of [6,8,11])p.drop(f);p.fine(12.5,11);
 expect(p.crossed).toEqual(['a_closet','a_salt','a_closet','l_home_stairs']);
});
function submergedToBell(p:Traveller){
 p.fine(42.5,31);p.until(()=>p.cx()<=39.5,80,'left','down');
 for(let i=0;i<330&&p.cx()>20.5;i++){if(p.cy()<28.4)p.tick(1,'left','down');else if(p.cy()>29.3)p.tick(1,'left','up');else p.tick(1,'left');}
 expect(p.cx(),p.status()).toBeLessThanOrEqual(20.5);expect(p.player.swimming,p.status()).toBe(true);
 expect(p.headClear(),p.status()).toBe(false);p.tick(1);console.info('real submerged',p.status());
}
function bellUp(p:Traveller){
 p.until(()=>p.headClear(),80,'up');p.until(()=>p.player.air===600,200,'up');console.info('head clear full',p.status());
}
function bellReturn(p:Traveller){
 p.until(()=>p.cy()>=28.4,100,'down');
 for(let i=0;i<350&&p.cx()<41.5;i++){if(p.cy()<28.4)p.tick(1,'right','down');else if(p.cy()>29.3)p.tick(1,'right','up');else p.tick(1,'right');}
 expect(p.cx(),p.status()).toBeGreaterThanOrEqual(41.5);
 p.until(()=>p.player.onGround&&!p.player.inWater&&p.feet()===31,100);p.fine(54.5,31);
}
test('actual submerged route under chest and pure geometry dry head-clear refuge at critically low air; genuine return',()=>{
 const p=fixture(closet,53.5,31,true);submergedToBell(p);
 p.until(()=>p.player.air<=45,700,'down');const low=p.player.air;expect(low).toBeGreaterThan(0);console.info('low before rise',p.status());
 bellUp(p);expect(p.low()).toBeGreaterThan(0);bellReturn(p);riseShore(p);riseChest(p);
 p.fine(20.5,21);expect(p.player.air).toBe(600);p.stand(21);
 expect(p.h.events.filter(e=>e==='drown')).toEqual([]);
});
test('Light-only dry bypass reaches chest/roof and returns to lower entry without ever swimming',()=>{
 const p=fixture(closet,53.5,31,false);riseShore(p);riseChest(p);p.fine(14.5,21);for(const f of [18,15,12,9,6,3])p.jump(14.5,f);
 for(const f of [6,9,12,15,18,21])p.drop(f);p.jump(20.5,21);p.until(()=>p.cx()>=24.5,100,'right');p.until(()=>p.player.onGround&&p.feet()===24,100);p.until(()=>p.cx()>=55.5,350,'right');p.until(()=>p.player.onGround&&p.feet()===26,100);p.drop(28);p.drop(31);p.fine(44.5,31);
 expect(p.low()).toBe(600);
});
test('cold gates physically stop four actual face attempts and allow dry ordinary recovery',()=>{
 const a=fixture(stairs,14.5,3,false,[{x:13,y:0,w:4,h:1}]);a.tick(70,'jump');a.stand(3);
 const b=fixture(closet,14.5,3,false,[{x:13,y:0,w:4,h:1}]);b.tick(70,'jump');b.stand(3);
 const c=fixture(closet,44.5,31,false,[{x:43,y:33,w:4,h:1}]);c.drop(33);c.jump(44.5,31);
 const d=fixture(salt,14.5,49,false,[{x:13,y:50,w:4,h:1}]);d.drop(50);d.jump(14.5,49);d.fine(18.5,49);
});
test('old Aqsukon lawful start reaches protected western shaft without going through concealed purse, and reverse returns to old dry bank',()=>{
 const p=fixture(salt,83.5,28,false,[],true);
 for(const [x,to] of [[65.5,60.5],[54.5,48.5],[43.5,37.5],[31.5,27.5]]){p.fine(x,28);p.jump(to,28);}
 p.until(()=>p.cx()<=22.5,70,'left');p.until(()=>p.player.onGround&&p.feet()===31,90);p.fine(22.5,31);p.jump(17.5,31);p.fine(5.5,31);
 for(const f of [34,37,40,43,46,49])p.drop(f);
 p.fine(18.5,49);p.fine(14.5,49);downward(p,closet,3);
 upward(p,salt,49);p.fine(5.5,49);
 for(const f of [46,43,40,37,34,31])p.jump(5.5,f);
 p.fine(17.5,31);p.jump(22.5,31);p.fine(21.5,31);p.jump(25.5,28);
 for(const [x,to] of [[27.5,32.5],[37.5,43.5],[48.5,54.5],[60.5,65.5]]){p.fine(x,28);p.jump(to,28);}
 p.fine(83.5,28);expect(p.crossed).toEqual(['a_closet','a_salt']);expect(p.low()).toBe(600);
});
test('old Stairs actual dry hook to original air bell still has complete grounded return after new roof',()=>{
 const p=fixture(stairs,52.5,8,true);oldBellToShoulder(p);riseStairs(p);
 for(const f of [6,8,11])p.drop(f);p.fine(12.5,11);
 p.fine(17.5,11);p.jump(19.5,8);p.until(()=>p.cx()>=22.5,100,'right');p.until(()=>p.cy()>=9.6,100,'down');
 for(let i=0;i<350&&p.cx()<49.5;i++){if(p.cy()<10.2)p.tick(1,'down','right');else if(p.cy()>10.5)p.tick(1,'up','right');else p.tick(1,'right');}
 expect(p.cx(),p.status()).toBeGreaterThanOrEqual(49.5);p.until(()=>p.headClear(),100,'up');p.until(()=>p.player.air===600,180,'up');
 // Real native swim-out step; maintain rise and steer onto the dry shelf.
 p.until(()=>p.h.map.at(p.player.cx,p.player.y+4)!==T.WATER,105,'up');p.until(()=>p.cx()>=52.5,100,'right','jump');p.until(()=>p.player.onGround&&p.feet()===8&&!p.player.inWater,100);p.fine(52.5,8);
});
