import { describe, expect, it } from 'vitest';
import { FRESCO_IDS, NPCS, SONG } from '../src/game/lore';
import { textWidth } from '../src/gfx/font';
import { PRICE_REVEAL, canChoosePriceEnding, isBrightEnding, isPriceEnding, priceEndingPending, priceEndingReadiness } from '../src/game/price-ending';
import { deserialize, newSave, serialize } from '../src/game/save';
import { test as holds } from '../src/story/cond';

describe('Развязки «Цены света»', () => {
  it('открывает выбор только после Тени и принятой Сафаром смены', () => {
    const s = newSave();
    s.flags['boss:shadow'] = 1;
    expect(priceEndingPending(s)).toBe(false);
    s.flags.hisor_watch_kept = 1;
    expect(priceEndingPending(s)).toBe(true);
    expect(canChoosePriceEnding(s, 'duty')).toBe(true);
    expect(canChoosePriceEnding(s, 'defer')).toBe(true);
    s.ending = 'duty';
    expect(canChoosePriceEnding(s, 'defer')).toBe(false);
  });

  it('пояснение помещается над кнопками, не заменяя ранние разговоры и подарки', () => {
    for (const line of PRICE_REVEAL) expect(textWidth(line)).toBeLessThanOrEqual(384);
    const spring = NPCS.chashma!.talks.find((t) => t.id === 'c2')!;
    const confession = NPCS.bobo!.talks.find((t) => t.id === 'b_past')!;
    const atGate = NPCS.bobo!.talks.find((t) => t.id === 'b_gate')!;
    const save = newSave();
    save.flags['talk:c1'] = 1;
    expect(holds(spring.when, save)).toBe(true);
    expect(spring.gift?.song).toBe('water');
    save.flags['song:water'] = 1;
    expect(holds(confession.when, save)).toBe(true);
    expect(atGate.gift?.song).toBe('last');
  });

  it('Рассвет требует настоящих семи строк и любого полного набора свидетельств', () => {
    const s = newSave();
    Object.assign(s.flags, { 'boss:shadow': 1, hisor_watch_kept: 1, 'song:all': 1, 'sogd_public:open': 1 });
    expect(canChoosePriceEnding(s, 'dawn')).toBe(false);
    s.flags.lake_names_restored = 1;
    for (const row of SONG.slice(0, -1)) s.flags['song:' + row.id] = 1;
    expect(priceEndingReadiness(s)).toMatchObject({ lines: 6, witness: true, ready: false });
    s.flags['song:last'] = 1;
    expect(canChoosePriceEnding(s, 'dawn')).toBe(true);
    delete s.flags.lake_names_restored;
    expect(canChoosePriceEnding(s, 'dawn')).toBe(false);
    s.frescoes = [...FRESCO_IDS];
    expect(canChoosePriceEnding(s, 'dawn')).toBe(true);
  });

  it('прочитанная после боя последняя строка остаётся доступной только до решения', () => {
    const s = newSave();
    Object.assign(s.flags, { 'boss:shadow': 1, hisor_watch_kept: 1, hisor_finale_ready: 1 });
    const late = NPCS.bobo!.talks.find((t) => t.id === 'b_late_song')!;
    expect(late.gift?.song).toBe('last');
    expect(holds(late.when, s)).toBe(true);
    s.flags.hisor_finale_chosen = 1;
    expect(holds(late.when, s)).toBe(false);
  });

  it('сохраняет и читает оба старых и три новых исхода без миграции версии', () => {
    for (const ending of ['plain', 'true', 'duty', 'defer', 'dawn']) {
      const s = deserialize(serialize({ ...newSave(), ending }));
      expect(s.ending).toBe(ending);
      expect(s.version).toBe(3);
      expect(isPriceEnding(ending)).toBe(!['plain', 'true'].includes(ending));
      expect(isBrightEnding(s)).toBe(['true', 'dawn'].includes(ending));
      expect(priceEndingPending(s)).toBe(false);
    }
  });
});
