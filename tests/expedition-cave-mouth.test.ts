import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { CAVE_MOUTH_LAYOUT,caveMouth } from '../src/world/expedition-cave-mouth';
import { names } from '../src/world/expedition-names';
import { ruinDrop } from '../src/world/expedition-ruin-drop';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_H,CELL_W,parseRoom } from '../src/world/room';
import { SOGD_PUBLIC } from '../src/world/sogd-evacuation';

test('Hall and Cave horizontal collars are keyed to the same real Public flag',()=>{
  expect(names.y*CELL_H+28).toBe(caveMouth.y*CELL_H+11);
  for(const [a,b,x,inner,f,i,j] of [[names,caveMouth,89,88,28,3,1],[caveMouth,names,0,1,11,-1,0]] as const){
    const {map,ents}=parseRoom(a);
    for(let y=f-5;y<f;y++)for(const u of [x,inner])expect(map.get(u,y)).toBe(T.EMPTY);
    expect(map.get(inner,f)).toBe(T.SOLID);
    expect(map.get(inner,f-6)).toBe(T.SOLID);
    expect(ents).toContainEqual({type:'gate',x:inner,y:f-5,h:5,flag:SOGD_PUBLIC,style:'shutter'});
    const routes=previewOpenings(a,b,i,j);
    expect(routes).toHaveLength(4);
    for(const route of routes)expect(route.gates).toEqual([SOGD_PUBLIC]);
  }
});

test('Drop and Cave roof have a matched centre, Public gate, and real reversible boards',()=>{
  expect(ruinDrop.x*CELL_W+73).toBe(caveMouth.x*CELL_W+CAVE_MOUTH_LAYOUT.roofMouth);
  expect(ruinDrop.y+ruinDrop.h).toBe(caveMouth.y);
  for(const [r,x,y,edge,floors] of [[ruinDrop,73,32,33,[29,31]],[caveMouth,43,1,0,[2,5,8]]] as const){
    const {map,ents}=parseRoom(r);
    expect(ents).toContainEqual({type:'gate',x,y,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'});
    for(let u=x;u<x+4;u++){
      expect(map.get(u,edge)).toBe(T.EMPTY);
      expect(map.get(u,y)).toBe(T.EMPTY);
      for(const f of floors)expect(map.get(u,f)).toBe(T.ONEWAY);
    }
    for(const u of [x-1,x+4])expect(map.get(u,y)).toBe(T.SOLID);
  }
  for(const routes of [previewOpenings(ruinDrop,caveMouth,2,2),previewOpenings(caveMouth,ruinDrop,1,-1)]){
    expect(routes).toHaveLength(3);
    for(const route of routes)expect(route.gates).toEqual([SOGD_PUBLIC]);
  }
});

test('real native checkpoint, new lower shaft below the old bridge, and remaining cave faces sealed',()=>{
  const {map,ents}=parseRoom(caveMouth);
  expect(ents.filter(e=>e.type==='start'||e.type==='save')).toEqual([{type:'start',x:24,y:10},{type:'save',x:24,y:10}]);
  expect(ents.filter(e=>['heart','secret','coins','enemy','npc'].includes(e.type))).toEqual([]);
  expect(map.get(24,11)).toBe(T.SOLID);
  for(let x=102;x<=108;x++){
    expect(map.get(x,28)).toBe(T.ONEWAY);
    for(let y=29;y<=32;y++)expect(map.get(x,y)).toBe(x>=103&&x<=106?T.EMPTY:T.SOLID);
  }
  for(const b of boundaries(caveMouth))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    const gap=x===0&&y>=6&&y<11 || y===0&&x>=43&&x<=46 || x===119&&y>=23&&y<=27 || y===33&&x>=103&&x<=106;
    expect(map.get(x,y),`${x},${y}`).toBe(gap?T.EMPTY:T.SOLID);
  }
  for(const sign of ents.filter(e=>e.type==='sign'))for(const t of [sign.text,sign.textTg,sign.textEn]){
    if(typeof t!=='string'||!t)throw new Error('Missing cave-mouth sign translation');
    expect(wrapText(t,170).length,t).toBeLessThanOrEqual(5);
  }
});
