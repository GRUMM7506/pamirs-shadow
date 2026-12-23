import {expect,test,vi} from 'vitest';
import {TILE} from '../src/config';
import {T} from '../src/engine/tilemap';
import {Player} from '../src/game/player';
import {makeWool} from '../src/world/expedition-wool';
import {makeAshtFold} from '../src/world/expedition-asht-fold';
import {makeAshtSalt} from '../src/world/expedition-asht-salt';
import {makeWaterlineRock,waterlineRock,WATERLINE_ROCK_LAYOUT as R} from '../src/world/expedition-waterline-rock';
import {WOOL_FOLD_GATE,WOOL_LAYOUT as W,WOOL_ROOM,WOOL_WEST_GATE,isAuthoredWool} from '../src/world/wool-route';
import {boundaries,parseRoom,type RoomDef} from '../src/world/room';
import {previewOpenings} from '../src/world/preview-passages';
import {crossing,openSeams} from '../src/world/threshold';
import {mask,TestHost} from './helpers';

vi.mock('../src/world/world',()=>({
  roomAtCell:(x:number,y:number)=>x===-26&&y===-12?makeAshtSalt(true,true):undefined,
}));

type Collider={x:number,y:number,w:number,h:number};
function fixture(def:RoomDef,x:number,f:number,seal?:Collider,collar=false){
  const {map}=parseRoom(def),p=new Player(),h=new TestHost(map,[]);
  if(collar)openSeams(def,map);
  if(seal)map.solids.push({x:seal.x*TILE,y:seal.y*TILE,w:seal.w*TILE,h:seal.h*TILE,
    active:true,oneWay:false,dx:0,dy:0});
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

const wool=makeWool(true,true,true),rock=makeWaterlineRock(true),salt=makeAshtSalt(true,true);

test('166 exact mask, dry anchors, three different mounted faces and no extra exit',()=>{
  expect(isAuthoredWool(wool)).toBe(true);
  expect([wool.id,wool.x,wool.y,wool.footprint,wool.secret]).toEqual([WOOL_ROOM,-28,-13,['111','100'],true]);
  const unlinked=makeWool();
  for(const b of boundaries(wool))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const admitted=(x===0&&y>=6&&y<=10)||(x>=73&&x<=76&&(y===0||y===16));
    expect(wool.rows[y]![x],x+','+y).toBe(admitted?'.':'#');
    expect(unlinked.rows[y]![x]).toBe('#');
  }
  const {map,ents}=parseRoom(wool);
  expect(ents.filter(e=>e.type==='gate').map(e=>[e.x,e.y,e.w,e.h,e.flag])).toEqual([
    [0,6,1,5,WOOL_WEST_GATE],[73,16,4,1,WOOL_WEST_GATE],[73,0,4,1,WOOL_FOLD_GATE],
  ]);
  expect(ents.filter(e=>e.type!=='gate').map(e=>e.type)).toEqual(['start','woolYarn']);
  for(const [x,y] of [W.start,W.loom,W.stake,...W.yarn])
    expect([map.get(x,y-1),map.get(x,y),map.get(x,y+1)]).toEqual([T.EMPTY,T.EMPTY,T.SOLID]);
  const fold=makeAshtFold(true,true);
  expect(fold.ents?.filter(e=>e.type==='gate'&&e.y===16).map(e=>[e.x,e.w,e.h,e.flag])).toEqual([[13,4,1,WOOL_FOLD_GATE]]);
  expect(fold.rows[16]!.slice(13,17)).toBe('....');
  for(const [a,b,i,j,n,flag] of [
    [rock,wool,4,0,4,WOOL_WEST_GATE],[wool,rock,-1,0,4,WOOL_WEST_GATE],
    [wool,salt,2,1,3,WOOL_WEST_GATE],[salt,wool,2,-1,3,WOOL_WEST_GATE],
    [wool,fold,2,-1,3,WOOL_FOLD_GATE],[fold,wool,0,1,3,WOOL_FOLD_GATE],
  ] as const){
    if(b.secret)expect(previewOpenings(a,b,i,j)).toEqual([]);
    if(flag===WOOL_FOLD_GATE)continue; // Actual secret Fold isolation has no adjacent preview.
    const open=previewOpenings(a,{...b,secret:false},i,j);
    expect(open,[a.id,b.id].join(' → ')).toHaveLength(n);
    expect(open.map(o=>o.gates),a.id+' → '+b.id).toEqual(Array.from({length:n},()=>[flag]));
  }
});

