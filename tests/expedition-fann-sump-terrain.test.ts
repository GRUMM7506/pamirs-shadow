import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFannBellows,fannBellows} from '../src/world/expedition-fann-bellows';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {FANN_SUMP_LAYOUT as S,FANN_SUMP_MASK,FANN_SUMP_ROOM,FANN_SUMP_GATE,isAuthoredFannSump} from '../src/world/fann-sump';
import {FANN_BELLOWS_ROOM,FANN_BELLOWS_MASK} from '../src/world/fann-bellows';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const bellows=makeFannBellows(true),sump=makeFannSump(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[bellows,sump].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,swim=false,closed:Collider[]=[],transfer=false){
 const map=parseRoom(def).map,p=new Player();
 class Host extends TestHost{
   sustainedSwimCurrent=true;
   override current(x?:number,y?:number){const [cx,cy,w,h]=S.current;return room.id===FANN_SUMP_ROOM&&x!==undefined&&y!==undefined&&
      x>=cx*TILE&&x<(cx+w)*TILE&&y>=cy*TILE&&y<(cy+h)*TILE?1.8:0;}
 }
 const h=new Host(map,swim?['swim']:[]);let room=def,ticks=0,low=600;
 const crossed:string[]=[];
 for(const seal of closed)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
 openSeams(def,map);p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
 const cx=()=>p.cx/TILE,cy=()=>p.cy/TILE,feet=()=>p.bottom/TILE,headClear=()=>h.map.at(p.cx,p.y+2)!==T.WATER;
 const status=()=>`${room.id} x${cx()} y${cy()} f${feet()} air${p.air} events${h.events.slice(-12)}`;
 const tick=(n:number,...keys:Action[])=>{
   for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;low=Math.min(low,p.air);
      // Exact matching wet seam transforms the same body position to the
      // adjacent room; never reposition to a predefined checkpoint.
      if(transfer&&swim&&((room.id===FANN_BELLOWS_ROOM&&cy()>51&&cx()>=73&&cx()<77)||
          (room.id===FANN_SUMP_ROOM&&cy()<0&&cx()>=13&&cx()<17))){
        const next=room.id===FANN_BELLOWS_ROOM?sump:bellows;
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

test('181 exact Sump footprint, reciprocal wet mouths, dry intake guard and closed future edges',()=>{
 expect([sump.id,sump.footprint,isAuthoredFannSump(sump)]).toEqual([FANN_SUMP_ROOM,FANN_SUMP_MASK,true]);
 expect(checkRoomShape(sump)).toEqual([]);expect(checkRoomShape(bellows)).toEqual([]);
 for(const b of boundaries(sump))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(sump.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16?'~':'#');
 }
 for(const [r,x,y,w] of [[bellows,73,50,4],[sump,13,0,4],[bellows,92,27,7]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag,e.need])).toEqual([[w,1,FANN_SUMP_GATE,undefined]]);
 expect(bellows.rows[49]!.slice(73,77)).toBe('~~~~');expect(bellows.rows[50]!.slice(73,77)).toBe('~~~~');
 expect(sump.rows[1]!.slice(13,17)).toBe('~~~~');expect(sump.rows[0]!.slice(13,17)).toBe('~~~~');
 expect(bellows.rows[25]!.slice(92,101)).toBe('=========');expect(bellows.rows[26]!.slice(92,99)).toBe('=======');
 expect(bellows.rows[27]!.slice(92,99)).toBe('.......');
 expect(makeFannSump().rows[0]!.slice(13,17)).toBe('####');
 const {map}=parseRoom(sump);
 for(const [x,y] of [S.start,S.chain])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 for(let x=87;x<=90;x++)for(let y=36;y<=44;y++)expect(map.get(x,y)).toBe(T.SOLID);
 for(let x=87;x<=90;x++)for(let y=45;y<=48;y++)expect(map.get(x,y)).toBe(T.WATER);
 const [wx,wy,ww,wh]=S.current;
 for(let x=wx;x<wx+ww;x++)for(let y=wy;y<wy+wh;y++)expect(map.get(x,y)).toBe(T.WATER);
});

test('Exact previous Bellows actors and old room geometry unchanged outside the deliberate intake and owned water spur',()=>{
 // Both variants now append exactly the optional haul actors. The two
 // original Swim gates belong only to the linked version and precede
 // the haul, so the complete linked entity order is not a simple prefix.
 const haul=[
   {type:'bellowsHaulRail',x:105,y:24},
   {type:'platform',x:105,y:24,w:4,dx:35,period:300,bellowsHaul:true},
   {type:'platform',x:185,y:24,w:4,dx:-38,period:300,bellowsHaul:true},
 ];
 const oldSumpGates=[
   {type:'gate',x:92,y:27,w:7,h:1,style:'stone',flag:FANN_SUMP_GATE},
   {type:'gate',x:73,y:50,w:4,h:1,style:'stone',flag:FANN_SUMP_GATE},
 ];
 const baseActors=fannBellows.ents?.slice(0,-haul.length);
 expect(baseActors).toHaveLength(9);
 expect(fannBellows.ents?.slice(-haul.length)).toEqual(haul);
 expect(bellows.ents).toEqual([...(baseActors??[]),...oldSumpGates,...haul]);
 for(let y=0;y<bellows.rows.length;y++)for(let x=0;x<bellows.rows[y]!.length;x++){
   const actual=bellows.rows[y]![x];
   if(FANN_BELLOWS_MASK[Math.floor(y/17)]?.[Math.floor(x/30)]==='0')expect(actual,`unowned ${x}/${y}`).toBe('#');
   if(actual!==fannBellows.rows[y]![x])
     expect((x>=92&&x<=98&&y>=26&&y<=39)||(x>=73&&x<=98&&y>=35&&y<=40)||
       (x>=73&&x<=76&&y>=39&&y<=50)||(x>=77&&x<=83&&y>=43&&y<=49)||
       (x>=73&&x<=82&&y>=48&&y<=49),`changed ${x}/${y}`).toBe(true);
 }
});

test('Cold intake catches actual deliberate drop on dry guard and ordinary jump restores original service floor',()=>{
 const p=fixture(bellows,104.5,26,false,[{x:92,y:27,w:7,h:1},{x:73,y:50,w:4,h:1}]);
 p.walk(95.5);p.stand(26);p.tick(60);p.stand(26);
 p.drop(27);p.tick(40);p.stand(27);
 p.jump(95.5,25);p.stand(25);
 for(const f of [22,19,16,13])p.jump(95.5,f);
 p.stand(13);expect(p.h.events).not.toContain('djump');
});

test('Ordinary east service approach remains dry with warm or cold gate and no Down input',()=>{
 for(const swim of [false,true]){
   const p=fixture(bellows,110.5,26,swim,swim?[]:[{x:92,y:27,w:7,h:1}]);
   p.walk(95.5);p.stand(26);p.tick(90);p.stand(26);
   for(const f of [25,22,19,16,13])p.jump(95.5,f);
   for(const f of [16,19,22,25])p.drop(f);
   // Return to the former lower approach by a fresh drop only at x100,
   // outside the new intake's one-way shoulder.
   p.walk(99.8);p.drop(26);p.walk(110.5);p.stand(26);
 }
});

test('Swim-only genuine Bellows spur crosses the actual wet seam and returns via the same world-coordinate threshold',()=>{
 const p=fixture(bellows,104.5,26,true,[],true);
 p.walk(95.5);p.stand(26);
 p.tick(2);p.tick(1,'down','jump');
 p.until(()=>p.cy()>=37.5,150,'down');
 p.until(()=>p.cx()<=74.5,210,'left');
 p.until(()=>p.room().id===FANN_SUMP_ROOM,160,'down');
 p.until(()=>p.cy()>=5.5,100,'down');
 p.until(()=>p.cx()<=10,100,'left');
 p.until(()=>p.headClear(),100,'up');
 p.until(()=>p.player.air===600,240,'up');
 // Back through the same submerged roof throat.
 p.until(()=>p.cy()>=5.5,100,'down');
 p.until(()=>p.cx()>=14.5,100,'right');
 p.until(()=>p.room().id===FANN_BELLOWS_ROOM,130,'up');
 p.until(()=>p.cy()<=37.5,150,'up');
 p.until(()=>p.cx()>=95.5,220,'right');
 p.until(()=>p.h.map.at(p.player.cx,p.player.y+4)!==T.WATER,150,'up');
 p.tick(24,'jump','up');
 p.until(()=>p.player.onGround&&p.feet()<=26&&!p.player.inWater,100);
 expect(p.crossed).toEqual([FANN_SUMP_ROOM,FANN_BELLOWS_ROOM]);
 expect(p.h.abilities).toEqual(['swim']);expect(p.h.events).not.toContain('djump');
});

type Traveller=ReturnType<typeof fixture>;
function surface(p:Traveller){return p.h.map.at(p.player.cx,p.player.y+4)!==T.WATER;}
function bank(p:Traveller,dir:'left'|'right',target:number,floor:number|readonly number[]){
 const floors=Array.isArray(floor)?floor:[floor];
 p.until(()=>surface(p),150,'up');
 p.until(()=>dir==='left'?p.cx()<=target:p.cx()>=target,75,dir,'jump');
 p.until(()=>p.player.onGround&&floors.includes(p.feet())&&!p.player.inWater,100);
 expect(floors).toContain(p.feet());
}
function descendShaft(p:Traveller){
 p.walk(106.5);p.stand(11);for(const f of S.shaft.treads.slice(1))p.drop(f);
}
function ascendShaft(p:Traveller){
 p.walk(106.5);for(const f of S.shaft.treads.slice(0,-1).reverse())if(f<p.feet())p.jump(106.5,f);
 p.stand(11);
}
function returnUpper(p:Traveller){
 p.walk(34.5);p.stand(11);p.jump(31.5,10);p.jump(28.5,7);p.jump(24.5,4);
 p.stand(4);
}

test('Entry basin surfaces onto an actual dry bank, long dry route and quiet deep lower stopper circuit use Swim only',()=>{
 const p=fixture(sump,14.5,6.125,true,[],true);
 p.until(()=>p.cx()>=20.5,100,'right');
 bank(p,'right',24.5,4);
 p.walk(34.5);p.stand(11);
 descendShaft(p);p.walk(103.5);p.stand(41);
 p.until(()=>p.cx()<=98.5,100,'left');
 p.until(()=>p.cy()>=46.5,100,'down');
 p.until(()=>p.cx()<=78.5,220,'left');
 bank(p,'left',72.5,41);
 p.until(()=>p.player.air===600,100);
 p.until(()=>p.cx()>=79.5,100,'right');
 p.until(()=>p.cy()>=46.5,100,'down');
 p.until(()=>p.cx()>=100.5,220,'right');
 bank(p,'right',104.5,[38,41]);
 ascendShaft(p);returnUpper(p);
 p.until(()=>p.cx()<=20.5,100,'left');
 p.until(()=>p.cy()>=5.5,100,'down');
 p.until(()=>p.cx()<=14.5,100,'left');
 p.until(()=>p.room().id===FANN_BELLOWS_ROOM,130,'up');
 expect(p.h.abilities).toEqual(['swim']);expect(p.h.events).not.toContain('djump');
});

test('Both actual submerged recovery bells restore severe measured low oxygen without damage',()=>{
 // Remain genuinely submerged after the natural swim-in at the seam. Keep
 // below the entry bell's mouth with real strokes, not a forged air counter.
 const p=fixture(sump,10.5,6.875,true);
 for(let i=0;i<600&&p.player.air>60;i++){
   p.tick(1,p.cy()<6.25?'down':p.cy()>7.5?'up':'down');
 }
 expect(p.player.air,p.status()).toBeLessThanOrEqual(60);
 expect(p.player.air).toBeGreaterThan(0);
 p.until(()=>p.headClear(),100,'up');
 const sumpLow=p.low();p.until(()=>p.player.air===600,300,'up');
 expect(sumpLow).toBeGreaterThan(0);
 const q=fixture(bellows,79.5,49.75,true);
 q.until(()=>q.player.air<=60,600,'down');
 q.until(()=>q.headClear(),100,'up');
 const bellowsLow=q.low();q.until(()=>q.player.air===600,300,'up');
 expect(bellowsLow).toBeGreaterThan(0);
 console.info('Sump and Bellows real oxygen nadirs',sumpLow,bellowsLow);
});

test('Even a swimming body cannot bypass either closed physical wet gate; dry cold intake remains the safe normal approach',()=>{
 const q=fixture(sump,14.5,3.125,true,[{x:13,y:0,w:4,h:1}]);
 q.tick(90,'up');expect(q.cy()).toBeGreaterThan(0);
 q.until(()=>q.cy()>=5.5,100,'down');q.until(()=>q.cx()<=10,100,'left');
 q.until(()=>q.headClear(),100,'up');
 const p=fixture(bellows,74.5,48.75,true,[{x:73,y:50,w:4,h:1}]);
 p.tick(90,'down');expect(p.feet()).toBe(50);
 p.until(()=>p.cx()>=79.5,100,'right','down');
 p.until(()=>p.headClear(),100,'up');
 const cold=fixture(sump,34.5,11,false,[{x:13,y:0,w:4,h:1}]);
 cold.walk(106.5);cold.stand(11);
});
