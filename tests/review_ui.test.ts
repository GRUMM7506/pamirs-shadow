import { Camera } from '../src/engine/camera';
/** Правки по ревью интерфейса: отмена и выход в окнах, касания под окнами, длинные списки, достижения вне сюжета. */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { FRAME, setView, UI_H, UI_W } from '../src/config';
import { BIT, Input, type Action } from '../src/engine/input';
import { AMULETS, SHOPS } from '../src/game/amulets';
import { NPCS } from '../src/game/lore';
import type { Play } from '../src/game/play';
import { QUESTS } from '../src/game/quests';
import { newSave, STORE } from '../src/game/save';
import { listStep, questPage } from '../src/ui/layout';
import { okOrBack } from '../src/ui/modal';
import { beginTapFrame, hitTap, tapItems, tapPlan } from '../src/ui/taps';

/** Нажать действия на один тик (и отпустить перед этим, чтобы было именно нажатие). */
function press(inp: Input, ...acts: Action[]): void {
  inp.feed(0);
  inp.feed(acts.reduce((m, a) => m | BIT[a], 0));
}

/**
 * Модули меню пекут картинки при загрузке, а холста в node нет. Заглушка: холст, на котором можно «рисовать»
 * что угодно, — рисунок тестам не нужен, нужна логика.
 */
const pixels = (w: number, h: number): unknown => ({
  width: w,
  height: h,
  data: new Uint8ClampedArray(w * h * 4),
});
const blank: unknown = new Proxy(function () {}, {
  get: (_t, k) =>
    k === Symbol.toPrimitive
      ? () => 0
      : k === 'createImageData'
        ? pixels
        : k === 'getImageData'
          ? (_x: number, _y: number, w: number, h: number) => pixels(w, h)
          : blank,
  set: () => true,
  apply: () => blank,
});
class FakeCanvas {
  constructor(
    public width = 1,
    public height = 1,
  ) {}
  getContext(): unknown {
    return blank;
  }
}
const g = globalThis as unknown as { OffscreenCanvas?: unknown; localStorage?: unknown };
const realCanvas = g.OffscreenCanvas;
const realStore = g.localStorage;
const mem = new Map<string, string>();
/** Хранилище «переполнено»: запись бросает исключение. */
let full = false;
const store = {
  getItem: (k: string): string | null => mem.get(k) ?? null,
  setItem: (k: string, v: string): void => {
    if (full) throw new Error('QuotaExceededError');
    mem.set(k, v);
  },
  removeItem: (k: string): void => void mem.delete(k),
};

beforeAll(() => {
  g.OffscreenCanvas = FakeCanvas;
  g.localStorage = store;
});
afterAll(() => {
  g.OffscreenCanvas = realCanvas;
  g.localStorage = realStore;
});
beforeEach(() => {
  mem.clear();
  full = false;
});

describe('X на клавиатуре — и «удар», и «назад»', () => {
  it('в лавке, чайхане и на тропе X выходит, а не выбирает', () => {
    const inp = new Input();
    // раскладка по умолчанию: X даёт оба действия разом
    expect(inp.bindings.attack).toContain('KeyX');
    expect(inp.bindings.back).toContain('KeyX');
    press(inp, 'attack', 'back');
    expect(okOrBack(inp)).toBe('back');
    press(inp, 'attack');
    expect(okOrBack(inp)).toBe('ok');
    press(inp, 'confirm', 'jump');
    expect(okOrBack(inp)).toBe('ok');
    press(inp, 'left');
    expect(okOrBack(inp)).toBe(null);
  });
  it('пауза закрывает только те окна, где так задумано (лавка)', () => {
    const inp = new Input();
    press(inp, 'pause');
    expect(okOrBack(inp)).toBe(null);
    expect(okOrBack(inp, true)).toBe('back');
  });
});

describe('фоторежим', () => {
  it('X меняет фильтр, а не закрывает; Esc и «назад» без удара — выход', async () => {
    const { PhotoMode } = await import('../src/ui/photo');
    const input = new Input();
    const p = {
      cam: new Camera(),
      input,
      map: { pw: UI_W, ph: UI_H },
      game: { hideOverlay: false },
    } as unknown as Play;
    const m = new PhotoMode(p);
    m.t = 10;
    press(input, 'attack', 'back');
    m.update(p);
    expect([m.done, m.filter]).toEqual([false, 1]);
    press(input, 'back');
    m.update(p);
    expect(m.done).toBe(true);
    const m2 = new PhotoMode(p);
    m2.t = 10;
    // Esc — и «пауза», и «назад»
    press(input, 'pause', 'back');
    m2.update(p);
    expect([m2.done, m2.filter]).toEqual([true, 0]);
  });
});