test('old Rock permissions, wet basin, Spur and Salt valve, brine and pocket are not rewritten',()=>{
  expect(rock.ents?.filter(e=>e.x!==119)).toEqual(waterlineRock.ents);
  for(let y=0;y<rock.rows.length;y++)for(let x=0;x<120;x++)if(rock.rows[y]![x]!==waterlineRock.rows[y]![x]){
    expect(x===109&&y===12||x>=110&&y>=6&&y<=10,[x,y].join(',')).toBe(true);
  }
  expect(rock.rows[R.gauge[2]]).toBe(waterlineRock.rows[R.gauge[2]]);
  expect(rock.rows[R.spur[2]]).toBe(waterlineRock.rows[R.spur[2]]);
  const oldSalt=makeAshtSalt(true);
  expect(salt.ents?.filter(e=>!(e.type==='gate'&&e.y===0))).toEqual(oldSalt.ents);
  for(let y=0;y<salt.rows.length;y++)for(let x=0;x<90;x++)if(salt.rows[y]![x]!==oldSalt.rows[y]![x]){
    expect(x>=73&&x<=76&&(y<=21||y===24||y===27),[x,y].join(',')).toBe(true);
    expect(salt.footprint![Math.floor(y/17)]![Math.floor(x/30)]).toBe('1');
  }
});

test('Rock from existing Spur climb turns right onto the dry gallery; closed proof remains recoverable',()=>{
  const p=fixture(rock,105.5,24);
  for(const f of [21,18,15,12])p.jump(105.5,f);
  p.walk(109.2);p.stand(12);
  p.jump(112.5,11);p.stand(11);p.tick(60,'right');
  expect(p.cx()).toBeGreaterThan(120);
  const back=fixture(rock,118.5,11);
  back.walk(105.5);back.stand(12);
  for(const f of [15,18,21,24])back.drop(f);
  const closed=fixture(rock,114.5,11,{x:119,y:6,w:1,h:5});
  closed.tick(200,'right');closed.stand(11);expect(closed.cx()).toBe(118.6875);
  closed.walk(105.5);closed.stand(12);
  const west=fixture(wool,8.5,11);
  west.tick(100,'left');west.stand(11);expect(west.cx()).toBeLessThan(0);
});

test('Wool ordinary walk cannot reach matching Salt shaft through the hard floor; deliberate dry turn and both exits work',()=>{
  const p=fixture(wool,73.9,11,undefined,true);
  p.tick(100);p.stand(11);
  p.walk(79.4);p.stand(11);p.drop(14);
  p.walk(74.4);p.stand(14);
  const from={x:p.player.cx,y:p.player.cy};
  p.tick(1,'down','jump');
  let result:ReturnType<typeof crossing>=null;
  for(let t=0;t<36&&!result;t++){
    p.tick(1);
    result=crossing(wool,from.x,from.y,p.player.cx,p.player.cy);
  }
  expect(result).toEqual({side:'d',cx:-26,cy:-12});
  const isolated=fixture(wool,74.5,14,undefined,true);
  isolated.tick(24);isolated.stand(14);
  isolated.walk(79.45);isolated.stand(14);
  isolated.jump(79.5,11);isolated.walk(46.5);isolated.stand(11);
  const closed=fixture(wool,74.5,14,{x:73,y:16,w:4,h:1},true);
  closed.drop(16);closed.walk(79.5);closed.stand(16);
  for(const f of [14,11])closed.jump(79.5,f);
});

test('Salt dry roof chimney uses ordinary jumps both ways and closes without crushing a dry arrival',()=>{
  const s=fixture(salt,82.5,28);
  s.walk(74.45);s.stand(28);
  for(const f of [27,24,21,18,15,12,9,6,3])s.jump(74.5,f);
  s.tick(16,'jump');
  expect(s.player.cy).toBeLessThan(0);
  const back=fixture(salt,74.5,3);
  for(const f of [6,9,12,15,18,21,24,27,28])back.drop(f);
  back.walk(82.5);back.stand(28);
  const locked=fixture(salt,74.5,3,{x:73,y:0,w:4,h:1});
  locked.tick(50,'jump');locked.stand(3);
  for(const f of [6,9])locked.drop(f);
});

test('Wool Fold roof and sheltered yarn shelf have honest ordinary routes and dry failure positions',()=>{
  const p=fixture(wool,75.5,11);
  for(const f of [8,5,3])p.jump(75.5,f);
  p.tick(16,'jump');expect(p.player.cy).toBeLessThan(0);
  const incoming=fixture(wool,75.5,3);
  for(const f of [5,8,11])incoming.drop(f);
  incoming.walk(21.4);incoming.stand(11);
  for(const f of [14,17,20,23])incoming.drop(f);
  incoming.walk(14.4);incoming.stand(23);incoming.walk(21.4);
  for(const f of [20,17,14,11])incoming.jump(21.5,f);
  const closed=fixture(wool,75.5,3,{x:73,y:0,w:4,h:1});
  closed.tick(50,'jump');closed.stand(3);
  for(const f of [5,8,11])closed.drop(f);
});
