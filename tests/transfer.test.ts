import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOVE, VIEW_W } from '../src/config';
import { hasGlyph, textWidth } from '../src/gfx/font';
import { loadSlot, newSave, replaceSlot, serialize, STORE, writeSlot, type SaveData, type Storage } from '../src/game/save';
import {
  applyBundle,
  bundleEmpty,
  collectBundle,
  decodeBundle,
  diffBundle,
  encodeBundle,
  extractCode,
  linkFor,
  onlySlot,
  payloadFromHash,
  readSaveFile,
  TransferError,
  type Bundle,
} from '../src/game/transfer';
import { allRooms } from '../src/world/world';

class Mem implements Storage {
  m = new Map<string, string>();
  rejects = new Set<string>();
  getItem(k: string): string | null {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    if (this.rejects.has(k)) throw new Error('Quota exceeded');
    this.m.set(k, v);
  }
  removeItem(k: string): void {
    this.m.delete(k);
  }
}
function save(over: Partial<SaveData> = {}): SaveData {
  return { ...newSave(), ...over };
}
/** Сохранение «далеко зашёл»: полкарты, способности, стражи. */
function far(): SaveData {
  const rooms = allRooms().map((r) => r.id);
  return save({ visited: rooms.slice(0, 50), abilities: ['dash', 'wall'], bosses: ['serpent', 'dev'], time: 60 * 60 * 200, coins: 432, flags: { 'q:letters': 1, cleared: 1 } });
}
function bundle(over: Partial<Bundle> = {}): Bundle {
  return { v: 1, slots: [far(), null, save({ coins: 7 })], ach: ['first', 'postman'], cleared: true, rush: 9000, last: 0, ...over };
}

