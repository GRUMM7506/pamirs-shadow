import { afterEach, describe, expect, it } from 'vitest';
import { Game, type Scene } from '../src/game/game';
import { GhostTrail, offerBestGhost } from '../src/game/ghost';
import { markCleared } from '../src/game/difficulty';
import {
  loadSlot,
  maxHearts,
  newSave,
  ngPlusSave,
  serialize,
  storeGet,
  storeRemove,
  storeSet,
  writeSlot,
  type SaveData,
  type Storage,
} from '../src/game/save';
import { readSaveFile, sane } from '../src/game/transfer';

/** Правки по итогам ревью: сердца с зерном граната, хранилище без падений, импорт без мусора, затемнения без потерь. */

class Mem implements Storage {
  m = new Map<string, string>();
  getItem(k: string): string | null {
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.m.set(k, v);
  }
  removeItem(k: string): void {
    this.m.delete(k);
  }
}
/** Хранилище, которое есть, но писать и читать не даёт (переполнено, закрыто настройками). */
const broken: Storage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  },
};
const G = globalThis as unknown as { localStorage?: Storage };
afterEach(() => {
  delete G.localStorage;
});

describe('сердца и зерно граната', () => {
  it('надетое зерно даёт одно сердце сверх своих, снятое — нет', () => {
    const s = newSave();
    expect(maxHearts(s)).toBe(5);
    s.amulets = ['pomegranate'];
    expect(maxHearts(s)).toBe(5);
    s.equipped = ['pomegranate', 'quick'];
    expect(maxHearts(s)).toBe(6);
    s.maxHp = 9;
    expect(maxHearts(s)).toBe(10);
  });
});

describe('хранилище, которое не пишет', () => {
  it('запись и чтение не роняют игру', () => {
    expect(storeSet('k', 'v', broken)).toBe(false);
    expect(storeGet('k', broken)).toBeNull();
    expect(() => storeRemove('k', broken)).not.toThrow();
    expect(writeSlot(0, newSave(), broken)).toBe(false);
    expect(loadSlot(0, broken)).toBeNull();
    expect(() => markCleared(broken)).not.toThrow();
  });
  it('хранилища нет вовсе — то же самое', () => {
    expect(storeSet('k', 'v', null)).toBe(false);
    expect(storeGet('k', null)).toBeNull();
    expect(writeSlot(0, newSave(), null)).toBe(false);
  });
  it('обычное хранилище пишет и отвечает «записано»', () => {
    const st = new Mem();
    expect(writeSlot(1, { ...newSave(), coins: 7 }, st)).toBe(true);
    expect(loadSlot(1, st)?.coins).toBe(7);
    expect(storeSet('k', 'v', st)).toBe(true);
    expect(storeGet('k', st)).toBe('v');
  });
});

describe('импорт сохранения из файла', () => {
  const good = (over: Partial<SaveData> = {}): string => serialize({ ...newSave(), ...over });
  it('настоящее сохранение проходит', () => {
    const s = readSaveFile(good({ coins: 42, room: 'c_roof' }));
    expect(s?.coins).toBe(42);
    expect(s && sane(s)).toBe(true);
  });
  it('чужой JSON, пустой объект, массив и не-JSON — отказ, а не «новая игра» поверх слота', () => {
    for (const text of [
      '',
      'привет',
      '{}',
      '[]',
      'null',
      '42',
      '{"name":"package","version":"1.0.0"}',
      '{"version":3}',
      '{"room":"c_roof"}',
    ])
      expect(readSaveFile(text), text).toBeNull();
  });
  it('неизвестная комната и версия из будущего — отказ', () => {
    expect(readSaveFile(good({ room: 'нет_такой' }))).toBeNull();
    expect(readSaveFile(good({ version: 99 }))).toBeNull();
    expect(readSaveFile(good({ version: 0 }))).toBeNull();
  });
  it('испорченные поля — отказ', () => {
    expect(readSaveFile(good({ coins: -5 }))).toBeNull();
    expect(readSaveFile(good({ maxHp: 'много' as unknown as number }))).toBeNull();
    expect(readSaveFile(good({ visited: [1, 2] as unknown as string[] }))).toBeNull();
  });
  it('старая версия файла домигрирует', () => {
    const old = JSON.stringify({
      version: 1,
      room: 'c_roof',
      saveId: '',
      gold: 30,
      abilities: { dash: true, wall: false },
      maxHp: 5,
      lightMax: 3,
    });
    const s = readSaveFile(old);
    expect(s?.coins).toBe(30);
    expect(s?.abilities).toEqual(['dash']);
  });
});

