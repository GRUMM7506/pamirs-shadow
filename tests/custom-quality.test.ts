import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BIT, Input, type Action } from '../src/engine/input';
import type { Game } from '../src/game/game';
import { defaultSettings, loadSettings, saveSettings } from '../src/game/settings';
import { defaultGraphics, resolveGraphics, type GraphicsSettings } from '../src/gfx/graphics';
import { hasGlyph, textWidth, wrapText } from '../src/gfx/font';
import { HD } from '../src/gfx/hd';
import { setLang } from '../src/ui/i18n';
import type { SettingsPanel } from '../src/ui/settings';

const KEY = 'pamir_shadow_settings';
const stored = new Map<string, string>();
const initialHd = { ...HD };
let Panel: typeof import('../src/ui/settings').SettingsPanel;

// Меню создаёт рамку при импорте. Логику и геометрию текста проверяем без растеризации в Node.
const blank: unknown = new Proxy(function () {}, {
  get: (_target, key) => key === Symbol.toPrimitive ? () => 0 : blank,
  set: () => true,
  apply: () => blank,
});
class FakeCanvas {
  constructor(public width = 1, public height = 1) {}
  getContext(): unknown { return blank; }
}

beforeEach(async () => {
  stored.clear();
  vi.stubGlobal('OffscreenCanvas', FakeCanvas);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
  Object.assign(HD, { s: 2, cap: 4, lite: false, forced: false });
  setLang('ru');
  ({ SettingsPanel: Panel } = await import('../src/ui/settings'));
});
afterEach(() => {
  Object.assign(HD, initialHd);
  vi.unstubAllGlobals();
});

function fixture() {
  let saves = 0;
  let changes = 0;
  const game = {
    settings: defaultSettings(), input: new Input(),
    saveSettings(): void { saves++; saveSettings(this.settings); },
    onQuality(): void { changes++; },
  };
  return { game, panel: new Panel(game as unknown as Game), counts: () => ({ saves, changes }) };
}
type Row = ReturnType<SettingsPanel['rows']>[number];
function row<K extends Row['kind']>(panel: SettingsPanel, label: string, kind: K): Extract<Row, { kind: K }> {
  const found = panel.rows().find((entry) => entry.label === label);
  if (!found || found.kind !== kind) throw new Error(`Нет строки ${label}/${kind}`);
  return found as Extract<Row, { kind: K }>;
}
function press(panel: SettingsPanel, input: Input, action: Action): void {
  input.feed(0);
  input.feed(BIT[action]);
  panel.update(input);
}

describe('пользовательская графика: сохранение и миграция', () => {
  it('старые номера качества сохраняются, свой набор добавляется отдельно', () => {
    for (const quality of [0, 1, 2, 3, 4, 5]) {
      stored.set(KEY, JSON.stringify({ quality, music: 0.3, shake: false, fitView: false }));
      const settings = loadSettings();
      expect(settings.quality).toBe(quality);
      expect(settings.customGraphics).toEqual(defaultGraphics());
      expect(settings.music).toBe(0.3);
      expect(settings.shake).toBe(false);
      expect(settings.fitView).toBe(false);
    }
  });

  it('повреждённые значения и посторонние поля не попадают в графику', () => {
    for (const quality of [-1, 6, 1.5, '5', null, true, {}]) {
      stored.set(KEY, JSON.stringify({ quality, customGraphics: [] }));
      expect(loadSettings().quality).toBe(0);
      expect(loadSettings().customGraphics).toEqual(defaultGraphics());
    }
    stored.set(KEY, '{"quality":5,"customGraphics":{"__proto__":{"polluted":true,"shafts":false},"constructor":{"prototype":{"polluted":true}},"resolution":2,"fog":0,"glow":"0","weather":null,"foreground":false,"caustics":"false","lightDetail":0,"unknown":1}}');
    const parsed = loadSettings();
    expect(parsed.quality).toBe(5);
    expect(parsed.customGraphics).toEqual({ ...defaultGraphics(), resolution: 2, fog: 0, foreground: false });
    expect(Object.keys(parsed.customGraphics).sort()).toEqual(Object.keys(defaultGraphics()).sort());
    expect(Object.getPrototypeOf(parsed.customGraphics)).toBe(Object.prototype);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    for (const invalid of ['null', '[]', 'true', '"settings"', '{']) {
      stored.set(KEY, invalid);
      expect(loadSettings()).toEqual(defaultSettings());
    }
  });

  it('свой набор переживает смену пресетов и перезагрузку, слоты не затрагиваются', () => {
    const settings = defaultSettings();
    const custom = { ...defaultGraphics(), resolution: 2 as const, fog: 0 as const, glow: 0 as const, foreground: false };
    settings.customGraphics = custom;
    stored.set('pamir_shadow_slot_0', 'untouched-slot');
    for (const quality of [5, 1, 3, 4, 0, 5]) {
      settings.quality = quality;
      saveSettings(settings);
      const reloaded = loadSettings();
      expect(reloaded.quality).toBe(quality);
      expect(reloaded.customGraphics).toEqual(custom);
      expect(reloaded.customGraphics).not.toBe(custom);
      expect(stored.get('pamir_shadow_slot_0')).toBe('untouched-slot');
    }
    const a = defaultSettings();
    const b = defaultSettings();
    a.customGraphics.fog = 0;
    expect(b.customGraphics.fog).toBe(2);
  });
});

