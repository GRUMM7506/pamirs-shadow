/** Корневой объект: холст, ввод, настройки, смена сцен, затемнения. */
import { beginTapFrame } from '../ui/taps';
import { FRAME, VIEW_H, VIEW_W } from '../config';
import { Input, type KeyStyle } from '../engine/input';
import { Rng } from '../engine/rng';
import { drawText } from '../gfx/font';
import { sound } from '../audio/sound';
import { loadSettings, saveSettings, type Settings } from './settings';
import { getLang,setLang } from '../ui/i18n';
import { touchLocale } from '../ui/touch-labels';
import { HD } from '../gfx/hd';
import { configureGraphics } from '../gfx/graphics';
import { fpsSpot } from '../ui/layout';
import { drawSceneFade } from '../ui/transition';
import { enterFrame, leaveFrame } from '../ui/viewframe';

export interface Scene {
  /** Имя сцены (для тестов; имена классов минифицируются). */
  readonly id?: string;
  update(): void;
  render(ctx: CanvasRenderingContext2D, alpha: number): void;
  enter?(): void;
  leave?(): void;
}

export class Game {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  input = new Input();
  settings: Settings;
  scene: Scene | null = null;
  rng = new Rng(12345);
  frame = 0;
  private fadeT = 0;
  private fadeDur = 0;
  private fadeNext: (() => void) | null = null;
  /** Ожидающее затемнение — смена сцены, а не действие внутри игры. */
  private fadeScene = false;
  private fadeIn = false;
  fadeColor = '#07040d';
  fps = 60;
  frameMs = 0;
  /** Для отладки/тестов. */
  dev = false;
  /** Оверлей (тач-кнопки) рисуется поверх сцены. */
  overlay: ((ctx: CanvasRenderingContext2D) => void) | null = null;
  /** Фоторежим прячет тач-кнопки. */
  hideOverlay = false;
  /** Настройка качества изменилась — пересчитать размер холста. */
  onQuality: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D недоступен');
    this.ctx = ctx;
    ctx.imageSmoothingEnabled = false;
    this.settings = loadSettings();
    configureGraphics(this.settings.quality, this.settings.customGraphics, this.settings.flashes);
    this.input.bindings = this.settings.bindings;
    this.applyKeyHints();
    setLang(this.settings.lang);
  }

  saveSettings(): void {
    configureGraphics(this.settings.quality, this.settings.customGraphics, this.settings.flashes);
    this.input.bindings = this.settings.bindings;
    this.applyKeyHints();
    saveSettings(this.settings);
    // Existing cached signs and raw toasts track the input's display revision.
    // Bump it once when the effective caption locale changes, not on every save.
    if(touchLocale(getLang())!==touchLocale(this.settings.lang))this.input.labelRev++;
    setLang(this.settings.lang);
    sound.setVolumes(this.settings.music, this.settings.sfx);
  }

  /** Подсказки клавиш: набор из настроек или (авто) тот, которым игрок играл в прошлый раз. */
  private applyKeyHints(): void {
    const s = this.settings;
    const fixed = s.keyHints >= 1 && s.keyHints <= 3;
    if (fixed) this.input.setKeyStyle((s.keyHints - 1) as KeyStyle, true);
    else if (this.input.styleLocked || this.frame === 0) this.input.setKeyStyle(s.keyStyle, false);
    this.input.mouseEnabled = s.mouse;
  }

  setScene(s: Scene, fade = 0): void {
    if (fade > 0) {
      // две смены сцены подряд (два нажатия в меню, пока грузился экран): нужна только последняя
      if (this.fadeScene) this.fadeNext = null;
      this.fadeTo(fade, () => this.switchTo(s));
      this.fadeScene = true;
    } else this.switchTo(s);
  }

  private switchTo(s: Scene): void {
    this.scene?.leave?.();
    this.scene = s;
    s.enter?.();
    this.input.consume();
  }

  /**
   * Затемнение: темнеет за dur кадров, вызывает cb, светлеет.
   * Если прежнее затемнение ещё не дошло до своего действия, оно выполняется сразу: потерянный
   * колбэк оставил бы игру в полусостоянии (герой погиб, а возрождения уже не будет).
   * Исключение — смена сцены поверх смены сцены (см. setScene): там прежняя сцена не нужна.
   */
  fadeTo(dur: number, cb: () => void): void {
    // экран уже частично тёмный — новое затемнение продолжает с той же густоты, без вспышки
    const k = this.fadeNext && this.fadeDur > 0 ? Math.min(1, this.fadeT / this.fadeDur) : 0;
    for (let n = 0; this.fadeNext && n < 4; n++) {
      const prev = this.fadeNext;
      this.fadeNext = null;
      prev();
    }
    this.fadeDur = dur;
    this.fadeT = Math.floor(k * dur);
    this.fadeIn = false;
    this.fadeNext = cb;
    this.fadeScene = false;
  }

  get fading(): boolean {
    return this.fadeDur > 0;
  }

  update(): void {
    this.frame++;
    this.input.poll();
    // авто-подсказки: запомнить, чем играет игрок, до следующего запуска
    if (this.settings.keyHints === 0 && this.input.keyStyle !== this.settings.keyStyle) {
      this.settings.keyStyle = this.input.keyStyle;
      saveSettings(this.settings);
    }
    if (this.fadeDur > 0) {
      this.fadeT++;
      if (!this.fadeIn && this.fadeT >= this.fadeDur) {
        const cb = this.fadeNext;
        this.fadeNext = null;
        cb?.();
        this.fadeIn = true;
        this.fadeT = 0;
      } else if (this.fadeIn && this.fadeT >= this.fadeDur) {
        this.fadeDur = 0;
        this.fadeIn = false;
      }
      if (!this.fadeIn) return; // во время затемнения сцена замирает
    }
    this.scene?.update();
  }

  render(alpha: number): void {
    const ctx = this.ctx;
    ctx.setTransform(HD.s, 0, 0, HD.s, 0, 0);
    ctx.imageSmoothingEnabled = false;
    beginTapFrame();
    const sc = this.scene;
    if (sc) {
      // игра занимает весь видимый кадр; меню свёрстаны под 480×270 и стоят по центру
      if (sc.id === 'Play') sc.render(ctx, alpha);
      else {
        enterFrame(ctx);
        sc.render(ctx, alpha);
        leaveFrame(ctx);
      }
    }
    if (!this.hideOverlay) this.overlay?.(ctx);
    if (this.fadeDur > 0) {
      const k = this.fadeIn ? 1 - this.fadeT / this.fadeDur : this.fadeT / this.fadeDur;
      drawSceneFade(ctx, Math.max(0, Math.min(1, k)), this.fadeColor);
    }
    if (this.settings.showFps) {
      if (this.scene?.id !== 'Play') {
        // в меню HUD не работает — счётчик стоит в углу, мимо вырезов экрана
        fpsSpot.x = VIEW_W - 4 - FRAME.ir;
        fpsSpot.y = VIEW_H - 12 - FRAME.ib;
        fpsSpot.align = 'right';
      }
      drawText(ctx, `${this.fps} FPS ${this.frameMs.toFixed(1)}мс`, fpsSpot.x, fpsSpot.y, { align: fpsSpot.align, color: '#9aff9a' });
    }
  }
}
