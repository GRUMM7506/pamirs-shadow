/** Чистая логика HUD: уход блоков перед героем и подпись комнаты. Всё — по игровым кадрам, без холста. */

/** Насколько бледнеет блок, под которым оказался герой. */
export const FADE_LOW = 0.35;
/** Шаг за игровой кадр: уход и возврат — около шестой доли секунды, без рывка. */
const FADE_STEP = 0.065;

/**
 * Прозрачность блока через `ticks` игровых кадров. Время пошло назад (другая игра) —
 * блок сразу на месте; мир стоит (ticks = 0) — ничего не меняется.
 */
export function fadeStep(cur: number, covered: boolean, ticks: number): number {
  if (ticks < 0) return 1;
  const target = covered ? FADE_LOW : 1;
  const step = FADE_STEP * Math.min(ticks, 8);
  return cur < target ? Math.min(target, cur + step) : Math.max(target, cur - step);
}

/** Сколько кадров держится подпись комнаты: около полутора секунд. */
export const CAPTION_T = 96;

export interface CaptionMem {
  /** Сохранение игры, для которой копилась память. */
  game: object | null;
  room: string;
  zone: string;
  /** Игровой кадр, с которого видна подпись; -1 — не показываем. */
  at: number;
}

export const captionMem = (): CaptionMem => ({ game: null, room: '', zone: '', at: -1 });

/**
 * Следить за комнатой и вернуть прозрачность подписи (0 — нет). Подпись — только на переход внутри зоны:
 * новую зону объявляет баннер, а при загрузке игры герой никуда не переходил.
 */
export function captionAlpha(m: CaptionMem, game: object, room: string, zone: string, time: number): number {
  if (m.game !== game || time < m.at) {
    m.game = game;
    m.room = room;
    m.zone = zone;
    m.at = -1;
  } else if (m.room !== room) {
    m.at = m.zone === zone ? time : -1;
    m.room = room;
    m.zone = zone;
  }
  if (m.at < 0) return 0;
  const t = time - m.at;
  if (t >= CAPTION_T) {
    m.at = -1;
    return 0;
  }
  return Math.max(0, Math.min(1, (t + 1) / 10, (CAPTION_T - t) / 20));
}
