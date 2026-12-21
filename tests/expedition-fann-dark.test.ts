import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { roots, ROOTS_LAYOUT as R } from '../src/world/expedition-roots';
import { fannDark as dark, DARK_LAYOUT as D } from '../src/world/expedition-fann-dark';
import { DARK_ARENA as A, FANN_DARK_MASK, isAuthoredFannDark } from '../src/world/fann-dark';
import { GLOW_ECHO_ONLY } from '../src/world/glow-canonical';
import { FANN_ECHO_FLAG } from '../src/world/fann-echo';
import { previewOpenings } from '../src/world/preview-passages';
import { boundaries, CELL_H, CELL_W, parseRoom } from '../src/world/room';

test('both seam faces share an Echo-gated opening while only the authentic Glow roof opens', () => {
  const { map } = parseRoom(dark);
  const rootMap = parseRoom(roots).map;
  const [rx, rt, rb] = R.darkMouth;
  const [dx, dt, db, df] = D.west;
  expect(isAuthoredFannDark(dark)).toBe(true);
  expect(dark.footprint).toEqual(FANN_DARK_MASK);
  expect(roots.x * CELL_W + rx + 1).toBe(dark.x * CELL_W + dx);
  expect(roots.y * CELL_H + rt).toBe(dark.y * CELL_H + dt);
  expect(rb - rt).toBe(db - dt);
  for (let y = dt; y <= db; y++) {
    expect(map.get(dx, y)).toBe(T.EMPTY);
    expect(rootMap.get(rx, y + rt - dt)).toBe(T.EMPTY);
  }
  expect(map.get(dx, df)).toBe(T.SOLID);
  expect(rootMap.get(rx, rb + 1)).toBe(T.SOLID);

  for (const [source, target, i, j] of [[roots, dark, 5, 1], [dark, roots, -1, 0]] as const) {
    const openings = previewOpenings(source, target, i, j);
    expect(openings).toHaveLength(4);
    expect(openings.every(opening => !opening.verticalTravel && opening.gates.length === 1 && opening.gates[0] === FANN_ECHO_FLAG)).toBe(true);
  }

  for (const edge of boundaries(dark)) for (let j = 0; j < edge.length; j++) {
    const x = edge.x + (edge.dy ? j : 0);
    const y = edge.y + (edge.dx ? j : 0);
    expect(map.get(x, y), `tile ${x},${y}`).toBe((x === dx && y >= dt && y <= db || y===0 && x>=D.glowRoof[0] && x<=D.glowRoof[1]) ? T.EMPTY : T.SOLID);
  }
  for (let y=1;y<A.floor;y++) expect(map.get(D.massif[0],y)).toBe(T.SOLID);
  for(let x=0;x<=A.shutterRight;x++) for(let y=0;y<A.floor;y++) expect(map.get(x,y)).not.toBe(T.ONEWAY);
  const [gl, gr, gy] = D.glowRoof;
  for (let x = gl; x <= gr; x++) expect(map.get(x, gy)).toBe(T.EMPTY);
});

test('spawn, refill, telegraphs and both battle bars share one real spine, without inventing a collectible', () => {
  const { map, ents } = parseRoom(dark);
  expect(ents.filter(ent => ent.type === 'gate')).toEqual([
    { type: 'gate', x: D.westGate, y: D.west[1], h: 5, flag: FANN_ECHO_FLAG, style: 'light' },
    { type: 'gate', x: A.shutterLeft, y: 6, h: 5, flag: 'boss:dark', style: 'bars' },
    { type: 'gate', x: A.shutterRight, y: 6, h: 5, flag: 'boss:dark', style: 'bars' },
    { type: 'gate', x: D.glowRoof[0], y: 1,w:4,h:1,flag:GLOW_ECHO_ONLY,style:'light' },
  ]);
  expect(ents.filter(ent => ent.type === 'boss')).toEqual([
    { type: 'boss', x: D.boss[0], y: D.boss[1], boss: 'dark' },
  ]);
  expect(ents.filter(ent => ent.type === 'crystal')).toEqual([{ type: 'crystal', x: D.crystal[0], y: D.crystal[1] }]);
  expect(ents.filter(ent => ['heart', 'coins', 'vessel', 'lever', 'secret', 'enemy', 'shrine', 'save'].includes(ent.type))).toEqual([]);
  for (const [x, y] of [D.start, D.crystal, D.boss]) {
    expect(map.get(x, y)).toBe(T.EMPTY);
    expect(map.get(x, y + 1)).toBe(T.SOLID);
  }
  expect(D.crystal[0]).toBeLessThan(A.shutterLeft);
  expect(D.boss[0]).toBeGreaterThan(A.wakeLeft);
  expect(D.boss[0]).toBeLessThan(A.wakeRight);
  for (const x of [D.westGate, A.shutterLeft, A.shutterRight]) {
    expect(map.get(x, 5)).toBe(T.SOLID);
    expect(map.get(x, A.floor)).toBe(T.SOLID);
  }
  for (let x = A.shutterLeft + 1; x < A.shutterRight; x++) {
    expect(map.get(x, A.floor), `arena floor x=${x}`).toBe(T.SOLID);
    expect(map.get(x, A.floor - 1), `only one combat deck x=${x}`).toBe(T.EMPTY);
  }
});
