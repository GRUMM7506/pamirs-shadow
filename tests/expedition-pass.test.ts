import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { decorationIssues } from '../src/gfx/scenery';
import { EXPEDITION } from '../src/world/expedition';
import { PASS_WALL_GATE } from '../src/world/expedition-pass';
import { ledgeOnMap } from '../src/world/ledge';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { UPPER_BEACON } from '../src/world/varzob-cliff';

const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
const pass = room('v_pass'), wall = room('v_wall'), shore = room('l_shore');

test('Pass has matching ability collars, an intentional drop board and a symmetric lantern-gated Shore', () => {
  for (const [a,b,x,y,n,flag] of [
    [wall,pass,0,-1,5,PASS_WALL_GATE], [pass,wall,2,2,5,PASS_WALL_GATE],
    [pass,shore,-1,0,4,UPPER_BEACON], [shore,pass,3,1,4,UPPER_BEACON],
  ] as const) {
    const routes = previewPassages(a,b,x,y);
    expect(routes).toHaveLength(n);
    expect(routes.every(r => r.length === 1 && r[0] === flag)).toBe(true);
  }
  for (const [def,flag] of [[pass,UPPER_BEACON], [shore,UPPER_BEACON], [pass,PASS_WALL_GATE], [wall,PASS_WALL_GATE]] as const) {
    expect(parseRoom(def).ents.filter(e => e.type === 'gate' && e.flag === flag)).toHaveLength(1);
    const gate = parseRoom(def).ents.find(e => e.type === 'gate' && e.flag === flag)!;
    expect(gate.unlessAbility).toBeUndefined();
    expect(gate.unlessBoss).toBeUndefined();
  }
  const p = parseRoom(pass).map, w = parseRoom(wall).map;
  for (const x of [72,75,77]) {
    expect(p.get(x,30)).toBe(T.ONEWAY);
    expect(w.get(x-60,2)).toBe(T.ONEWAY);
    const top = ledgeOnMap(p,x*TILE+2,p.ph-24,12,22,1);
    expect(top?.y).toBe(30*TILE-22);
  }
  expect([12,15,18,21,24,27,30].every(y => p.get(72,y) === T.ONEWAY)).toBe(true);
  expect(p.get(65,21)).toBe(T.SOLID);
  expect(p.get(85,18)).toBe(T.SOLID);
  expect(pass.rows[0]).toBe('#'.repeat(90));
  expect(pass.rows.every(row => row[89] === '#')).toBe(true);
  expect(expeditionPending('v_spring')).toBe(true);
  expect(expeditionPending('v_mill_store')).toBe(true);
});

function expeditionPending(id: string): boolean {
  return !EXPEDITION.some(r => r.id === id);
}

test('the original letter key is supported and truly concealed, with no substitute reward or field beacon', () => {
  const { map, ents } = parseRoom(pass);
  const secrets = ents.filter(e => e.type === 'secret');
  expect(secrets).toEqual([{ type:'secret', key:'secret:v_pass:21,13', x:84, y:26, w:4, h:2 }]);
  const items = ents.filter(e => e.type === 'qitem');
  expect(items).toEqual([{ type:'qitem', id:'let_baliqchi', x:86, y:27, concealed:true }]);
  expect(map.get(86,26)).toBe(T.FAKE);
  expect(map.get(86,27)).toBe(T.FAKE);
  expect(map.get(86,28)).toBe(T.SOLID);
  expect(ents.some(e => ['lever','riverSignal','save','coins'].includes(e.type))).toBe(false);
  expect(decorationIssues(pass)).toEqual([]);
  expect(decorationIssues(wall)).toEqual([]);
});
