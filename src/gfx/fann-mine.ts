/** Крепь одной старой штольни. Рисуется один раз в существующий задний слой комнаты. */
import { TILE } from '../config';
import { T, type Tilemap } from '../engine/tilemap';
import type { RoomLayers } from './tiles';

const ROOMS = new Set([
  'k_trail_marks', 'k_trail_fault', 'k_trail_mirror', 'k_trail_rope',
  'k_fann_ascent', 'k_fann_gallery', 'k_fann_echo', 'k_fann_return',
]);

export const isFannMine = (id: string): boolean => ROOMS.has(id);

const OUT = '#181724';
const WOOD = '#51423e';
const GRAIN = '#82705a';
const IRON = '#515461';
const CHALK = '#b4c9bd';

/** Целочисленная линия: та же пиксельная кромка, что у старых пещерных настилов. */
function line(c: CanvasRenderingContext2D, x: number, y: number, u: number, v: number, color: string, width = 1): void {
  x = Math.round(x); y = Math.round(y); u = Math.round(u); v = Math.round(v);
  const dx = Math.abs(u - x), dy = -Math.abs(v - y), sx = x < u ? 1 : -1, sy = y < v ? 1 : -1;
  let error = dx + dy;
  c.fillStyle = color;
  for (;;) {
    c.fillRect(x - (width >> 1), y - (width >> 1), width, width);
    if (x === u && y === v) break;
    const twice = 2 * error;
    if (twice >= dy) { error += dy; x += sx; }
    if (twice <= dx) { error += dx; y += sy; }
  }
}

function beam(c: CanvasRenderingContext2D, x: number, y: number, u: number, v: number, width = 4): void {
  line(c, x + 1, y + 2, u + 1, v + 2, OUT, width + 2);
  line(c, x, y, u, v, WOOD, width);
  line(c, x - 1, y - 1, u - 1, v - 1, GRAIN);
  for (const [a, b] of [[x, y], [u, v]]) {
    c.fillStyle = IRON; c.fillRect(a! - 3, b! - 2, 7, 4);
    c.fillStyle = '#a59b85'; c.fillRect(a! - 1, b! - 2, 1, 1);
  }
}

function rope(c: CanvasRenderingContext2D, x: number, y: number, u: number, v: number): void {
  line(c, x + 1, y + 1, u + 1, v + 1, OUT, 2);
  line(c, x, y, u, v, '#837b67');
}

function lantern(c: CanvasRenderingContext2D, x: number, top: number, y: number, on: boolean): void {
  rope(c, x, top, x, y - 19);
  c.fillStyle = OUT; c.fillRect(x - 6, y - 18, 12, 19);
  c.fillStyle = '#82705a'; c.fillRect(x - 5, y - 18, 10, 3); c.fillRect(x - 5, y - 2, 10, 3);
  c.fillStyle = on ? '#b38155' : '#2b3b48'; c.fillRect(x - 3, y - 14, 6, 11);
  c.fillStyle = on ? '#f6dd9c' : '#6e8c92'; c.fillRect(x - 2, y - 13, 1, 8);
  c.fillStyle = '#494a54'; c.fillRect(x, y - 14, 1, 12);
  c.fillRect(x - 1, y - 22, 3, 4);
}

/** Общие следы старой сигнальной установки: огонь, дверь, человек на тропе. */
export function drawFannSignal(c: CanvasRenderingContext2D, kind: 0 | 1 | 2, x: number, y: number, lit: boolean): void {
  const color = lit ? '#c3e5d4' : '#797b86';
  c.fillStyle = color;
  if (kind === 0) {
    c.fillRect(x - 8, y - 4, 17, 3);
    c.fillRect(x - 6, y - 7, 13, 3);
    c.fillRect(x - 2, y - 15, 5, 8);
    c.fillRect(x, y - 19, 2, 4);
    c.fillStyle = lit ? '#f9d79a' : '#9a8d78'; c.fillRect(x, y - 14, 2, 6);
  } else if (kind === 1) {
    c.fillRect(x - 10, y - 21, 21, 3);
    c.fillRect(x - 10, y - 18, 3, 18); c.fillRect(x + 8, y - 18, 3, 18);
    c.fillStyle = lit ? '#4c6e72' : '#2e3548'; c.fillRect(x - 5, y - 17, 11, 17);
    c.fillStyle = color; c.fillRect(x + 3, y - 10, 2, 2);
  } else {
    c.fillRect(x - 6, y - 22, 4, 4); c.fillRect(x - 7, y - 17, 6, 8);
    line(c, x - 4, y - 10, x - 8, y - 3, color, 2);
    line(c, x - 3, y - 10, x + 1, y - 3, color, 2);
    line(c, x - 1, y - 16, x + 5, y - 12, color);
    line(c, x + 5, y - 15, x + 5, y - 2, '#8d836c');
    c.fillStyle = color; c.fillRect(x + 3, y, 4, 2); c.fillRect(x + 10, y - 3, 4, 2);
  }
}

function portal(c: CanvasRenderingContext2D, x: number, top: number, bottom: number, inward: number): void {
  // Крепь остаётся, когда прежняя сущность Gate убирает решётку.
  beam(c, x, top - 3, x, bottom + 2, 5);
  beam(c, x, top - 3, x + inward * 24, top - 3, 5);
  beam(c, x + inward * 2, top + 16, x + inward * 19, top - 1, 3);
  c.fillStyle = CHALK;
  c.fillRect(x + inward * 8, bottom - 12, 2, 5);
  c.fillRect(x + inward * 12, bottom - 12, 2, 5);
}

