import { describe, expect, it } from 'vitest';
import { bossHpMul, bossPhases, bossTempo, DIFFICULTIES, EARLY_BOSSES, hardcoreUnlocked, markCleared, RULES, rulesOf } from '../src/game/difficulty';
import { deserialize, newSave, serialize, type Storage } from '../src/game/save';

function mem(): Storage {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

describe('Сложность', () => {
  it('уровней четыре, новая игра и старые сохранения — «нормальный»', () => {
    expect(DIFFICULTIES).toEqual(['easy', 'normal', 'hard', 'hardcore']);
    expect(newSave().difficulty).toBe('normal');
    const old = JSON.parse(serialize(newSave())) as Record<string, unknown>;
    delete old.difficulty;
    expect(deserialize(JSON.stringify(old)).difficulty).toBe('normal');
    old.difficulty = 'бред';
    expect(deserialize(JSON.stringify(old)).difficulty).toBe('normal');
  });
  it('сложность переживает сохранение', () => {
    const s = newSave();
    s.difficulty = 'hardcore';
    expect(deserialize(serialize(s)).difficulty).toBe('hardcore');
    expect(rulesOf(s).permadeath).toBe(true);
  });
  it('лёгкий — стражи ровно как до уровней сложности: на нём бот проверяет проходимость сюжета', () => {
    const r = RULES.easy;
    for (const b of ['serpent', 'dev', 'nahang', 'bronze', 'shadow', 'khurshed']) {
      expect(bossHpMul(r, b)).toBe(1);
      expect(bossTempo(r, b)).toBe(1);
      expect(bossPhases(r, b)).toBeNull();
    }
    expect(r.heavy).toBe(false);
    expect(r.fierce).toBe(false);
    expect(r.press).toBe(0);
    expect(r.enemyHp).toBe(1);
    expect(r.mobTempo).toBe(1);
    expect(r.mobHeavy).toBe(false);
    expect(r.bossBar).toBe(true);
  });
  it('каждая ступень строже предыдущей, хардкор — «сложный» с одной жизнью', () => {
    const order = [RULES.easy, RULES.normal, RULES.hard];
    for (let i = 1; i < order.length; i++) {
      expect(order[i]!.bossHp).toBeGreaterThan(order[i - 1]!.bossHp);
      expect(order[i]!.tempo).toBeGreaterThan(order[i - 1]!.tempo);
      expect(order[i]!.mobTempo).toBeGreaterThan(order[i - 1]!.mobTempo);
    }
    expect(RULES.normal.heavy && RULES.hard.heavy).toBe(true);
    const { id: _a, name: _b, desc: _c, color: _d, permadeath: pa, ...hard } = RULES.hard;
    const { id: _e, name: _f, desc: _g, color: _h, permadeath: pb, ...core } = RULES.hardcore;
    expect(core).toEqual(hard);
    expect([pa, pb]).toEqual([false, true]);
    expect(Object.values(RULES).filter((r) => r.permadeath).length).toBe(1);
  });
  it('первые три стража на «нормальном» и выше злее остальных', () => {
    expect(EARLY_BOSSES).toEqual(['serpent', 'dev', 'nahang']);
    for (const d of ['normal', 'hard'] as const) {
      const r = RULES[d];
      expect(bossHpMul(r, 'serpent')).toBeGreaterThan(bossHpMul(r, 'bronze'));
      expect(bossTempo(r, 'dev')).toBeGreaterThan(bossTempo(r, 'leopard'));
      const early = bossPhases(r, 'nahang')!;
      expect(early[0]).toBeGreaterThan(0.6);
      expect(early[1]).toBeGreaterThan(0.3);
      expect(early[0]).toBeGreaterThan(early[1]);
    }
  });
  it('хардкор закрыт, пока игра не пройдена; открытие помнит устройство, а не слот', () => {
    const st = mem();
    expect(hardcoreUnlocked([null, null, null], st)).toBe(false);
    const cleared = newSave();
    cleared.flags.cleared = 1;
    expect(hardcoreUnlocked([null, cleared, null], st)).toBe(true);
    markCleared(st);
    expect(hardcoreUnlocked([null, null, null], st)).toBe(true);
  });
  it('у каждого уровня есть имя, цвет и короткое описание', () => {
    for (const d of DIFFICULTIES) {
      const r = RULES[d];
      expect(r.id).toBe(d);
      expect(r.name.length).toBeGreaterThan(3);
      expect(r.desc.length).toBeGreaterThan(0);
      expect(r.desc.length).toBeLessThan(3);
    }
  });
});
