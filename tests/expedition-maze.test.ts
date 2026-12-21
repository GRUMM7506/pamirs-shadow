import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { crystalWalk, CRYSTAL_LAYOUT as C } from '../src/world/expedition-crystal';
import { maze, MAZE_LAYOUT as M } from '../src/world/expedition-maze';
import { wingShrine, WING_LAYOUT as W } from '../src/world/expedition-wing';
import { FANN_MAZE_MASK, isAuthoredFannMaze } from '../src/world/fann-maze';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_H, CELL_W, ownsTile, parseRoom } from '../src/world/room';

test('d260/d257 and d234/d258 align on both real faces and expose only ungated openings', () => {
  const [x, top, bottom, floor] = M.east;
  const [wx, wt, wb] = W.mazeMouth, wf = W.floor;
  expect([x + 1, wx]).toEqual([maze.w * CELL_W, 0]);
  expect(maze.x + maze.w).toBe(wingShrine.x);
  for (const [from, to] of [[top, wt], [bottom, wb], [floor, wf]])
    expect(maze.y * CELL_H + from).toBe(wingShrine.y * CELL_H + to);
  const [l, r, north] = M.mouth, [cl, cr, cy] = C.mazeMouth;
  expect([l, r, north]).toEqual([cl, cr, 0]);
  expect(maze.x).toBe(crystalWalk.x);
  expect(maze.y * CELL_H + north).toBe(crystalWalk.y * CELL_H + cy + 1);
  // Crystal's actual lip is inside its bounding rectangle, over an unowned cell.
  expect(ownsTile(crystalWalk, cl, cy)).toBe(true);
  expect(ownsTile(crystalWalk, cl, cy + 1)).toBe(false);
  const mazeMap = parseRoom(maze).map;
  const wingMap = parseRoom(wingShrine).map;
  const crystalMap = parseRoom(crystalWalk).map;
  for (let y = top; y <= bottom; y++) {
    expect(mazeMap.get(x, y)).toBe(T.EMPTY);
    expect(wingMap.get(wx, wt + y - top)).toBe(T.EMPTY);
  }
  expect(mazeMap.get(x, floor)).toBe(T.SOLID);
  expect(wingMap.get(wx, wf)).toBe(T.SOLID);
  for (let u = l; u <= r; u++) {
    expect(mazeMap.get(u, north)).toBe(T.EMPTY);
    expect(crystalMap.get(u, cy)).toBe(T.EMPTY);
    for (const row of M.upperTreads) expect(mazeMap.get(u, row)).toBe(T.ONEWAY);
  }
  for (const [a, b, row] of C.mazeTreads) for (let u = a; u <= b; u++)
    expect(crystalMap.get(u, row)).toBe(T.ONEWAY);
  for (const [a, b, i, j, vertical] of [
    [maze, wingShrine, 4, 1, false], [wingShrine, maze, -1, 0, false],
    [maze, crystalWalk, 0, -1, true], [crystalWalk, maze, 0, 3, true],
  ] as const) {
    const openings = previewOpenings(a, b, i, j);
    expect(openings.length).toBeGreaterThanOrEqual(2);
    expect(openings.every(o => o.gates.length === 0 && o.verticalTravel === vertical)).toBe(true);
  }
});

test('only the four built seams open; the single Lurker is on supported stone away from starting and jump lanes', () => {
  const { map, ents } = parseRoom(maze);
  expect(isAuthoredFannMaze(maze)).toBe(true);
  expect(maze.footprint).toEqual(FANN_MAZE_MASK);
  expect(ownsTile(maze, 60, 20)).toBe(false);
  expect(ownsTile(maze, 61, 44)).toBe(true);
  for (const b of boundaries(maze)) for (let k = 0; k < b.length; k++) {
    const x = b.x + (b.dy ? k : 0), y = b.y + (b.dx ? k : 0);
    const [ex, et, eb] = M.east, [l,r,cy] = M.mouth;
    const [rootL, rootR, rootFloor] = M.rootsMouth;
    const open = (x === ex && y >= et && y <= eb) || (y === cy && x >= l && x <= r) ||
      (y === rootFloor && x >= rootL && x <= rootR) || (x===M.batMouth[0]&&y>=M.batMouth[1]&&y<=M.batMouth[2]);
    expect(map.get(x,y), `${x},${y}`).toBe(open ? T.EMPTY : T.SOLID);
  }
  expect(ents.filter(e => e.type === 'enemy')).toEqual([{ type: 'enemy', kind: 'lurker', x: M.lurker[0], y: M.lurker[1] }]);
  expect(ents.filter(e => ['coins','secret','shrine','save','gate','lever'].includes(e.type))).toEqual([]);
  expect(map.get(...M.start)).toBe(T.EMPTY);
  expect([T.ONEWAY, T.SOLID]).toContain(map.get(M.start[0], M.start[1] + 1));
  expect(map.get(M.lurker[0], M.lurker[1] + 1)).toBe(T.SOLID);
  const [lo, hi, high] = M.practice;
  expect(M.launch[2] - high).toBe(6);
  for (let u = lo; u <= hi; u++) expect(map.get(u, high)).toBe(T.ONEWAY);
  for (let u = M.launch[0]; u <= M.launch[1]; u++) expect([T.ONEWAY, T.SOLID]).toContain(map.get(u, M.launch[2]));
});

test('the Crystal west rib shelters the two-tile lane without erasing the native beetle site', () => {
  const { map, ents } = parseRoom(crystalWalk);
  const [x, top, right, bottom] = C.westBaffle;
  expect(x).toBe(right);
  for (let y = top; y <= bottom; y++) {
    expect(map.get(x, y)).toBe(T.SOLID);
    expect(map.get(x + 1, y)).not.toBe(T.SOLID);
    expect(map.get(x + 2, y)).not.toBe(T.SOLID);
  }
  expect(map.get(x, bottom + 1)).toBe(T.SOLID);
  const [beetle, y] = C.cbugs[0];
  expect(beetle).toBeLessThan(x);
  expect(ents).toContainEqual({ type: 'enemy', kind: 'cbug', x: beetle, y });
  expect(map.get(beetle, y + 1)).toBe(T.SOLID);
});
