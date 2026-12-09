/** Настройки: громкость, эффекты, интерфейс, управление (переназначение), тач. Общие для титульного экрана и паузы. */
import { addTap, dropTaps, lastTap } from './taps';
import { canFullscreen, enterFullscreen, exitFullscreen, installHelp, isFullscreen, isIOS, isStandalone } from './install';
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import { actionLabel, ACTIONS, DEFAULT_BINDINGS, keyLabel, structuredCloneBindings, type Action, type Input } from '../engine/input';
import type { Game } from '../game/game';
import type { Settings } from '../game/settings';
import { navigate, UI } from './frame';
import { drawPanel, drawScrim, drawScroll, K, menuItem } from './kit';
import { t } from './i18n';

type Row =
  | { kind: 'slider'; label: string; get: () => number; set: (v: number) => void; step: number; min: number; max: number }
  | { kind: 'toggle'; label: string; get: () => boolean; set: (v: boolean) => void }
  | { kind: 'choice'; label: string; get: () => string; next: (dir: number) => void }
  | { kind: 'action'; label: string; run: () => void; value?: string };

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
/** Порядок качества в списке: авто, эконом, низкое, среднее, высокое. */
const QUALITY_ORDER = [0, 4, 1, 2, 3];

export class SettingsPanel {
  sel = 0;
  scroll = 0;
  page: 'main' | 'controls' | 'touch' = 'main';
  waiting: Action | null = null;
  /** Пояснение поверх настроек (как получить полный экран на iPhone). */
  note: string[] | null = null;
  done = false;
  constructor(readonly game: Game) {}
  get s(): Settings {
    return this.game.settings;
  }
  rows(): Row[] {
    const s = this.s;
    const g = this.game;
    const save = (): void => g.saveSettings();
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
      {
        kind: 'choice',
        label: t('Качество картинки'),
        get: () => t(['Авто', 'Низкое', 'Среднее', 'Высокое', 'Эконом'][s.quality] ?? 'Авто'),
        // по кругу — от лёгкого к тяжёлому; номера в сохранённых настройках прежние, «эконом» добавлен пятым
        next: (d) => ((s.quality = QUALITY_ORDER[(Math.max(0, QUALITY_ORDER.indexOf(s.quality)) + d + QUALITY_ORDER.length) % QUALITY_ORDER.length]!), save(), this.game.onQuality?.()),
      },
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
  go(page: 'main' | 'controls' | 'touch'): void {
    this.page = page;
    this.sel = 0;
    this.scroll = 0;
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
      sound.sfx('blip', 1.2, 0.3);
    }
    if (this.sel < this.scroll) this.scroll = this.sel;
    if (this.sel >= this.scroll + 15) this.scroll = this.sel - 14;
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
      if (this.page !== 'main') this.go('main');
      else this.done = true;
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    drawScrim(ctx, 0.55);
    const x = 70;
    const y = 18;
    const w = VIEW_W - 140;
    const h = VIEW_H - 34;
    const title = this.page === 'controls' ? t('Управление') : this.page === 'touch' ? t('Тач-кнопки') : t('Настройки');
    drawPanel(ctx, x, y, w, h, { title });
    const rows = this.rows();
    const vis = 15;
    rows.slice(this.scroll, this.scroll + vis).forEach((r, i) => {
      const idx = i + this.scroll;
      const yy = y + 12 + i * 14;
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
        if (r.kind !== 'action') tap.valueX = vx - 80;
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
    drawScroll(ctx, x + w - 8, y + 12, vis * 14 - 4, this.scroll, vis, rows.length);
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
      addTap({ x0: x + 20, x1: x + w - 20, y0: py, y1: py + ph, ax: x + 20, ay: py, sel: true });
    } else if (this.page === 'controls') {
      drawText(ctx, t('Геймпад: раскладка стандартная'), VIEW_W / 2, y + h - 18, { align: 'center', color: UI.dim });
    }
  }
}
