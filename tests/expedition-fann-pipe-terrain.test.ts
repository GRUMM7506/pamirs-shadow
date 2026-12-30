import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFannSiphon,fannSiphon} from '../src/world/expedition-fann-siphon';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {makeFannPipe} from '../src/world/expedition-fann-pipe';
import {FANN_PIPE_LAYOUT as P,FANN_PIPE_MASK,FANN_PIPE_ROOM,FANN_PIPE_GATE,isAuthoredFannPipe} from '../src/world/fann-pipe';
import {FANN_SIPHON_ROOM,FANN_SIPHON_MASK} from '../src/world/fann-siphon';
import {FANN_TOOLS_ROOM} from '../src/world/fann-tools';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
import type {Action} from '../src/engine/input';

vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
const siphon=makeFannSiphon(true),tools=makeFannTools(true,true),pipe=makeFannPipe(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[siphon,tools,pipe].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));
type Collider={x:number,y:number,w:number,h:number};

function fixture(def:RoomDef,x:number,f:number,swim=false,closed:Collider[]=[],transfer=false){
 const map=parseRoom(def).map,p=new Player();
 const h=new TestHost(map,swim?['swim']:[]);let room=def,ticks=0,low=600;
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
      if(transfer&&swim){
        if(room.id===FANN_SIPHON_ROOM&&cy()>51&&cx()>=13&&cx()<17)next=pipe;
        else if(room.id===FANN_PIPE_ROOM&&cy()<0&&cx()>=13&&cx()<17)next=siphon;
        else if(room.id===FANN_TOOLS_ROOM&&cx()>90&&feet()===11)next=pipe;
        else if(room.id===FANN_PIPE_ROOM&&cx()<30&&feet()===28)next=tools;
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

type Traveller=ReturnType<typeof fixture>;
function surface(p:Traveller){return p.h.map.at(p.player.cx,p.player.y+4)!==T.WATER;}
function bank(p:Traveller,dir:'left'|'right',target:number,floor:number|readonly number[]){
 const floors=typeof floor==='number'?[floor]:floor;
 p.until(()=>surface(p),150,'up');
 p.until(()=>dir==='left'?p.cx()<=target:p.cx()>=target,75,dir,'jump');
 p.until(()=>p.player.onGround&&floors.includes(p.feet())&&!p.player.inWater,100);expect(floors).toContain(p.feet());
}
function upperRise(p:Traveller){
 p.walk(35.5);for(const f of P.shaft.treads.slice(0,-1).reverse())p.jump(35.5,f);
 p.stand(11);
}
function upperDescend(p:Traveller){
 p.walk(35.5);p.stand(11);for(const f of P.shaft.treads.slice(1))p.drop(f);
 p.stand(28);
}
function returnToRoof(p:Traveller){
 p.walk(35.5);p.jump(32.5,8);p.jump(28.5,5);
 p.until(()=>p.cx()<=24.5,100,'left');
 p.until(()=>p.cy()>=6.5,100,'down');p.until(()=>p.cx()<=14.5,100,'left');
 p.until(()=>p.room().id===FANN_SIPHON_ROOM,130,'up');
}

test('183 exact owned shape, both actual matching Swim-only seam rows, intact old dry intake and no other boundary holes',()=>{
 expect([pipe.id,pipe.footprint,isAuthoredFannPipe(pipe)]).toEqual([FANN_PIPE_ROOM,FANN_PIPE_MASK,true]);
 expect(checkRoomShape(pipe)).toEqual([]);expect(checkRoomShape(siphon)).toEqual([]);expect(checkRoomShape(tools)).toEqual([]);
 for(const b of boundaries(pipe))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(pipe.rows[y]![x],`${x}/${y}`).toBe(y===0&&x>=13&&x<=16?'~':x===30&&y>=23&&y<=27?'.':'#');
 }
 for(const [r,x,y,w,h] of [[tools,89,6,1,5],[pipe,30,23,1,5],[pipe,13,0,4,1],[siphon,13,50,4,1],[siphon,22,14,4,1]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag,e.need])).toEqual([[w,h,FANN_PIPE_GATE,undefined]]);
 expect(siphon.rows[49]!.slice(13,17)).toBe('~~~~');expect(siphon.rows[50]!.slice(13,17)).toBe('~~~~');
 expect(pipe.rows[0]!.slice(13,17)).toBe('~~~~');expect(pipe.rows[1]!.slice(13,17)).toBe('~~~~');
 expect(siphon.rows[12]!.slice(22,26)).toBe('====');expect(siphon.rows[13]!.slice(22,26)).toBe('====');
 expect(siphon.rows[14]!.slice(22,26)).toBe('....');expect(siphon.rows[15]!.slice(22,26)).toBe('~~~~');
 expect(siphon.rows[12]![26]).toBe('#');
 expect(pipe.rows[28]!.slice(30,32)).toBe('##');expect(tools.rows[11]!.slice(88,90)).toBe('##');
 expect(pipe.rows[23]!.slice(46,59)).toBe('=============');
 expect(pipe.rows[27]!.slice(40,59)).toBe('.'.repeat(19));
 expect(pipe.rows[28]!.slice(40,59)).toBe('~'.repeat(19));
});

