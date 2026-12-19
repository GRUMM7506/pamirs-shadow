import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { CLOTH_LAYOUT,cloth } from '../src/world/expedition-cloth';
import { edict } from '../src/world/expedition-edict';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,parseRoom } from '../src/world/room';

test('Cloth east and Edict west d214/d217 form a dry exact midpoint with no flags',()=>{
  expect(edict.y).toBe(cloth.y);
  for(const [room,other,face,inner,otherCell] of [[cloth,edict,89,88,3],[edict,cloth,0,1,-1]] as const) {
    const {map,ents}=parseRoom(room);
    for(let y=6;y<11;y++)for(const x of [face,inner])expect(map.get(x,y)).toBe(T.EMPTY);
    expect(map.get(face,5)).toBe(T.SOLID);
    expect(map.get(face,11)).toBe(T.SOLID);
    expect(ents.some(e=>e.type==='gate'&&Math.abs(face-e.x)<3)).toBe(false);
    const routes=previewOpenings(room,other,otherCell,0);
    expect(routes).toHaveLength(4);
    for(const r of routes)expect(r.gates).toEqual([]);
  }
});

test('the inside cloth stance needs an actual passage around the spine, without a duplicate lamp or reward',()=>{
  const {map,ents}=parseRoom(cloth);
  expect(ents.filter(e=>e.type==='sogdMemory')).toEqual([{type:'sogdMemory',x:16,y:24,panel:'cloth'}]);
  expect(ents.filter(e=>['lamp','enemy','secret','heart','coins'].includes(e.type))).toEqual([]);
  expect(ents.filter(e=>e.type==='gate')).toEqual([{type:'gate',x:13,y:32,w:4,h:1,flag:'sogd_public:open',style:'shutter'}]);
  for(const [l,r,f] of CLOTH_LAYOUT.treads)for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  for(let y=11;y<=22;y++)expect(map.get(20,y)).toBe(T.SOLID);
  for(const y of [23,24])expect(map.get(20,y)).toBe(T.EMPTY);
  for(let x=13;x<=21;x++)expect(map.get(x,25)).toBe(T.SOLID);
  for(let x=25;x<=28;x++)expect(map.get(x,23)).toBe(T.SOLID);
  expect(ents).toContainEqual({type:'start',x:78,y:10});
});

test('the two upper arches and Public shortcut are the only physically cut faces',()=>{
  const {map,ents}=parseRoom(cloth);
  for(const b of boundaries(cloth))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),`${x},${y}`).toBe(((x===0||x===89)&&y>=6&&y<11 || y===33&&x>=13&&x<=16)?T.EMPTY:T.SOLID);
  }
  for(const sign of ents.filter(e=>e.type==='sign'))for(const t of [sign.text,sign.textTg,sign.textEn]) {
    if(typeof t!=='string'||!t)throw new Error('Missing Cloth sign translation');
    expect(wrapText(t,170).length,t).toBeLessThanOrEqual(5);
  }
});
