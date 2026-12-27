import {describe,it,expect} from 'vitest';
import {EXPEDITION} from '../src/world/expedition';
import {CELL_W,CELL_H,boundaries} from '../src/world/room';
import {makeRimNeonRoad} from '../src/world/expedition-rim-neon-road';
import {RIM_NEON_ROAD_LAYOUT as L,RIM_NEON_ROAD_GATE,isAuthoredRimNeonRoad} from '../src/world/neon-rim-road-route';
// Authored, manually played Last Call geometry from exact pre-240 revision.
// Only the new 6x5 collar can differ.
const OLD_LAST_CALL_ROWS=[
  '############################################################',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######................................######',
  '#######.........######....######......................######',
  '#######.........######....######......................######',
  '#######.........######....######......................######',
  '#######.........######....######........===...........######',
  '#######.........######....######......................######',
  '#######.........######....######......................######',
  '#######.........######....######............=.........######',
  '#######.........######....######......................######',
  '#############...######....######......................????##',
  '#############.............######.................=....????##',
  '#############.........................................######',
  '#############.........................................######',
  '#############........................====###################',
  '................................................############',
  '................................................############',
  '........................................=.......############',
  '................................................############',
  '................................................############',
  '#############............######..........###################',
  '#############............######..........###################',
  '############======#############..........###################',
  '#############....##############..........###################',
  '#############....##############^^^^^^^^^^###################',
  '#############....###########################################',
] as const;
describe('240 authored Neon rooftop branch',()=>{
 it('preserves every old tile outside the necessary new collar, including original isolated brackets and reward pocket',()=>{
  const old=EXPEDITION.find(r=>r.id==='c_last_call')!,road=makeRimNeonRoad(true);
  expect(old.rows).toHaveLength(OLD_LAST_CALL_ROWS.length);
  for(let y=0;y<old.rows.length;y++)for(let x=0;x<old.rows[y]!.length;x++){
   const changed=x>=54&&x<=59&&y>=6&&y<=10;
   expect(old.rows[y]![x]).toBe(changed?'.':OLD_LAST_CALL_ROWS[y]![x]);
  }
  expect(old.rows[11]!.slice(54,60)).toBe('######');
  expect(old.rows[19]![49]).toBe('=');expect(old.rows[16]![44]).toBe('=');expect(old.rows[13]!.slice(40,43)).toBe('===');
  expect(old.ents?.filter(e=>e.type==='gate'&&e.flag===RIM_NEON_ROAD_GATE)).toEqual([{type:'gate',flag:RIM_NEON_ROAD_GATE,x:59,y:6,w:1,h:5,style:'bars'}]);
  expect(old.ents?.some(e=>e.type==='gate'&&e.flag==='c_caller_shutter')).toBe(true);
  expect(old.ents?.some(e=>e.type==='coins'&&e.key==='coins:c_last_call:glass')).toBe(true);
  expect(old.x*CELL_W+L.call[0]+1).toBe(road.x*CELL_W+L.west[0]);
  expect(old.y*CELL_H+L.call[1]).toBe(road.y*CELL_H+L.west[1]);
 });
 it('has real roof-supported beam, dry decks, short retry ladder and no opening to future neighbours',()=>{
  const d=makeRimNeonRoad(true),sealed=makeRimNeonRoad();
  expect(isAuthoredRimNeonRoad(d)).toBe(true);
  for(const b of boundaries(d))for(let i=0;i<b.length;i++){
   const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0),open=x===0&&y>=6&&y<=10;
   expect(d.rows[y]![x]).toBe(open?'.':'#');expect(sealed.rows[y]![x]).toBe('#');
  }
  for(const [l,r,f] of [L.launch,L.target,L.catch,L.lower])for(let x=l;x<=r;x++)expect(d.rows[f]![x]).toBe('#');
  for(const [x,y] of [L.start,L.control,L.read]){expect(d.rows[y]![x]).toBe('.');expect(d.rows[y-1]![x]).toBe('.');expect(d.rows[y+1]![x]).toBe('#');}
  for(const [l,t,r,b] of [L.beam,...L.beamStruts])for(let x=l;x<=r;x++)for(let y=t;y<=b;y++)expect(d.rows[y]![x]).toBe('#');
  expect(d.rows[17]![28]).toBe('#');expect(d.rows[17]![31]).toBe('#');
  expect(d.ents?.some(e=>e.type==='platform'||e.type==='anchor'||e.type==='gate')).toBe(false);
 });
});
