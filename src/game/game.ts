/** Корневой объект: холст, ввод, настройки, смена сцен, затемнения. */
import { beginTapFrame } from '../ui/taps';
import { VIEW_H, VIEW_W } from '../config';
import { Input } from '../engine/input';
import { Rng } from '../engine/rng';
import { drawText } from '../gfx/font';
import { sound } from '../audio/sound';
import { loadSettings, saveSettings, type Settings } from './settings';
import { setLang } from '../ui/i18n';
import { HD } from '../gfx/hd';
import { fpsSpot } from '../ui/layout';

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
  private fadeIn = false;
  fadeColor = '#07040d';
  fps = 60;
  frameMs = 0;
  /** Портретная ориентация на тач-устройстве. */
  portrait = false;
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
    this.input.bindings = this.settings.bindings;
    setLang(this.settings.lang);
  }

  saveSettings(): void {
    this.input.bindings = this.settings.bindings;
    saveSettings(this.settings);
    setLang(this.settings.lang);
    sound.setVolumes(this.settings.music, this.settings.sfx);
  }

  setScene(s: Scene, fade = 0): void {
    if (fade > 0) {
      this.fadeTo(fade, () => this.switchTo(s));
    } else this.switchTo(s);
  }

  private switchTo(s: Scene): void {
    this.scene?.leave?.();
    this.scene = s;
    s.enter?.();
    this.input.consume();
  }

  /** Затемнение: темнеет за dur кадров, вызывает cb, светлеет. */
  fadeTo(dur: number, cb: () => void): void {
    this.fadeDur = dur;
    this.fadeT = 0;
    this.fadeIn = false;
    this.fadeNext = cb;
  }

  get fading(): boolean {
    return this.fadeDur > 0;
  }

  update(): void {
    this.frame++;
    this.input.poll();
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
    if (this.portrait) {
      ctx.fillStyle = '#07040d';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      const t = this.frame * 0.05;
      ctx.save();
      ctx.translate(VIEW_W / 2, 110);
      ctx.rotate(-Math.PI / 2 * Math.min(1, Math.max(0, Math.sin(t) * 1.4 + 0.4)));
      ctx.strokeStyle = '#3fe0d0';
      ctx.lineWidth = 3;
      ctx.strokeRect(-14, -24, 28, 48);
      ctx.restore();
      drawText(ctx, 'Поверни телефон', VIEW_W / 2, 170, { align: 'center', scale: 2, color: '#f4ecd8' });
      drawText(ctx, 'Игра — в ландшафте', VIEW_W / 2, 200, { align: 'center', color: '#8a7aa8' });
      return;
    }
    beginTapFrame();
    this.scene?.render(ctx, alpha);
    if (!this.hideOverlay) this.overlay?.(ctx);
    if (this.fadeDur > 0) {
      const k = this.fadeIn ? 1 - this.fadeT / this.fadeDur : this.fadeT / this.fadeDur;
      ctx.globalAlpha = Math.max(0, Math.min(1, k));
      ctx.fillStyle = this.fadeColor;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
    if (this.settings.showFps) {
      drawText(ctx, `${this.fps} FPS ${this.frameMs.toFixed(1)}мс`, fpsSpot.x, fpsSpot.y, { align: fpsSpot.align, color: '#9aff9a' });
    }
  }
}
