import { expect,test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { wrapText } from '../src/gfx/font';
import { cistern } from '../src/world/expedition-cistern';
import { NAMES_LAYOUT,names } from '../src/world/expedition-names';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries,CELL_H,parseRoom } from '../src/world/room';

test('Cistern and Names d224/d226 share an unconditional dry opening at the atlas midpoint',()=>{
  expect(cistern.y*CELL_H+11).toBe(names.y*CELL_H+28);
  for(const [a,b,x,inner,f,i,j] of [[cistern,names,89,88,11,3,0],[names,cistern,0,1,28,-1,1]] as const){
    const {map,ents}=parseRoom(a);
    for(let y=f-5;y<f;y++)for(const u of [x,inner])expect(map.get(u,y)).toBe(T.EMPTY);
    expect(map.get(x,f)).toBe(T.SOLID);
    expect(ents.some(e=>e.type==='gate'&&Math.abs(e.x-x)<=2)).toBe(false);
    const routes=previewOpenings(a,b,i,j);
    expect(routes).toHaveLength(4);
    for(const r of routes)expect(r.gates).toEqual([]);
  }
});

test('the first-time witness barrier is a solid-capped AND and the only lamp needs both genuine facts',()=>{
  const {map,ents}=parseRoom(names);
  expect(ents.filter(e=>e.type==='gate')).toEqual([
    {type:'gate',x:29,y:22,h:6,flag:'all:sogd_edict:open,sogd_cloth:open',style:'light'},
    {type:'gate',x:88,y:23,h:5,flag:'sogd_public:open',style:'shutter'},
  ]);
  expect(ents.filter(e=>e.type==='lamp')).toEqual([{
    type:'lamp',x:53,y:21,flag:'sogd_public',need:1,requires:['sogd_edict:open','sogd_cloth:open'],
    requiresLight:true,persist:true,legacyKey:'lamp:r_sogd_names:23,14',
  }]);
  expect(ents.filter(e=>e.type==='sogdMemory')).toEqual([
    {type:'sogdMemory',x:24,y:27,panel:'witnessGate'},
    {type:'sogdMemory',x:53,y:21,panel:'names'},
  ]);
  for(let y=17;y<=21;y++)expect(map.get(29,y)).toBe(T.SOLID);
  for(let y=22;y<=27;y++)expect(map.get(29,y)).toBe(T.EMPTY);
  for(let y=28;y<=33;y++)expect(map.get(29,y)).toBe(T.SOLID);
  expect(ents).toContainEqual({type:'start',x:7,y:27});
  expect(map.get(7,28)).toBe(T.SOLID);
  expect(map.get(53,22)).toBe(T.SOLID);
  expect(map.get(53,24)).toBe(T.SOLID); // actual opaque floor between lower room and lamp.
  for(let y=25;y<=27;y++)expect(map.get(53,y)).toBe(T.EMPTY);
});

test('receiving pocket is reversible terrain, with a separately gated eastern cave aperture',()=>{
  const {map,ents}=parseRoom(names);
  for(const b of boundaries(names))for(let i=0;i<b.length;i++){
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    expect(map.get(x,y),`${x},${y}`).toBe((x===0||x===89)&&y>=23&&y<=27?T.EMPTY:T.SOLID);
  }
  for(const [l,r,f] of NAMES_LAYOUT.receivingTreads)for(let x=l;x<=r;x++)expect(map.get(x,f)).toBe(T.ONEWAY);
  expect(map.get(77,40)).toBe(T.SOLID);
  expect(ents.filter(e=>['heart','coins','secret','enemy'].includes(e.type))).toEqual([]);
  for(const sign of ents.filter(e=>e.type==='sign'))for(const t of [sign.text,sign.textTg,sign.textEn]){
    if(typeof t!=='string'||!t)throw new Error('Missing Names sign translation');
    expect(wrapText(t,170).length,t).toBeLessThanOrEqual(5);
  }
});