function hatch(c: CanvasRenderingContext2D, left: number, right: number, y: number): void {
  beam(c, left - 4, y + 3, left - 4, y - 16);
  beam(c, right + 4, y + 3, right + 4, y - 16);
  rope(c, left - 4, y - 16, left + 10, y - 11);
  rope(c, right + 4, y - 16, right - 10, y - 11);
  c.fillStyle = '#858675';
  c.fillRect(left - 9, y - 1, 6, 3); c.fillRect(right + 3, y - 1, 6, 3);
}

export function paintFannMine(layers: RoomLayers, id: string, map: Tilemap): void {
  if (!isFannMine(id)) return;
  const c = layers.back.getContext('2d')!;
  c.save();
  // Каждый ходовой настил опирается на породу или следующий сохранившийся ярус.
  for (let ty = 2; ty < map.h - 2; ty++) {
    for (let tx = 1; tx < map.w - 1; tx++) {
      if (map.raw(tx, ty) !== T.ONEWAY) continue;
      const first = tx;
      while (tx + 1 < map.w - 1 && map.raw(tx + 1, ty) === T.ONEWAY) tx++;
      const left = first * TILE, right = (tx + 1) * TILE, y = ty * TILE;
      for (const x of [left + 7, right - 8]) {
        let floor = ty + 1;
        while (floor < map.h - 1 && map.raw(Math.floor(x / TILE), floor) !== T.SOLID && map.raw(Math.floor(x / TILE), floor) !== T.ONEWAY) floor++;
        const foot = Math.min(floor * TILE, 242);
        if (foot - y < 9) continue;
        beam(c, x, y + 3, x, foot - 1, 3);
        const inside = x < (left + right) / 2 ? 1 : -1;
        beam(c, x, Math.min(y + 29, foot - 3), x + inside * Math.min(23, (right - left) / 3), y + 5, 2);
      }
      // Поручень позади героя, не дополнительная коллизия или обещание лестницы.
      rope(c, left + 7, y - 18, right - 8, y - 18);
      line(c, left + 7, y - 18, left + 7, y - 2, IRON, 2);
      line(c, right - 8, y - 18, right - 8, y - 2, IRON, 2);
    }
  }
  for (const side of [0, map.w - 1]) {
    for (let y = 1; y < map.h - 1; y++) {
      if (map.raw(side, y) === T.SOLID) continue;
      const first = y;
      while (y + 1 < map.h - 1 && map.raw(side, y + 1) !== T.SOLID) y++;
      portal(c, side === 0 ? 5 : map.pw - 6, first * TILE, (y + 1) * TILE, side === 0 ? 1 : -1);
    }
  }
  for (const row of [0, map.h - 1]) {
    for (let x = 1; x < map.w - 1; x++) {
      if (map.raw(x, row) === T.SOLID) continue;
      const first = x;
      while (x + 1 < map.w - 1 && map.raw(x + 1, row) !== T.SOLID) x++;
      hatch(c, first * TILE, (x + 1) * TILE, row === 0 ? 17 : 240);
    }
  }
  if (id === 'k_trail_marks') {
    beam(c, 274, 151, 274, 240, 5);
    beam(c, 274, 151, 346, 151, 5);
    beam(c, 274, 178, 301, 151, 3);
    lantern(c, 338, 152, 181, false);
    rope(c, 412, 184, 412, 238);
  } else if (id === 'k_trail_fault') {
    // Обломок старого мостка лежит у воды и явно не образует новую платформу.
    beam(c, 91, 222, 119, 236, 3);
    beam(c, 97, 225, 103, 234, 2);
    beam(c, 112, 231, 117, 239, 2);
    rope(c, 208, 232, 202, 182);
  } else if (id === 'k_trail_rope') {
    rope(c, 83, 200, 262, 58);
    rope(c, 93, 200, 272, 58);
    for (let n = 0; n < 7; n++) line(c, 94 + n * 24, 192 - n * 19, 101 + n * 24, 192 - n * 19, IRON, 2);
    beam(c, 312, 22, 312, 48, 4);
    beam(c, 312, 22, 413, 22, 4);
  } else if (id === 'k_fann_ascent') {
    // Обе половины одного сломанного трапа показывают разрыв для второго прыжка.
    beam(c, 196, 138, 224, 160, 3);
    beam(c, 283, 185, 298, 194, 3);
    rope(c, 204, 131, 221, 165);
    rope(c, 288, 188, 300, 221);
    line(c, 219, 157, 224, 150, '#a08c6f', 2);
    line(c, 282, 185, 277, 193, '#a08c6f', 2);
    lantern(c, 90, 47, 79, true);
    layers.glows.push({ x: 90, y: 70, r: 34, color: '#d5bc8a', a: 0.24, flicker: 0.08 });
  } else if (id === 'k_fann_gallery') {
    // Тот же набор следов, который игрок увидит у трёх ответвлений резонатора.
    rope(c, 448, 76, 278, 122); rope(c, 278, 122, 186, 175);
    lantern(c, 430, 77, 109, true);
    lantern(c, 279, 123, 150, true);
    lantern(c, 189, 175, 206, false);
    drawFannSignal(c, 0, 402, 125, true);
    drawFannSignal(c, 1, 260, 158, true);
    drawFannSignal(c, 2, 178, 225, false);
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i < 2 ? '#a4bcb0' : '#6b7180';
      c.fillRect(185 + i * 11, 237 - (i % 2) * 3, 4, 2);
    }
    layers.glows.push({ x: 430, y: 100, r: 31, color: '#d5bc8a', a: 0.2, flicker: 0.08 });
    layers.glows.push({ x: 279, y: 141, r: 25, color: '#d5bc8a', a: 0.17, flicker: 0.08 });
  } else if (id === 'k_fann_echo') {
    // Отдельная арка служебного прохода остаётся после подъёма решётки.
    portal(c, 413, 176, 240, 1);
  }
  c.restore();
}
