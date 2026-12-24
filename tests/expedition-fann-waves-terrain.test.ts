import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFannChain} from '../src/world/expedition-fann-chain';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {makeFannWaves} from '../src/world/expedition-fann-waves';
import {FANN_WAVES_LAYOUT as W,FANN_WAVES_MASK,FANN_WAVES_ROOM,isAuthoredFannWaves} from '../src/world/fann-waves';
import {FANN_CHAIN_ROOM} from '../src/world/fann-chain';
import {FANN_SUMP_ROOM} from '../src/world/fann-sump';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const chain=makeFannChain(true,true),sump=makeFannSump(true,true,true),waves=makeFannWaves(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[chain,sump,waves].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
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
        if(room.id===FANN_CHAIN_ROOM&&cx()>60&&feet()===62)next=waves;
        else if(room.id===FANN_WAVES_ROOM&&cx()<0&&feet()===11)next=chain;
        else if(room.id===FANN_WAVES_ROOM&&cx()>90&&feet()===11)next=sump;
        else if(room.id===FANN_SUMP_ROOM&&cx()<0&&feet()===11)next=waves;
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
 const drop=(f:number)=>{tick(2);tick(1,'down','jump');until(()=>p.onGround&&feet()===f,75);stand(f);};
 tick(4);
 return {player:p,h,cx,cy,feet,headClear,status,tick,until,walk,stand,jump,drop,room:()=>room,crossed,ticks:()=>ticks,low:()=>low};
}


test('185 exact owned mask, both genuine ungated dry pairs, no other opening and actual hard actor supports',()=>{
 expect([waves.id,waves.footprint,isAuthoredFannWaves(waves)]).toEqual([FANN_WAVES_ROOM,FANN_WAVES_MASK,true]);
 for(const r of [chain,waves,sump])expect(checkRoomShape(r)).toEqual([]);
 for(const b of boundaries(waves))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(waves.rows[y]![x],`${x}/${y}`).toBe((x===0||x===89)&&y>=6&&y<=10?'.':'#');
 }
 expect(waves.ents).toEqual([{type:'start',x:W.start[0],y:W.start[1]},{type:'fannWavesTrial',x:W.control[0],y:W.control[1]}]);
 for(const r of [chain,sump])expect(r.ents).toEqual((r===chain?makeFannChain(true):makeFannSump(true,true)).ents);
 for(const [r,x,t,b] of [[chain,59,57,61],[waves,0,6,10],[waves,89,6,10],[sump,0,6,10]] as const){
   for(let y=t;y<=b;y++)expect(r.rows[y]![x]).toBe('.');
   expect(r.rows[b+1]![x]).toBe('#');
 }
 const {map}=parseRoom(waves);
 for(const [x,y] of [W.start,W.control,W.read,...W.spawns.map(x=>[x,28] as const)])
   expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],`${x}/${y}`).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 for(let x=13;x<=17;x++){for(let y=29;y<=31;y++)expect(map.get(x,y)).toBe(T.EMPTY);expect(map.get(x,32)).toBe(T.SOLID);}
 expect(makeFannWaves().rows[8]![0]).toBe('#');expect(makeFannWaves().rows[8]![89]).toBe('#');
 expect(makeFannChain(true).rows[59]![59]).toBe('#');expect(makeFannSump(true,true).rows[8]![0]).toBe('#');
});

