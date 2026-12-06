import type { Play } from '../game/play';

/** Модальное окно поверх игры (пауза, карта, диалог, магазин). Мир стоит. */
export interface Modal {
  done: boolean;
  update(p: Play): void;
  render(ctx: CanvasRenderingContext2D, p: Play): void;
}
