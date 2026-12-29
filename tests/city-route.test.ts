import { expect, test, vi } from 'vitest';
import { cityRoute } from '../src/game/city-route';
import { newSave } from '../src/game/save';
import { EXPEDITION } from '../src/world/expedition';
import { wrapText, textWidth } from '../src/gfx/font';

test('The dispatch route carries on beyond Somon and fits the journal and map', async () => {
  vi.stubEnv('PAMIR_WORLD', 'expedition');
  vi.resetModules();
  try {
    const { whereNext } = await import('../src/ui/wherenext');
    const s = newSave();
    const targets = [
      'c_market',
      'c_shrine',
      'c_teahouse',
      'c_dispatch_room',
      'c_dispatch_practice',
      'c_dispatch_yard',
      'c_dispatch_switch',
      'c_dispatch_window',
      'c_last_call',
      'c_last_call',
      'c_boss',
      'c_boss',
      'c_metro',
      'c_depot',
      'c_teahouse',
      null,
    ];
    const changes = [
      () => (s.flags.market_awning = 1),
      () => s.abilities.push('dash'),
      () => s.visited.push('c_teahouse'),
      () => s.visited.push('c_dispatch_room'),
      ...[
        'c_dispatch_dash',
        'c_dispatch_signal',
        'c_dispatch_called',
        'c_dispatch_done',
        'c_caller_shutter',
        'c_caller_met',
      ].map((key) => () => (s.flags[key] = 1)),
      () => (s.flags['boss:serpent'] = 1),
      () => (s.flags.c_depot_gate = 1),
      () => s.visited.push('c_metro'),
      () => (s.flags['qi:let_bobo'] = 1),
      () => (s.flags['talk:q_let_bobo'] = 1),
    ];
    for (const [step, room] of targets.entries()) {
      const checkpoint = structuredClone(s);
      if (!room) {
        expect(whereNext(s).room).toBe('c_night_yard');
        expect(cityRoute(s)).toMatchObject({ step, total: changes.length, room: null });
        continue;
      }
      const goal = whereNext(s);
      expect(goal).toMatchObject({ room, zone: 'city' });
      expect(cityRoute(s)).toMatchObject({ step, total: changes.length, room, text: goal.text });
      if (room) expect(EXPEDITION.some((r) => r.id === room)).toBe(true);
      expect(wrapText(goal.text, 180).length, goal.text).toBeLessThanOrEqual(2);
      expect(textWidth(goal.text)).toBeLessThan(420);
      expect(s).toEqual(checkpoint);
      changes[step]?.();
    }
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});

test('Late expedition checkpoints still work without earlier optional visits', () => {
  const s = newSave();
  s.flags.c_dispatch_done = 1;
  expect(cityRoute(s)).toMatchObject({ room: 'c_last_call', step: 8 });
  s.flags.c_caller_met = 1;
  expect(cityRoute(s)).toMatchObject({ room: 'c_boss', step: 10 });
});

test('Draft edits invalidate room and cache counts without credit for deleted keys', async () => {
  vi.stubEnv('PAMIR_WORLD', 'expedition');
  vi.resetModules();
  try {
    const { secretsFound, roomsSeen } = await import('../src/game/completion');
    const { getRoom, putRoom } = await import('../src/world/world');
    const roof = getRoom('c_roof')!;
    const s = newSave();
    s.collected = ['secret:c_roof:moon', 'secret:c_roof:moon', 'secret:old', 'custom'];
    // итоги растут вместе с картой: проверяем изменения относительно них, а не число комнат
    const [, secrets] = secretsFound(s);
    const [, rooms] = roomsSeen(s);
    expect(secretsFound(s)).toEqual([1, secrets]);
    putRoom({ ...roof, ents: roof.ents!.filter((e) => e.key !== 'secret:c_roof:moon') });
    expect(secretsFound(s)).toEqual([0, secrets - 1]);
    putRoom({ ...roof, id: 'draft_test', ents: [{ type: 'secret', x: 1, y: 1, key: 'custom' }] });
    expect(secretsFound(s)).toEqual([1, secrets]);
    expect(roomsSeen(s)[1]).toBe(rooms + 1);
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});

test('early metro access and an early letter cannot replace the unanswered call', () => {
  const s = newSave();
  s.abilities.push('dash');
  s.visited.push('c_metro','c_depot');
  s.flags['qi:let_bobo'] = 1;
  expect(cityRoute(s).room).toBe('c_teahouse');
  s.visited.push('c_teahouse');
  s.flags['talk:q_let_bobo'] = 1;
  expect(cityRoute(s).room).toBe('c_dispatch_room');
  s.flags.c_caller_met=1;
  expect(cityRoute(s).room).toBe('c_boss');
  s.flags['boss:serpent']=1;
  expect(cityRoute(s).step).toBe(11);
  s.flags.c_depot_gate=1;
  expect(cityRoute(s).room).toBeNull();
});
