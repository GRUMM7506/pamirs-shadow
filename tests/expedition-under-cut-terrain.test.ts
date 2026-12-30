import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeChalk} from '../src/world/expedition-chalk';
import {makeUnderCut} from '../src/world/expedition-under-cut';
import {makeUnderWaves} from '../src/world/expedition-under-waves';
import {UNDER_CUT_LAYOUT as C,UNDER_CUT_MASK,UNDER_CUT_ROOM,UNDER_CUT_GATE,isAuthoredUnderCut} from '../src/world/under-cut-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {roomAtCell} from '../src/world/world';
import {openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({roomAtCell:vi.fn()}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,double=false,gust=1,dash=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[...(double?['double' as const]:[]),...(dash?['dash' as const]:[])]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);h.blow=(def.wind??0)*gust;
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
      if(map.solidRect(p.x,p.y,p.body.w,p.body.h))throw new Error(`embedded x${cx()}/f${feet()}`);
    }
  };
  const walk=(to:number)=>{
    const dir=cx()<to?'right':'left';
    for(let i=0;i<650&&(dir==='right'?cx()<to:cx()>to);i++)tick(1,dir);
    tick(10);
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
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop};
}

const chalk=makeChalk(true,true,true),waves=makeUnderWaves(true,true),cut=makeUnderCut(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[chalk,waves,cut].find(r=>r.footprint?.[y-r.y]?.[x-r.x]==='1'));

test('179 exact masked room, both real Double seams and future Lamp/rim still stone',()=>{
 expect([cut.id,cut.footprint,isAuthoredUnderCut(cut),cut.secret]).toEqual([UNDER_CUT_ROOM,UNDER_CUT_MASK,true,true]);
 for(const b of boundaries(cut))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(cut.rows[y]![x],`${x}/${y}`).toBe((x===149&&y>=6&&y<=10)||(y===0&&x>=73&&x<=76)?'.':'#');
 }
 for(const [r,x,y,w,h] of [[waves,0,6,1,5],[cut,149,6,1,5],[chalk,73,33,4,1],[cut,73,0,4,1]] as const)
   expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag,e.need])).toEqual([[w,h,UNDER_CUT_GATE,undefined]]);
 expect(cut.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:C.start[0],y:C.start[1]},{type:'underCutRecords',x:C.choice[0],y:C.choice[1]}]);
 for(const [x,y] of [C.start,...C.stations,C.choice,C.cue]){
   const {map}=parseRoom(cut);
   expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)],`${x}/${y}`).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 }
 expect(makeUnderCut().rows[8]![149]).toBe('#');expect(makeUnderCut().rows[0]!.slice(73,77)).toBe('####');
});

test('Old Waves and Chalk geometry and entities remain byte-identical except real collars and the Chalk catch',()=>{
 const oldW=makeUnderWaves(true),oldC=makeChalk(true,true);
 for(let y=0;y<waves.rows.length;y++)for(let x=0;x<waves.rows[y]!.length;x++)
   if(waves.rows[y]![x]!==oldW.rows[y]![x])expect(x<=3&&y>=6&&y<=10,`${x}/${y}`).toBe(true);
 for(let y=0;y<chalk.rows.length;y++)for(let x=0;x<chalk.rows[y]!.length;x++)
   if(chalk.rows[y]![x]!==oldC.rows[y]![x])expect(x>=73&&x<=76&&y>=32&&y<=33,`${x}/${y}`).toBe(true);
 expect(waves.ents?.slice(0,oldW.ents?.length)).toEqual(oldW.ents);
 expect(chalk.ents?.slice(0,oldC.ents?.length)).toEqual(oldC.ents);
 expect(chalk.rows[32]!.slice(72,77)).toBe('#====');expect(chalk.rows[33]!.slice(72,77)).toBe('#....');
});