test('Historical Chain and Sump geometry exactly unchanged except new western shoulder and existing Chain boundary',()=>{
 const oldC=makeFannChain(true),oldS=makeFannSump(true,true);
 for(let y=0;y<chain.rows.length;y++)for(let x=0;x<chain.rows[y]!.length;x++)
   if(chain.rows[y]![x]!==oldC.rows[y]![x])expect(x===59&&y>=57&&y<=61,`chain ${x}/${y}`).toBe(true);
 for(let y=0;y<sump.rows.length;y++)for(let x=0;x<sump.rows[y]!.length;x++)
   if(sump.rows[y]![x]!==oldS.rows[y]![x])expect((x===0&&y>=6&&y<=10)||
      (x>=1&&x<=5&&y>=5&&y<=10)||(x>=6&&x<=7&&y>=5&&y<=7),`sump ${x}/${y}`).toBe(true);
 // The actual old wet Bellows entrance, air bell and currents are untouched.
 expect(sump.rows.slice(0,14).map(row=>row.slice(8,26))).toEqual(oldS.rows.slice(0,14).map(row=>row.slice(8,26)));
});

test('No-kit genuine slow Chain→Waves→Sump shoulder and dry return both ways through same coordinate-preserving lips',()=>{
 const p=fixture(chain,54.5,62,false,[],true);
 p.until(()=>p.room().id===FANN_WAVES_ROOM,80,'right');p.tick(10);p.stand(11);
 p.walk(44.5);p.stand(11);
 p.until(()=>p.room().id===FANN_SUMP_ROOM,350,'right');p.tick(10);p.stand(11);
 p.tick(120,'right');p.stand(11);expect(p.cx()).toBeLessThan(6); // no accidental plunge
 p.until(()=>p.room().id===FANN_WAVES_ROOM,80,'left');p.tick(10);p.stand(11);
 p.until(()=>p.room().id===FANN_CHAIN_ROOM,800,'left');p.tick(10);p.stand(62);
 p.walk(54.5);p.stand(62);
 expect(p.crossed).toEqual([FANN_WAVES_ROOM,FANN_SUMP_ROOM,FANN_WAVES_ROOM,FANN_CHAIN_ROOM]);
 expect(p.h.abilities).toEqual([]);expect(p.h.events).not.toContain('djump');
});

test('Actual Dash crosses both mapped dry pairs in both directions, without forcing the optional arena or wet Sump lip',()=>{
 const p=fixture(chain,56.5,62,false,[],true,true);
 p.tick(2,'right');p.tick(1,'right','dash');p.until(()=>p.room().id===FANN_WAVES_ROOM,40,'right');p.tick(30);p.stand(11);
 p.walk(85.5);p.tick(2,'right');p.tick(1,'right','dash');p.until(()=>p.room().id===FANN_SUMP_ROOM,40,'right');p.tick(30);p.stand(11);
 p.tick(2,'left');p.tick(1,'left','dash');p.until(()=>p.room().id===FANN_WAVES_ROOM,40,'left');p.tick(30);p.stand(11);
 p.walk(3.5);p.tick(2,'left');p.tick(1,'left','dash');p.until(()=>p.room().id===FANN_CHAIN_ROOM,40,'left');p.tick(30);p.stand(62);
 expect(p.crossed).toEqual([FANN_WAVES_ROOM,FANN_SUMP_ROOM,FANN_WAVES_ROOM,FANN_CHAIN_ROOM]);
 expect(p.h.events.filter(e=>e==='dash')).toHaveLength(4);
});

test('Optional lower arena is a deliberate drop; ordinary dry return from both banks before combat',()=>{
 const p=fixture(waves,44.5,11);
 p.walk(4.5);p.stand(11);p.tick(60);p.stand(11);
 for(const f of W.shaft.treads.slice(1))p.drop(f);
 p.walk(6.5);p.stand(29);p.walk(8.5);p.stand(29);
 p.walk(12.5);p.jump(18.5,29);p.stand(29);p.walk(24.5);p.stand(29);
 p.walk(18.5);p.jump(12.5,29);p.stand(29);p.walk(4.5);
 for(const f of W.shaft.treads.slice(0,-1).reverse())p.jump(4.5,f);
 p.walk(44.5);p.stand(11);expect(p.h.events).not.toContain('djump');
});

