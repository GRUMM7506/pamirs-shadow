import { expect, test } from 'vitest';
import { EXPEDITION } from '../src/world/expedition';
import { openingInView, previewOpenings, previewPassages } from '../src/world/preview-passages';

const room = (id: string) => EXPEDITION.find(r => r.id === id)!;

test('sealed cutouts never reveal the adjoining terrain', () => {
  expect(previewPassages(room('c_roof'),room('v_road_canopies'),2,0)).toEqual([]);
  expect(previewPassages(room('v_road_canopies'),room('c_roof'),0,1)).toEqual([]);
  expect(previewPassages(room('v_falls'),room('v_gorge'),0,3)).toEqual([]);
});

test('the gorge preview requires the road flag, an unsealed seam and a public room', () => {
  const foot = room('v_foot'), gorge = room('v_gorge');
  const routes = previewPassages(foot,gorge,2,0);
  expect(routes.length).toBeGreaterThan(0);
  for (const route of routes) expect(route).toEqual(['v_road_done']);
  expect(previewPassages(foot,{...gorge,secret:true},2,0)).toEqual([]);
  for (const ch of ['#','?','%']) {
    const rows = gorge.rows.map(row => ch + row.slice(1));
    expect(previewPassages(foot,{...gorge,rows},2,0)).toEqual([]);
  }
  expect(previewPassages(room('c_rating_ramp'),room('c_rating_scan'),0,0)).toContainEqual([]);
});

test('dispatch preview follows the open ceiling seam, not the sealed side of the same cutout', () => {
  const control = room('c_dispatch_switch'), shaft = room('c_dispatch_shaft');
  const openings = previewOpenings(control,shaft,0,1);
  expect(openings.length).toBeGreaterThan(0);
  // The bottom-right room segment has a deliberate wall on its left.
  // Seeing that wall must not reveal the shaft through a different face.
  expect(openings.every(opening => opening.y === 16)).toBe(true);
  expect(openings.some(opening => openingInView(opening,20,18,30,17,35,27))).toBe(false);
  expect(openings.some(opening => openingInView(opening,0,10,30,17,15,16))).toBe(true);
  expect(openings.some(o => openingInView(o,16.5,17,30,17,31.5,27.5))).toBe(false);
  expect(openings.some(o => openingInView(o,10,12,40,22,31.5,27.5))).toBe(false);
  // The two-tile collar keeps the preview continuous up to either face.
  expect(openings.some(opening => openingInView(opening,13,17,4,1,15,17))).toBe(true);
  const reverse = previewOpenings(shaft,control,1,-1);
  expect(reverse.length).toBe(openings.length);
  expect(reverse.map(o => ({...o,x:o.x-30,y:o.y+17}))).toEqual(openings);
  // Sealing the actual ceiling opening must not borrow a route elsewhere.
  const sealed = {...control,rows:control.rows.map((row,y) => y === 16 ? '#'.repeat(30)+row.slice(30) : row)};
  expect(previewOpenings(sealed,shaft,0,1)).toEqual([]);
});
