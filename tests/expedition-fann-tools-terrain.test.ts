import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeFannSump} from '../src/world/expedition-fann-sump';
import {makeFannTools} from '../src/world/expedition-fann-tools';
import {FANN_TOOLS_LAYOUT as U,FANN_TOOLS_MASK,FANN_TOOLS_ROOM,FANN_TOOLS_GATE,isAuthoredFannTools} from '../src/world/fann-tools';
import {boundaries,parseRoom,type RoomDef,checkRoomShape} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,swim=false,gust=1,transfer=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,swim?['swim']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);h.blow=(def.wind??0)*gust;
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  let ticks=0,room=def;const crossed:string[]=[];
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);ticks++;
      if(transfer&&swim&&((room.id==='k_sump'&&cx()>120&&feet()===45)||(room.id===FANN_TOOLS_ROOM&&cx()<0&&feet()===11))){
        const next=room.id==='k_sump'?tools:sump;
        p.place(p.x+(room.x-next.x)*30*TILE,p.y+(room.y-next.y)*17*TILE);
        room=next;h.map=parseRoom(room).map;openSeams(room,h.map);crossed.push(room.id);
      }
      expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
      if(h.map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error(`embedded x${cx()}/f${feet()}`);
    }
  };
  const walk=(to:number)=>{
    const dir=cx()<to?'right':'left';
    for(let i=0;i<650&&(dir==='right'?cx()<to:cx()>to);i++)tick(1,dir);
    tick(10);
  };
  const walkFine=(to:number,f:number)=>{
    for(let i=0;i<100;i++){
      const dx=to-cx();
      tick(1,...(Math.abs(dx)<.125?[]:[dx<0?'left' as const:'right' as const]));
      if(Math.abs(dx)<.25&&p.onGround&&feet()===f){tick(5);if(p.onGround&&feet()===f)return;}
    }
    throw Error(`walkFine x${cx()}/f${feet()} target ${to}/${f}`);
  };
  const stand=(f:number)=>expect([p.onGround,feet()],`x${cx()}/f${feet()}`).toEqual([true,f]);
  const jump=(target:number,f:number,doubleAt=0)=>{
    tick(2);
    for(let i=0;i<90;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(doubleAt?i<doubleAt-1||i>=doubleAt&&i<doubleAt+20:i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())],`x${cx()}/f${feet()} target ${target}/${f}`).toEqual([f,Math.round(target)]);
  };
  tick(4);
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,cx,feet,tick,walk,walkFine,stand,jump,drop,ticks:()=>ticks,room:()=>room,crossed};
}

const sump=makeFannSump(true,true),tools=makeFannTools(true),oldSump=makeFannSump(true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[sump,tools].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));

test('182 exact owned room, reciprocal Swim-only dry gate, future Pipe and Rim strictly stone',()=>{
 expect([tools.id,tools.footprint,isAuthoredFannTools(tools)]).toEqual([FANN_TOOLS_ROOM,FANN_TOOLS_MASK,true]);
 expect(checkRoomShape(sump)).toEqual([]);expect(checkRoomShape(tools)).toEqual([]);
 for(const b of boundaries(tools))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(tools.rows[y]![x],`${x}/${y}`).toBe(x===0&&y>=6&&y<=10?'.':'#');
 }
 for(const [r,x,y] of [[sump,119,40],[tools,0,6]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag,e.need])).toEqual([[1,5,FANN_TOOLS_GATE,undefined]]);
 expect(tools.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:U.start[0],y:U.start[1]},{type:'fannToolsSort',x:U.tools[0][0],y:U.tools[0][1]}]);
 for(const [x,y] of [U.start,...U.tools,...U.shelves,U.note]){
   const {map}=parseRoom(tools);expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],`${x}/${y}`).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 }
 expect(sump.rows[45]!.slice(118,120)).toBe('##');expect(tools.rows[11]!.slice(0,2)).toBe('##');
 expect(makeFannTools().rows[8]![0]).toBe('#');expect(oldSump.rows[42]![119]).toBe('#');
});

test('All prior Sump geometry and actors remain identical except the dry eastern two-step apron',()=>{
 expect(sump.ents?.slice(0,oldSump.ents?.length)).toEqual(oldSump.ents);
 for(let y=0;y<sump.rows.length;y++)for(let x=0;x<sump.rows[y]!.length;x++)
   if(sump.rows[y]![x]!==oldSump.rows[y]![x])expect((x>=114&&x<=115&&y>=36&&y<=42)||
      (x>=116&&x<=118&&y>=39&&y<=44)||(x===119&&y>=40&&y<=44),`${x}/${y}`).toBe(true);
});