test('Actual bounded one-way collider above gap can vanish, native body falls to hard f32 and ordinary return to chain takes less than four seconds',()=>{
 for(const dir of ['left','right'] as const){
   const p=fixture(waves,dir==='left'?12.5:18.5,29);
   const platform={x:13*TILE,y:29*TILE,w:5*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};
   p.h.map.solids.push(platform);p.walk(15.5);p.stand(29);
   const started=p.ticks();platform.active=false;
   p.until(()=>p.player.onGround&&p.feet()===32,65);p.stand(32);
   p.jump(dir==='left'?12.5:18.5,29);p.stand(29);
   if(dir==='right'){p.walk(18.5);p.jump(12.5,29);p.stand(29);}
   p.walk(6.5);p.stand(29);
   expect(p.ticks()-started).toBeLessThan(240);console.info('Waves fader recovery',dir,p.ticks()-started);
 }
});

test('Sump raised lip is a deliberate ordinary jump and genuine Swim entry/return, old air bell still recovers severe low air',()=>{
 const p=fixture(sump,3.5,11,true);
 p.walk(4.5);p.stand(11);p.jump(6.5,8);p.stand(8);
 p.until(()=>p.cx()>=9.5,75,'right');p.until(()=>p.cy()>=6.5,75,'down');
 p.until(()=>p.cx()>=10.5,75,'right');
 for(let i=0;i<620&&p.player.air>60;i++)p.tick(1,p.cy()<7.5?'down':'up');
 expect(p.player.air).toBeLessThanOrEqual(60);
 p.until(()=>p.headClear(),100,'up');const low=p.low();p.until(()=>p.player.air===600,300,'up');expect(low).toBeGreaterThan(0);
 p.until(()=>p.cy()>=6.5,100,'down');
 p.until(()=>p.cx()<=6.5,120,'left');p.until(()=>p.player.onGround&&!p.player.inWater&&p.feet()===8,80);p.stand(8);
 p.walk(3.5);p.stand(11);console.info('Sump connected shoulder genuine oxygen nadir',low);
});

test('Old Sump lawful dry start physically reaches new western lip and back with real Swim and no displaced old air',()=>{
 const p=fixture(sump,34.5,11,true,[],true);
 p.jump(31.5,10);p.jump(28.5,7);p.jump(24.5,4);
 p.until(()=>p.cx()<=20.5,100,'left');p.until(()=>p.cy()>=6.5,100,'down');
 p.until(()=>p.cx()<=6.5,180,'left');p.until(()=>p.player.onGround&&!p.player.inWater&&p.feet()===8,80);p.stand(8);
 p.walk(3.5);p.stand(11);
 p.until(()=>p.room().id===FANN_WAVES_ROOM,100,'left');p.tick(10);p.stand(11);
 p.until(()=>p.room().id===FANN_SUMP_ROOM,110,'right');p.tick(10);p.stand(11);
 p.walk(4.5);p.jump(6.5,8);p.stand(8);
 p.until(()=>p.cx()>=9.5,100,'right');p.until(()=>p.cy()>=5.5,75,'down');
 p.until(()=>p.cx()>=20.5,150,'right');p.until(()=>p.h.map.at(p.player.cx,p.player.y+4)!==T.WATER,120,'up');
 p.until(()=>p.cx()>=24.5,100,'right','jump');
 p.until(()=>p.player.onGround&&!p.player.inWater&&p.feet()===4,100);p.stand(4);
 p.walk(34.5);p.stand(11);expect(p.crossed).toEqual([FANN_WAVES_ROOM,FANN_SUMP_ROOM]);
 expect(p.h.abilities).toEqual(['swim']);expect(p.h.events).not.toContain('djump');
});

test('No-Swim shoulder is dry, even an intentional ordinary jump to the visible raised lip does not force a plunge',()=>{
 const p=fixture(sump,3.5,11);
 p.walk(4.5);p.jump(6.5,8);p.stand(8);p.tick(60);p.stand(8);
 p.walk(3.5);p.stand(11);expect(p.h.events).not.toContain('deep');
});
