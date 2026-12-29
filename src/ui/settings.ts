/** Настройки: громкость, эффекты, интерфейс, управление (переназначение), тач. Общие для титульного экрана и паузы. */
import { phoneUI, phoneOptionBox } from './phone-menu';
import { addTap, dropTaps, lastTap } from './taps';
import { canFullscreen, enterFullscreen, exitFullscreen, installHelp, isFullscreen, isIOS, isStandalone } from './install';
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { defaultGraphics, normalizeGraphics, resolveGraphics, type GraphicsSettings } from '../gfx/graphics';
import { HD } from '../gfx/hd';
import { sound } from '../audio/sound';
import { actionLabel, ACTIONS, DEFAULT_BINDINGS, keyLabel, structuredCloneBindings, type Action, type Input } from '../engine/input';
import type { Game } from '../game/game';
import type { Settings } from '../game/settings';
import { navigate, UI } from './frame';
import { drawPanel, drawScrim, drawScroll, K, menuItem } from './kit';
import { t } from './i18n';

type Row = (
  | { kind: 'slider'; label: string; get: () => number; set: (v: number) => void; step: number; min: number; max: number }
  | { kind: 'toggle'; label: string; get: () => boolean; set: (v: boolean) => void }
  | { kind: 'choice'; label: string; get: () => string; next: (dir: number) => void }
  | { kind: 'action'; label: string; run: () => void; value?: string }
) & { help?: string };

type SettingsPage = 'main' | 'controls' | 'touch' | 'graphics' | 'image' | 'light' | 'world';
type GraphicsSnapshot = Pick<Settings, 'quality' | 'customGraphics' | 'crt' | 'showFps' | 'shake' | 'flashes'>;
type GraphicsToggle = { [K in keyof GraphicsSettings]: GraphicsSettings[K] extends boolean ? K : never }[keyof GraphicsSettings];

const ACTION_NAMES: Record<Action, string> = {
  left: 'Влево',
  right: 'Вправо',
  up: 'Вверх / говорить',
  down: 'Вниз',
  jump: 'Прыжок',
  attack: 'Удар',
  dash: 'Рывок',
  light: 'Свет чароға',
  cast: 'Луч',
  map: 'Карта',
  pause: 'Пауза',
  confirm: 'Выбор',
  back: 'Назад',
  heal: 'Вдох света (лечение)',
};

/** Сколько клавиш помнит одно действие (стрелки, WASD + мышь, WASD + J K L и своя). */
const MAX_KEYS = 4;

/** Встраиваемое меню настроек (работает и из сцены, и из модалки). */
/** Старые номера качества сохранены; собственный набор переключается отдельно от готовых. */
const QUALITY_ORDER = [0, 4, 1, 2, 3, 5];
const QUALITY_NAMES = ['Авто', 'Низкое', 'Среднее', 'Высокое', 'Эконом', 'Пользовательское'];

