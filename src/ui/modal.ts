import type { Input } from '../engine/input';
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

/**
 * Нажатие в окне, где «удар» тоже выбирает (лавка, чайхана, тропа): 'ok', 'back' или null.
 * На клавиатуре X — и «удар», и «назад»: нажаты в один тик — значит, «назад», иначе X покупал бы вместо выхода.
 */
export function okOrBack(inp: Pick<Input, 'pressed'>, pauseToo = false): 'ok' | 'back' | null {
  if (inp.pressed('back') || (pauseToo && inp.pressed('pause'))) return 'back';
  if (inp.pressed('confirm') || inp.pressed('jump') || inp.pressed('attack')) return 'ok';
  return null;
}