test('Previous Tools and Siphon geometry/actors unchanged outside the exact reserved collars and owned west spur',()=>{
 const oldTools=makeFannTools(true);
 expect(tools.ents?.slice(0,oldTools.ents?.length)).toEqual(oldTools.ents);
 expect(siphon.ents?.slice(0,fannSiphon.ents?.length)).toEqual(fannSiphon.ents);
 for(let y=0;y<tools.rows.length;y++)for(let x=0;x<tools.rows[y]!.length;x++)
   if(tools.rows[y]![x]!==oldTools.rows[y]![x])expect(x===89&&y>=6&&y<=10,`tools ${x}/${y}`).toBe(true);
 for(let y=0;y<siphon.rows.length;y++)for(let x=0;x<siphon.rows[y]!.length;x++){
   const actual=siphon.rows[y]![x];
   if(FANN_SIPHON_MASK[Math.floor(y/17)]?.[Math.floor(x/30)]==='0')expect(actual,`unowned ${x}/${y}`).toBe('#');
   if(actual!==fannSiphon.rows[y]![x])expect((x>=22&&x<=25&&y>=12&&y<=26)||
     (x>=13&&x<=25&&y>=22&&y<=26)||(x>=13&&x<=16&&y>=24&&y<=50)||
     (x>=17&&x<=23&&y>=41&&y<=47)||(x>=13&&x<=21&&y>=47&&y<=49),`changed ${x}/${y}`).toBe(true);
 }
});

test('The prior Siphon west main gallery crosses new warm and cold f12 intake walking/jumping with no dive',()=>{
 for(const swim of [false,true]){
   const p=fixture(siphon,20.5,12,swim,swim?[]:[{x:22,y:14,w:4,h:1}]);
   p.walk(23.5);p.stand(12);p.tick(70);p.stand(12);p.walk(27.5);p.stand(12);
   p.walk(23.5);p.stand(12);p.walk(20.5);p.stand(12);
   p.jump(17.5,11);p.stand(11);
 }
 const q=fixture(siphon,26.5,12,false,[{x:22,y:14,w:4,h:1}]);
 q.walk(23.5);q.stand(12);q.drop(14);q.tick(70);q.stand(14);
 q.jump(23.5,12);q.walk(26.5);q.stand(12);expect(q.h.events).not.toContain('djump');
});

test('Both cold dry gates block ordinary walking, and the Pipe landing remains a safe dry retreat',()=>{
 const a=fixture(tools,85.5,11,false,[{x:89,y:6,w:1,h:5}]);
 a.tick(90,'right');a.stand(11);expect(a.cx()).toBeLessThan(89);
 a.walk(82.5);a.stand(11);
 const b=fixture(pipe,34.5,28,false,[{x:30,y:23,w:1,h:5}]);
 b.tick(90,'left');b.stand(28);expect(b.cx()).toBeGreaterThan(31);
 b.walk(35.5);b.stand(28);upperRise(b);upperDescend(b);
 expect(b.h.events).not.toContain('djump');
});

test('Swim-only actual Tools/Pipe dry lateral threshold both ways and the entire ordinary bypass of optional strike',()=>{
 const p=fixture(tools,85.5,11,true,[],true);
 p.until(()=>p.room().id===FANN_PIPE_ROOM,85,'right');p.tick(10);p.stand(28);
 upperRise(p);p.walk(40.5);p.stand(11);
 upperDescend(p);p.until(()=>p.room().id===FANN_TOOLS_ROOM,90,'left');p.tick(12);p.stand(11);
 expect(p.crossed).toEqual([FANN_PIPE_ROOM,FANN_TOOLS_ROOM]);expect(p.h.abilities).toEqual(['swim']);expect(p.h.events).not.toContain('djump');
});

