import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { cloth } from '../src/world/expedition-cloth';
import { WEST_GATE_LAYOUT,westGate } from '../src/world/expedition-west-gate';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_H,parseRoom } from '../src/world/room';

test('d216 and d219 are an ungated five-tile dry join at the shared world level',()=>{
  expect(cloth.y*CELL_H+11).toBe(westGate.y*CELL_H+28);
  for (const [room,other,x,inner,f,i,j] of [[cloth,westGate,0,1,11,-1,0],[westGate,cloth,89,88,28,3,1]] as const) {
    const {map,ents}=parseRoom(room);
    for(let y=f-5;y<f;y++)for(const c of [x,inner])expect(map.get(c,y)).toBe(T.EMPTY);
    expect(map.get(x,f)).toBe(T.SOLID);
    expect(map.get(x,f-6)).toBe(T.SOLID);
    expect(ents.some(e=>e.type==='gate'&&Math.abs(x-e.x)<3)).toBe(false);
    const routes=previewOpenings(room,other,i,j);
    expect(routes).toHaveLength(4);
    for(const r of routes)expect(r.gates).toEqual([]);
  }
});

test('the safe public notice and actual lower survey hold, with no fake rewards or conditions',()=>{
  const {map,ents}=parseRoom(westGate);
  expect(ents.filter(e=>e.type==='sogdEvacuation')).toEqual([{type:'sogdEvacuation',part:'outside',x:42,y:27}]);
  expect(ents).toContainEqual({type:'start',x:73,y:27});
  expect(ents.filter(e=>['enemy','gate','heart','secret','coins','merchant','npc'].includes(e.type))).toEqual([]);
  for(let x=40;x<=44;x++) {
    expect(map.get(x,27)).toBe(T.EMPTY);
    expect(map.get(x,28)).toBe(T.SOLID);
  }
  for(const [l,r,f] of WEST_GATE_LAYOUT.treads)for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  for(let x=11;x<=19;x++)expect(map.get(x,48)).toBe(x>=13&&x<=16?T.ONEWAY:T.SOLID);
});

test('only the Cloth arch and Under Gate hatch open; Potters stay sealed',()=>{
  const {map,ents}=parseRoom(westGate);
  for(const b of boundaries(westGate))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),`${x},${y}`).toBe((x===89&&y>=23&&y<28 || y===50&&x>=13&&x<=16)?T.EMPTY:T.SOLID);
  }
  for(const sign of ents.filter(e=>e.type==='sign'))for(const t of [sign.text,sign.textTg,sign.textEn]){
    if(typeof t!=='string'||!t)throw new Error('Missing West Gate sign translation');
    expect(wrapText(t,170).length,t).toBeLessThanOrEqual(5);
  }
});