describe('длинные списки в паузе', () => {
  it('короткий список идёт обычным шагом, длинный сжимается и не вылезает', () => {
    expect(listStep(0, 171, 14, 11)).toBe(14);
    expect(listStep(1, 171, 14, 11)).toBe(14);
    expect(listStep(13, 171, 14, 11)).toBe(14);
    expect(listStep(15, 171, 14, 11)).toBe(12);
    expect(listStep(99, 171, 14, 11)).toBe(11);
  });
  it('все люди помещаются в журнал', () => {
    // строка занимает y−3…y+10; люди — до подсказок (y = 239), поручения — до строки «Выполнено» (y = 226)
    const people = Object.keys(NPCS).filter((id) => NPCS[id]!.talks.length > 0).length;
    expect(people).toBeGreaterThan(13);
    for (let n = 1; n <= people; n++)
      expect(54 + (n - 1) * listStep(n, 171, 14, 11) + 11, `людей ${n}`).toBeLessThanOrEqual(238);
  });
  it('поручения не перекрывают итог; каждый из 35 пунктов выбирается на своей странице', () => {
    for (const total of [0, 1, QUESTS.length, 35]) {
      for (let i = 0; i < total; i++) {
        const page = questPage(i, total);
        expect(i).toBeGreaterThanOrEqual(page.start);
        expect(i).toBeLessThan(page.end);
        expect(70 + (page.end - page.start - 1) * 16 + 13).toBeLessThan(204);
      }
    }
    expect(questPage(7, 35)).toEqual({ start: 0, end: 8, number: 1, count: 5 });
    expect(questPage(8, 35)).toEqual({ start: 8, end: 16, number: 2, count: 5 });
    expect(questPage(34, 35)).toEqual({ start: 32, end: 35, number: 5, count: 5 });
  });
  it('касание следующей и предыдущей страницы журнала переносит выделение через край', async () => {
    const { PauseMenu } = await import('../src/ui/pause');
    const input = new Input();
    const p = { save: newSave(), input, rush: null } as unknown as Play;
    const menu = new PauseMenu();
    menu.page = 'journal';
    menu.tab = 1;
    menu.errands = () => QUESTS;
    const ctx = blank as CanvasRenderingContext2D;
    const turn = (y: number) => {
      beginTapFrame();
      menu.renderJournal(ctx, p);
      beginTapFrame();
      const item = hitTap(39, y)!;
      expect(item.ay).toBe(y);
      for (const key of tapPlan(item, 39)) {
        press(input, key);
        menu.update(p);
      }
    };
    turn(204);
    expect(menu.sub).toBe(8);
    turn(51);
    expect(menu.sub).toBe(7);
    press(input, 'down');
    menu.update(p);
    expect(menu.sub).toBe(8);
  });
  it('все амулеты помещаются на странице способностей (названия — над разделителем)', () => {
    for (let n = 12; n <= AMULETS.length; n++)
      expect(46 + (n - 1) * listStep(n, 177, 15, 10) + 10, `амулетов ${n}`).toBeLessThanOrEqual(270 - 36);
  });
});

describe('пауза: окно «Да / Нет»', () => {
  it('под открытым окном пункты паузы не остаются мишенями для касаний', async () => {
    const { PauseMenu } = await import('../src/ui/pause');
    const input = new Input();
    const p = {
      save: newSave(),
      def: { zone: 'city', name: 'Крыша' },
      rules: { name: 'Нормально', color: '#ffffff' },
      input,
      rush: null,
      has: () => false,
    } as unknown as Play;
    const menu = new PauseMenu();
    const ctx = blank as CanvasRenderingContext2D;
    beginTapFrame();
    menu.render(ctx, p);
    beginTapFrame();
    expect(tapItems().length).toBe(menu.items().length);
    // «Выйти в меню» → окно подтверждения
    menu.page = 'quit';
    menu.render(ctx, p);
    beginTapFrame();
    expect(tapItems().length).toBe(2);
    expect(tapItems().every((i) => i.ay === tapItems()[0]!.ay)).toBe(true);
  });
});

