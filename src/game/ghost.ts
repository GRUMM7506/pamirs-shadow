/**
 * Призрак лучшего забега: позиция героя пишется каждые GHOST_STEP кадров игрового времени.
 * В памяти — плоские типизированные массивы, в localStorage — дельты по 3 байта на отсчёт
 * плюс редкие опорные точки (смена комнаты, большой скачок, каждые 64 отсчёта).
 * 4 часа игры ≈ 260 КБ.
 */
import { storage } from './save';

export const GHOST_STEP = 10;
const KEY_EVERY = 64;
const CHUNK_SAMPLES = 1024;
type EncodedChunk = { data: string; keys: string };

export type GhostKind = 'main' | 'rush';

export class GhostTrail {
  rooms: string[] = [];
  anims: string[] = [];
  n = 0;
  room = new Uint16Array(256);
  x = new Int16Array(256);
  y = new Int16Array(256);
  code = new Uint8Array(256);
  /** Итоговое время (для лучшего забега). */
  total = 0;
  // Законченные блоки не меняются до перемотки. Ровно три байта на кадр:
  // Base64 блоков стыкуется без дополнения, формат v1 остаётся прежним.
  private encoded: EncodedChunk[] = [];

  private grow(): void {
    const cap = this.room.length * 2;
    const g = <T extends Uint16Array | Int16Array | Uint8Array>(a: T, C: new (n: number) => T): T => {
      const b = new C(cap);
      b.set(a);
      return b;
    };
    this.room = g(this.room, Uint16Array);
    this.x = g(this.x, Int16Array);
    this.y = g(this.y, Int16Array);
    this.code = g(this.code, Uint8Array);
  }

  private idx(list: string[], v: string): number {
    let i = list.indexOf(v);
    if (i < 0) {
      list.push(v);
      i = list.length - 1;
    }
    return i;
  }

  /** Записать отсчёт для игрового времени time (вызывается каждый кадр, пишет раз в GHOST_STEP). */
  record(time: number, room: string, x: number, y: number, anim: string, facing: number): void {
    if (time % GHOST_STEP !== 0) return;
    const i = time / GHOST_STEP;
    // сохранение и след могли разойтись (загрузка, импорт): подгоняем длину
    if (i < this.n) {
      this.n = i;
      this.encoded.length = Math.min(this.encoded.length, Math.floor(i / CHUNK_SAMPLES));
    }
    while (this.n < i) this.push(this.n > 0 ? this.n - 1 : -1);
    if (this.n >= this.room.length) this.grow();
    this.room[this.n] = this.idx(this.rooms, room);
    this.x[this.n] = Math.round(x);
    this.y[this.n] = Math.round(y);
    this.code[this.n] = Math.min(127, this.idx(this.anims, anim)) * 2 + (facing < 0 ? 1 : 0);
    this.n++;
  }

  private push(from: number): void {
    if (this.n >= this.room.length) this.grow();
    if (from >= 0) {
      this.room[this.n] = this.room[from]!;
      this.x[this.n] = this.x[from]!;
      this.y[this.n] = this.y[from]!;
      this.code[this.n] = this.code[from]!;
    } else {
      this.room[this.n] = this.idx(this.rooms, '');
    }
    this.n++;
  }

  /** Где был призрак в момент time. null — забег ещё не дошёл / уже закончился. */
  at(time: number): { room: string; x: number; y: number; anim: string; flip: boolean } | null {
    const fi = time / GHOST_STEP;
    const i = Math.floor(fi);
    if (i < 0 || i >= this.n) return null;
    const f = fi - i;
    let x = this.x[i]!;
    let y = this.y[i]!;
    if (i + 1 < this.n && this.room[i + 1] === this.room[i]) {
      x += (this.x[i + 1]! - x) * f;
      y += (this.y[i + 1]! - y) * f;
    }
    const c = this.code[i]!;
    return { room: this.rooms[this.room[i]!]!, x, y, anim: this.anims[c >> 1] ?? 'idle', flip: (c & 1) === 1 };
  }

  private encodeChunk(start: number, end: number): EncodedChunk {
    const keys: number[][] = [];
    const bytes = new Uint8Array((end - start) * 3);
    for (let i = start; i < end; i++) {
      const p = (i - start) * 3;
      const dx = i > 0 ? this.x[i]! - this.x[i - 1]! : 0;
      const dy = i > 0 ? this.y[i]! - this.y[i - 1]! : 0;
      const key = i === 0 || i % KEY_EVERY === 0 || this.room[i] !== this.room[i - 1] || Math.abs(dx) > 127 || Math.abs(dy) > 127;
      if (key) keys.push([i, this.room[i]!, this.x[i]!, this.y[i]!]);
      else {
        bytes[p] = dx & 0xff;
        bytes[p + 1] = dy & 0xff;
      }
      bytes[p + 2] = this.code[i]!;
    }
    return { keys: JSON.stringify(keys).slice(1, -1), data: btoa(String.fromCharCode(...bytes)) };
  }

