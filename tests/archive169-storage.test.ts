import './helpers/archive169';
import { expect, test, vi } from 'vitest';
import { deleteSlot, loadSlot, newSave, slotSnapshot, STORE, storeGet, storeSet, writeSlot } from '../src/game/save';
import { loadSettings, saveSettings } from '../src/game/settings';
import { DRAFT_KEY } from '../src/mod/keys';
import { allRooms, getRoom } from '../src/world/world';

test('the fixture really is the 169-room registry containing the retired dispatch window', () => {
  expect(allRooms()).toHaveLength(169);
  expect(getRoom('c_dispatch_window')?.id).toBe('c_dispatch_window');
});

test('an interim-world replay only reads, writes and deletes its own save, trail, metadata and settings', () => {
  const publicEntries = new Map<string, string>();
  for (const prefix of ['', 'expedition4:', 'atlas4:']) {
    for (const name of ['slot_0', 'slot_1', 'slot_2', 'trail_0', 'trail_1', 'trail_2', 'last', 'ach', 'skin', 'draft', 'settings']) {
      publicEntries.set(prefix + 'pamir_shadow_' + name, JSON.stringify({ untouched: prefix + name }));
    }
  }
  const prefix = 'archive169:pamir_shadow_';
  const data = new Map(publicEntries);
  data.set(prefix + 'slot_0', 'sibling save bytes');
  data.set(prefix + 'trail_0', 'sibling trail bytes');
  data.set(prefix + 'trail_2', 'fixture trail');
  data.set(prefix + 'settings', '{"lang":"tg","quality":2}');
  const writes: string[] = [];
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { writes.push(k); data.set(k, v); },
    removeItem: (k: string) => { writes.push(k); data.delete(k); },
  });
  try {
    const s = newSave(); s.room = 'c_dispatch_window'; s.coins = 47;
    expect(loadSlot(2)).toBeNull();
    expect(writeSlot(2, s)).toBe(true);
    expect(loadSlot(2)).toMatchObject({ room: 'c_dispatch_window', coins: 47 });
    expect(slotSnapshot(2)).toEqual({ save: JSON.stringify(s), trail: 'fixture trail' });
    expect(storeGet(STORE.ach)).toBeNull();
    for (const [k, v] of [[STORE.ach, '["allstars"]'], [STORE.skin, 'star'], [STORE.last, '2']]) {
      expect(storeSet(k, v)).toBe(true);
      expect(data.get('archive169:' + k)).toBe(v);
    }
    expect(DRAFT_KEY).toBe(prefix + 'draft');
    const settings = loadSettings(); expect(settings.lang).toBe('tg'); expect(settings.quality).toBe(2);
    settings.lang = 'en'; saveSettings(settings);
    expect(JSON.parse(data.get(prefix + 'settings')!).lang).toBe('en');
    expect(deleteSlot(2)).toBe(true);
    expect(slotSnapshot(2)).toEqual({ save: null, trail: null });
    expect(slotSnapshot(0)).toEqual({ save: 'sibling save bytes', trail: 'sibling trail bytes' });
    expect(writes.length).toBeGreaterThan(0);
    expect(writes.every(k => k.startsWith(prefix))).toBe(true);
    for (const [k, bytes] of publicEntries) expect(data.get(k), k).toBe(bytes);
  } finally {
    vi.unstubAllGlobals();
  }
});
