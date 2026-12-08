import { TILE } from '../config';

/** Типы тайлов коллизии. */
export const T = {
  EMPTY: 0,
  SOLID: 1,
  ONEWAY: 2,
  SPIKE: 3,
  WATER: 4,
  BREAK: 5,
  LAVA: 6,
  ICE: 7,
  /** Фальшивая стена: выглядит сплошной, но проходима (секрет). */
  FAKE: 8,
  /** Фон-стена (непроходимый декор позади, не коллизия) — только для рендера. */
  BACKWALL: 9,
} as const;
export type TileType = (typeof T)[keyof typeof T];

export const isSolid = (t: number): boolean => t === T.SOLID || t === T.BREAK || t === T.ICE;

/** Динамическое твёрдое тело (платформы, ворота, вывески). */
export interface Solid {
  x: number;
  y: number;
  w: number;
  h: number;
  active: boolean;
  oneWay: boolean;
  /** Скорость за этот кадр — чтобы переносить стоящего героя. */
  dx: number;
  dy: number;
}

export class Tilemap {
  readonly data: Uint8Array;
  solids: Solid[] = [];
  constructor(
    readonly w: number,
    readonly h: number,
    data?: Uint8Array,
  ) {
    this.data = data ?? new Uint8Array(w * h);
  }
  get pw(): number {
    return this.w * TILE;
  }
  get ph(): number {
    return this.h * TILE;
  }
  /** За границами комнаты тайлы «продолжаются» (клэмп): открытый край — проход в соседнюю комнату. */
  get(tx: number, ty: number): number {
    if (tx < 0) tx = 0;
    else if (tx >= this.w) tx = this.w - 1;
    if (ty < 0) ty = 0;
    else if (ty >= this.h) ty = this.h - 1;
    const t = this.data[ty * this.w + tx]!;
    // шипы/вода за краем не продолжаем, чтобы не было ложных касаний
    return t;
  }
  /** Как get, но за границами — «пусто» (для рендера/автотайла). */
  raw(tx: number, ty: number, outside: number = T.SOLID): number {
    if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return outside;
    return this.data[ty * this.w + tx]!;
  }
  set(tx: number, ty: number, v: number): void {
    if (tx < 0 || tx >= this.w || ty < 0 || ty >= this.h) return;
    this.data[ty * this.w + tx] = v;
  }