describe('перенос: код', () => {
  it('туда и обратно — без потерь, со сжатием и без', async () => {
    const b = bundle();
    for (const compress of [true, false]) {
      const code = await encodeBundle(b, compress);
      expect(code).toMatch(compress ? /^TP1z\.[A-Za-z0-9_-]+\.[a-z0-9]+$/ : /^TP1j\.[A-Za-z0-9_-]+\.[a-z0-9]+$/);
      expect(await decodeBundle(code)).toEqual(b);
    }
  });
  it('сжатый код заметно короче и влезает в одно сообщение', async () => {
    const b = bundle();
    const z = await encodeBundle(b);
    const j = await encodeBundle(b, false);
    expect(z.length).toBeLessThan(j.length / 2);
    expect(z.length).toBeLessThan(3800);
  });
  it('код находится в ссылке, среди пробелов и чужого текста', async () => {
    const b = bundle();
    const code = await encodeBundle(b);
    const link = linkFor(code, 'https://example.org/game/?x=1#old');
    expect(link).toBe(`https://example.org/game/#perenos=${code}`);
    expect(await decodeBundle(link)).toEqual(b);
    const messy = `Вот мой прогресс:\n ${code.slice(0, 40)}\n${code.slice(40, 90)} ${code.slice(90)}\n`;
    expect(extractCode(messy)).toBe(code);
    expect(await decodeBundle(messy)).toEqual(b);
  });
  it('payloadFromHash достаёт то, что после #perenos=', () => {
    expect(payloadFromHash('')).toBeNull();
    expect(payloadFromHash('#other=1')).toBeNull();
    expect(payloadFromHash('#perenos=TP1z.abc.def')).toBe('TP1z.abc.def');
    expect(payloadFromHash('#a=1&perenos=TP1z.abc.def&b=2')).toBe('TP1z.abc.def');
    expect(payloadFromHash('#perenos=')).toBe('');
  });
  it('мусор, обрезанный и испорченный код отклоняются с понятной причиной', async () => {
    const code = await encodeBundle(bundle());
    await expect(decodeBundle('привет')).rejects.toThrow('не код переноса');
    await expect(decodeBundle('')).rejects.toBeInstanceOf(TransferError);
    // потеряли хвост с контрольной суммой
    await expect(decodeBundle(code.slice(0, code.lastIndexOf('.')))).rejects.toThrow('обрезан');
    // потеряли кусок из середины
    await expect(decodeBundle(code.slice(0, 30) + code.slice(40))).rejects.toThrow('обрезан или испорчен');
    // подменили знак
    const i = 20;
    const bad = code.slice(0, i) + (code[i] === 'A' ? 'B' : 'A') + code.slice(i + 1);
    await expect(decodeBundle(bad)).rejects.toBeInstanceOf(TransferError);
    // код от будущей версии формата
    await expect(decodeBundle(code.replace('TP1', 'TP2'))).rejects.toThrow('другой версии');
  });
  it('сохранение, от которого игра упала бы, не принимается', async () => {
    const forge = (over: Record<string, unknown>): Promise<string> => {
      const raw = JSON.parse(JSON.stringify(bundle())) as { slots: Record<string, unknown>[] };
      Object.assign(raw.slots[0]!, over);
      return encodeBundle(raw as unknown as Bundle, false);
    };
    for (const over of [
      { room: 'no_such_room' }, { coins: 'много' }, { time: -5 }, { visited: [1, 2] }, { flags: { a: 'x' } }, { maxHp: null },
      { dropped: { room: 'c_roof', x: Number.NaN, y: 10, amount: 5 } },
      { dropped: { room: 'c_roof', x: 10, y: Number.POSITIVE_INFINITY, amount: 5 } },
      { dropped: { room: 'no_such_room', x: 10, y: 10, amount: 5 } },
      { dropped: { room: 'c_roof', x: 10, y: 10, amount: 0 } },
      { dropped: { room: 'c_roof', x: 10, y: 10, amount: 1.5 } },
      { dropped: { room: 'c_roof', x: -MOVE.hitboxW / 2 - 1, y: 10, amount: 5 } },
    ]) {
      await expect(decodeBundle(await forge(over)), JSON.stringify(over)).rejects.toThrow('не понимает');
    }
    expect((await decodeBundle(await forge({ coins: 3 }))).slots[0]?.coins).toBe(3);
  });
  it('отклоняет чрезмерно длинный код до декодирования и распаковки', async () => {
    await expect(decodeBundle('x'.repeat(1_000_001))).rejects.toThrow('слишком большой');
  });
  it('все строки экрана переноса есть в шрифте и влезают в кадр', () => {
    const src = readFileSync(new URL('../src/ui/transfer.ts', import.meta.url), 'utf8') + readFileSync(new URL('../src/game/transfer.ts', import.meta.url), 'utf8');
    const texts = [...src.matchAll(/'([^'\n]*[А-Яа-яЁё][^'\n]*)'/g)].map((m) => m[1]!).filter((t) => !t.startsWith('position:'));
    expect(texts.length).toBeGreaterThan(40);
    for (const text of texts) {
      for (const ch of text) if (ch !== ' ') expect(hasGlyph(ch), `«${ch}» в «${text}»`).toBe(true);
      expect(textWidth(text), text).toBeLessThanOrEqual(VIEW_W - 24);
    }
  });
  it('сохраняет тень у левого края комнаты из старого слота', async () => {
    const legacy = save({ room: 'c_market', dropped: { room: 'c_market', x: -MOVE.hitboxW / 2, y: 220, amount: 5 } });
    expect(readSaveFile(serialize(legacy))).toEqual(legacy);
    const b = bundle({ slots: [legacy, null, null] });
    for (const compress of [true, false]) {
      expect((await decodeBundle(await encodeBundle(b, compress))).slots[0]).toEqual(legacy);
    }
  });
  it('старые сохранения внутри переноса проходят миграцию', async () => {
    const b = bundle();
    const raw = JSON.parse(JSON.stringify(b)) as { slots: unknown[] };
    raw.slots[1] = { version: 1, gold: 55, abilities: { dash: true, wall: false } };
    // собрать код вручную из «сырого» набора
    const code = await encodeBundle(raw as unknown as Bundle, false);
    const back = await decodeBundle(code);
    expect(back.slots[1]?.coins).toBe(55);
    expect(back.slots[1]?.abilities).toEqual(['dash']);
  });
});