describe('новая игра+', () => {
  it('купленные шнурки остаются купленными, остальное — с чистого листа', () => {
    const s = {
      ...newSave(),
      ngPlus: 1,
      slotsMax: 5,
      amulets: ['quick', 'bowl'],
      equipped: ['quick'],
      coins: 900,
      flags: { cleared: 1, 'shop:slot0': 1, 'shop:slot2': 1, 'boss:serpent': 1, 'talk:r1': 1 },
    };
    const n = ngPlusSave(s);
    expect(n.ngPlus).toBe(2);
    expect(n.slotsMax).toBe(5);
    expect(n.amulets).toEqual(['quick', 'bowl']);
    expect(n.equipped).toEqual([]);
    expect(n.coins).toBe(0);
    expect(n.flags).toEqual({ cleared: 1, 'shop:slot0': 1, 'shop:slot2': 1 });
  });
});

describe('рекорд призрака', () => {
  const trail = (): GhostTrail => {
    const g = new GhostTrail();
    for (let t = 0; t <= 100; t++) g.record(t, 'a', t, 10, 'run', 1);
    return g;
  };
  it('испорченная запись прежнего рекорда не срывает финал — рекорд просто ставится заново', () => {
    for (const bad of ['{не json', 'null', '"строка"', '{"total":"быстро"}', '{"v":1}']) {
      const st = new Mem();
      G.localStorage = st;
      st.setItem('pamir_shadow_ghost_main', bad);
      expect(offerBestGhost('main', trail(), 5000), bad).toBe(true);
      expect((JSON.parse(st.getItem('pamir_shadow_ghost_main')!) as { total: number }).total).toBe(5000);
    }
  });
  it('целый рекорд по-прежнему бьётся только лучшим временем', () => {
    const st = new Mem();
    G.localStorage = st;
    expect(offerBestGhost('rush', trail(), 5000)).toBe(true);
    expect(offerBestGhost('rush', trail(), 6000)).toBe(false);
    expect(offerBestGhost('rush', trail(), 5000)).toBe(false);
    expect(offerBestGhost('rush', trail(), 4000)).toBe(true);
  });
  it('хранилище не пишет — без исключения', () => {
    G.localStorage = broken;
    expect(() => offerBestGhost('main', trail(), 5000)).not.toThrow();
  });
});

describe('затемнение сцены', () => {
  const game = (): Game =>
    new Game({ getContext: () => ({ imageSmoothingEnabled: false }) } as unknown as HTMLCanvasElement);
  it('обычное: действие — когда стемнело, ни раньше, ни дважды', () => {
    const g = game();
    let n = 0;
    g.fadeTo(10, () => n++);
    for (let i = 0; i < 9; i++) g.update();
    expect(n).toBe(0);
    g.update();
    expect(n).toBe(1);
    for (let i = 0; i < 30; i++) g.update();
    expect(n).toBe(1);
    expect(g.fading).toBe(false);
  });
  it('новое затемнение поверх незавершённого не теряет его действие', () => {
    const g = game();
    const log: string[] = [];
    g.fadeTo(30, () => log.push('возрождение'));
    for (let i = 0; i < 12; i++) g.update();
    g.fadeTo(40, () => log.push('арена'));
    expect(log).toEqual(['возрождение']);
    for (let i = 0; i < 40; i++) g.update();
    expect(log).toEqual(['возрождение', 'арена']);
    for (let i = 0; i < 60; i++) g.update();
    expect(log).toEqual(['возрождение', 'арена']);
  });
  it('смена сцены поверх смены сцены: входим только в последнюю; действие игры перед сменой сцены — выполняется', () => {
    const g = game();
    const log: string[] = [];
    const scene = (id: string): Scene => ({
      id,
      update: () => undefined,
      render: () => undefined,
      enter: () => void log.push(id),
    });
    g.setScene(scene('первая'), 20);
    for (let i = 0; i < 5; i++) g.update();
    g.setScene(scene('вторая'), 20);
    expect(log).toEqual([]);
    for (let i = 0; i < 20; i++) g.update();
    expect(log).toEqual(['вторая']);
    expect(g.scene?.id).toBe('вторая');
    for (let i = 0; i < 40; i++) g.update();
    g.fadeTo(20, () => log.push('арена'));
    g.setScene(scene('меню'), 20);
    expect(log).toEqual(['вторая', 'арена']);
    for (let i = 0; i < 20; i++) g.update();
    expect(log).toEqual(['вторая', 'арена', 'меню']);
  });
  it('затемнение, начатое из действия прежнего, тоже не пропадает', () => {
    const g = game();
    const log: string[] = [];
    g.fadeTo(10, () => {
      log.push('a');
      g.fadeTo(10, () => log.push('b'));
    });
    g.fadeTo(10, () => log.push('c'));
    expect(log).toEqual(['a', 'b']);
    for (let i = 0; i < 10; i++) g.update();
    expect(log).toEqual(['a', 'b', 'c']);
  });
});