  /** Есть ли твёрдое (тайлы + динамика) в прямоугольнике. */
  solidRect(x: number, y: number, w: number, h: number): boolean {
    const x0 = Math.floor(x / TILE);
    const y0 = Math.floor(y / TILE);
    const x1 = Math.floor((x + w - 1) / TILE);
    const y1 = Math.floor((y + h - 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (isSolid(this.get(tx, ty))) return true;
      }
    }
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i]!;
      if (!s.active || s.oneWay) continue;
      if (x < s.x + s.w && x + w > s.x && y < s.y + s.h && y + h > s.y) return true;
    }
    return false;
  }

  /**
   * Откуда может упасть что-то шириной w над точкой (x, fromY): нижняя грань ближайшей скалы над ней.
   * Над открытым небом — `sky` (по умолчанию чуть выше комнаты, чтобы предмет влетал в кадр).
   * Падающее нельзя рождать «с верха комнаты»: там часто толстый потолок, и снаряд гаснет в скале.
   */
  ceilingAbove(x: number, w: number, fromY: number, sky = -TILE): number {
    for (let ty = Math.min(this.h - 1, Math.floor(fromY / TILE)); ty >= 0; ty--) {
      if (this.solidRect(x, ty * TILE, w, TILE)) return (ty + 1) * TILE;
    }
    return sky;
  }
  /** x, при котором тело шириной w целиком внутри комнаты и не в крайних стенах. */
  clampX(x: number, w: number): number {
    return Math.max(TILE, Math.min(this.pw - TILE - w, x));
  }

  /**
   * Односторонняя опора прямо под ногами: нижняя грань тела на уровне верха платформы.
   * Возвращает true, если тело стоит на односторонней платформе (тайл или динамика).
   */
  oneWayBelow(x: number, bottom: number, w: number): boolean {
    if (bottom % TILE === 0) {
      const ty = bottom / TILE;
      const x0 = Math.floor(x / TILE);
      const x1 = Math.floor((x + w - 1) / TILE);
      for (let tx = x0; tx <= x1; tx++) if (this.get(tx, ty) === T.ONEWAY) return true;
    }
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i]!;
      if (!s.active || !s.oneWay) continue;
      if (bottom === s.y && x < s.x + s.w && x + w > s.x) return true;
    }
    return false;
  }

  /**
   * Односторонняя опора, которую нижняя грань пересекает за шаг вниз (от bottom0 до bottom1).
   * Для быстрых мелких тел с дробной скоростью (монеты): точного совпадения с верхом настила у них не бывает.
   * Возвращает y верха опоры или null.
   */
  oneWayCross(x: number, bottom0: number, bottom1: number, w: number): number | null {
    const x0 = Math.floor(x / TILE);
    const x1 = Math.floor((x + w - 1) / TILE);
    for (let ty = Math.ceil(bottom0 / TILE); ty * TILE <= bottom1; ty++) {
      for (let tx = x0; tx <= x1; tx++) if (this.get(tx, ty) === T.ONEWAY) return ty * TILE;
    }
    for (let i = 0; i < this.solids.length; i++) {
      const s = this.solids[i]!;
      if (!s.active || !s.oneWay) continue;
      // движущаяся опора могла чуть подняться навстречу — допуск в пару пикселей
      if (bottom0 <= s.y + 3 && bottom1 >= s.y && x < s.x + s.w && x + w > s.x) return s.y;
    }
    return null;
  }

  /** Тип тайла в точке. */
  at(px: number, py: number): number {
    return this.get(Math.floor(px / TILE), Math.floor(py / TILE));
  }

  /** Касается ли прямоугольник тайлов данного типа (с отступом внутрь). */
  touches(x: number, y: number, w: number, h: number, type: number, inset = 0): boolean {
    const x0 = Math.floor((x + inset) / TILE);
    const y0 = Math.floor((y + inset) / TILE);
    const x1 = Math.floor((x + w - 1 - inset) / TILE);
    const y1 = Math.floor((y + h - 1 - inset) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.get(tx, ty) === type) return true;
    return false;
  }

  /** Шипы: хитбокс шипа — нижние 9 пикселей тайла (или по ориентации, упрощённо — центр тайла). */
  spikeHit(x: number, y: number, w: number, h: number): boolean {
    const x0 = Math.floor(x / TILE);
    const y0 = Math.floor(y / TILE);
    const x1 = Math.floor((x + w - 1) / TILE);
    const y1 = Math.floor((y + h - 1) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.get(tx, ty) !== T.SPIKE) continue;
        const sx = tx * TILE + 3;
        const sy = ty * TILE + 4;
        if (x < sx + 10 && x + w > sx && y < sy + 9 && y + h > sy) return true;
      }
    }
    return false;
  }
}

/** Тело с субпиксельным движением (пошагово по пикселю, в духе «актёров»). */
export class Body {
  x = 0;
  y = 0;
  rx = 0;
  ry = 0;
  vx = 0;
  vy = 0;
  constructor(
    public w: number,
    public h: number,
  ) {}

  /** Движение по X. Возвращает true при столкновении. */
  moveX(map: Tilemap, amount: number): boolean {
    this.rx += amount;
    let move = Math.round(this.rx);
    if (move === 0) return false;
    this.rx -= move;
    const s = Math.sign(move);
    while (move !== 0) {
      if (map.solidRect(this.x + s, this.y, this.w, this.h)) {
        this.rx = 0;
        return true;
      }
      this.x += s;
      move -= s;
    }
    return false;
  }

  /** Движение по Y. dropThrough — проваливаться сквозь односторонние. */
  moveY(map: Tilemap, amount: number, dropThrough = false): boolean {
    this.ry += amount;
    let move = Math.round(this.ry);
    if (move === 0) return false;
    this.ry -= move;
    const s = Math.sign(move);
    while (move !== 0) {
      if (map.solidRect(this.x, this.y + s, this.w, this.h)) {
        this.ry = 0;
        return true;
      }
      if (s > 0 && !dropThrough && map.oneWayBelow(this.x, this.y + this.h, this.w)) {
        this.ry = 0;
        return true;
      }
      this.y += s;
      move -= s;
    }
    return false;
  }

  onGround(map: Tilemap): boolean {
    return map.solidRect(this.x, this.y + 1, this.w, this.h) || map.oneWayBelow(this.x, this.y + this.h, this.w);
  }

  get cx(): number {
    return this.x + this.w / 2;
  }
  get cy(): number {
    return this.y + this.h / 2;
  }
}