describe('диалог на экране не 16:9', () => {
  /** Холст, который помнит прямоугольники: по ним видно, где окно и куда смотрит хвостик. */
  function recorder(): { ctx: CanvasRenderingContext2D; rects: number[][] } {
    const rects: number[][] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_t, k) => (k === 'fillRect' ? (...a: number[]) => void rects.push(a) : blank),
      set: () => true,
    });
    return { ctx: ctx as unknown as CanvasRenderingContext2D, rects };
  }
  const world = (heroX: number, heroY: number, ents: object[] = []): Play =>
    ({
      player: { x: heroX, y: heroY, body: { w: 12, h: 24 } },
      cam: { x: 1000, y: 500, zoom: 1 },
      ents,
      input: new Input(),
    }) as unknown as Play;

  it('хвостик показывает на говорящего, а не мимо на ширину поля', async () => {
    const { DialogModal } = await import('../src/ui/dialog');
    setView(640, UI_H);
    try {
      expect(FRAME.ox).toBe(80);
      const m = new DialogModal([{ who: 'hero', text: 'Салом.' }]);
      m.age = 10;
      const r = recorder();
      // герой в 300 px от левого края видимого кадра — в опорном кадре это 220
      m.render(r.ctx, world(1000 + 300 - 6, 500 + 100));
      const tips = r.rects.filter(([, , w, h]) => w === 1 && h === 1).map(([x]) => x);
      expect(tips).toContain(220);
      expect(tips).not.toContain(300);
      const zoomed = world(1000 + 225 - 6, 500 + 100);
      zoomed.cam.zoom = 4 / 3;
      const second = recorder();
      m.render(second.ctx, zoomed);
      expect(second.rects.filter(([, , w, h]) => w === 1 && h === 1).map(([x]) => x)).toContain(220);
    } finally {
      setView(UI_W, UI_H);
    }
  });
  it('окно встаёт туда, где не закрывает собеседников', async () => {
    const { DialogModal } = await import('../src/ui/dialog');
    setView(UI_W, 360);
    try {
      expect(FRAME.oy).toBe(45);
      const windowY = (heroY: number, npcY: number): number => {
        const m = new DialogModal([
          { who: 'hero', text: 'Салом.' },
          { who: 'npc', text: 'Ва алейкум.' },
        ]);
        m.age = 10;
        const r = recorder();
        m.render(
          r.ctx,
          world(1200, 500 + heroY, [{ id: 'npc', talking: true, x: 1240, y: 500 + npcY, w: 12, h: 24 }]),
        );
        // первая заливка — фон окна
        return r.rects[0]![1]!;
      };
      // герой на 200, собеседник на 100 от верха видимого кадра: внизу окно никого не закрывает, а наверху легло бы на собеседника
      expect(windowY(200, 100)).toBe(UI_H - 60 - 10);
      // оба у нижнего края опорного кадра — окно уходит наверх
      expect(windowY(270, 270)).toBe(14);
    } finally {
      setView(UI_W, UI_H);
    }
  });
});

describe('настройки управления без клавиатуры', () => {
  it('тач и геймпад отменяют ожидание клавиши; экран не замирает', async () => {
    const { SettingsPanel } = await import('../src/ui/settings');
    const input = new Input();
    const saved: number[] = [];
    const game = {
      input,
      settings: { bindings: input.bindings, keyHints: 0, mouse: true },
      saveSettings: () => saved.push(1),
    };
    const panel = new SettingsPanel(game as never);
    panel.go('controls');
    const rows = panel.rows();
    panel.sel = rows.findIndex((r) => r.label === 'Прыжок');
    expect(panel.sel).toBeGreaterThan(0);
    const before = [...input.bindings.jump];
    press(input, 'confirm');
    panel.update(input);
    expect(panel.waiting).toBe('jump');
    expect(input.rebindCallback).not.toBeNull();
    // удержание той же кнопки и стрелки ожидание не снимают
    input.feed(BIT.confirm);
    panel.update(input);
    press(input, 'down');
    panel.update(input);
    expect(panel.waiting).toBe('jump');
    // «назад» (кнопка ‹ на таче, B на геймпаде) — отмена
    press(input, 'back');
    panel.update(input);
    expect(panel.waiting).toBeNull();
    expect(input.rebindCallback).toBeNull();
    expect(input.bindings.jump).toEqual(before);
    expect(panel.page).toBe('controls');
    // касание где угодно приходит как «выбор» — тоже отмена
    press(input, 'confirm');
    panel.update(input);
    expect(panel.waiting).toBe('jump');
    press(input, 'confirm');
    panel.update(input);
    expect(panel.waiting).toBeNull();
    expect(saved.length).toBe(0);
    // клавиатура по-прежнему назначает
    press(input, 'confirm');
    panel.update(input);
    input.rebindCallback!('KeyG');
    expect(panel.waiting).toBeNull();
    expect(input.bindings.jump[0]).toBe('KeyG');
  });
});

