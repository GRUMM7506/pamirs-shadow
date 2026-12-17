import { expect, test } from 'vitest';
import { EXPEDITION } from '../src/world/expedition';
import { previewPassages } from '../src/world/preview-passages';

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
