/**
 * Мини-карта. Комнаты рисуются в отдельный холст с запасом по краям и перерисовываются, только когда
 * что-то изменилось или сдвиг вышел за запас; выходы текущей комнаты и герой — поверх, каждый кадр.
 */
import { makeCanvas } from '../gfx/canvas';
import type { Play } from '../game/play';
import { worldRevision } from '../world/world';
import { drawRooms, MAP_SECRET, type MiniMap } from './worldmap';

export const MINI_W = 78;
export const MINI_H = 44;
const CW = 12;
const CH = 8;
/** Запас кэша по краям: пока сдвиг карты не больше него, холст только копируется. */
const PAD = 12;
/** Раз в столько игровых кадров кэш перерисовывается всё равно: флаги меняются и без смены длины списков. */
const MAX_AGE = 30;

const cache = {
  cv: null as HTMLCanvasElement | null,
  map: { view: { x0: 0, y0: 0, x1: MINI_W + PAD * 2, y1: MINI_H + PAD * 2 }, exits: [] } as MiniMap,
  save: null as object | null,
  /** Холст кадра, для которого пёкся слой: новый холст — новый слой. */
  target: null as object | null,
  room: '',
  sig: -1,
  at: 0,
  /** Сдвиг карты (клетка 0,0 мира внутри окна мини-карты), с которым пёкся холст. */
  ox: 0,
  oy: 0,
};

/** Дешёвая подпись того, что меняет карту: длины списков и число флагов. Без выделения памяти. */
function signature(p: Play): number {
  const s = p.save;
  let flags = 0;
  for (const k in s.flags) if (k) flags++;
  return (((((s.visited.length * 4099 + s.collected.length) * 1009 + flags) * 131 + s.bosses.length) * 61 +
    s.abilities.length) * 61 + s.frescoes.length) * 61 + worldRevision;
}

/** Сбросить кэш (тесты и сравнение с прямой отрисовкой). */
export function resetMinimap(): void {
  cache.save = null;
}

function bake(p: Play, ox: number, oy: number, sig: number): void {
  if (!cache.cv) cache.cv = makeCanvas(MINI_W + PAD * 2, MINI_H + PAD * 2);
  const c = cache.cv.getContext('2d')!;
  c.clearRect(0, 0, MINI_W + PAD * 2, MINI_H + PAD * 2);
  cache.map.exits.length = 0;
  drawRooms(c, p, ox + PAD, oy + PAD, CW, CH, p.time, false, cache.map);
  cache.save = p.save;
  cache.room = p.def.id;
  cache.sig = sig;
  cache.at = p.time;
  cache.ox = ox;
  cache.oy = oy;
}

/** Ромбик 5×5 — застёжка рамки. */
function clasp(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#d8a84a';
  ctx.fillRect(x, y - 2, 1, 5);
  ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.fillRect(x - 2, y, 5, 1);
}

export function drawMinimap(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
  const w = MINI_W;
  const h = MINI_H;
  const a0 = ctx.globalAlpha;
  ctx.fillStyle = 'rgba(7,4,13,0.74)';
  ctx.fillRect(x + 1, y, w - 2, h);
  ctx.fillRect(x, y + 1, w, h - 2);

  // герой всегда в центре окна, едет карта под ним
  const d = p.def;
  const pcx = d.x + (p.player.cx / p.map.pw) * d.w;
  const pcy = d.y + (p.player.cy / p.map.ph) * d.h;
  const ox = Math.round(x + w / 2 - pcx * CW) - x;
  const oy = Math.round(y + h / 2 - pcy * CH) - y;

  const sig = signature(p);
  if (cache.save !== p.save || cache.target !== ctx.canvas || cache.room !== d.id || cache.sig !== sig || p.time < cache.at || p.time - cache.at >= MAX_AGE ||
    Math.abs(ox - cache.ox) > PAD || Math.abs(oy - cache.oy) > PAD) {
    bake(p, ox, oy, sig);
    cache.target = ctx.canvas;
  }
  const dx = ox - cache.ox;
  const dy = oy - cache.oy;
  ctx.imageSmoothingEnabled = false;
  if (cache.cv) ctx.drawImage(cache.cv, PAD + 2 - dx, PAD + 2 - dy, w - 4, h - 4, x + 2, y + 2, w - 4, h - 4);

  // выходы текущей комнаты: известные — золотые, ведущие в новое — зелёные и мигают, тайные — розовые
  const blink = 0.55 + 0.45 * Math.abs(Math.sin(p.time * 0.07));
  for (const e of cache.map.exits) {
    // холст пёкся с отступом PAD: переводим в экранные координаты и обрезаем по окну
    const x0 = Math.max(x + 2, x + e.x - PAD + dx);
    const y0 = Math.max(y + 2, y + e.y - PAD + dy);
    const x1 = Math.min(x + w - 2, x + e.x - PAD + dx + e.w);
    const y1 = Math.min(y + h - 2, y + e.y - PAD + dy + e.h);
    if (x1 <= x0 || y1 <= y0) continue;
    ctx.globalAlpha = a0 * (e.kind === 'fresh' ? blink : 1);
    ctx.fillStyle = e.kind === 'fresh' ? '#5dff9a' : e.kind === 'secret' ? MAP_SECRET : '#ffb02a';
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  // герой: тёмная кайма, гранатовое ядро и мягкое расходящееся кольцо
  const hx = x + w / 2;
  const hy = y + h / 2;
  const wave = (p.time % 60) / 60;
  const r = 3 + Math.round(wave * 3);
  ctx.globalAlpha = a0 * (1 - wave) * 0.9;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(hx - r + 1, hy - r, r * 2 - 1, 1);
  ctx.fillRect(hx - r + 1, hy + r, r * 2 - 1, 1);
  ctx.fillRect(hx - r, hy - r + 1, 1, r * 2 - 1);
  ctx.fillRect(hx + r, hy - r + 1, 1, r * 2 - 1);
  ctx.globalAlpha = a0;
  ctx.fillStyle = '#14050c';
  ctx.fillRect(hx - 1, hy - 2, 3, 5);
  ctx.fillRect(hx - 2, hy - 1, 5, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(hx - 1, hy - 1, 3, 3);
  ctx.fillStyle = '#ff2a5a';
  ctx.fillRect(hx, hy, 1, 1);

  // рамка: тонкая золотая кромка со скошенными углами и бусинами по углам
  ctx.fillStyle = 'rgba(216,168,74,0.7)';
  ctx.fillRect(x + 2, y, w - 4, 1);
  ctx.fillRect(x + 2, y + h - 1, w - 4, 1);
  ctx.fillRect(x, y + 2, 1, h - 4);
  ctx.fillRect(x + w - 1, y + 2, 1, h - 4);
  ctx.fillStyle = '#ffd46b';
  ctx.fillRect(x + 1, y + 1, 1, 1);
  ctx.fillRect(x + w - 2, y + 1, 1, 1);
  ctx.fillRect(x + 1, y + h - 2, 1, 1);
  ctx.fillRect(x + w - 2, y + h - 2, 1, 1);
  // ромбик-застёжка снизу по центру
  clasp(ctx, x + w / 2, y + h - 1);
}
