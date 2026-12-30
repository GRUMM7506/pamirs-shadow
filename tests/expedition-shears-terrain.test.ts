import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeSatchel} from '../src/world/expedition-satchel';
import {makeShears} from '../src/world/expedition-shears';
import {SHEARS_LAYOUT as S,SHEARS_ROOM,SHEARS_GATE,isAuthoredShears} from '../src/world/shears-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {crossing,openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';
vi.mock('../src/world/world',()=>({
  roomAtCell:(x:number,y:number)=>x===-32&&y===-20?makeSatchel(true,true):undefined,
}));
type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,wall=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,wall?['wall']:[]);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
  openSeams(def,map);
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
  const jump=(target:number,f:number)=>{
    tick(2);
    for(let i=0;i<68;i++){
      if(i>0&&p.onGround&&feet()===f&&Math.abs(cx()-target)<.26){tick(5);return;}
      const keys:Parameters<typeof mask>=Math.abs(cx()-target)<.2?[]:[cx()<target?'right':'left'];
      if(i<24)keys.push('jump');
      tick(1,...keys);
    }
    expect([feet(),Math.round(cx())]).toEqual([f,Math.round(target)]);
  };
  tick(4);
  const drop=(f:number)=>{
    tick(2);tick(1,'down','jump');tick(28);stand(f);
  };
  return {player:p,h,map,cx,feet,tick,walk,stand,jump,drop};
}

const satchel=makeSatchel(true,true),shears=makeShears(true),A=S.satchelApproach;
test('169 mounts only the exact Shears reciprocal gate and keeps true future faces stone',()=>{
  expect(isAuthoredShears(shears)).toBe(true);expect(shears.id).toBe(SHEARS_ROOM);
  const {map,ents}=parseRoom(shears);
  for(const b of boundaries(shears))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(shears.rows[y]![x],x+','+y).toBe(y===16&&x>=13&&x<=16?'.':'#');
  }
  for(const [x,y] of [S.start,S.station,...S.flock])expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  expect(ents.find(e=>e.type==='shearsYard')).toEqual({type:'shearsYard',x:43,y:10});
  for(const [r,x,y] of [[satchel,163,0],[shears,13,16]] as const)
    expect(r.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===y).map(e=>[e.w,e.h,e.flag])).toEqual([[4,1,SHEARS_GATE]]);
  expect(makeSatchel(true).rows[0]!.slice(163,167)).toBe('####');
  const old=makeSatchel(true);
  for(let y=0;y<satchel.rows.length;y++)for(let x=0;x<satchel.rows[y]!.length;x++)if(old.rows[y]![x]!==satchel.rows[y]![x]){
    expect(satchel.footprint![Math.floor(y/17)]![Math.floor(x/30)],x+','+y).toBe('1');
    if(y>=68&&x>=121)throw Error('changed old Satchel bag geometry');
  }
});
test('actual lower Satchel approach climbs from old catch to both dry rest galleries and roof, returning to the bag without other skills',()=>{
  const p=fixture(satchel,135.5,82,undefined,true);
  p.walk(50.5);p.stand(82);
  for(const f of [80,78,75,...A.steps]){
    p.jump(50.5,f);
    if(f===55||f===34){p.walk(43.5);p.stand(f);p.walk(50.5);p.stand(f);}
  }
  p.walk(95.5);p.stand(13);p.walk(131.5);p.stand(14);p.jump(136.5,11);
  p.walk(164.5);p.stand(11);
  for(const f of A.roofTreads)p.jump(164.5,f);
  p.walk(163.55);p.stand(4);p.tick(2);
  for(let t=0;t<24&&p.player.wallDir!==-1;t++)p.tick(1,'left','jump');
  expect(p.player.wallDir).toBe(-1);p.tick(2,'left');
  for(let i=0;i<30&&p.feet()>=0;i++)p.tick(1,'right','jump');
  expect(p.feet()).toBeLessThan(0);expect(p.h.events).toContain('walljump');
  const b=fixture(satchel,164.5,4,undefined,true);
  for(const f of [7,9,11])b.drop(f);
  b.walk(108.5);b.stand(14);b.jump(104.5,13);b.walk(85.5);b.jump(81.5,11);b.walk(50.5);
  for(const f of [...[...A.steps].reverse().slice(1),75,78,80,82])b.drop(f);
  b.walk(135.5);b.stand(82);
  const closed=fixture(satchel,164.5,4,{x:163,y:0,w:4,h:1},true);
  closed.tick(90,'left','jump');expect(closed.feet()).toBeGreaterThan(2);
  closed.walk(164.5);closed.stand(4);closed.drop(7);
});
test('Shears receiving lip and grounded flock pen can be visited and returned safely before a task',()=>{
  const p=fixture(shears,15.5,14,undefined,true);
  p.walk(20.5);p.stand(14);p.jump(25.5,12);p.jump(29.5,11);p.walk(81.5);p.stand(11);
  p.walk(25.5);p.stand(12);p.walk(15.5);p.stand(14);
  p.tick(1,'down','jump');let seam=null;
  for(let i=0;i<24&&!seam;i++){const x=p.player.cx,y=p.player.cy;p.tick(1);seam=crossing(shears,x,y,p.player.cx,p.player.cy);}
  expect(seam).toEqual({side:'d',cx:-32,cy:-20});
  const closed=fixture(shears,15.5,14,{x:13,y:16,w:4,h:1},true);
  closed.drop(16);closed.jump(15.5,14);closed.walk(20.5);closed.stand(14);
});
