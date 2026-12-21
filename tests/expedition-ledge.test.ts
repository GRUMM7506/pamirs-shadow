import { expect, test } from 'vitest';
import { TILE } from '../src/config';
import { T } from '../src/engine/tilemap';
import { decorationIssues } from '../src/gfx/scenery';
import { EXPEDITION } from '../src/world/expedition';
import { ledgeOnMap } from '../src/world/ledge';
import { previewPassages } from '../src/world/preview-passages';
import { parseRoom } from '../src/world/room';
import { CLIFF as C } from '../src/world/varzob-cliff';

const room = (id: string) => EXPEDITION.find(r => r.id === id)!;
const ledge = room('v_ledge'), cliff = room('v_cliff');
const { map, ents } = parseRoom(ledge);

test('the paired Cliff hatch requires the finished deck alone and lands safely above the opening', () => {
  for (const [a, b, x, y] of [[cliff, ledge, 2, -1], [ledge, cliff, 0, 3]] as const) {
    const routes = previewPassages(a, b, x, y);
    expect(routes).toHaveLength(5);
    expect(routes.every(r => r.length === 1 && r[0] === C.crossing)).toBe(true);
  }
  for (const x of [12, 14, 17]) {
    expect(map.get(x, 46)).toBe(T.ONEWAY);
    for (const side of [-1, 1]) {
      const landing = ledgeOnMap(map, x * TILE + 2, map.ph - 24, 12, 22, side);
      expect(landing).not.toBeNull();
      expect(landing!.y + 22).toBe(46 * TILE);
    }
  }
});

test('the Nest hatch opens only in its own inset; the Cliff and hidden cache stay intact', () => {
  expect(EXPEDITION.some(r => r.id === 'p_camp')).toBe(false);
  expect(ledge.rows.every((row,y)=>[0,89].every(x=>row[x]===(y>=23&&y<=27?'.':'#')))).toBe(true);
  const glacier=room('p_glacier');
  expect(previewPassages(ledge,glacier,3,1)).toEqual(Array.from({length:4},()=>['all:boss:leopard,ab:hook']));
  expect(previewPassages(glacier,ledge,-1,0)).toEqual(Array.from({length:4},()=>['all:boss:leopard,ab:hook']));
  expect(ledge.rows[17].slice(12,18)).toBe('......');
  const paths=previewPassages(ledge,room('v_eagle'),0,0);
  expect(paths).toHaveLength(5);
  expect(paths.every(r=>r.length===1&&r[0]==='ab:wall')).toBe(true);
  expect(map.get(13,25)).toBe(T.ONEWAY);
  expect(map.get(13,22)).toBe(T.EMPTY);
  expect(map.get(13,19)).toBe(T.ONEWAY);
  expect(ledge.rows[50]).toBe('#'.repeat(12) + '.'.repeat(6) + '#'.repeat(72));
  const box = ents.find(e => e.type === 'coins')!;
  expect(box).toMatchObject({ x: 80, y: 45, amount: 24, purse: true, key: 'coins:v_ledge:drip-recess' });
  expect(map.get(box.x, box.y)).toBe(T.FAKE);
  expect(map.get(box.x, box.y + 1)).toBe(T.SOLID);
  expect(ents.some(e => e.key === 'secret:v_ledge:28,13')).toBe(false);
  expect(ents.filter(e => e.type === 'enemy')).toMatchObject([{ kind: 'bat', x: 80, y: 29 }]);
  expect(decorationIssues(ledge)).toEqual([]);
});
