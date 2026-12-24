import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeRetake} from '../src/world/expedition-retake';
import {makeUnderStage} from '../src/world/expedition-under-stage';
import {RETAKE_LAYOUT as R,RETAKE_MASK,RETAKE_ROOM,RETAKE_CHALK_GATE,RETAKE_STAGE_GATE,RETAKE_STAGE_NEED,isAuthoredRetake} from '../src/world/retake-route';
import {makeChalk} from '../src/world/expedition-chalk';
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






const retake=makeRetake(true,true),chalk=makeChalk(true,true),stage=makeUnderStage(true,true);
vi.mocked(roomAtCell).mockImplementation((x,y)=>[retake,chalk,stage].find(r=>
 r.footprint?.[y-r.y]?.[x-r.x]==='1'));
test('177 exact owned mask, only actual reciprocal gates, all closed future stone and preserve neighbors',()=>{
 expect([retake.id,retake.footprint,isAuthoredRetake(retake),retake.secret]).toEqual([RETAKE_ROOM,RETAKE_MASK,true,true]);
 for(const b of boundaries(retake))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
   expect(retake.rows[y]![x],`${x}/${y}`).toBe(x===0&&y>=23&&y<=27||y===0&&x>=103&&x<=106?'.':'#');
 }
 expect(retake.ents?.filter(e=>e.type!=='gate')).toEqual([{type:'start',x:98,y:10},{type:'retakeTrace',x:56,y:10}]);
 for(const [room,x,y,w,h,flag,need] of [[retake,0,23,1,5,RETAKE_CHALK_GATE,undefined],
   [chalk,89,6,1,5,RETAKE_CHALK_GATE,undefined],[retake,103,0,4,1,RETAKE_STAGE_GATE,RETAKE_STAGE_NEED],
   [stage,103,33,4,1,RETAKE_STAGE_GATE,RETAKE_STAGE_NEED],[stage,89,8,1,7,RETAKE_STAGE_GATE,RETAKE_STAGE_NEED]] as const){
   expect(room.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag,e.need])).toEqual([[w,h,flag,need]]);
 }
 expect(makeRetake().rows[0]!.slice(103,107)).toBe('####');
 expect(makeRetake().rows[25]![0]).toBe('#');
 for(const [now,old,allowed] of [[chalk,makeChalk(true),(x:number,y:number)=>x>=71&&x<=89&&y>=6&&y<=10],
   [stage,makeUnderStage(true),(x:number,y:number)=>x>=89&&x<=110&&y>=8&&y<=14||x>=103&&x<=106&&y>=15&&y<=33]] as const){
   for(let y=0;y<now.rows.length;y++)for(let x=0;x<now.rows[y]!.length;x++)
     if(now.rows[y]![x]!==old.rows[y]![x])expect(allowed(x,y),`${now.id}/${x}/${y}`).toBe(true);
   expect(now.ents?.slice(0,old.ents?.length)).toEqual(old.ents);
 }
 const {map}=parseRoom(retake);
 for(const [x,y] of [R.start,R.view])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
 expect(retake.rows[R.gap[2]]!.slice(54,58)).toBe('====');expect(retake.rows[R.gapFloor]!.slice(54,58)).toBe('####');
});
test('Stage curtain physically restores the exact old fight lane before any victory',()=>{
 const a=fixture(stage,78.5,15,{x:89,y:8,w:1,h:7});
 a.tick(120,'right');a.stand(15);expect(a.cx()).toBeLessThan(89);
 a.walk(78.5);a.stand(15);
 const s=fixture(stage,80.5,15);
 s.walk(104.5);s.stand(15);
 for(const f of R.stageTreads.slice(1))s.drop(f);
 s.tick(2);s.tick(1,'down','jump');s.tick(45);expect(s.feet()).toBeGreaterThan(34);
 const back=fixture(stage,104.5,30);
 for(const f of R.stageTreads.slice(0,-1).reverse())back.jump(104.5,f);
 back.walk(80.5);back.stand(15);
});
test('No-kit Stage return from roof arrival ordinary climbs and is safe on closed west side',()=>{
 const r=fixture(retake,104.5,3,{x:0,y:23,w:1,h:5});
 r.tick(65);r.stand(3);
 // One press per landing, including 2-tile upper collar: never depend on Double.
 r.drop(6);r.drop(8);r.drop(11);
 r.walk(58.5);r.stand(11);r.jump(53.5,11);r.stand(11);
 r.walk(38.5);r.walk(30.5);r.stand(13);r.jump(26.5,11);r.walk(14.5);r.stand(11);
 for(const f of R.westShaft.treads.slice(1))r.drop(f);
 r.walk(2.5);r.stand(28);r.tick(100,'left');r.stand(28);expect(r.cx()).toBeGreaterThan(1);
 r.walk(14.5);r.stand(28);
 for(const f of R.westShaft.treads.slice(0,-1).reverse())r.jump(14.5,f);
 r.walk(26.5);r.walk(35.5);r.stand(13);r.jump(38.5,11);
 r.walk(53.5);r.jump(58.5,11);r.walk(104.5);r.stand(11);
 for(const f of [8,6,3])r.jump(104.5,f);
 r.tick(2);r.tick(25,'jump');expect(r.feet()).toBeLessThan(0);
});
test('Both missing Double shutters stop actual movement and leave recovery',()=>{
 const a=fixture(chalk,87.5,11,{x:89,y:6,w:1,h:5});a.tick(90,'right');a.stand(11);expect(a.cx()).toBeLessThan(89);a.walk(80.5);a.stand(11);
 const b=fixture(retake,2.5,28,{x:0,y:23,w:1,h:5});b.tick(90,'left');b.stand(28);expect(b.cx()).toBeGreaterThan(1);b.walk(14.5);b.stand(28);
});
test('The genuine net catches early walks; ordinary jumps safely recover both ways',()=>{
 for(const [x,dir,to] of [[53.5,'right',58.5],[58.5,'left',53.5]] as const){
  const a=fixture(retake,x,11);
  a.tick(12,dir);a.tick(55);a.stand(14);
  a.jump(to,11);a.stand(11);
 }
});
test('Real Dash left crosses the four tile gap with ground beneath both ends, ordinary transit optional',()=>{
 const a=fixture(retake,58.5,11,undefined,false,1,true);
 a.tick(1,'left','dash');a.tick(12,'left');a.tick(30);a.stand(11);expect(a.cx()).toBeLessThan(54);
 expect(a.h.events).toContain('dash');
});
test('Lower physically separate reflection is reachable and returnable with ordinary no kit',()=>{
 const a=fixture(retake,104.5,11);
 for(const f of R.rightShaft.treads.slice(1))a.drop(f);
 a.walk(95.5);a.stand(29);
 for(const f of R.lowerShaft.treads.slice(1))a.drop(f);
 a.walk(108.5);a.stand(47);
 a.walk(95.5);
 for(const f of R.lowerShaft.treads.slice(0,-1).reverse())a.jump(95.5,f);
 a.walk(104.5);
 for(const f of R.rightShaft.treads.slice(0,-1).reverse())a.jump(104.5,f);
 a.stand(11);
});

test('Chalk to Retake genuine east passage and west return with Double only',()=>{
 const a=fixture(chalk,80.5,11,undefined,true);
 a.tick(100,'right');expect(a.cx()).toBeGreaterThan(90);
 const b=fixture(retake,2.5,28,undefined,true);
 b.walk(14.5);
 for(const f of R.westShaft.treads.slice(0,-1).reverse())b.jump(14.5,f);
 b.walk(26.5);b.walk(35.5);b.stand(13);b.jump(38.5,11);
 b.walk(53.5);b.jump(58.5,11);b.walk(66.5);b.stand(11);
 b.walk(58.5);b.jump(53.5,11);b.walk(38.5);b.walk(30.5);b.stand(13);
 b.jump(26.5,11);b.walk(14.5);
 for(const f of R.westShaft.treads.slice(1))b.drop(f);
 b.tick(200,'left');expect(b.cx()).toBeLessThan(0);
 expect(b.h.events).not.toContain('djump'); // only the reciprocal gate needs owned Double
});