test('Genuine Swim-only wet Siphon spur descends bent shaft and returns through the same coordinate-preserving roof seam',()=>{
 const p=fixture(siphon,26.5,12,true,[],true);
 p.walk(23.5);p.stand(12);p.tick(2);p.tick(1,'down','jump');
 p.until(()=>p.cy()>=24.5,160,'down');p.until(()=>p.cx()<=14.5,120,'left');
 p.until(()=>p.room().id===FANN_PIPE_ROOM,320,'down');
 p.until(()=>p.cy()>=6.5,100,'down');
 p.until(()=>p.cx()>=24.5,160,'right');
 bank(p,'right',28.5,5);
 p.walk(40.5);p.stand(11);upperDescend(p);upperRise(p);
 returnToRoof(p);
 p.until(()=>p.cy()<=24.5,320,'up');p.until(()=>p.cx()>=23.5,120,'right');
 p.until(()=>surface(p),150,'up');p.tick(24,'up','jump');
 p.until(()=>p.player.onGround&&!p.player.inWater&&p.feet()===13,100);p.jump(23.5,12);p.walk(26.5);p.stand(12);
 expect(p.crossed).toEqual([FANN_PIPE_ROOM,FANN_SIPHON_ROOM]);expect(p.h.abilities).toEqual(['swim']);
 expect(p.h.events).not.toContain('djump');
});

test('Old complete dry Siphon west route is still reversible across the new f12/f13 treads even when Swim is owned',()=>{
 for(const direction of ['left','right'] as const){
   const p=fixture(siphon,direction==='left'?52.5:3.5,direction==='left'?10:11,true);
   let prev=Number.NaN,stuck=0,hold=0;
   for(let i=0;i<670;i++){
     if(direction==='left'?p.cx()<=2:p.cx()>=52)break;
     stuck=p.cx()===prev?stuck+1:0;prev=p.cx();
     if(stuck===3&&p.player.onGround)hold=18;
     p.tick(1,...(hold>0?[direction,'jump'] as const:[direction]));
     hold=Math.max(0,hold-1);
     expect(p.player.inWater).toBe(false);
   }
   expect(direction==='left'?p.cx()<=2:p.cx()>=52).toBe(true);
   expect(p.h.events).not.toContain('djump');
 }
});

test('Both real air bells refill severe measured oxygen depletion without damage and closed wet seam is solid even to powered swimmer',()=>{
 const a=fixture(pipe,10.5,7.875,true,[{x:13,y:0,w:4,h:1}]);
 for(let i=0;i<620&&a.player.air>60;i++)a.tick(1,a.cy()<8.5?'down':'up');
 expect(a.player.air).toBeLessThanOrEqual(60);a.until(()=>a.headClear(),100,'up');
 const lowA=a.low();a.until(()=>a.player.air===600,300,'up');expect(lowA).toBeGreaterThan(0);
 a.until(()=>a.cy()>=6.5,120,'down');a.until(()=>a.cx()>=14.5,120,'right');a.tick(100,'up');expect(a.cy()).toBeGreaterThan(0);
 const b=fixture(siphon,14.5,49.125,true,[{x:13,y:50,w:4,h:1}]);
 b.tick(90,'down');expect(b.feet()).toBe(50);
 b.until(()=>b.cx()>=19.5,120,'right','down');
 b.until(()=>b.player.air<=60,620,'down');b.until(()=>b.headClear(),100,'up');
 const lowB=b.low();b.until(()=>b.player.air===600,300,'up');expect(lowB).toBeGreaterThan(0);
 console.info('Pipe and Siphon measured genuine oxygen nadirs',lowA,lowB);
});

test('Ordinary jumps and Swim-only surface leap cannot reach the high f23 bracket; genuine early and late misses recover at dry launch within four seconds',()=>{
 for(const hold of [6,24]){
   const a=fixture(pipe,39.5,28,true);
   const start=a.ticks();let high=false;
   for(let i=0;i<80&&!a.player.inWater;i++){
     const keys:Action[]=a.cx()<47.5?['right']:[];
     if(i<hold)keys.push('jump');a.tick(1,...keys);
     high||=a.player.onGround&&a.feet()===23;
   }
   expect(high).toBe(false);expect(a.player.inWater).toBe(true);
   a.until(()=>a.cx()<=40.5,150,'left');
   bank(a,'left',38.5,[26,28]);if(a.feet()===26){a.walk(38.5);a.until(()=>a.player.onGround&&a.feet()===28,40);}expect(a.ticks()-start).toBeLessThan(240);
   console.info('Pipe genuine missed jump recovery ticks',hold,a.ticks()-start);
 }
 const b=fixture(pipe,50.5,30.5,true);
 b.until(()=>surface(b),100,'up');let minimum=100;
 for(let i=0;i<65;i++){b.tick(1,'jump','up');minimum=Math.min(minimum,b.feet());}
 expect(minimum).toBeGreaterThan(23);
});
