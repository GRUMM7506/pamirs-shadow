/** Облики: открываются достижениями, тайный не виден, пока не открыт; бой со стражами — свои правила и зачёт. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSkin, skinOfAchievement, skinOwned, SKINS, skinsShown } from '../src/game/skins';
import { STORE } from '../src/game/save';
import { MOVE } from '../src/config';
import { cleanRush, defaultRush, foesOpen, FOES, RUSH_AMULETS, RUSH_SLOTS, rushOfficial } from '../src/game/rushrules';
import { usedSlots } from '../src/game/amulets';
import { NEWS } from '../src/ui/news';

const mem = new Map<string, string>();
const fake = {
  getItem: (k: string): string | null => mem.get(k) ?? null,
  setItem: (k: string, v: string): void => void mem.set(k, v),
  removeItem: (k: string): void => void mem.delete(k),
};
const have = (...ids: string[]): void => void mem.set(STORE.ach, JSON.stringify(ids));

beforeEach(() => {
  mem.clear();
  (globalThis as unknown as { localStorage: typeof fake }).localStorage = fake;
});
afterEach(() => {
  delete (globalThis as unknown as { localStorage?: typeof fake }).localStorage;
});

describe('облики', () => {
  it('каждый облик, кроме обычного, открывается своим достижением', () => {
    expect(SKINS.map((s) => [s.id, s.ach])).toEqual([
      ['courier', null],
      ['postman', 'postman'],
      ['lamb', 'khurshed'],
      ['gold', 'hundred'],
      ['hoodie', 'tigran'],
    ]);
    expect(skinOwned('courier')).toBe(true);
    for (const s of SKINS.slice(1)) expect(skinOwned(s.id)).toBe(false);
    have('hundred');
    expect(skinOwned('gold')).toBe(true);
    expect(skinOfAchievement('postman')?.id).toBe('postman');
  });
  it('тайного облика нет в списке, пока он не открыт, и подсказки к нему нет', () => {
    expect(skinsShown().map((s) => s.id)).toEqual(['courier', 'postman', 'lamb', 'gold']);
    const secret = SKINS.filter((s) => s.secret);
    expect(secret.map((s) => s.id)).toEqual(['hoodie']);
    for (const s of secret) expect(s.how).toBe('');
    have('tigran');
    expect(skinsShown().map((s) => s.id)).toContain('hoodie');
  });
  it('«Что нового» не называет тайный облик', () => {
    const text = NEWS.map((n) => JSON.stringify(n)).join(' ').toLowerCase();
    for (const w of ['худи', 'капюшон', 'телепорт']) expect(text).not.toContain(w);
  });
  it('выбранный облик, который больше не открыт, сбрасывается к обычному', () => {
    mem.set(STORE.skin, 'gold');
    expect(loadSkin()).toBe('courier');
    have('hundred');
    expect(loadSkin()).toBe('gold');
    mem.set(STORE.skin, 'нет такого');
    expect(loadSkin()).toBe('courier');
  });
  it('перенос дальше рывка, но ненамного', () => {
    const dash = MOVE.dashSpeed * MOVE.dashFrames;
    expect(MOVE.blinkDist).toBeGreaterThan(dash);
    expect(MOVE.blinkDist).toBeLessThan(dash * 1.5);
  });
});

describe('бой со стражами: свои правила', () => {
  it('по умолчанию — все семеро, зачётные правила', () => {
    const d = defaultRush();
    expect(d.foe).toBe('all');
    expect(rushOfficial(d)).toBe(true);
    expect(usedSlots(d.amulets)).toBeLessThanOrEqual(RUSH_SLOTS);
  });
  it('зачёт: только все семеро, не легче нормального и не больше семи сердец', () => {
    const d = defaultRush();
    expect(rushOfficial({ ...d, diff: 'easy' })).toBe(false);
    expect(rushOfficial({ ...d, hp: 8 })).toBe(false);
    expect(rushOfficial({ ...d, foe: 'bronze' })).toBe(false);
    expect(rushOfficial({ ...d, diff: 'hard', hp: 3, amulets: [] })).toBe(true);
  });
  it('необязательные и тайные стражи доступны только тем, кто их уже победил', () => {
    expect(foesOpen().map((f) => f.id)).toEqual(['serpent', 'dev', 'nahang', 'bronze', 'dark', 'leopard', 'shadow']);
    expect(cleanRush({ foe: 'tigran' }).foe).toBe('all');
    have('tigran', 'boar');
    expect(foesOpen().map((f) => f.id)).toEqual(expect.arrayContaining(['tigran', 'boar']));
    expect(foesOpen().map((f) => f.id)).not.toContain('khurshed');
    expect(cleanRush({ foe: 'tigran' }).foe).toBe('tigran');
    expect(FOES.filter((f) => f.extra).map((f) => f.id).sort()).toEqual(['albasty', 'boar', 'khurshed', 'tigran']);
  });
  it('испорченные правила приводятся к допустимым', () => {
    const c = cleanRush({ foe: 'нет', diff: 'hardcore' as never, hp: 99, amulets: ['blade', 'blade', 'magnet', 'pomegranate', 'bowl', 'нет'] });
    expect(c.foe).toBe('all');
    expect(c.diff).toBe('normal');
    expect(c.hp).toBe(12);
    expect(c.amulets).toEqual(['blade', 'pomegranate']);
    expect(usedSlots(c.amulets)).toBeLessThanOrEqual(RUSH_SLOTS);
    expect(cleanRush({ hp: 1 }).hp).toBe(3);
    expect(cleanRush(null)).toEqual(defaultRush());
  });
  it('на арене нет амулетов про монеты и тайники', () => {
    const ids = RUSH_AMULETS.map((a) => a.id);
    for (const id of ['magnet', 'purse', 'sense']) expect(ids).not.toContain(id);
  });
});
