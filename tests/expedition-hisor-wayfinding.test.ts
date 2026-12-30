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
    { at: 'h_gate', next: 'h_seal_test', zone: 'hisor', clues: ['самовара', 'самовор', 'samovar'] },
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

test('active Hisor cards own their local route; visiting the Gate restores contextual Tugai without losing city breadcrumbs', async () => {
  const { whereNext } = await routeIn();
  const s=mixedSix();
  expect(whereNext(s,'h_gate').room).toBe('h_seal_test');
  expect(whereNext(s,'h_seal_test')).toMatchObject({room:'h_seal_test'});
  s.flags.hisor_trace_read=1;
  expect(whereNext(s,'h_seal_test').room).toBe('h_watch_change');
  expect(whereNext(s,'h_watch_change').room).toBe('h_watch_change');
  s.flags.hisor_watch_kept=1;
  expect(whereNext(s,'h_watch_change').room).toBe('h_wall');
  expect(whereNext(s,'h_wall').room).toBe('h_tower');
  expect(whereNext(s,'h_tower').room).toBe('h_open_ledger');
  expect(whereNext(s,'h_open_ledger').room).toBe('h_open_ledger');
  expect(whereNext(s,'t_edge').room).toBe('c_roof');
  s.visited.push('h_gate');
  const tugai=whereNext(s,'t_edge');
  expect(tugai.room).toBe('t_reeds');
  expect(whereNext(s,'c_roof').room).toBe('c_market');
  expect(whereNext(s,'c_market').room).toBe('c_alley');
  expect(whereNext(s,'c_alley').room).toBe('h_gate');
});

test.each(['classic', 'atlas', 'archive169'])('%s leaves its own old routing intact', async mode => {
  const { whereNext } = await routeIn(mode);
  const { worldProfile } = await import('../src/world/world-selection');
  const { allRooms, getRoom } = await import('../src/world/world');
  const s = mixedSix();
  expect(worldProfile).toBe(mode === 'classic' ? 'classic95' : mode);
  const goal = whereNext(s, 'c_roof');
  expect(goal).toEqual(whereNext(s, 'p_peak'));
  if (mode === 'classic') {
    // The last deployed 95-room world always pointed at the throne after six wins.
    expect(allRooms()).toHaveLength(95);
    expect(getRoom('h_throne')).toBeDefined();
    expect(goal).toEqual({ zone: 'hisor', room: 'h_throne', text: 'Шесть стражей спят. Тень ждёт на троне крепости.' });
  }
  if (mode === 'archive169') {
    // The 169-room interim route through the Alley remains covered separately.
    expect(allRooms()).toHaveLength(169);
    expect(getRoom('c_alley')).toBeDefined();
    expect(goal).toMatchObject({ zone: 'city', room: 'c_alley' });
  }
});

test('Hall and Archive cues describe both built routes, separate authentic Light from witness, and require both authentic milestones for the Dungeon',async()=>{
  const {whereNext}=await routeIn();
  const {setLang}=await import('../src/ui/i18n');
  const s=mixedSix();
  expect(whereNext(s,'h_tower').room).toBe('h_hall');
  Object.assign(s.flags,{hisor_trace_read:1,hisor_watch_kept:1,hall:77,'lamp:h_hall:3,13':1});
  expect(whereNext(s,'h_tower').room).toBe('h_open_ledger');
  expect(whereNext(s,'h_open_ledger').room).toBe('h_open_ledger');
  for(const lang of ['ru','tg','en'] as const){
    setLang(lang);
    expect(whereNext(s,'h_hall').text).toContain('1/3');
    s.flags['hall:open']=1;
    expect(whereNext(s,'h_hall').room).toBe('h_open_ledger');
    s.flags.h_ledger_witnessed=1;
    expect(whereNext(s,'h_hall').room).toBe('h_dungeon');
    expect(whereNext(s,'h_dungeon').room).toBe('h_throne');
    expect(whereNext(s,'h_open_ledger').room).toBe('h_hall');
    expect(wrapText(whereNext(s,'h_hall').text,180).length).toBeLessThanOrEqual(4);
    expect(wrapText(whereNext(s,'h_open_ledger').text,180).length).toBeLessThanOrEqual(4);
    delete s.flags['hall:open'];delete s.flags.h_ledger_witnessed;
  }
});
