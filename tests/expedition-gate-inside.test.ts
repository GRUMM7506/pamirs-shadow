import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { GATE_INSIDE_LAYOUT,gateInside } from '../src/world/expedition-gate-inside';
import { WEST_GATE_LAYOUT,westGate } from '../src/world/expedition-west-gate';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_W,parseRoom } from '../src/world/room';

test('d220/d222 cut a centred dry hatch with real reversible one-way landings and no gate',()=>{
  expect(westGate.x*CELL_W+WEST_GATE_LAYOUT.hatch[0]).toBe(gateInside.x*CELL_W+GATE_INSIDE_LAYOUT.mouth);
  expect(westGate.y+westGate.h).toBe(gateInside.y);
  const outside=parseRoom(westGate).map, inside=parseRoom(gateInside).map;
  for(let x=12;x<=17;x++){
    const gap=x>=13&&x<=16;
    expect(outside.get(x,48)).toBe(gap?T.ONEWAY:T.SOLID);
    for(const y of [49,50])expect(outside.get(x,y)).toBe(gap?T.EMPTY:T.SOLID);
    expect(inside.get(x,0)).toBe(gap?T.EMPTY:T.SOLID);
    for(const f of [2,5,8])expect(inside.get(x,f)).toBe(T.ONEWAY);
  }
  for(const routes of [previewOpenings(westGate,gateInside,0,3),previewOpenings(gateInside,westGate,0,-1)]){
    expect(routes).toHaveLength(3);
    for(const r of routes)expect(r.gates).toEqual([]);
  }
});

test('the actual inside witness and transport signs share a quiet grounded approach',()=>{
  const {map,ents}=parseRoom(gateInside);
  expect(ents.filter(e=>e.type==='sogdEvacuation')).toEqual([{type:'sogdEvacuation',part:'inside',x:42,y:10}]);
  expect(ents).toContainEqual({type:'start',x:21,y:10});
  expect(ents.filter(e=>['gate','enemy','secret','heart','coins','npc','merchant'].includes(e.type))).toEqual([]);
  for(let x=40;x<=44;x++) {
    expect(map.get(x,9)).toBe(T.EMPTY);
    expect(map.get(x,10)).toBe(T.EMPTY);
    expect(map.get(x,11)).toBe(T.SOLID);
  }
  for(const sign of ents.filter(e=>e.type==='sign'))for(const t of [sign.text,sign.textTg,sign.textEn]){
    if(typeof t!=='string'||!t)throw new Error('Missing Gate Interior sign translation');
    expect(wrapText(t,170).length,t).toBeLessThanOrEqual(5);
  }
});

test('only the new east courtyard and existing roof are cut; other future routes stay solid',()=>{
  const {map}=parseRoom(gateInside);
  for (const b of boundaries(gateInside))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),`${x},${y}`).toBe((y===0&&x>=13&&x<=16 || x===89&&y>=6&&y<=10)?T.EMPTY:T.SOLID);
  }
  for(const [l,r,f] of GATE_INSIDE_LAYOUT.lowerTreads)for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  for(let x=73;x<=76;x++)expect(map.get(x,29)).toBe(T.SOLID);
});