describe('перенос: сбор и приём', () => {
  it('collectBundle читает слоты, достижения, хардкор и рекорд', () => {
    const st = new Mem();
    expect(bundleEmpty(collectBundle(st))).toBe(true);
    writeSlot(1, far(), st);
    st.setItem(STORE.ach, JSON.stringify(['first', 7, 'edge']));
    st.setItem(STORE.cleared, '1');
    st.setItem(STORE.rush, '5400');
    st.setItem(STORE.last, '1');
    const b = collectBundle(st);
    expect(b.slots.map((s) => !!s)).toEqual([false, true, false]);
    expect(b.ach).toEqual(['first', 'edge']);
    expect(b.cleared).toBe(true);
    expect(b.rush).toBe(5400);
    expect(b.last).toBe(1);
    expect(bundleEmpty(b)).toBe(false);
  });
  it('непустые слоты заменяют здешние, пустые ничего не стирают', () => {
    const st = new Mem();
    writeSlot(0, save({ coins: 1 }), st);
    writeSlot(1, save({ coins: 2 }), st);
    st.setItem('pamir_shadow_trail_0', 'призрак');
    st.setItem('pamir_shadow_trail_1', 'призрак');
    const res = applyBundle(bundle(), st);
    expect(res.slots).toBe(2);
    expect(loadSlot(0, st)?.coins).toBe(432);
    expect(loadSlot(1, st)?.coins).toBe(2);
    expect(loadSlot(2, st)?.coins).toBe(7);
    // призрак заменённого слота — от другого пути, он уходит; нетронутого — остаётся
    expect(st.getItem('pamir_shadow_trail_0')).toBeNull();
    expect(st.getItem('pamir_shadow_trail_1')).toBe('призрак');
    expect(st.getItem(STORE.last)).toBe('0');
  });
  it('отказ записи сохраняет старый слот и призрак; продолжение ведёт к принятому слоту', () => {
    const st = new Mem();
    const old = save({ coins: 18 });
    writeSlot(0, old, st);
    st.setItem('pamir_shadow_trail_0', 'старый призрак');
    st.setItem('pamir_shadow_trail_2', 'другой старый призрак');
    st.setItem(STORE.last, '0');
    st.rejects.add('pamir_shadow_slot_0');

    const res = applyBundle(bundle(), st);
    expect(res.slots).toBe(1);
    expect(res.failedSlots).toEqual([0]);
    expect(st.getItem('pamir_shadow_slot_0')).toBe(serialize(old));
    expect(st.getItem('pamir_shadow_trail_0')).toBe('старый призрак');
    expect(loadSlot(2, st)?.coins).toBe(7);
    expect(st.getItem('pamir_shadow_trail_2')).toBeNull();
    expect(st.getItem(STORE.last)).toBe('2');
  });
  it('если все записи отклонены, продолжение и исходные данные не меняются', () => {
    const st = new Mem();
    writeSlot(0, save({ coins: 18 }), st);
    st.setItem(STORE.last, '1');
    st.setItem('pamir_shadow_trail_0', 'призрак');
    const before = [...st.m];
    st.rejects = new Set(['pamir_shadow_slot_0', 'pamir_shadow_slot_2', STORE.ach, STORE.cleared, STORE.rush]);
    expect(applyBundle(bundle(), st)).toEqual({ slots: 0, failedSlots: [0, 2], ach: 0, cleared: false, rush: false, otherFailed: true });
    expect([...st.m]).toEqual(before);
  });
  it('импорт одного файла убирает призрак только при успешной замене слота', () => {
    const st = new Mem();
    writeSlot(1, save({ coins: 9 }), st);
    st.setItem('pamir_shadow_trail_1', 'старый');
    st.setItem('pamir_shadow_trail_2', 'соседний');
    st.rejects.add('pamir_shadow_slot_1');
    expect(replaceSlot(1, save({ coins: 20 }), st)).toBe(false);
    expect(loadSlot(1, st)?.coins).toBe(9);
    expect(st.getItem('pamir_shadow_trail_1')).toBe('старый');
    st.rejects.clear();
    expect(replaceSlot(1, save({ coins: 20 }), st)).toBe(true);
    expect(loadSlot(1, st)?.coins).toBe(20);
    expect(st.getItem('pamir_shadow_trail_1')).toBeNull();
    expect(st.getItem('pamir_shadow_trail_2')).toBe('соседний');
  });
  it('достижения складываются, хардкор не закрывается, рекорд — лучший', () => {
    const st = new Mem();
    st.setItem(STORE.ach, JSON.stringify(['edge', 'first']));
    st.setItem(STORE.rush, '7000');
    const res = applyBundle(bundle({ rush: 9000 }), st);
    expect(res.ach).toBe(1);
    expect(new Set(JSON.parse(st.getItem(STORE.ach)!) as string[])).toEqual(new Set(['edge', 'first', 'postman']));
    expect(st.getItem(STORE.cleared)).toBe('1');
    expect(st.getItem(STORE.rush)).toBe('7000');
    applyBundle(bundle({ rush: 6000 }), st);
    expect(st.getItem(STORE.rush)).toBe('6000');
    // перенос без пройденной игры здешний хардкор не отнимает
    applyBundle(bundle({ cleared: false, slots: [null, null, null], ach: [], rush: 0, last: -1 }), st);
    expect(st.getItem(STORE.cleared)).toBe('1');
    expect(st.getItem(STORE.rush)).toBe('6000');
  });
  it('diffBundle предупреждает, когда здесь пройдено больше', () => {
    const st = new Mem();
    writeSlot(0, far(), st);
    writeSlot(2, save(), st);
    const d = diffBundle(bundle({ slots: [save({ time: 100 }), null, far()] }), st);
    expect(d[0]!.loses).toBe(true);
    expect(d[1]!.come).toBeNull();
    expect(d[1]!.loses).toBe(false);
    expect(d[2]!.loses).toBe(false);
    expect(d[2]!.come!.pct).toBeGreaterThan(d[2]!.here!.pct);
    // то же самое сохранение потерей не считается
    expect(diffBundle(bundle(), st)[0]!.loses).toBe(false);
  });
  it('один слот без «последнего» всё равно становится «Продолжить»', () => {
    const st = new Mem();
    st.setItem(STORE.last, '0');
    applyBundle(onlySlot(bundle(), 2), st);
    expect(st.getItem(STORE.last)).toBe('2');
  });
  it('onlySlot оставляет один слот, общее — как было', () => {
    const b = onlySlot(bundle(), 2);
    expect(b.slots.map((s) => !!s)).toEqual([false, false, true]);
    expect(b.ach).toEqual(['first', 'postman']);
    expect(b.last).toBe(-1);
    expect(onlySlot(bundle(), 0).last).toBe(0);
  });
  it('полный круг: устройство А → код → устройство Б', async () => {
    const a = new Mem();
    writeSlot(0, far(), a);
    a.setItem(STORE.ach, JSON.stringify(['first']));
    a.setItem(STORE.last, '0');
    const code = await encodeBundle(collectBundle(a));
    const b = new Mem();
    applyBundle(await decodeBundle(code), b);
    expect(serialize(loadSlot(0, b)!)).toBe(serialize(loadSlot(0, a)!));
    expect(b.getItem(STORE.ach)).toBe('["first"]');
    expect(b.getItem(STORE.cleared)).toBe('1'); // слот с пройденной игрой открывает хардкор и на новом устройстве
    expect(b.getItem(STORE.last)).toBe('0');
  });
});
