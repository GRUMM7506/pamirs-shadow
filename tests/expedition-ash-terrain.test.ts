import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {makeAsh} from '../src/world/expedition-ash';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeClay} from '../src/world/expedition-clay';
import {ASH_ROOM,ASH_LAYOUT as A,ASH_GATE,isAuthoredAsh} from '../src/world/ash-route';
import {CLAY_LAYOUT as C} from '../src/world/clay-route';
import {previewOpenings} from '../src/world/preview-passages';
import {ledgeOnMap} from '../src/world/ledge';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(def:RoomDef,x:number,f:number,seal=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[]);
  if(seal){
    const [l,r,y]=def.id===ASH_ROOM?A.clay.ash:A.clay.clay;
    // The actual shutter geometry; save/matching-proof is tested by the runtime lane.
    map.solids.push({x:l*TILE,y:y*TILE,w:(r-l+1)*TILE,h:TILE,active:true,oneWay:false,dx:0,dy:0});
  }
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
  return {player:p,h,cx,feet,tick,walk,stand,jump,drop};
}

test('160 exact footprint and one actual public boundary each way, no other Ash openings',()=>{
  const clay=makeClay(true,true,true),ash=makeAsh(true),ashClosed=makeAsh();
  expect(isAuthoredAsh(ash)).toBe(true);
  expect([ash.x,ash.y,ash.w,ash.h,ash.footprint]).toEqual([-30,5,2,2,['11','10']]);
  const {map,ents}=parseRoom(ash);
  expect([map.w,map.h]).toEqual([60,34]);
  for(const b of boundaries(ash))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(ash.rows[y]![x],`Ash boundary ${x},${y}`).toBe(y===33&&x>=13&&x<=16?'.':'#');
    expect(ashClosed.rows[y]![x]).toBe('#');
  }
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[13,33,4,1,ASH_GATE]]);
  expect(ents.filter(e=>e.type==='ashSamples').map(e=>[e.x,e.y])).toEqual([[...A.charred]]);
  expect(clay.ents?.find(e=>e.type==='ashWorkbench')).toMatchObject({x:A.gloss[0],y:A.gloss[1]});
  for(const [x,y] of [A.start,A.charred,A.shard]){
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  }
  for(const mouths of [previewOpenings(clay,ash,1,-1),previewOpenings(ash,clay,0,2)]){
    expect(mouths).toHaveLength(3);
    expect(mouths.every(m=>m.verticalTravel&&JSON.stringify(m.gates)===JSON.stringify([ASH_GATE]))).toBe(true);
  }
});

test('only the promised Clay roof and three treads change; kiln, matrix, Dye and prior mouths untouched',()=>{
  const old=makeClay(true,true),live=makeClay(true,true,true),{map}=parseRoom(live);
  for(let y=0;y<live.rows.length;y++)for(let x=0;x<live.rows[y]!.length;x++)if(live.rows[y]![x]!==old.rows[y]![x]){
    expect(x>=43&&x<=46&&[0,1,2,...A.clayTreads].includes(y),`${x},${y}`).toBe(true);
  }
  expect(live.ents?.filter(e=>e.type!=='ashWorkbench'&&!(e.type==='gate'&&e.y===0))).toEqual(old.ents);
  const [pl,pt,,pb]=C.plug;
  for(let y=pt;y<=pb;y++)expect(map.get(pl,y)).toBe(T.BREAK);
  const [dl,dr,dy]=C.dye;
  for(let x=dl;x<=dr;x++)expect(map.get(x,dy)).toBe(T.SOLID);
});

test('actual Clay ascent and deliberate dry recovery after a miss or closed 32px-clear shutter',()=>{
  const clay=makeClay(true,true,true);
  const p=fixture(clay,39.5,11,true);
  p.walk(44.5);p.stand(11);p.jump(44.5,8);p.stand(8);
  p.tick(34,'right','jump');p.tick(18);p.stand(11);
  p.walk(44.5);p.jump(44.5,8);p.jump(44.5,5);p.jump(44.5,3);p.stand(3);
  p.tick(24,'jump');p.tick(24);p.stand(3);
  for(const f of [5,8,11])p.drop(f);
  p.walk(52.5);p.stand(11);
});

test('real native takeoff clears the open Clay roof with no kit; standard emergence finds a dry Ash landing',()=>{
  const p=fixture(makeClay(true,true,true),44.5,11);
  for(const f of [8,5,3])p.jump(44.5,f);
  let i=0;
  while(i++<25&&p.player.bottom>=0)p.tick(1,'jump');
  expect(p.player.bottom).toBeLessThan(0);
  const ash=parseRoom(makeAsh(true)).map,w=p.player.body.w,h=p.player.body.h;
  const spot=ledgeOnMap(ash,14.5*TILE-w/2,ash.ph-h-2,w,h,1);
  expect(spot).toBeTruthy();
  expect([spot!.x/TILE+w/(2*TILE), (spot!.y+h)/TILE]).toEqual([14.5,31]);
  expect(ash.solidRect(spot!.x,spot!.y,w,h)).toBe(false);
});

test('actual Ash dry loop from receipt through both grounded samples to the intentional Down crossing and blocked return',()=>{
  const def=makeAsh(true),p=fixture(def,14.5,31);
  p.tick(50);p.stand(31);p.walk(19.5);p.stand(31);p.walk(14.5);p.stand(31);
  for(const f of [28,25,22,19,16])p.jump(14.5,f);
  p.walk(15.6);p.jump(18.8,14);p.walk(23.5);p.stand(14);
  p.jump(24.5,13);p.jump(29.2,11);p.walk(30.5);p.stand(11);p.walk(40.5);p.stand(11);
  p.walk(24.5);p.stand(13);p.walk(19);p.stand(14);p.walk(14.5);p.stand(16);
  for(const f of [19,22,25,28,31])p.drop(f);
  p.tick(50);p.stand(31); // The exit never auto-drops a player staying on the board.
  p.tick(1,'down','jump');p.tick(18);
  expect(p.player.y).toBeGreaterThanOrEqual(34*TILE);
  // checkExit takes the new upper body to y=1. The native fall is caught by the first board.
  const clay=fixture(makeClay(true,true,true),44.5,(1+p.player.body.h)/TILE);
  clay.tick(28);clay.stand(3);
  for(const f of [5,8,11])clay.drop(f);
  const closed=fixture(def,14.5,31,true);
  closed.drop(33);closed.jump(14.5,31);
  closed.walk(19.5);closed.stand(31);
});
