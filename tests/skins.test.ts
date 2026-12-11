/** Облики: открываются достижениями, тайный не виден, пока не открыт; бой со стражами — свои правила и зачёт. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { chooseSkin, coinLuck, loadSkin, skinOfAchievement, skinOwned, skinPerk, SKIN_PERK, SKINS, skinsShown } from '../src/game/skins';
import { heroSkin, setHeroSkin } from '../src/gfx/hero';
import { Coin, dropCoins } from '../src/game/entities/items';
import { Player } from '../src/game/player';
import type { Play } from '../src/game/play';
import { newSave } from '../src/game/save';
import { mapFrom, mask, run, TestHost } from './helpers';
import { STORE } from '../src/game/save';
import { MOVE, STAR_PERK } from '../src/config';
import { cleanRush, defaultRush, foesOpen, FOES, RUSH_AMULETS, RUSH_FAIR_SLOTS, rushOfficial } from '../src/game/rushrules';
import { usedSlots } from '../src/game/amulets';
import { NEWS } from '../src/ui/news';
import { readFileSync } from 'node:fs';
import { fullSky } from '../src/game/completion';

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
  setHeroSkin('courier');
});

describe('облики', () => {
  it('каждый облик, кроме обычного, открывается своим достижением', () => {
    expect(SKINS.map((s) => [s.id, s.ach])).toEqual([
      ['courier', null],
      ['postman', 'postman'],
      ['lamb', 'khurshed'],
      ['gold', 'hundred'],
      ['star', 'allstars'],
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
    expect(secret.map((s) => s.id)).toEqual(['star', 'hoodie']);
    for (const s of secret) expect(s.how).toBe('');
    have('tigran');
    expect(skinsShown().map((s) => s.id)).toContain('hoodie');
    expect(skinsShown().map((s) => s.id)).not.toContain('star');
    have('allstars');
    expect(skinsShown().map((s) => s.id)).toContain('star');
    expect(skinsShown().map((s) => s.id)).not.toContain('hoodie');
  });
  it('запись выбранного звёздного не открывает его без достижения', () => {
    mem.set(STORE.skin, 'star');
    expect(loadSkin()).toBe('courier');
    chooseSkin('star');
    expect(heroSkin()).toBe('courier');
    have('allstars');
    expect(loadSkin()).toBe('star');
    chooseSkin('star');
    expect(heroSkin()).toBe('star');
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

/** Герой на длинном ровном полу; perks — плюшки, которые сейчас в деле. */
function onFloor(perks: string[]): { p: Player; h: TestHost; top: number } {
  const rows: string[] = [];
  for (let y = 0; y < 40; y++) rows.push(y >= 38 ? '#'.repeat(120) : '.'.repeat(120));
  const h = new TestHost(mapFrom(rows));
  h.perks = perks;
  const p = new Player();
  const top = 38 * 16 - MOVE.hitboxH;
  p.place(200, top);
  run(p, h, 5, () => 0);
  return { p, h, top };
}
function jumpHeight(perks: string[]): number {
  const { p, h, top } = onFloor(perks);
  let min = p.y;
  for (let f = 0; f < 90; f++) {
    h.input.feed(mask('jump'));
    p.update(h);
    min = Math.min(min, p.y);
  }
  return top - min;
}
function runDist(perks: string[]): number {
  const { p, h } = onFloor(perks);
  const x0 = p.x;
  run(p, h, 120, () => mask('right'));
  return p.x - x0;
}

