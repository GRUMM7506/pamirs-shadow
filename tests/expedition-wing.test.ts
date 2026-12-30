import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { CRYSTAL_LAYOUT as C,crystalWalk } from '../src/world/expedition-crystal';
import { WING_LAYOUT as W,wingShrine } from '../src/world/expedition-wing';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_W,ownsTile,parseRoom } from '../src/world/room';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

test('Both e655/e656 physical collars and previews require only raw Public',()=>{
  const [left,right,edge]=C.shrineMouth;
  expect(wingShrine.x*CELL_W+W.mouth).toBe(crystalWalk.x*CELL_W+left);
  expect(wingShrine.y).toBe(crystalWalk.y+crystalWalk.h);
  const sides=[
    [crystalWalk,wingShrine,left,edge,66,4,4,C.shrineTreads],
    [wingShrine,crystalWalk,W.mouth,0,W.shutter,0,-1,W.upperTreads],
  ] as const;
  expect(right-left+1).toBe(4);
  for(const [room,other,x,mouth,gate,i,j,treads] of sides){
    const {map,ents}=parseRoom(room);
    expect(ents.filter(e=>e.type==='gate')).toEqual([
      ...(room.id===crystalWalk.id?[{type:'gate',x:0,y:40,h:5,flag:'all:ab:double,fann_echo_addressed',style:'bars'}]:[]),
      {type:'gate',x,y:gate,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'},
    ]);
    for(let u=x;u<x+4;u++){
      expect(map.get(u,mouth)).toBe(T.EMPTY);
      for(const f of treads)expect(map.get(u,f)).toBe(T.ONEWAY);
    }
    for(const u of [x-1,x+4])expect(map.get(u,mouth)).toBe(T.SOLID);
    const views=previewOpenings(room,other,i,j);
    expect(views).toHaveLength(3);
    expect(views.every(v=>v.verticalTravel&&v.gates.length===1&&v.gates[0]===SOGD_PUBLIC)).toBe(true);
  }
  expect(C.shrineTreads[0]-C.trenchReturn[2]).toBe(3);
  expect(W.floor-W.upperTreads.at(-1)!).toBe(3);
});

test('Native Wing shrine and optional practice have dry support and no unfinished exits or duplicate awards',()=>{
  expect(wingShrine.footprint).toEqual(['111','001']);
  expect(ownsTile(wingShrine,21,18)).toBe(false);
  expect(ownsTile(wingShrine,72,28)).toBe(true);
  const {map,ents}=parseRoom(wingShrine);
  expect(ents.filter(e=>e.type==='shrine')).toEqual([
    {type:'shrine',x:30,y:8,ability:'double',need:SOGD_PUBLIC},
  ]);
  expect(ents.filter(e=>e.type==='crystal')).toEqual([{type:'crystal',x:6,y:10}]);
  expect(ents.filter(e=>['save','secret','coins','enemy','upgrade'].includes(e.type))).toEqual([]);
  expect(map.get(W.shrine[0],W.shrine[1]+1)).toBe(T.SOLID);
  expect(W.floor-W.dais[1]).toBe(2);
  expect(map.get(...W.start)).toBe(T.EMPTY);
  expect(map.get(W.start[0],W.floor)).toBe(T.SOLID);
  const [pl,pr,py]=W.practice;
  expect(W.floor-py).toBeGreaterThan(3);
  for(let x=pl;x<=pr;x++){
    expect(map.get(x,py)).toBe(T.ONEWAY);
    expect(map.get(x,W.floor)).toBe(T.SOLID);
  }
  const hints=ents.filter(e=>e.type==='hint');
  expect(hints).toHaveLength(2);
  const practiceHint=hints.find(e=>e.need==='double')!;
  expect(practiceHint).toMatchObject({x:46,y:8,w:6,h:3,need:'double'});
  for(const t of [practiceHint.text,practiceHint.textTg,practiceHint.textEn])expect(t).toContain('{jump}');
  const hatchHint=hints.find(e=>e.y===0)!;
  expect(hatchHint).toMatchObject({x:W.mouth,y:0,w:4,h:2});
  for(const t of [hatchHint.text,hatchHint.textTg,hatchHint.textEn])expect(t).toContain('{down}');
  for(const b of boundaries(wingShrine))for(let k=0;k<b.length;k++){
    const x=b.x+(b.dy?k:0),y=b.y+(b.dx?k:0);
    const [west,top,bottom]=W.mazeMouth;
    const open=y===0 && x>=W.mouth && x<W.mouth+4 || (x===west||x===W.glowMouth[0]) && y>=top && y<=bottom;
    expect(map.get(x,y),`Wing boundary ${x},${y}`).toBe(open?T.EMPTY:T.SOLID);
  }
});