  serialize(): string {
    const whole = Math.floor(this.n / CHUNK_SAMPLES);
    for (let i = this.encoded.length; i < whole; i++) {
      this.encoded.push(this.encodeChunk(i * CHUNK_SAMPLES, (i + 1) * CHUNK_SAMPLES));
    }
    const tail = this.n > whole * CHUNK_SAMPLES ? this.encodeChunk(whole * CHUNK_SAMPLES, this.n) : undefined;
    const keys = this.encoded.map((c) => c.keys);
    const data = this.encoded.map((c) => c.data);
    if (tail) {
      keys.push(tail.keys);
      data.push(tail.data);
    }
    const header = JSON.stringify({ v: 1, total: this.total, n: this.n, rooms: this.rooms, anims: this.anims });
    return header.slice(0, -1) + ',"keys":[' + keys.filter(Boolean).join(',') + '],"d":"' + data.join('') + '"}';
  }

  static parse(text: string | null): GhostTrail | null {
    if (!text) return null;
    try {
      const o = JSON.parse(text) as { v: number; total: number; n: number; rooms: string[]; anims: string[]; keys: number[][]; d: string };
      if (o.v !== 1) return null;
      const g = new GhostTrail();
      g.rooms = o.rooms;
      g.anims = o.anims;
      g.total = o.total;
      while (g.room.length < o.n) g.grow();
      const bin = atob(o.d);
      let k = 0;
      let chunkKey = 0;
      for (let i = 0; i < o.n; i++) {
        const key = o.keys[k];
        if (key && key[0] === i) {
          g.room[i] = key[1]!;
          g.x[i] = key[2]!;
          g.y[i] = key[3]!;
          k++;
        } else {
          const dx = (bin.charCodeAt(i * 3) << 24) >> 24;
          const dy = (bin.charCodeAt(i * 3 + 1) << 24) >> 24;
          g.room[i] = g.room[i - 1]!;
          g.x[i] = g.x[i - 1]! + dx;
          g.y[i] = g.y[i - 1]! + dy;
        }
        g.code[i] = bin.charCodeAt(i * 3 + 2);
        if ((i + 1) % CHUNK_SAMPLES === 0) {
          // Готовые данные из старого слота пригодятся сразу: первая запись
          // после продолжения тоже кодирует только хвост, а не часы игры.
          g.encoded.push({
            keys: JSON.stringify(o.keys.slice(chunkKey, k)).slice(1, -1),
            data: o.d.slice((i + 1 - CHUNK_SAMPLES) * 4, (i + 1) * 4),
          });
          chunkKey = k;
        }
      }
      g.n = o.n;
      return g;
    } catch {
      return null;
    }
  }
}

const bestKey = (k: GhostKind): string => 'pamir_shadow_ghost_' + k;
const trailKey = (slot: number): string => 'pamir_shadow_trail_' + slot;

function put(key: string, v: string): void {
  try {
    storage()?.setItem(key, v);
  } catch {
    // переполнено хранилище — призрак не критичен
  }
}

export function loadBestGhost(kind: GhostKind): GhostTrail | null {
  return GhostTrail.parse(storage()?.getItem(bestKey(kind)) ?? null);
}

/** Сохранить забег как лучший, если он быстрее прежнего. Возвращает true, если рекорд. */
export function offerBestGhost(kind: GhostKind, trail: GhostTrail, total: number): boolean {
  // испорченная запись прежнего рекорда — всё равно что его нет: финал из-за неё не срывается
  let prev = Infinity;
  try {
    const best = storage()?.getItem(bestKey(kind));
    const was = best ? (JSON.parse(best) as { total?: unknown } | null)?.total : undefined;
    if (typeof was === 'number' && was > 0) prev = was;
  } catch {
    prev = Infinity;
  }
  if (total >= prev) return false;
  trail.total = total;
  put(bestKey(kind), trail.serialize());
  return true;
}

export function loadTrail(slot: number): GhostTrail | null {
  return GhostTrail.parse(storage()?.getItem(trailKey(slot)) ?? null);
}

export function saveTrail(slot: number, trail: GhostTrail): void {
  put(trailKey(slot), trail.serialize());
}

export function eraseTrail(slot: number): void {
  storage()?.removeItem(trailKey(slot));
}
