import { expect, test } from 'vitest';
import { T } from '../src/engine/tilemap';
import { EXPEDITION } from '../src/world/expedition';
import { NAHANG_ROUTE } from '../src/world/expedition-nahang';
import { stair } from '../src/world/expedition-stair';
import { watch, WATCH_CACHE, WATCH_PURSE, WATCH_VESSEL } from '../src/world/expedition-watch';
import { boundaries, parseRoom } from '../src/world/room';

const current = EXPEDITION.find(r => r.id === 'l_guide_current')!;

test('Watch has a safe ungated dry landing from Stair and a separate wet spillway gated by the earned win', () => {
  for (const [r,x] of [[stair,0],[watch,59]] as const) {
    const { map, ents } = parseRoom(r);
    for (let y = 6; y <= 10; y++) expect(map.get(x,y)).toBe(T.EMPTY);
    expect(map.get(x,11)).toBe(T.SOLID);
    expect(ents.some(e => e.type === 'gate' && e.x === x && e.y <= 10)).toBe(false);
  }
  for (const [r,a,y,g] of [[current,43,50,50],[watch,13,0,1]] as const) {
    const { map, ents } = parseRoom(r);
    expect(ents).toContainEqual({ type:'gate', x:a, y:g, w:4, h:1, flag:NAHANG_ROUTE, style:'shutter' });
    for (let x=a; x<a+4; x++) expect(map.get(x,y)).toBe(T.WATER);
    expect(map.get(a-1,g)).toBe(T.SOLID);
    expect(map.get(a+4,g)).toBe(T.SOLID);
  }
  const c = parseRoom(current).map;
  expect(c.get(42,47)).toBe(T.SPIKE); // outside the lined channel hazards remain
  expect(c.get(44,46)).toBe(T.WATER);
  expect(c.get(44,39)).toBe(T.WATER); // original second bell mouth
  expect(c.get(44,38)).toBe(T.EMPTY); // genuine nearby air on return
});

test('Watch does not expose future routes or duplicate its moved original rewards', () => {
  const { map, ents } = parseRoom(watch);
  expect(ents).toEqual(expect.arrayContaining([
    { type:'fresco', id:'ruins_watch', x:46, y:10 },
    { type:'vessel', x:53, y:7, key:WATCH_VESSEL },
    { type:'secret', x:25, y:36, w:4, h:2, key:WATCH_CACHE },
    { type:'coins', x:27, y:37, amount:20, purse:true, key:WATCH_PURSE },
    { type:'enemy', kind:'bat', x:14, y:31 },
  ]));
  expect([WATCH_VESSEL, WATCH_CACHE, WATCH_PURSE]).toEqual(['vessel:r_watch:14,2','secret:r_watch:1,4','coins:r_watch:1,5']);
  expect(map.get(27,37)).toBe(T.FAKE);
  expect([map.get(8,18),map.get(8,19),map.get(8,20)]).toEqual([T.EMPTY,T.EMPTY,T.ONEWAY]);
  for (const b of boundaries(watch)) for (let i=0;i<b.length;i++) {
    const x=b.x+(b.dy?i:0),y=b.y+(b.dx?i:0);
    if ((x===59&&y>=6&&y<=10)||(y===0&&x>=13&&x<=16)||(x===0&&y>=40&&y<=44)||(y===67&&x>=13&&x<=16)) continue;
    expect(map.get(x,y),`${x},${y}`).toBe(T.SOLID);
  }
});
