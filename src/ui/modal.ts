import type { Play } from '../game/play';

/** Модальное окно поверх игры (пауза, карта, диалог, магазин). Мир стоит. */
export interface Modal {
  done: boolean;
  /** Спрятать HUD под окном (фоторежим). */
  hidesHud?: boolean;
  /** HUD и подписи в мире плавно уходят (диалог: ничего не спорит с окном). */
  quietHud?: boolean;
  /** Тач: кнопки прячутся, касание в любом месте — «дальше». */
  tapAdvance?: boolean;
  /** Окно рисует себя во весь видимый кадр (фоторежим), а не в опорном 480×270 по центру. */
  fullView?: boolean;
  update(p: Play): void;
  render(ctx: CanvasRenderingContext2D, p: Play): void;
}
