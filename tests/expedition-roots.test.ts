import {ROOTS_DROP_FACE} from '../src/world/under-drop-route';
import { FANN_DRAIN_LATCH } from '../src/world/fann-drain';
import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { maze, MAZE_LAYOUT as M } from '../src/world/expedition-maze';
import { roots, makeFannRoots, ROOTS_LAYOUT as R } from '../src/world/expedition-roots';
import { FANN_ROOTS_MASK, ROOTS_PURSE, ROOTS_SECRET, ROOTS_VESSEL, isAuthoredFannRoots } from '../src/world/fann-roots';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_H, CELL_W, ownsTile, parseRoom } from '../src/world/room';

test('native d259 and d270 meet at the identical world seam and require no new key', () => {
  const [mL, mR, my] = M.rootsMouth;
  const [rL, rR, ry] = R.roof;
  expect(my + 1).toBe(maze.h * CELL_H);
  expect(ry).toBe(0);
  expect(maze.y + maze.h).toBe(roots.y);
  expect([maze.x * CELL_W + mL, maze.x * CELL_W + mR])
    .toEqual([roots.x * CELL_W + rL, roots.x * CELL_W + rR]);
  const m = parseRoom(maze).map, r = parseRoom(roots).map;
  for (const [map, left, right, boundary, treads] of [
    [m, mL, mR, my, M.rootsTreads], [r, rL, rR, ry, R.roofTreads],
  ] as const) {
    expect(map.get(left - 1, boundary)).toBe(T.SOLID);
    expect(map.get(right + 1, boundary)).toBe(T.SOLID);
    for (let x = left; x <= right; x++) {
      expect(map.get(x, boundary)).toBe(T.EMPTY);
      for (const f of treads) expect(map.get(x, f)).toBe(T.ONEWAY);
    }
  }
  for (const [a, b, x, y] of [[maze, roots, 2, 3], [roots, maze, 3, -1]] as const) {
    const routes = previewOpenings(a, b, x, y);
    expect(routes).toHaveLength(3);
    expect(routes.every(route => route.verticalTravel && route.gates.length === 0)).toBe(true);
  }
  const [l,right,f] = M.rootsBypass;
  for (let x = l; x <= right; x++) expect(m.get(x, f)).toBe(T.ONEWAY);
  for (let y = 44; y <= 46; y++) expect(m.get(77,y)).toBe(T.SOLID);
});

test('the actual roof, mine and guarded arena connect; quiet checkpoint and old permanent rewards have real supports', () => {
  const roots=makeFannRoots(true);
  expect(isAuthoredFannRoots(roots)).toBe(true);
  expect(roots.footprint).toEqual(FANN_ROOTS_MASK);
  expect(ownsTile(roots, 53, 38)).toBe(false);
  expect(ownsTile(roots, 129, 45)).toBe(true);
  const { map, ents } = parseRoom(roots);
  for (const b of boundaries(roots)) for (let k = 0; k < b.length; k++) {
    const x = b.x + (b.dy ? k : 0), y = b.y + (b.dx ? k : 0);
    const open = y === 0 && x >= R.roof[0] && x <= R.roof[1] || x===0 && y>=23 && y<=27 || x===149 && y>=23 && y<=27 || y===R.bolt[2] && x>=R.bolt[0] && x<=R.bolt[1];
    const [dropL,dropR,dropY]=ROOTS_DROP_FACE;
    expect(map.get(x,y), `tile ${x},${y}`).toBe(y===dropY&&x>=dropL&&x<=dropR?T.FAKE:open?T.EMPTY:T.SOLID);
  }
  expect(ents.filter(e => e.type === 'gate')).toEqual([
    {type:'gate',x:148,y:23,h:5,flag:'fann_echo_addressed',style:'light'},
    {type:'gate',x:R.bolt[0],y:R.bolt[2]-1,w:4,h:1,flag:FANN_DRAIN_LATCH,style:'bars'},
  ]);
  expect(ents.filter(e => e.type === 'start' || e.type === 'save')).toEqual([
    {type:'start',x:R.rest[0],y:R.rest[1]},
    {type:'save',x:R.rest[0],y:R.rest[1]},
  ]);
  expect(map.get(R.rest[0], R.rest[1]+1)).toBe(T.SOLID);
  expect(map.get(R.vessel[0], R.vessel[1]+1)).toBe(T.SOLID);
  expect(ents.filter(e => e.type === 'vessel')).toEqual([{type:'vessel',x:R.vessel[0],y:R.vessel[1],key:ROOTS_VESSEL}]);
  expect(ents.filter(e => e.type === 'secret').map(e=>e.key)).toEqual([ROOTS_SECRET]);
  expect(ents.filter(e => e.type === 'coins')).toEqual([{type:'coins',x:R.purse[0],y:R.purse[1],key:ROOTS_PURSE,amount:30,purse:true}]);
  const [l, top, right, bottom] = R.niche;
  for (let x=l; x<=right; x++) for (let y=top; y<=bottom; y++) expect(map.get(x,y)).toBe(T.FAKE);
  for (let x=l; x<=right; x++) expect(map.get(x,bottom+1)).toBe(T.SOLID);
  expect(ents.filter(e=>e.type==='enemy').map(e=>[e.kind,e.x,e.y])).toEqual([
    ['cbug',...R.cbug],['lurker',...R.lurker],
  ]);
  for (const [x,y] of [R.cbug,R.lurker]) expect(map.get(x,y+1)).toBe(T.SOLID);
});