describe('плюшки обликов', () => {
  afterEach(() => setHeroSkin('courier'));
  it('у каждого облика, кроме рабочей куртки, своя плюшка — и подпись к ней', () => {
    for (const s of SKINS) expect(!!s.perk, s.id).toBe(s.id !== 'courier');
  });
  it('плюшка работает, только пока облик надет', () => {
    const on = (): string[] => ['swift', 'leap', 'blink', 'starjump'].filter((id) => skinPerk(id));
    expect(on()).toEqual([]);
    expect(coinLuck()).toBe(1);
    setHeroSkin('postman');
    expect(on()).toEqual(['swift']);
    setHeroSkin('lamb');
    expect(on()).toEqual(['leap']);
    setHeroSkin('hoodie');
    expect(on()).toEqual(['blink']);
    setHeroSkin('star');
    expect(on()).toEqual(['starjump']);
    setHeroSkin('gold');
    expect(on()).toEqual([]);
    expect(coinLuck()).toBe(SKIN_PERK.coins);
    // про амулеты облики не знают
    expect(skinPerk('updash')).toBeNull();
  });
  it('почтальон бежит в полтора раза быстрее', () => {
    expect(MOVE.swiftRun).toBe(SKIN_PERK.speed);
    const k = runDist(['swift']) / runDist([]);
    expect(k).toBeGreaterThan(1.45);
    expect(k).toBeLessThan(1.55);
  });
  it('чабан прыгает в полтора раза выше', () => {
    const k = jumpHeight(['leap']) / jumpHeight([]);
    expect(k).toBeGreaterThan(SKIN_PERK.jump - 0.05);
    expect(k).toBeLessThan(SKIN_PERK.jump + 0.05);
  });
  it('звёздный: бег и высота прыжка ×1,2, без усиления до ×1,44', () => {
    const speed = runDist(['starjump']) / runDist([]);
    const height = jumpHeight(['starjump']) / jumpHeight([]);
    expect(speed).toBeCloseTo(STAR_PERK.speed, 2);
    expect(height).toBeGreaterThan(STAR_PERK.jump - 0.04);
    expect(height).toBeLessThan(STAR_PERK.jump + 0.04);
  });
  it('смена звёздного на обычный снимает ускорение и не возвращает потраченный воздушный прыжок', () => {
    const { p, h } = onFloor([]);
    h.perk = (id) => skinPerk(id) ?? false;
    setHeroSkin('star');
    run(p, h, 20, () => mask('right'));
    expect(p.body.vx).toBeCloseTo(MOVE.runMax * STAR_PERK.speed);
    run(p, h, 5, () => mask('jump'));
    run(p, h, 1, () => 0);
    run(p, h, 5, () => mask('jump'));
    expect(p.starAvail).toBe(false);
    expect(h.events.filter((e) => e === 'djump')).toHaveLength(1);
    setHeroSkin('courier');
    run(p, h, 1, () => 0);
    setHeroSkin('star');
    run(p, h, 1, () => mask('jump'));
    expect(h.events.filter((e) => e === 'djump')).toHaveLength(1);
    setHeroSkin('courier');
    run(p, h, 200, () => 0);
    run(p, h, 20, () => mask('right'));
    expect(p.body.vx).toBeCloseTo(MOVE.runMax);
  });
  it('звёздный прыгает в воздухе ещё раз — и только раз до приземления', () => {
    // сколько раз удаётся оттолкнуться от воздуха за один полёт
    const airJumps = (perks: string[], abilities: ('double')[] = []): number => {
      const { p, h } = onFloor(perks);
      h.abilities = abilities;
      h.events.length = 0;
      for (let k = 0; k < 4; k++) {
        // кнопку держим (иначе прыжок срежется и герой успеет приземлиться), отпускаем на кадр
        run(p, h, 5, () => mask('jump'));
        expect(p.onGround, `кадр ${k * 6}`).toBe(false);
        run(p, h, 1, () => 0);
      }
      return h.events.filter((e) => e === 'djump').length;
    };
    expect(airJumps([])).toBe(0);
    expect(airJumps(['starjump'])).toBe(1);
    expect(airJumps([], ['double'])).toBe(1);
    expect(airJumps(['starjump'], ['double'])).toBe(2);
    // после приземления прыжок возвращается
    const { p, h } = onFloor(['starjump']);
    for (let round = 0; round < 2; round++) {
      h.events.length = 0;
      for (let k = 0; k < 3; k++) {
        run(p, h, 5, () => mask('jump'));
        run(p, h, 1, () => 0);
      }
      expect(h.events.filter((e) => e === 'djump').length, `круг ${round}`).toBe(1);
      run(p, h, 200, () => 0);
      expect(p.onGround).toBe(true);
    }
  });
  it('звёздный облик открывает «Полное небо» — все остальные достижения', () => {
    expect(skinOfAchievement('allstars')?.id).toBe('star');
    const ids = [...readFileSync('src/ui/achievements.ts', 'utf8').matchAll(/^ {2}\{ id: '(\w+)'/gm)].map((m) => m[1]!);
    expect(ids.length).toBeGreaterThan(20);
    expect(ids).toContain('allstars');
    const open = ids.filter((id) => id !== 'allstars' && id !== 'tigran');
    expect(fullSky(ids, new Set(open.slice(1)))).toBe(false);
    // то, что под картой, для «всего» не нужно: награда не должна на него указывать
    expect(fullSky(ids, new Set(open))).toBe(true);
  });
  it('золотому выпадает вдвое больше монет', () => {
    const sum = (): number => {
      const p = { ents: [] as Coin[], rng: { range: () => 0 } } as unknown as Play;
      dropCoins(p, 0, 0, 13);
      return (p.ents as unknown as Coin[]).reduce((n, c) => n + c.value, 0);
    };
    expect(sum()).toBe(13);
    setHeroSkin('gold');
    expect(sum()).toBe(26);
  });
});

describe('бой со стражами: свои правила', () => {
  it('по умолчанию — все семеро, зачётные правила', () => {
    const d = defaultRush();
    expect(d.foe).toBe('all');
    expect(rushOfficial(d)).toBe(true);
    expect(usedSlots(d.amulets)).toBeLessThanOrEqual(RUSH_FAIR_SLOTS);
  });
  it('амулетов можно надеть сколько угодно, но в зачёт — не больше, чем ячеек в самой игре', () => {
    const d = defaultRush();
    const all = RUSH_AMULETS.map((a) => a.id);
    expect(cleanRush({ ...d, amulets: all }).amulets).toEqual(all);
    expect(usedSlots(all)).toBeGreaterThan(RUSH_FAIR_SLOTS);
    expect(rushOfficial({ ...d, amulets: all })).toBe(false);
    // ровно семь ячеек — ещё зачёт, восьмая — уже свои правила
    expect(usedSlots(['blade', 'pomegranate', 'bowl'])).toBe(7);
    expect(rushOfficial({ ...d, amulets: ['blade', 'pomegranate', 'bowl'] })).toBe(true);
    expect(rushOfficial({ ...d, amulets: ['blade', 'pomegranate', 'bowl', 'quick'] })).toBe(false);
    // столько же ячеек, сколько можно собрать в игре: три свои и четыре шнурка
    expect(RUSH_FAIR_SLOTS).toBe(newSave().slotsMax + 4);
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
    expect(c.amulets).toEqual(['blade', 'pomegranate', 'bowl']);
    expect(cleanRush({ hp: 1 }).hp).toBe(3);
    expect(cleanRush(null)).toEqual(defaultRush());
  });
  it('на арене нет амулетов про монеты и тайники', () => {
    const ids = RUSH_AMULETS.map((a) => a.id);
    for (const id of ['magnet', 'purse', 'sense']) expect(ids).not.toContain(id);
  });
});