test('Physical right-side seam is traversable by walking within the true five-row lane, returning to Waves without touching arena',()=>{
 const w=fixture(waves,9.5,11,undefined,true);
 w.tick(90,'left');expect(w.cx()).toBeLessThan(0);
 const c=fixture(cut,145.5,11,undefined,true);
 c.tick(90,'right');expect(c.cx()).toBeGreaterThan(150);
});

test('Both side collars physically block a no-Double attempt and allow ordinary dry retreat',()=>{
 const w=fixture(waves,4.5,11,{x:0,y:6,w:1,h:5});
 w.tick(90,'left');w.stand(11);expect(w.cx()).toBeGreaterThan(1);
 w.walk(9.5);w.stand(11);expect(w.h.events).not.toContain('djump');
 const c=fixture(cut,145.5,11,{x:149,y:6,w:1,h:5});
 c.tick(90,'right');c.stand(11);expect(c.cx()).toBeLessThan(149);
 c.walk(135.5);c.stand(11);expect(c.h.events).not.toContain('djump');
});

test('Deliberate Down+Jump required beyond an ordinary Chalk miss: old catch still f32 and a cold gate safely catches f33',()=>{
 const c=fixture(chalk,71.5,29,{x:73,y:33,w:4,h:1});
 c.walk(74.5);c.stand(32);c.tick(60);c.stand(32);
 c.drop(33);c.tick(60);c.stand(33);
 c.jump(74.5,32);c.jump(77.5,29);c.stand(29);
 expect(c.h.events).not.toContain('djump');
});

test('Warm Chalk catch is not an involuntary exit: old miss still f32, deliberate fresh drop crosses only the real floor',()=>{
 const c=fixture(chalk,77.5,29,undefined,true);
 c.walk(74.5);c.stand(32);c.tick(60);c.stand(32);
 c.jump(71.5,29,18);c.stand(29);
 c.walk(74.5);c.stand(32);c.tick(2);c.tick(1,'down','jump');c.tick(50);
 expect(c.feet()).toBeGreaterThan(34);
});

test('Physical roof arrival and both Double ascents use real mounted treads; cold ceiling returns to dry corridor',()=>{
 const c=fixture(cut,74.5,3,undefined,true);
 c.drop(7);c.drop(11);
 c.jump(74.5,7,18);c.jump(74.5,3,18);
 c.tick(2);c.tick(24,'jump');expect(c.feet()).toBeLessThan(0);
 expect(c.h.events.filter(e=>e==='djump')).toHaveLength(2);
 const cold=fixture(cut,74.5,3,{x:73,y:0,w:4,h:1});
 cold.tick(24,'jump');cold.tick(60);cold.stand(3);cold.drop(7);cold.drop(11);
 cold.walk(90.5);cold.stand(11);expect(cold.h.events).not.toContain('djump');
});

test('Short dry recess: an ordinary missed jump catches at f13 and recovers in either direction',()=>{
 for(const [from,to] of [[104.5,100.5],[100.5,104.5]] as const){
   const c=fixture(cut,from,11);
   c.walk(102.5);c.stand(13);c.jump(to,11);c.stand(11);
   expect(c.h.events).not.toContain('djump');
 }
});

test('The optional western elbow has supported true Double steps to the lower cue and the full ordinary return corridor',()=>{
 const c=fixture(cut,115.5,11,undefined,true);
 c.walk(104.5);c.jump(100.5,11);c.walk(90.5);c.stand(11);
 c.walk(50.5);c.stand(11);c.walk(20.5);c.stand(11);c.walk(14.5);c.stand(11);
 for(const f of C.lower.treads.slice(1))c.drop(f);
 c.walk(45.5);c.stand(47);
 c.walk(14.5);
 for(const f of C.lower.treads.slice(0,-1).reverse())c.jump(14.5,f,18);
 c.stand(11);c.walk(20.5);c.stand(11);
 expect(c.h.events.filter(e=>e==='djump')).toHaveLength(9);
});
