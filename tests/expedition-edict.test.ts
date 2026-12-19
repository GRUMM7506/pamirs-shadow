import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { EDICT_LAYOUT,edict } from '../src/world/expedition-edict';
import { ruinDrop } from '../src/world/expedition-ruin-drop';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,parseRoom } from '../src/world/room';

test('d211 and d215 are centred on the same dry five-tile opening and have no gate or side effect',()=>{
  expect(edict.y).toBe(ruinDrop.y);
  for(const [room,other,face,inner,otherCell] of [[edict,ruinDrop,59,58,2],[ruinDrop,edict,0,1,-1]] as const){
    const {map,ents}=parseRoom(room);
    for(let y=6;y<11;y++)for(const x of [face,inner])expect(map.get(x,y)).toBe(T.EMPTY);
    expect(map.get(face,5)).toBe(T.SOLID);
    expect(map.get(face,11)).toBe(T.SOLID);
    expect(ents.some(e=>e.type==='gate' && Math.abs(face-e.x)<3&&e.y>4&&e.y<12)).toBe(false);
    const routes=previewOpenings(room,other,otherCell,0);
    expect(routes).toHaveLength(4);
    for(const r of routes)expect(r.gates).toEqual([]);
  }
});

test('the decree needs a deliberate stairs-down approach; no duplicate lamp or hidden rewards',()=>{
  const {map,ents}=parseRoom(edict);
  expect(ents.filter(e=>e.type==='start')).toEqual([{type:'start',x:51,y:10}]);
  expect(ents.filter(e=>e.type==='sogdMemory')).toEqual([{type:'sogdMemory',x:11,y:19,panel:'edict'}]);
  expect(ents.filter(e=>['lamp','heart','secret','coins','gate'].includes(e.type))).toEqual([]);
  for(const x of [10,11,12,13,14]) {
    for(const roof of [11,12,13])expect(map.get(x,roof)).toBe(T.SOLID);
    expect(map.get(x,19)).toBe(T.EMPTY);
    expect(map.get(x,20)).toBe(T.SOLID);
  }
  for(const f of EDICT_LAYOUT.stairFloors)for(let x=17;x<=23;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  expect(ents.filter(e=>e.type==='enemy')).toEqual([{type:'enemy',kind:'crawler',x:4,y:24,patrol:1}]);
  for(let y=22;y<=24;y++){
    expect(map.get(2,y)).toBe(T.SOLID);
    expect(map.get(7,y)).toBe(T.SOLID);
  }
  expect(map.get(4,25)).toBe(T.SOLID);
});

test('future Cloth and all other borders remain physically closed even if the decree was read',()=>{
  const {map,ents}=parseRoom(edict);
  for(const b of boundaries(edict))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),`${x},${y}`).toBe(x===59&&y>=6&&y<11?T.EMPTY:T.SOLID);
  }
  for(const sign of ents.filter(e=>e.type==='sign'))for(const t of [sign.text,sign.textTg,sign.textEn]){
    if(typeof t!=='string'||!t)throw new Error('Missing Edict sign translation');
    expect(wrapText(t,170).length,t).toBeLessThanOrEqual(5);
  }
});
