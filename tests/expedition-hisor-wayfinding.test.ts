import { afterEach, expect, test, vi } from 'vitest';
import { newSave } from '../src/game/save';
import { wrapText } from '../src/gfx/font';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

function mixedSix() {
  const s = newSave();
  s.room = 'p_peak';
  s.abilities = ['dash', 'wall', 'pogo', 'light', 'swim', 'double', 'hook'];
  s.flags = { 'boss:serpent': 1, 'boss:dev': 1, 'boss:nahang': 1, 'boss:bronze': 1, 'boss:dark': 1 };
  s.bosses = ['leopard'];
  return s;
}

async function routeIn(mode = 'expedition') {
  vi.stubEnv('PAMIR_WORLD', mode);
  vi.resetModules();
  return import('../src/ui/wherenext');
}

test('six actual wins prioritize the physically linked route, without a report, observatory or ending', async () => {
  const { whereNext } = await routeIn();
  const { setLang } = await import('../src/ui/i18n');
  const s = mixedSix();
  const list = [
    { at: 't_edge', next: 'c_roof', zone: 'city', clues: ['Душанбе', 'Душанбе', 'Dushanbe'] },
    { at: 'c_roof', next: 'c_market', zone: 'city', clues: ['люк справа', 'даричаи рости', 'hatch on the right'] },
    { at: 'c_market', next: 'c_alley', zone: 'city', clues: ['влево, в Переулок', 'ба кӯчаи танг', 'left for the Alley'] },
    { at: 'c_alley', next: 'h_gate', zone: 'hisor', clues: ['слева', 'дар чап', 'passage left'] },
    { at: 'h_gate', next: 'h_gate', zone: 'hisor', clues: ['самовара', 'самовор', 'samovar'] },
  ] as const;
  const langs = ['ru', 'tg', 'en'] as const;
  for (const [i, lang] of langs.entries()) {
    setLang(lang);
    for (const { at, next, zone, clues } of list) {
      const g = whereNext(s, at);
      expect(g).toMatchObject({ room: next, zone });
      expect(g.text).toContain(clues[i]);
      expect(wrapText(g.text, 180).length).toBeLessThanOrEqual(g.detailed ? 4 : 2);
    }
    expect(whereNext(s)).toEqual(whereNext(s, 'p_peak'));
  }
  expect(s.bosses).toEqual(['leopard']);
  expect(s.flags).not.toHaveProperty('boss:leopard');
  expect(s.ending).toBeNull();
});

test('five real wins and misleading later markers do not point at the locked Gate', async () => {
  const { whereNext } = await routeIn();
  const s = mixedSix();
  s.bosses = [];
  Object.assign(s.flags, { 'boss:leopard': -1, 'wins:leopard': 1, p_return_report_sent: 1, h_hatch: 1 });
  s.visited = ['h_gate', 'h_seal_test', 'p_star', 't_edge'];
  expect(whereNext(s, 'c_alley').room).not.toBe('h_gate');
  expect(whereNext(s, 'h_gate').room).not.toBe('h_gate');
});

test('a unilateral or absent authored seam does not become a journal route', async () => {
  const { whereNext } = await routeIn();
  const { getRoom, putRoom } = await import('../src/world/world');
  const s = mixedSix();
  const alley = getRoom('c_alley')!;
  const rows = alley.rows.map((r, y) => y >= 8 && y <= 12 ? '#' + r.slice(1) : r);
  putRoom({ ...alley, rows });
  expect(whereNext(s, 'c_alley').room).not.toBe('h_gate');
  expect(whereNext(s, 'c_roof').room).not.toBe('c_market');
});

test('after the Trial is registered its card owns Hisor guidance, not the 082 resting cue', async () => {
  const { whereNext } = await routeIn();
  const { getRoom, putRoom } = await import('../src/world/world');
  const s = mixedSix();
  const before = whereNext(s, 'h_gate');
  const gate = getRoom('h_gate')!;
  // Partial build simulation: a new indexed room, not a fake change to proof flags.
  putRoom({ ...gate, id: 'h_seal_test', x: gate.x + 90, y: gate.y + 90, rows: [], ents: [] });
  expect(whereNext(s, 'h_gate')).not.toEqual(before);
});

test.each(['classic', 'atlas'])('%s leaves its old routing intact', async mode => {
  const { whereNext } = await routeIn(mode);
  const s = mixedSix();
  expect(whereNext(s, 'c_roof')).toEqual(whereNext(s, 'p_peak'));
  if (mode === 'classic') expect(whereNext(s, 'c_roof').room).toBe('c_alley');
});