export class SettingsPanel {
  sel = 0;
  scroll = 0;
  page: SettingsPage = 'main';
  waiting: Action | null = null;
  /** Пояснение поверх настроек (как получить полный экран на iPhone). */
  note: string[] | null = null;
  done = false;
  private positions = new Map<SettingsPage, { sel: number; scroll: number }>();
  private graphicsBefore: GraphicsSnapshot | null = null;
  private graphicsNotice: string | null = null;
  constructor(readonly game: Game) {}
  get s(): Settings {
    return this.game.settings;
  }
  private isGraphicsPage(page = this.page): boolean {
    return page === 'graphics' || page === 'image' || page === 'light' || page === 'world';
  }
  private parentPage(): SettingsPage {
    return this.page === 'image' || this.page === 'light' || this.page === 'world' ? 'graphics' : 'main';
  }
  private currentGraphics(): GraphicsSettings {
    return resolveGraphics(this.s.quality, this.s.customGraphics, HD.s, HD.lite, HD.cap);
  }
  private changeGraphic<K extends keyof GraphicsSettings>(key: K, value: GraphicsSettings[K]): void {
    // Начинаем с видимого набора: изменение одного эффекта не включает старые несвязанные значения.
    this.s.customGraphics = normalizeGraphics({ ...this.currentGraphics(), [key]: value });
    this.s.quality = 5;
    this.graphicsNotice = null;
    this.game.saveSettings();
    this.game.onQuality?.();
  }
  private graphicsSnapshot(): GraphicsSnapshot {
    const { quality, customGraphics, crt, showFps, shake, flashes } = this.s;
    return { quality, customGraphics: { ...customGraphics }, crt, showFps, shake, flashes };
  }
  private resetGraphics(): void {
    this.s.customGraphics = defaultGraphics();
    this.s.quality = 5;
    this.graphicsNotice = t('Свой набор сброшен и включён.');
    this.game.saveSettings();
    this.game.onQuality?.();
  }
  private restoreGraphics(): void {
    if (!this.graphicsBefore) return;
    Object.assign(this.s, this.graphicsBefore, { customGraphics: { ...this.graphicsBefore.customGraphics } });
    this.graphicsNotice = t('Графика возвращена к значениям при входе.');
    this.game.saveSettings();
    this.game.onQuality?.();
  }
  private graphicChoice<K extends keyof GraphicsSettings>(label: string, key: K, values: readonly GraphicsSettings[K][], names: readonly string[], help: string): Row {
    return {
      kind: 'choice', label: t(label), help: t(help),
      get: () => t(names[Math.max(0, values.indexOf(this.currentGraphics()[key]))]!),
      next: (dir) => {
        const at = Math.max(0, values.indexOf(this.currentGraphics()[key]));
        this.changeGraphic(key, values[(at + dir + values.length) % values.length]!);
      },
    };
  }
  private graphicToggle(label: string, key: GraphicsToggle, help: string): Row {
    return { kind: 'toggle', label: t(label), help: t(help), get: () => this.currentGraphics()[key], set: (value) => this.changeGraphic(key, value) };
  }
  private commonGraphic(label: string, key: 'crt' | 'showFps' | 'shake' | 'flashes', help: string): Row {
    return {
      kind: 'toggle', label: t(label), help: t(help), get: () => this.s[key],
      set: (value) => { this.s[key] = value; this.graphicsNotice = null; this.game.saveSettings(); },
    };
  }
  rows(): Row[] {
    const s = this.s;
    const g = this.game;
    const save = (): void => g.saveSettings();
    if (this.page === 'graphics') return [
      {
        kind: 'choice', label: t('Набор'), get: () => t(QUALITY_NAMES[s.quality] ?? 'Авто'),
        help: t('Готовые наборы сохраняют ваш собственный. Изменение эффекта создаёт свой набор.'),
        next: (dir) => {
          s.quality = QUALITY_ORDER[(Math.max(0, QUALITY_ORDER.indexOf(s.quality)) + dir + QUALITY_ORDER.length) % QUALITY_ORDER.length]!;
          this.graphicsNotice = null;
          save();
          g.onQuality?.();
        },
      },
      { kind: 'action', label: t('Изображение'), help: t('Чёткость, дальний фон и оформление экрана.'), run: () => this.go('image') },
      { kind: 'action', label: t('Свет'), help: t('Детали света, тени, свечение и яркие вспышки.'), run: () => this.go('light') },
      { kind: 'action', label: t('Мир и вода'), help: t('Туман, силуэты, погода, частицы и рисунок воды.'), run: () => this.go('world') },
      { kind: 'action', label: t('Сбросить свой набор'), help: t('Сбросить только свой набор эффектов и включить его. Остальные настройки сохранятся.'), run: () => this.resetGraphics() },
      { kind: 'action', label: t('Вернуть как было'), help: t('Вернуть графику, фильтр, счётчик кадров, тряску и вспышки к значениям при входе сюда.'), run: () => this.restoreGraphics() },
      { kind: 'action', label: t('Назад'), help: t('Изменения уже сохранены.'), run: () => this.go('main') },
    ];
    if (this.page === 'image' || this.page === 'light' || this.page === 'world') {
      const out = this.page === 'image' ? [
        this.graphicChoice('Чёткость', 'resolution', [1, 2, 3, 4], ['Низкая', 'Средняя', 'Высокая', 'Максимум'], 'Чётче свет и фон. Высокая чёткость сильнее нагружает устройство.'),
        this.graphicChoice('Дальний фон', 'background', [0, 1, 2], ['Небо', 'Слои', 'Все эффекты'], 'Небо, слои пейзажа или живые детали вроде облаков.'),
        this.graphicToggle('Движение фона', 'parallax', 'Дальние слои движутся вместе с камерой с разной скоростью и создают глубину.'),
        this.graphicToggle('Цвет зоны', 'colorGrade', 'Лёгкий цветной оттенок всего кадра под настроение места.'),
        this.graphicToggle('Затемнение краёв', 'vignette', 'Мягкое затемнение по краям экрана.'),
        this.commonGraphic('Старый экран', 'crt', 'Горизонтальные полосы, как у старого телевизора.'),
        this.commonGraphic('Счётчик кадров', 'showFps', 'Показывает число кадров в секунду.'),
      ] : this.page === 'light' ? [
        this.graphicChoice('Детали света', 'lightDetail', [1, 2], ['Мягкие', 'Точные'], 'Точность света у стен. Радиус чароға и расход заряда сохраняются.'),
        this.graphicChoice('Тени', 'shadows', [0, 1, 2], ['Выкл', 'Простые', 'Подробные'], 'Визуальные тени от стен. Механика чароға сохраняется.'),
        this.graphicChoice('Ореолы огней', 'glow', [0, 1, 2], ['Выкл', 'Слабые', 'Полные'], 'Мягкое свечение вокруг ламп и ярких деталей.'),
        this.graphicChoice('Свечение кадра', 'bloom', [0, 1, 2], ['Выкл', 'Слабое', 'Полное'], 'Размытый свет вокруг самых ярких участков изображения.'),
        this.graphicToggle('Лучи в воздухе', 'shafts', 'Декоративные полосы света в воздухе комнаты.'),
        this.commonGraphic('Тряска экрана', 'shake', 'Движение камеры при ударах и сильных событиях.'),
        this.commonGraphic('Вспышки', 'flashes', 'Яркие краткие вспышки во время событий.'),
      ] : [
        this.graphicChoice('Туман у земли', 'fog', [0, 1, 2], ['Выкл', 'Слабый', 'Полный'], 'Декоративная дымка у пола комнаты.'),
        this.graphicToggle('Ближние силуэты', 'foreground', 'Растения, камни и провода перед камерой.'),
        this.graphicChoice('Погода', 'weather', [0, 1, 2], ['Выкл', 'Слабая', 'Полная'], 'Дождь, снег и другие погодные украшения.'),
        this.graphicChoice('Частицы', 'particles', [0, 1, 2], ['Минимум', 'Обычно', 'Полно'], 'Количество искр, пыли и следов. Важные сигналы боя сохраняются.'),
        this.graphicChoice('Отражения в воде', 'reflections', [0, 1, 2], ['Выкл', 'Блики', 'Отражения'], 'Лёгкий блеск или отражение окружения на воде.'),
        this.graphicToggle('Свет под водой', 'caustics', 'Подводные светлые прожилки и искры.'),
        this.graphicToggle('Волны на воде', 'waterWaves', 'Рябь на поверхности воды.'),
      ];
      out.push({ kind: 'action', label: t('Назад'), help: t('Вернуться к выбору раздела графики.'), run: () => this.go('graphics') });
      return out;
    }
    if (this.page === 'controls') {
      const out: Row[] = ACTIONS.filter((a) => a !== 'confirm' && a !== 'back').map((a) => ({
        kind: 'action' as const,
        label: ACTION_NAMES[a],
        value: s.bindings[a].slice(0, MAX_KEYS).map(keyLabel).join(' / '),
        run: (): void => {
          this.waiting = a;
          g.input.rebindCallback = (code: string): void => {
            this.waiting = null;
            if (code === 'Escape') return;
            // клавиша уходит с других действий (кроме служебных)
            for (const b of ACTIONS) if (b !== a && b !== 'confirm' && b !== 'back') s.bindings[b] = s.bindings[b].filter((c) => c !== code);
            s.bindings[a] = [code, ...s.bindings[a].filter((c) => c !== code)].slice(0, MAX_KEYS);
            // подсказки сразу показывают новую клавишу
            g.input.lastUsed[a] = code;
            g.input.labelRev++;
            save();
            sound.sfx('equip');
          };
        },
      }));
      const hints = ['Авто', 'Стрелки + Z X C', 'WASD + мышь', 'WASD + J K L'];
      out.unshift(
        { kind: 'choice', label: t('Подсказки клавиш'), get: () => t(hints[s.keyHints] ?? 'Авто'), next: (d) => ((s.keyHints = (s.keyHints + d + 4) % 4), save()) },
        { kind: 'toggle', label: t('Мышь в игре'), get: () => s.mouse, set: (v) => ((s.mouse = v), save()) },
      );
      out.push({
        kind: 'action',
        label: t('Сбросить по умолчанию'),
        run: () => ((s.bindings = structuredCloneBindings(DEFAULT_BINDINGS)), (g.input.lastUsed = {}), g.input.labelRev++, save()),
      });
      out.push({ kind: 'action', label: t('Назад'), run: () => this.go('main') });
      return out;
    }
    if (this.page === 'touch') {
      return [
        { kind: 'slider', label: t('Размер кнопок'), get: () => s.touchSize, set: (v) => ((s.touchSize = v), save()), step: 0.1, min: 0.7, max: 1.5 },
        { kind: 'slider', label: t('Прозрачность'), get: () => s.touchOpacity, set: (v) => ((s.touchOpacity = v), save()), step: 0.1, min: 0.2, max: 1 },
        { kind: 'slider', label: t('Сдвиг по X'), get: () => s.touchOffsetX, set: (v) => ((s.touchOffsetX = v), save()), step: 4, min: -40, max: 40 },
        { kind: 'slider', label: t('Сдвиг по Y'), get: () => s.touchOffsetY, set: (v) => ((s.touchOffsetY = v), save()), step: 4, min: -40, max: 20 },
        { kind: 'toggle', label: t('Вибрация'), get: () => s.vibrate, set: (v) => ((s.vibrate = v), save()) },
        { kind: 'action', label: t('Назад'), run: () => this.go('main') },
      ];
    }
    const langs = ['ru', 'tg', 'en'] as const;
    const langName = { ru: 'Русский', tg: 'Тоҷикӣ', en: 'English' };
    return [
      { kind: 'slider', label: t('Музыка'), get: () => s.music, set: (v) => ((s.music = v), save()), step: 0.1, min: 0, max: 1 },
      { kind: 'slider', label: t('Звуки'), get: () => s.sfx, set: (v) => ((s.sfx = v), save(), sound.sfx('coin')), step: 0.1, min: 0, max: 1 },
      { kind: 'toggle', label: t('Тряска экрана'), get: () => s.shake, set: (v) => ((s.shake = v), save()) },
      { kind: 'toggle', label: t('Вспышки'), get: () => s.flashes, set: (v) => ((s.flashes = v), save()) },
      { kind: 'slider', label: t('Размер интерфейса'), get: () => s.uiScale, set: (v) => ((s.uiScale = v), save()), step: 0.25, min: 1, max: 1.5 },
      { kind: 'choice', label: t('Язык'), get: () => langName[s.lang], next: (d) => ((s.lang = langs[(langs.indexOf(s.lang) + d + 3) % 3]!), save()) },
      { kind: 'action', label: t('Графика'), value: t(QUALITY_NAMES[s.quality] ?? 'Авто'), run: () => this.go('graphics') },
      { kind: 'toggle', label: t('CRT-фильтр'), get: () => s.crt, set: (v) => ((s.crt = v), save()) },
      { kind: 'toggle', label: t('Счётчик FPS'), get: () => s.showFps, set: (v) => ((s.showFps = v), save()) },
      { kind: 'toggle', label: t('Мини-карта'), get: () => s.minimap, set: (v) => ((s.minimap = v), save()) },
      { kind: 'toggle', label: t('Таймер спидрана'), get: () => s.speedrunTimer, set: (v) => ((s.speedrunTimer = v), save()) },
      { kind: 'toggle', label: t('Призрак рекорда'), get: () => s.ghost, set: (v) => ((s.ghost = v), save()) },
      { kind: 'action', label: t('Управление'), run: () => this.go('controls') },
      { kind: 'action', label: t('Тач-кнопки'), run: () => this.go('touch') },
      // iPhone: Safari не умеет разворачивать страницу — полный экран даёт только установка на главный экран
      canFullscreen() || isStandalone()
        ? {
            kind: 'toggle',
            label: t('Полный экран'),
            get: () => isFullscreen() || isStandalone(),
            set: (v) => ((s.fullscreen = v), save(), v ? enterFullscreen() : exitFullscreen()),
          }
        : {
            kind: 'action',
            label: t('Полный экран'),
            value: t('как приложение'),
            run: () => (this.note = [t('Этот браузер не разворачивает страницу.'), ...installHelp(isIOS() ? 'ios' : 'menu').map(t), t('Игра откроется во весь экран, без панелей.')]),
          },
      { kind: 'toggle', label: t('Кадр под экран'), get: () => s.fitView, set: (v) => ((s.fitView = v), save(), this.game.onQuality?.()) },
      { kind: 'action', label: t('Готово'), run: () => (this.done = true) },
    ];
  }
  go(page: SettingsPage): void {
    this.positions.set(this.page, { sel: this.sel, scroll: this.scroll });
    const returning = page === this.parentPage();
    if (!this.isGraphicsPage() && this.isGraphicsPage(page)) this.graphicsBefore = this.graphicsSnapshot();
    this.graphicsNotice = null;
    this.page = page;
    const saved = returning ? this.positions.get(page) : undefined;
    this.sel = saved?.sel ?? 0;
    this.scroll = saved?.scroll ?? 0;
  }
  update(input: Input): void {
    if (this.waiting) {
      // Клавиша и кнопка мыши уходят прямо в назначение (rebindCallback) и сюда не доходят. Доходят тач и геймпад:
      // им назначать нечего, и без отмены экран ждал бы клавишу вечно. «Назад», «выбор» или касание — отмена.
      if (input.pressed('back') || input.pressed('pause') || input.pressed('confirm') || input.pressed('jump')) {
        this.waiting = null;
        input.rebindCallback = null;
        input.queue.length = 0;
      }
      return;
    }
    if (this.note) {
      if (input.pressed('confirm') || input.pressed('jump') || input.pressed('back')) this.note = null;
      return;
    }
    const rows = this.rows();
    const ns = navigate(this.sel, rows.length, input.pressed('up'), input.pressed('down'));
    if (ns !== this.sel) {
      this.sel = ns;
      this.graphicsNotice = null;
      sound.sfx('blip', 1.2, 0.3);
    }
    if (this.sel < this.scroll) this.scroll = this.sel;
    const visible = phoneUI() && !this.isGraphicsPage() ? rows.length : this.isGraphicsPage() ? 8 : 15;
    if (this.sel >= this.scroll + visible) this.scroll = this.sel - visible + 1;
    const r = rows[this.sel]!;
    const dx = (input.pressed('right') ? 1 : 0) - (input.pressed('left') ? 1 : 0);
    const ok = input.pressed('confirm') || input.pressed('jump');
    if (r.kind === 'slider' && dx !== 0) {
      const v = Math.max(r.min, Math.min(r.max, Math.round((r.get() + dx * r.step) * 100) / 100));
      r.set(v);
      sound.sfx('blip', 1 + v * 0.3, 0.3);
    } else if (r.kind === 'toggle' && (dx !== 0 || ok)) {
      r.set(!r.get());
      sound.sfx('menu');
    } else if (r.kind === 'choice' && (dx !== 0 || ok)) {
      r.next(dx || 1);
      sound.sfx('menu');
    } else if (r.kind === 'action' && ok) {
      sound.sfx('menu');
      r.run();
    } else if (input.pressed('back') && !ok) {
      if (this.page !== 'main') this.go(this.parentPage());
      else this.done = true;
    }
  }
  optionBox(index: number) { return phoneOptionBox(this.rows().length,index); }
  private renderPhoneRows(ctx: CanvasRenderingContext2D, rows: Row[]): void {
    rows.forEach((r, i) => {
      const {x,y,w,h} = phoneOptionBox(rows.length, i);
      const sel = this.sel === i;
      // Calm glass rows, amber selection and an inset value field like a lantern dial.
      ctx.fillStyle=sel?'rgba(155,104,54,.18)':'rgba(8,5,16,.24)';
      ctx.fillRect(x,y+1,w,h-2);
      ctx.fillStyle=sel?K.goldD:'rgba(154,130,174,.21)';
      ctx.fillRect(x+5,y+h-1,w-10,1);
      if(sel){ctx.fillStyle=K.goldL;ctx.fillRect(x,y+5,2,h-10);}
      const val = r.kind === 'toggle' ? t(r.get() ? 'вкл' : 'выкл') :
        r.kind === 'choice' ? r.get() : r.kind === 'slider' ? String(Math.round(r.get()*100)/100) : r.value ?? '›';
      const valW = Math.min(w * 0.46, Math.max(r.kind === 'slider' || r.kind === 'choice' ? 66 : 16, textWidth(val)*1.28+12));
      if(r.kind!=='action'){
        ctx.fillStyle='rgba(6,4,12,.42)';
        ctx.fillRect(x+w-valW,y+4,valW-2,h-8);
      }
      const ys = y + (h-14)/2;
      const target = Math.min(1.55, (w-valW-22)/Math.max(1,textWidth(r.label)));
      drawText(ctx,r.label,x+8,ys,{color:sel?UI.sel:UI.text,scale:target});
      const scaledVal = Math.min(1.35, (valW-8-(r.kind === 'slider' || r.kind === 'choice'?18:0))/Math.max(1,textWidth(val)));
      drawText(ctx,val,x+w-valW/2,ys+1,{align:'center',color:UI.teal,scale:scaledVal});
      if (r.kind === 'slider' || r.kind === 'choice') {
        drawText(ctx,'‹',x+w-valW,ys+1,{color:K.goldL,scale:1.4});
        drawText(ctx,'›',x+w-4,ys+1,{align:'right',color:K.goldL,scale:1.4});
      }
      // Keep logical list anchors independent of grid columns, so a tap crosses them
      // using exactly the same up/down order as a keyboard selection.
      addTap({x0:x,x1:x+w,y0:y,y1:y+h,ax:0,ay:i,sel,preciseY:true,
        valueX:r.kind === 'action' ? undefined : x+w-valW});
    });
  }
  render(ctx: CanvasRenderingContext2D): void {
    drawScrim(ctx, 0.55);
    const graphics = this.isGraphicsPage();
    const mobile = phoneUI();
    const x = mobile ? 16 : graphics ? 24 : 70;
    const y = 18;
    const w = VIEW_W - x * 2;
    const h = VIEW_H - 34;
    const titles: Record<SettingsPage, string> = { main: 'Настройки', controls: 'Управление', touch: 'Тач-кнопки', graphics: 'Графика', image: 'Изображение', light: 'Свет', world: 'Мир и вода' };
    const title = t(titles[this.page]) + (graphics && this.page !== 'graphics' ? ': ' + t(QUALITY_NAMES[this.s.quality] ?? 'Авто') : '');
    drawPanel(ctx, x, y, w, h, { title });
    const rows = this.rows();
    const vis = graphics ? 8 : 15;
    const step = graphics ? 20 : 14;
    if (mobile && !graphics) this.renderPhoneRows(ctx, rows);
    else rows.slice(this.scroll, this.scroll + vis).forEach((r, i) => {
      const idx = i + this.scroll;
      const yy = y + 12 + i * step;
      const sel = idx === this.sel;
      // полосы через строку — легче вести глазом до значения
      if (idx % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.025)';
        ctx.fillRect(x + 10, yy - 2, w - 20, 13);
      }
      menuItem(ctx, r.label, x + 24, yy, sel, { barW: w - 20, color: r.kind === 'action' ? '#d8cce8' : undefined });
      const vx = x + w - 24;
      const tap = lastTap();
      if (tap) {
        tap.x1 = vx;
        if (graphics) tap.x0 = x + 10;
        if (r.kind !== 'action') {
          tap.valueX = vx - Math.max(80, r.kind === 'choice' ? textWidth(r.get()) + 32 : 0);
          // Сначала выбрать эффект и прочитать его смысл; затем менять стрелками значения.
          if (graphics) tap.noConfirm = !sel;
        }
      }
      if (r.kind === 'slider') {
        const k = (r.get() - r.min) / (r.max - r.min);
        const tx = vx - 70;
        ctx.fillStyle = K.ink;
        ctx.fillRect(tx - 1, yy + 3, 72, 5);
        ctx.fillStyle = '#2a2038';
        ctx.fillRect(tx, yy + 4, 70, 3);
        const fw = Math.round(70 * k);
        const g = ctx.createLinearGradient(tx, 0, tx + 70, 0);
        g.addColorStop(0, sel ? '#b07a2a' : '#1a8a80');
        g.addColorStop(1, sel ? UI.sel : UI.teal);
        ctx.fillStyle = g;
        ctx.fillRect(tx, yy + 4, fw, 3);
        // насечки
        ctx.fillStyle = 'rgba(7,4,13,0.6)';
        for (let n = 1; n < 10; n++) ctx.fillRect(tx + n * 7, yy + 4, 1, 3);
        // ручка-ромб
        const kx = tx + fw;
        ctx.fillStyle = K.ink;
        ctx.fillRect(kx - 3, yy + 1, 7, 9);
        ctx.fillStyle = sel ? UI.sel : '#d8cce8';
        ctx.fillRect(kx - 1, yy + 2, 3, 7);
        ctx.fillRect(kx - 2, yy + 3, 5, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(kx - 1, yy + 3, 1, 2);
      } else if (r.kind === 'toggle') {
        const on = r.get();
        // переключатель-пилюля
        const px = vx - 20;
        ctx.fillStyle = K.ink;
        ctx.fillRect(px - 1, yy + 1, 22, 9);
        ctx.fillStyle = on ? '#1a6a64' : '#2a2038';
        ctx.fillRect(px, yy + 2, 20, 7);
        ctx.fillStyle = on ? UI.teal : '#6a5a88';
        ctx.fillRect(on ? px + 11 : px + 1, yy + 3, 8, 5);
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.fillRect(on ? px + 12 : px + 2, yy + 3, 6, 1);
        drawText(ctx, on ? t('вкл') : t('выкл'), px - 5, yy, { align: 'right', color: on ? UI.teal : UI.dim });
      } else if (r.kind === 'choice') {
        const v = r.get();
        drawText(ctx, v, vx - 8, yy, { align: 'right', color: sel ? UI.sel : UI.text });
        const lw = textWidth(v);
        drawText(ctx, '‹', vx - 14 - lw, yy, { align: 'right', color: sel ? UI.teal : UI.dim });
        drawText(ctx, '›', vx, yy, { align: 'right', color: sel ? UI.teal : UI.dim });
      } else if (r.kind === 'action' && r.value !== undefined) {
        drawText(ctx, r.value, vx, yy, { align: 'right', color: sel ? UI.sel : UI.text });
      } else if (sel) drawText(ctx, '›', vx, yy, { align: 'right', color: UI.teal });
    });
    if (!mobile || graphics) drawScroll(ctx, x + w - 8, y + 12, vis * step - 4, this.scroll, vis, rows.length);
    if (graphics) {
      const lineY = y + h - 44;
      ctx.fillStyle = 'rgba(138,122,168,0.28)';
      ctx.fillRect(x + 14, lineY, w - 28, 1);
      const help = this.graphicsNotice ?? rows[this.sel]?.help ?? '';
      wrapText(help, w - 36).slice(0, 2).forEach((line, i) => drawText(ctx, line, x + 18, lineY + 8 + i * 11, { color: UI.dim }));
    }
    if (this.waiting) {
      drawScrim(ctx, 0.6);
      drawPanel(ctx, x + 20, VIEW_H / 2 - 22, w - 40, 44, { title: t('Нажми клавишу или кнопку мыши') });
      drawText(ctx, ACTION_NAMES[this.waiting], VIEW_W / 2, VIEW_H / 2 - 8, { align: 'center', color: UI.sel });
      // чем отменить — зависит от того, что в руках: клавиатуры может и не быть
      const inp = this.game.input;
      const how = inp.device === 'touch' ? t('Коснись — отмена') : inp.device === 'kb' ? t('Esc — отмена') : t('Esc — отмена').replace('Esc', actionLabel(inp, 'back'));
      drawText(ctx, how, VIEW_W / 2, VIEW_H / 2 + 5, { align: 'center', color: UI.dim });
      // строки под окном не нажимаются; касание где угодно — отмена
      dropTaps();
      addTap({ x0: -VIEW_W, x1: VIEW_W * 2, y0: -VIEW_H, y1: VIEW_H * 2, ax: 0, ay: 0, sel: true });
    } else if (this.note) {
      drawScrim(ctx, 0.6);
      const lines = this.note.flatMap((l) => wrapText(l, w - 80));
      const ph = lines.length * 11 + 24;
      const py = Math.round((VIEW_H - ph) / 2);
      drawPanel(ctx, x + 20, py, w - 40, ph, { title: t('Полный экран') });
      lines.forEach((l, i) => drawText(ctx, l, VIEW_W / 2, py + 13 + i * 11, { align: 'center', color: i === 0 ? UI.dim : UI.text }));
      // коснуться панели — закрыть
      dropTaps();
      addTap({ x0: x + 20, x1: x + w - 20, y0: py, y1: py + ph, ax: x + 20, ay: py, sel: true });
    } else if (this.page === 'controls') {
      drawText(ctx, t('Геймпад: раскладка стандартная'), VIEW_W / 2, y + h - 18, { align: 'center', color: UI.dim });
    }
  }
}
