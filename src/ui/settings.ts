/** Настройки: громкость, эффекты, интерфейс, управление (переназначение), тач. Общие для титульного экрана и паузы. */
import { lastTap } from './taps';
import { enterFullscreen, isStandalone } from './install';
import { VIEW_H, VIEW_W } from '../config';
import { drawText } from '../gfx/font';
import { sound } from '../audio/sound';
import { ACTIONS, DEFAULT_BINDINGS, keyLabel, structuredCloneBindings, type Action, type Input } from '../engine/input';
import type { Game } from '../game/game';
import type { Settings } from '../game/settings';
import { drawFrame, drawItem, navigate, UI } from './frame';
import { t } from './i18n';

type Row =
  | { kind: 'slider'; label: string; get: () => number; set: (v: number) => void; step: number; min: number; max: number }
  | { kind: 'toggle'; label: string; get: () => boolean; set: (v: boolean) => void }
  | { kind: 'choice'; label: string; get: () => string; next: (dir: number) => void }
  | { kind: 'action'; label: string; run: () => void };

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

/** Встраиваемое меню настроек (работает и из сцены, и из модалки). */
export class SettingsPanel {
  sel = 0;
  scroll = 0;
  page: 'main' | 'controls' | 'touch' = 'main';
  waiting: Action | null = null;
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
        label: `${ACTION_NAMES[a]}: ${s.bindings[a].slice(0, 2).map(keyLabel).join(' / ')}`,
        run: (): void => {
          this.waiting = a;
          g.input.rebindCallback = (code: string): void => {
            this.waiting = null;
            if (code === 'Escape') return;
            // клавиша уходит с других действий (кроме служебных)
            for (const b of ACTIONS) if (b !== a && b !== 'confirm' && b !== 'back') s.bindings[b] = s.bindings[b].filter((c) => c !== code);
            s.bindings[a] = [code, ...s.bindings[a].filter((c) => c !== code)].slice(0, 2);
            save();
            sound.sfx('equip');
          };
        },
      }));
      out.push({ kind: 'action', label: t('Сбросить по умолчанию'), run: () => ((s.bindings = structuredCloneBindings(DEFAULT_BINDINGS)), save()) });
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
        get: () => t(['Авто', 'Низкое', 'Среднее', 'Высокое'][s.quality] ?? 'Авто'),
        next: (d) => ((s.quality = (s.quality + d + 4) % 4), save(), this.game.onQuality?.()),
      },
      { kind: 'toggle', label: t('CRT-фильтр'), get: () => s.crt, set: (v) => ((s.crt = v), save()) },
      { kind: 'toggle', label: t('Счётчик FPS'), get: () => s.showFps, set: (v) => ((s.showFps = v), save()) },
      { kind: 'toggle', label: t('Мини-карта'), get: () => s.minimap, set: (v) => ((s.minimap = v), save()) },
      { kind: 'toggle', label: t('Таймер спидрана'), get: () => s.speedrunTimer, set: (v) => ((s.speedrunTimer = v), save()) },
      { kind: 'toggle', label: t('Призрак рекорда'), get: () => s.ghost, set: (v) => ((s.ghost = v), save()) },
      { kind: 'action', label: t('Управление'), run: () => this.go('controls') },
      { kind: 'action', label: t('Тач-кнопки'), run: () => this.go('touch') },
      {
        kind: 'toggle',
        label: t('Полный экран'),
        get: () => !!document.fullscreenElement || isStandalone(),
        set: (v) => ((s.fullscreen = v), save(), v ? enterFullscreen() : exitFullscreen()),
      },
      { kind: 'action', label: t('Готово'), run: () => (this.done = true) },
    ];
  }
  go(page: 'main' | 'controls' | 'touch'): void {
    this.page = page;
    this.sel = 0;
    this.scroll = 0;
  }
  update(input: Input): void {
    if (this.waiting) return;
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
    const x = 70;
    const y = 16;
    const w = VIEW_W - 140;
    const h = VIEW_H - 32;
    const title = this.page === 'controls' ? t('Управление') : this.page === 'touch' ? t('Тач-кнопки') : t('Настройки');
    drawFrame(ctx, x, y, w, h, title);
    const rows = this.rows();
    rows.slice(this.scroll, this.scroll + 15).forEach((r, i) => {
      const idx = i + this.scroll;
      const yy = y + 24 + i * 14;
      const sel = idx === this.sel;
      drawItem(ctx, r.label, x + 24, yy, sel);
      const vx = x + w - 24;
      const tap = lastTap();
      if (tap) {
        tap.x1 = vx;
        if (r.kind !== 'action') tap.valueX = vx - 80;
      }
      if (r.kind === 'slider') {
        const k = (r.get() - r.min) / (r.max - r.min);
        ctx.fillStyle = '#3a2e4a';
        ctx.fillRect(vx - 70, yy + 4, 70, 3);
        ctx.fillStyle = sel ? UI.sel : UI.teal;
        ctx.fillRect(vx - 70, yy + 4, Math.round(70 * k), 3);
        ctx.fillRect(vx - 70 + Math.round(70 * k) - 1, yy + 2, 3, 7);
      } else if (r.kind === 'toggle') {
        drawText(ctx, r.get() ? t('вкл') : t('выкл'), vx, yy, { align: 'right', color: r.get() ? UI.teal : UI.dim });
      } else if (r.kind === 'choice') {
        drawText(ctx, `‹ ${r.get()} ›`, vx, yy, { align: 'right', color: UI.sel });
      }
    });
    if (this.waiting) {
      ctx.fillStyle = 'rgba(7,4,13,0.8)';
      ctx.fillRect(x + 20, VIEW_H / 2 - 20, w - 40, 40);
      drawText(ctx, `${t('Нажми клавишу')}: ${ACTION_NAMES[this.waiting]}`, VIEW_W / 2, VIEW_H / 2 - 10, { align: 'center', color: UI.sel });
      drawText(ctx, t('Esc — отмена'), VIEW_W / 2, VIEW_H / 2 + 4, { align: 'center', color: UI.dim });
    } else if (this.page === 'controls') {
      drawText(ctx, t('Геймпад: раскладка стандартная'), VIEW_W / 2, y + h - 14, { align: 'center', color: UI.dim });
    }
  }
}

export function exitFullscreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}

export function toggleFullscreen(): void {
  try {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
  } catch {
    /* браузер не позволил */
  }
}
