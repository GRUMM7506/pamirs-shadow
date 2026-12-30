import {expect,test} from 'vitest';
import {TILE} from '../src/config';
import {makeTugaiSpoor} from '../src/world/expedition-tugai-spoor';
import type {RoomDef} from '../src/world/room';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeTugaiWaves} from '../src/world/expedition-tugai-waves';
import {isAuthoredWaves,WAVES_GATE,WAVES_LAYOUT as W,WAVES_MASK} from '../src/world/waves-route';
import {boundaries,parseRoom} from '../src/world/room';
import {mask,TestHost} from './helpers';

function fixture(def:RoomDef,x:number,f:number,allowWater=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[]);
  p.place(x*TILE-p.body.w/2,f*TILE-p.body.h);
  const cx=()=>p.cx/TILE, feet=()=>p.bottom/TILE;
  const tick=(n:number,...keys:Parameters<typeof mask>)=>{
    for(let i=0;i<n;i++){
      h.input.feed(mask(...keys));p.update(h);
      if(!allowWater)expect(p.inWater,`wet x${cx()}/f${feet()}`).toBe(false);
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
  return {player:p,h,cx,feet,tick,walk,stand,jump};
}

test('158 keeps exact Atlas ownership, one paired Double mouth, and future Net solid',()=>{
  const def=makeTugaiWaves(true),{map,ents}=parseRoom(def),closed=makeTugaiWaves();
  expect(isAuthoredWaves(def)).toBe(true);
  expect([def.x,def.y,def.w,def.h,def.footprint]).toEqual([8,18,3,2,[...WAVES_MASK]]);
  expect([map.w,map.h]).toEqual([90,34]);
  for(const b of boundaries(def))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dx?0:i),y=b.y+(b.dx?i:0);
    const open=x===89&&y>=6&&y<=10;
    expect(def.rows[y]![x],`Waves boundary ${x},${y}`).toBe(open?'.':'#');
    expect(closed.rows[y]![x]).toBe('#');
  }
  const [nx,nr,y]=W.net;
  for(let x=nx;x<=nr;x++)expect(def.rows[y]![x]).toBe('#');
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([[89,6,1,5,WAVES_GATE]]);
  expect(ents.filter(e=>e.type==='tugaiWaves').map(e=>[e.x,e.y])).toEqual([[...W.gong]]);
  for(let x=69;x<=77;x++)expect(map.get(x,22)).toBe(T.WATER);
  for(const [x,y] of [W.start,W.rope,W.gong,W.pattern]){
    expect(map.get(x,y-1)).toBe(T.EMPTY);
    expect(map.get(x,y)).toBe(T.EMPTY);
    expect(map.get(x,y+1)).toBe(T.SOLID);
  }
});

test('158 Spoor west opening is only its reserved row; old Willow, plug, shallows, and boar remain unchanged',()=>{
  const before=makeTugaiSpoor(true),after=makeTugaiSpoor(true,true),{map}=parseRoom(after);
  const changed:number[][]=[];
  for(let y=0;y<after.rows.length;y++)for(let x=0;x<after.rows[y]!.length;x++)if(after.rows[y]![x]!==before.rows[y]![x])changed.push([x,y]);
  expect(changed.every(([x,y])=>(x!<=4&&y!>=40&&y!<=44)||(x!>=5&&x!<=7&&y===44)||(x!>=8&&x!<=27&&y===43))).toBe(true);
  for(let y=40;y<=44;y++)for(let x=0;x<=4;x++)expect(map.get(x,y)).toBe(T.EMPTY);
  for(let x=0;x<=4;x++)expect(map.get(x,45)).toBe(T.SOLID);
  for(let x=5;x<=7;x++)expect(map.get(x,45)).toBe(T.WATER);
  expect(after.ents?.filter(e=>e.type!=='gate')).toEqual(before.ents?.filter(e=>e.type!=='gate'));
});

test('real no-kit Spoor refuge reaches the dry new sill and returns across the unchanged shallow lip',()=>{
  const p=fixture(makeTugaiSpoor(true,true),25.5,43);
  p.walk(9.5);p.stand(43);p.walk(6.5);p.stand(44);p.walk(3.75);p.stand(45);
  p.jump(6.4,44);p.jump(8.7,43);p.walk(25.5);p.stand(43);
});

test('real ordinary jumps use the upper refuge and the lower escape in both directions without wet feet',()=>{
  const p=fixture(makeTugaiWaves(true),84.5,11);
  p.walk(75);p.stand(11);
  p.walk(63);p.stand(11);
  p.walk(52);p.stand(11);
  p.jump(50,8);p.walk(46);p.stand(11);p.walk(31);p.stand(11);
  p.walk(62.5);p.stand(11);
  const descend=()=>{
    for(const f of [14,17,20,23]){
      p.tick(2);p.tick(1,'down','jump');p.tick(26);p.stand(f);
    }
  };
  const ascend=(x:number)=>{
    for(const f of [20,17,14,11]){p.jump(x,f);p.stand(f);}
  };
  descend();p.jump(66,22);p.jump(69.1,21);p.walk(80);p.stand(22);
  p.walk(83.5);p.stand(23);ascend(83.5);
  descend();p.jump(79.5,22);p.jump(77.5,21);p.walk(66);p.stand(22);
  p.walk(62.5);p.stand(23);ascend(62.5);p.walk(79);p.stand(11);
});

test('missed lower board reaches genuine bounded shallows and climbs back without Swimming',()=>{
  const p=fixture(makeTugaiWaves(true),73.5,21,true);
  p.tick(2);p.tick(1,'down','jump');p.tick(28);p.stand(23);
  expect(p.player.inWater).toBe(true);
  p.jump(73.5,21);p.stand(21);p.tick(10);
  expect(p.player.inWater).toBe(false);
});