describe('шнурки-ячейки', () => {
  it('ячеек не становится больше предела, даже если лавки открыты заново (Новая игра+)', async () => {
    const { wares, SLOTS_CAP } = await import('../src/ui/shop');
    expect(SLOTS_CAP).toBe(7);
    const save = newSave();
    const p = { save } as unknown as Play;
    const laces = Object.keys(SHOPS).flatMap((sh) => wares(sh).filter((w) => w.id.startsWith('slot')));
    expect(laces.length).toBe(4);
    for (const w of laces) w.buy(p);
    expect(save.slotsMax).toBe(SLOTS_CAP);
    // флаги покупок сброшены, ячейки остались
    save.flags = { cleared: 1 };
    for (const w of laces) {
      expect(w.sold(p)).toBe(true);
      w.buy(p);
    }
    expect(save.slotsMax).toBe(SLOTS_CAP);
    // перешло только пять ячеек — два шнурка ещё можно купить
    save.flags = {};
    save.slotsMax = 5;
    expect(laces.every((w) => !w.sold(p))).toBe(true);
    for (const w of laces) if (!w.sold(p)) w.buy(p);
    expect(save.slotsMax).toBe(SLOTS_CAP);
  });
});

describe('достижения вне сюжета', () => {
  it('последнее недостающее достижение сразу открывает «Полное небо», откуда бы оно ни пришло', async () => {
    const { ACHIEVEMENTS, unlockAchievement, unlockedSet, settleFullSky, resetPending } =
      await import('../src/ui/achievements');
    const { HIDDEN_BOSSES } = await import('../src/game/completion');
    resetPending();
    const need = ACHIEVEMENTS.map((a) => a.id).filter(
      (id) => id !== 'allstars' && !(HIDDEN_BOSSES as readonly string[]).includes(id),
    );
    expect(need).toContain('rush');
    mem.set(STORE.ach, JSON.stringify(need.filter((id) => id !== 'rush' && id !== 'flawless')));
    expect(unlockAchievement('flawless')).toBe(true);
    expect(unlockedSet().has('allstars')).toBe(false);
    // «Семь печатей» открывает бой со стражами, где проверка по сохранению не идёт
    expect(unlockAchievement('rush')).toBe(true);
    expect(unlockedSet().has('allstars')).toBe(true);
    expect(unlockAchievement('rush')).toBe(false);
    expect(settleFullSky()).toBe(false);
    // старое сохранение: всё собрано ещё до этой правки — открывается на экране достижений или обликов
    mem.set(STORE.ach, JSON.stringify(need));
    expect(settleFullSky()).toBe(true);
    expect(unlockedSet().has('allstars')).toBe(true);
    expect(settleFullSky()).toBe(false);
  });
  it('переполненное хранилище не роняет игру и не объявляет достижение снова и снова', async () => {
    const { unlockAchievement, unlockedSet } = await import('../src/ui/achievements');
    full = true;
    expect(() => unlockAchievement('tea')).not.toThrow();
    expect(unlockedSet().has('tea')).toBe(true);
    expect(unlockAchievement('tea')).toBe(false);
    // место появилось — следующая запись сохраняет и то, что не записалось
    full = false;
    expect(unlockAchievement('dash')).toBe(true);
    expect(JSON.parse(mem.get(STORE.ach)!)).toEqual(expect.arrayContaining(['tea', 'dash']));
  });
});

describe('неоновая надпись', () => {
  it('не сбрасывает прозрачность, заданную снаружи, и гасит свечение вместе с текстом', async () => {
    const { neonText } = await import('../src/ui/kit');
    const seen: number[] = [];
    const ctx = {
      globalAlpha: 0.5,
      globalCompositeOperation: 'source-over',
      imageSmoothingEnabled: false,
      drawImage(): void {
        seen.push(this.globalAlpha);
      },
    };
    neonText(ctx as unknown as CanvasRenderingContext2D, 'Памир', 10, 10, '#ffffff', '#ff0000', 0.4);
    expect(ctx.globalAlpha).toBe(0.5);
    expect(ctx.globalCompositeOperation).toBe('source-over');
    expect(seen.length).toBeGreaterThan(0);
    // сначала свечение (0,5 × 0,4), в конце сам текст — с прозрачностью снаружи
    expect(seen[0]).toBeCloseTo(0.2);
    expect(seen[seen.length - 1]).toBe(0.5);
    expect(Math.max(...seen)).toBe(0.5);
  });
});
