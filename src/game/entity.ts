import type { Play } from './play';

export type HitKind = 'melee' | 'light' | 'pogo';

/** Базовая сущность комнаты. */
export abstract class Entity {
  x = 0;
  y = 0;
  w = 16;
  h = 16;
  px = 0;
  py = 0;
  dead = false;
  /** Можно ударить. */
  hittable = false;
  /** Урон герою при касании. */
  touchDamage = 0;
  /** Порядок отрисовки: <0 позади героя. */
  z = -1;
  /** Отражает удар (щит) — отскок без урона. */
  solidHit = false;
  /** Активна, только когда видна камерой (экономия). */
  t = 0;
  /** Это враг (для подсчёта боя/музыки). */
  enemy = false;

  get cx(): number {
    return this.x + this.w / 2;
  }
  get cy(): number {
    return this.y + this.h / 2;
  }

  /** Сколько сердец снимает касание прямо сейчас (у стражей тяжёлый удар — два). */
  touchHit(_p: Play): number {
    return this.touchDamage;
  }

  update(_p: Play): void {}
  render(_ctx: CanvasRenderingContext2D, _p: Play, _x: number, _y: number): void {}
  /** Удар по сущности. Вернуть true, если засчитан (для отскока/света). */
  onHit(_p: Play, _dmg: number, _dir: number, _kind: HitKind): boolean {
    return false;
  }
  /** Добавить источники света. */
  lights(_p: Play): void {}
  /** Герой касается сущности. */
  onTouch(_p: Play): void {}
  /** Свет чароға направлен на сущность (держит кнопку света). */
  onLit(_p: Play): void {}
}
