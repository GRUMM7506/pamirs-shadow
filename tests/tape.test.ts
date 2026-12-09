/** Магнитофон: в списке только услышанное; о том, чего игрок не нашёл, он молчит. Звуки героя — без писка. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cassettes, heardSet, markHeard } from '../src/game/heard';
import { tapeMeta } from '../src/game/tape';
import { newSave, STORE } from '../src/game/save';
import { buildSong, TRACKS } from '../src/audio/music';
import { RECIPES, renderRecipe } from '../src/audio/sfxlib';
import { SONG_GAP } from '../src/audio/engine';

/** Всё, что звучит только под картой. */
const HIDDEN = ['under', 'under2', 'boss10', 'boss11'];
const mem = new Map<string, string>();
const fake = {
  getItem: (k: string): string | null => mem.get(k) ?? null,
  setItem: (k: string, v: string): void => void mem.set(k, v),
  removeItem: (k: string): void => void mem.delete(k),
};
beforeEach(() => {
  mem.clear();
  (globalThis as unknown as { localStorage: typeof fake }).localStorage = fake;
});
afterEach(() => {
  delete (globalThis as unknown as { localStorage?: typeof fake }).localStorage;
});

describe('магнитофон', () => {
  it('у новичка две кассеты: заставка и чайхана', () => {
    expect(cassettes().map((c) => c.id)).toEqual(['title', 'chay']);
  });
  it('запись появляется, когда прозвучала; неизвестные имена не запоминаются', () => {
    markHeard('city');
    markHeard('boss1');
    markHeard('нет такой');
    const ids = cassettes().map((c) => c.id);
    expect(ids).toEqual(['title', 'chay', 'city', 'boss1']);
    expect(JSON.parse(mem.get(STORE.heard)!)).toEqual(['city', 'boss1']);
    // у боя — имя стража, у дороги — имя края
    const names = cassettes().map((c) => c.name);
    expect(names[2]).toBe('Неоновый Душанбе');
    expect(names[3]).toMatch(/Аждаҳо/);
  });
  it('о скрытом магнитофон молчит, пока игрок сам его не услышал', () => {
    for (const id of Object.keys(TRACKS)) if (!HIDDEN.includes(id)) markHeard(id);
    const text = cassettes().map((c) => c.id + ' ' + c.name).join(' | ').toLowerCase();
    expect(text).not.toMatch(/тигран|изнанк|under|boss10|boss11/);
    markHeard('boss10');
    expect(cassettes().some((c) => c.id === 'boss10')).toBe(true);
  });
  it('старые сохранения не пусты: дороги — по посещённым комнатам, бои — по достижениям', () => {
    const s = newSave();
    s.visited = ['c_roof', 'v_foot'];
    mem.set('pamir_shadow_slot_0', JSON.stringify(s));
    mem.set(STORE.ach, JSON.stringify(['serpent']));
    const set = heardSet();
    expect(set.has('city')).toBe(true);
    expect(set.has('varzob')).toBe(true);
    expect(set.has('boss1')).toBe(true);
    expect(set.has('lake')).toBe(false);
  });
  it('своя застольная для чайханы собирается и замкнута в пару', () => {
    const a = buildSong('chay')!;
    expect(a.next).toBe('chay2');
    expect(buildSong('chay2')!.next).toBe('chay');
    expect(a.events.some((e) => e.inst === 'dum')).toBe(true);
    expect(a.drive).toBe(false);
  });
  it('испорченные настройки кассеты не ломают игру', () => {
    expect(tapeMeta()).toBeNull();
    mem.set(STORE.tape, '{"name":5}');
    expect(tapeMeta()).toBeNull();
    mem.set(STORE.tape, 'не json');
    expect(tapeMeta()).toBeNull();
    mem.set(STORE.tape, JSON.stringify({ name: 'запись', as: 'city', novoice: 1 }));
    expect(tapeMeta()).toEqual({ name: 'запись', as: 'city', novoice: true });
  });
  it('между темами зоны — вдох, а не полминуты тишины', () => {
    expect(SONG_GAP[1]).toBeLessThanOrEqual(6);
    expect(SONG_GAP[0]).toBeGreaterThan(1);
  });
});

/** Доля энергии звука выше границы (грубо, по разности соседних отсчётов — без БПФ). */
function bright(d: Float32Array): number {
  let hi = 0;
  let all = 0;
  // одно звено ФВЧ на ~2 кГц
  const k = Math.exp((-2 * Math.PI * 2000) / 44100);
  let lp = 0;
  for (const v of d) {
    lp = lp * k + v * (1 - k);
    const h = v - lp;
    hi += h * h;
    all += v * v;
  }
  return hi / all;
}

describe('звуки героя без писка', () => {
  it('удар по герою — глухой: верха почти нет', () => {
    for (let seed = 0; seed < 3; seed++) expect(bright(renderRecipe('hurt', 44100, seed, 'brick', 0.1)!)).toBeLessThan(0.12);
  });
  it('взмах, выпад и монета темнее прежнего', () => {
    // прежние значения той же меркой: swing 0.72, thrust 0.86, coin 0.62, blip 0.42
    const of = (name: string): number => bright(renderRecipe(name, 44100, 0, 'brick', 0.1)!);
    expect(of('swing')).toBeLessThan(0.3);
    expect(of('thrust')).toBeLessThan(0.3);
    expect(of('coin')).toBeLessThan(0.45);
    expect(of('blip')).toBeLessThan(0.25);
  });
  it('огонь есть: пламя и розжиг — низкие, с треском', () => {
    for (const name of ['flame', 'ignite']) {
      expect(RECIPES[name], name).toBeTruthy();
      const d = renderRecipe(name, 44100, 0, 'brick', 0.1)!;
      expect(d.every((v) => Number.isFinite(v))).toBe(true);
      expect(bright(d)).toBeLessThan(0.2);
    }
  });
});
