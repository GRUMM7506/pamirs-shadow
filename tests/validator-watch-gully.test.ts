import { expect, test } from 'vitest';
import { makeIceGully } from '../src/world/expedition-ice-gully';
import { makeWatchBoard } from '../src/world/expedition-watch-board';
import { TURN_REAR_FLAG } from '../src/world/expedition-turn-platform';
import { WATCH_ROUTE } from '../src/world/pamir-watch-route';
import { validateWorld } from '../src/world/validator';

const pin = 'flag:' + WATCH_ROUTE.clear;
function slice(opts: { pogo?: boolean; inaccessiblePin?: boolean; deadEnd?: boolean; competingUnlock?: boolean } = {}) {
  const board = makeWatchBoard(false, true);
  const gully = makeIceGully(true, false);
  // Unrelated path proofs are already available on the Watch floor; the
  // authored directed doors, pin, actual Gully shelves and stable save remain.
  for (const e of board.ents ?? []) if (e.type === 'start') { e.x = 12; e.y = 27; }
  board.ents!.push({ type:'save', x:12, y:27 });
  board.ents!.push({ type:'lever', x:12, y:27, flag: TURN_REAR_FLAG });
  if (opts.pogo !== false) board.ents!.push({ type:'shrine', x:12, y:27, ability:'pogo' });
  for (const ability of ['dash','wall','double']) board.ents!.push({ type:'shrine', x:12, y:27, ability });
  const edit = (rows: string[], y:number, x:number, char:string) => {
    const row = rows[y]!;
    rows[y] = row.slice(0, x) + char + row.slice(x + 1);
  };
  if (opts.inaccessiblePin) {
    // Leave the seam permission intact but put the authored pin inside rock,
    // beyond the reach of a real downward blade.
    const entity = gully.ents!.find(e => e.type === 'pamirWatchRoute' && e.part === 'pin')!;
    entity.y = 13;
  }
  if (opts.deadEnd) {
    // Keep an honest open drop from the main room but delete the advertised
    // return ladder at the bottom: the pin still works on the upper shelf.
    for (const y of [20,23,26,29,34,36,42,48,53,57])
      for (let x=1; x<56; x++) if (gully.rows[y]![x] === '=') edit(gully.rows,y,x,'.');
  }
  if (opts.competingUnlock) {
    // Closing off the save behind an unrelated earned key must never be
    // rescued by the same-iteration key union at the pin.
    board.ents!.push({ type:'gate', x:7, y:21, h:7, flag:'watch-later' });
    gully.ents!.push({ type:'lever', x:113, y:10, flag:'watch-later' });
    // Start to the left of the old locked gate; the actual safe save is right.
    board.ents!.find(e => e.type === 'start')!.x = 3;
    for (const e of board.ents!) if (e.type === 'shrine' || e.type === 'lever') e.x = 3;
  }
  return validateWorld([board,gully], {start:board.id,final:gully.id});
}

test('directed Watch Gully is not a softlock when a real Pogo opens the way back', () => {
  const report = slice();
  expect(report.order).toContain(pin + ' (p_watch_gully)');
  expect(report.reachableRooms).toBe(2);
  expect(report.errors).toEqual([]);
});

test('Gully without earned Pogo or with its pin buried keeps softlocks and an unreachable key', () => {
  for (const options of [{pogo:false},{inaccessiblePin:true}]) {
    const report = slice(options);
    expect(report.order.some(k=>k.startsWith(pin))).toBe(false);
    expect(report.errors).toEqual(expect.arrayContaining([
      expect.stringContaining('Ключ недостижим: '+pin),
      expect.stringMatching(/Софтлок.*p_watch_gully/),
    ]));
  }
});

test('a dead lower branch still fails even though the actual pin clears and upper escape is valid', () => {
  const report = slice({deadEnd:true});
  expect(report.order).toContain(pin + ' (p_watch_gully)');
  expect(report.errors).toContainEqual(expect.stringMatching(/Софтлок.*p_watch_gully/));
});

test('the exact pin alone must create retreat, never an unrelated same-stage key', () => {
  const report = slice({competingUnlock:true});
  expect(report.order).toContain(pin + ' (p_watch_gully)');
  expect(report.order).toContain('flag:watch-later (p_watch_gully)');
  expect(report.errors).toContainEqual(expect.stringMatching(/Софтлок.*p_watch_gully/));
});