test('Cold Sump side can reach the closed dry shutter from the original bank and return via two ordinary jumps',()=>{
 const p=fixture(sump,112.5,41,{x:119,y:40,w:1,h:5});
 p.walkFine(114.75,43);p.stand(43);p.walkFine(117.5,45);p.stand(45);
 p.tick(80,'right');p.stand(45);expect(p.cx()).toBeLessThan(119);
 p.walk(116.5);p.jump(114.5,43);p.jump(112.5,41);p.stand(41);
 expect(p.h.events).not.toContain('djump');
});

test('Cold Tools side is a real physical gate, with an ordinary dry return independent of the tools',()=>{
 const p=fixture(tools,4.5,11,{x:0,y:6,w:1,h:5});
 p.tick(90,'left');p.stand(11);expect(p.cx()).toBeGreaterThan(1);
 p.walk(8.5);p.stand(11);p.walk(18.5);p.stand(11);
 expect(p.h.events).not.toContain('djump');
});

test('Swim-only actual two-step approach crosses same dry world-coordinate seam and returns to old f41 bank',()=>{
 const p=fixture(sump,112.5,41,undefined,true,1,true);
 p.walkFine(114.75,43);p.stand(43);p.walkFine(117.5,45);p.stand(45);
 for(let n=0;n<90&&p.room().id!=='k_tools';n++)p.tick(1,'right');
 expect(p.room().id).toBe(FANN_TOOLS_ROOM);p.walk(8.5);p.stand(11);
 for(let n=0;n<120&&p.room().id!=='k_sump';n++)p.tick(1,'left');
 expect(p.room().id).toBe('k_sump');p.tick(10);p.stand(45);
 p.walk(116.5);p.jump(114.5,43);p.jump(112.5,41);p.stand(41);
 expect(p.crossed).toEqual([FANN_TOOLS_ROOM,'k_sump']);expect(p.h.abilities).toEqual(['swim']);
 expect(p.h.events).not.toContain('djump');
});

test('Short upper dry recess catches a real miss at f13, and ordinary recovery works in both directions',()=>{
 for(const [from,to] of [[44.5,49.5],[49.5,44.5]] as const){
   const p=fixture(tools,from,11);
   p.walk(46.5);p.stand(13);p.jump(to,11);p.stand(11);
   expect(p.h.events).not.toContain('djump');
 }
});

test('Top deck to future Pipe stays dry under simple walking; lower note needs deliberate descent into the actual shaft',()=>{
 const p=fixture(tools,53.5,11);
 p.walk(85.5);p.stand(11);p.walk(68.5);p.stand(11);
 p.tick(80);p.stand(11);p.drop(14);
 for(const [x,f] of [[71.5,17],[68.5,20],[71.5,23],[68.5,26],[71.5,29]] as const){
   p.walk(x);p.stand(f);
 }
 p.walk(80.5);p.stand(29);p.walk(84.5);p.stand(29);
 p.walk(68.5);p.jump(68.5,26);p.stand(26);
 for(const [x,f] of [[71.5,23],[68.5,20],[71.5,17],[68.5,14],[68.5,11]] as const){
   p.jump(x,f);p.stand(f);
 }
 p.walk(53.5);p.stand(11);p.walk(50.5);p.jump(44.5,11);p.walk(36.5);p.stand(11);
 p.walk(18.5);p.stand(11);expect(p.h.events).not.toContain('djump');
});

test('Continuous normal Sump walking reaches the cold apron without precision stopping, and old lower shaft returns normally',()=>{
 const p=fixture(sump,106.5,11,{x:119,y:40,w:1,h:5});
 for(const f of [14,17,20,23,26,29,32,35,38,41])p.drop(f);
 p.walk(112.5);p.stand(41);
 p.tick(65,'right');p.stand(45);expect(p.cx()).toBeLessThan(119);
 p.walk(116.5);p.jump(114.5,43);p.jump(112.5,41);p.stand(41);
 p.walk(106.5);
 for(const f of [38,35,32,29,26,23,20,17,14,11])p.jump(106.5,f);
 p.stand(11);expect(p.h.events).not.toContain('djump');
});