describe('пользовательская графика: меню и области сброса', () => {
  it('переключение набора не перезаписывает собственные значения', () => {
    const { panel, game, counts } = fixture();
    game.settings.quality = 3;
    game.settings.customGraphics = { ...defaultGraphics(), resolution: 1, fog: 0, bloom: 0 };
    const custom = { ...game.settings.customGraphics };
    panel.go('graphics');
    const quality = row(panel, 'Набор', 'choice');
    for (const expected of [5, 0, 4, 1, 2, 3, 5]) {
      quality.next(1);
      expect(game.settings.quality).toBe(expected);
      expect(game.settings.customGraphics).toEqual(custom);
      expect(loadSettings().customGraphics).toEqual(custom);
    }
    expect(quality.get()).toBe('Пользовательское');
    expect(counts()).toEqual({ saves: 7, changes: 7 });
  });

  it('каждый из 17 эффектов меняет собственное поле и включает пользовательское качество', () => {
    const controls: [Parameters<SettingsPanel['go']>[0], string, keyof GraphicsSettings][] = [
      ['image', 'Чёткость', 'resolution'], ['image', 'Дальний фон', 'background'], ['image', 'Движение фона', 'parallax'],
      ['image', 'Цвет зоны', 'colorGrade'], ['image', 'Затемнение краёв', 'vignette'],
      ['light', 'Детали света', 'lightDetail'], ['light', 'Тени', 'shadows'], ['light', 'Ореолы огней', 'glow'],
      ['light', 'Свечение кадра', 'bloom'], ['light', 'Лучи в воздухе', 'shafts'],
      ['world', 'Туман у земли', 'fog'], ['world', 'Ближние силуэты', 'foreground'], ['world', 'Погода', 'weather'],
      ['world', 'Частицы', 'particles'], ['world', 'Отражения в воде', 'reflections'], ['world', 'Свет под водой', 'caustics'], ['world', 'Волны на воде', 'waterWaves'],
    ];
    for (const [page, label, key] of controls) {
      const { panel, game, counts } = fixture();
      game.settings.quality = 1;
      HD.s = 1;
      // Старые custom-параметры не должны внезапно активироваться вместе с одним новым изменением.
      game.settings.customGraphics = { ...defaultGraphics(), resolution: 3, bloom: 1, glow: 0, weather: 0 };
      const visible = resolveGraphics(1, game.settings.customGraphics, 1, false);
      panel.go(page);
      const control = panel.rows().find((r) => r.label === label)!;
      if (control.kind === 'choice') control.next(1);
      else if (control.kind === 'toggle') control.set(!control.get());
      else throw new Error('Не эффект: ' + label);
      expect(game.settings.quality, label).toBe(5);
      const changed = (Object.keys(visible) as (keyof GraphicsSettings)[]).filter((name) => visible[name] !== game.settings.customGraphics[name]);
      expect(changed, label).toEqual([key]);
      expect(counts(), label).toEqual({ saves: 1, changes: 1 });
      expect(loadSettings().customGraphics).toEqual(game.settings.customGraphics);
    }
  });

  it('фильтр, счётчик, тряска и вспышки сохраняют выбранный набор', () => {
    const controls = [['image', 'Старый экран', 'crt'], ['image', 'Счётчик кадров', 'showFps'], ['light', 'Тряска экрана', 'shake'], ['light', 'Вспышки', 'flashes']] as const;
    for (const [page, label, key] of controls) {
      const { panel, game, counts } = fixture();
      game.settings.quality = 2;
      const custom = { ...game.settings.customGraphics };
      panel.go(page);
      const control = row(panel, label, 'toggle');
      const value = !control.get();
      control.set(value);
      expect(game.settings[key]).toBe(value);
      expect(game.settings.quality).toBe(2);
      expect(game.settings.customGraphics).toEqual(custom);
      expect(counts()).toEqual({ saves: 1, changes: 0 });
    }
  });

  it('изменение эффекта из адаптированного Авто сохраняет текущую чёткость и экономные эффекты', () => {
    for (const [cap, lite, page, label, field] of [
      [2, false, 'world', 'Туман у земли', 'fog'],
      [1, true, 'light', 'Ореолы огней', 'glow'],
    ] as const) {
      const { panel, game } = fixture();
      game.settings.quality = 0;
      Object.assign(HD, { s: cap, cap, lite });
      const before = resolveGraphics(0, game.settings.customGraphics, cap, lite, cap);
      panel.go(page);
      row(panel, label, 'choice').next(-1);
      expect(game.settings.quality).toBe(5);
      expect(game.settings.customGraphics).toEqual({ ...before, [field]: 1 });
      expect(game.settings.customGraphics.resolution).toBe(cap);
      if (lite) expect(game.settings.customGraphics).toMatchObject({ bloom: 0, fog: 0, shafts: false, foreground: false });
    }
  });

  it('сброс затрагивает только custom; возврат восстанавливает графику к входу в раздел', () => {
    const { panel, game } = fixture();
    game.settings.quality = 2;
    game.settings.customGraphics.fog = 0;
    const original = { ...game.settings.customGraphics };
    panel.go('graphics');
    panel.go('image');
    row(panel, 'Старый экран', 'toggle').set(true);
    row(panel, 'Счётчик кадров', 'toggle').set(true);
    panel.go('light');
    row(panel, 'Тряска экрана', 'toggle').set(false);
    row(panel, 'Вспышки', 'toggle').set(false);
    row(panel, 'Тени', 'choice').next(1);
    game.settings.music = 0.2;
    game.settings.fitView = false;
    panel.go('graphics');
    row(panel, 'Сбросить свой набор', 'action').run();
    expect(game.settings.quality).toBe(5);
    expect(game.settings.customGraphics).toEqual(defaultGraphics());
    expect(game.settings).toMatchObject({ crt: true, showFps: true, shake: false, flashes: false, music: 0.2, fitView: false });
    row(panel, 'Вернуть как было', 'action').run();
    expect(game.settings.quality).toBe(2);
    expect(game.settings.customGraphics).toEqual(original);
    expect(game.settings).toMatchObject({ crt: false, showFps: false, shake: true, flashes: true, music: 0.2, fitView: false });
    // Снимок не делит изменяемый объект с текущими настройками.
    game.settings.customGraphics.fog = 1;
    row(panel, 'Вернуть как было', 'action').run();
    expect(game.settings.customGraphics.fog).toBe(0);
    expect(loadSettings().customGraphics).toEqual(original);
  });

  it('назад возвращает на один уровень и сохраняет положение курсора', () => {
    vi.stubGlobal('document', { documentElement: { requestFullscreen: () => Promise.resolve() } });
    const { panel, game } = fixture();
    panel.sel = panel.rows().findIndex((r) => r.label === 'Графика');
    const mainSelection = panel.sel;
    press(panel, game.input, 'confirm');
    expect(panel.page).toBe('graphics');
    panel.sel = panel.rows().findIndex((r) => r.label === 'Мир и вода');
    const categorySelection = panel.sel;
    press(panel, game.input, 'confirm');
    expect(panel.page).toBe('world');
    press(panel, game.input, 'back');
    expect(panel.page).toBe('graphics');
    expect(panel.sel).toBe(categorySelection);
    press(panel, game.input, 'back');
    expect(panel.page).toBe('main');
    expect(panel.sel).toBe(mainSelection);
    expect(panel.done).toBe(false);
    press(panel, game.input, 'back');
    expect(panel.done).toBe(true);
  });

  it('все страницы помещаются в 8 строк, значения и пояснения влезают в панель', () => {
    const { panel, game } = fixture();
    game.settings.quality = 5;
    for (const lang of ['ru', 'tg', 'en'] as const) for (const page of ['graphics', 'image', 'light', 'world'] as const) {
      setLang(lang);
      panel.go(page);
      const rows = panel.rows();
      expect(rows.length).toBeLessThanOrEqual(8);
      for (const r of rows) {
        const value = r.kind === 'choice' ? r.get() : '';
        expect(textWidth(r.label) + textWidth(value) + 40, r.label).toBeLessThanOrEqual(384);
        expect(r.help, r.label).toBeTruthy();
        expect(wrapText(r.help!, 396).length, r.label).toBeLessThanOrEqual(2);
        for (const char of r.label + value + r.help) expect(hasGlyph(char), char).toBe(true);
      }
    }
  });
});
