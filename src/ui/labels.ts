/**
 * Подписи в мире: «↑ Действие» над предметом и текст таблички. Рисуются поверх мира и под HUD
 * (слой `Play.label`), прижимаются внутрь экрана и уступают место HUD, уведомлениям, тач-кнопкам
 * и друг другу (см. layout.ts). Сдвинутая подпись плавно доезжает до нового места.
 */
import type { Play } from '../game/play';
import { drawCached } from './textcache';
import { textWidth } from '../gfx/font';
import { place, reserve } from './layout';
import { FRAME } from '../config';
import { addPrompt } from './taps';
import { hudFrame, hudLayout } from './hud';

interface Track {
  x: number;
  y: number;
  frame: number;
}
/** Где подпись была в прошлом кадре — по тексту: так сдвиг выглядит движением, а не скачком. */
const tracks = new Map<string, Track>();

function settle(key: string, x: number, y: number): Track {
  const f = hudFrame();
  let t = tracks.get(key);
  if (!t) {
    if (tracks.size > 64) tracks.clear();
    t = { x, y, frame: f };
    tracks.set(key, t);
    return t;
  }
  if (f - t.frame > 2) {
    t.x = x;
    t.y = y;
  } else {
    t.x += (x - t.x) * 0.3;
    t.y += (y - t.y) * 0.3;
    if (Math.abs(x - t.x) < 0.5) t.x = x;
    if (Math.abs(y - t.y) < 0.5) t.y = y;
  }
  t.frame = f;
  return t;
}

const PLATE = 'rgba(10,6,20,0.84)';
const EDGE = '#c8a040';

/** Плашка со скошенными углами и тонкой золотой кромкой сверху и снизу. */
function plate(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, edge: string): void {
  c.fillStyle = PLATE;
  c.fillRect(x + 1, y, w - 2, h);
  c.fillRect(x, y + 1, w, h - 2);
  c.fillStyle = edge;
  c.fillRect(x + 2, y, w - 4, 1);
  c.fillRect(x + 2, y + h - 1, w - 4, 1);
  // бусины на концах кромки
  c.fillRect(x, y + 1, 1, 1);
  c.fillRect(x + w - 1, y + 1, 1, 1);
  c.fillRect(x, y + h - 2, 1, 1);
  c.fillRect(x + w - 1, y + h - 2, 1, 1);
}

/** Хвостик плашки к предмету (вниз), если подпись не уехала в сторону. */
function tail(c: CanvasRenderingContext2D, ax: number, x: number, y: number, w: number, edge: string): void {
  const tx = Math.max(x + 4, Math.min(x + w - 5, Math.round(ax)));
  c.fillStyle = PLATE;
  c.fillRect(tx - 2, y, 5, 1);
  c.fillRect(tx - 1, y + 1, 3, 1);
  c.fillStyle = edge;
  c.fillRect(tx, y + 2, 1, 1);
}

/** Клавиша-значок: рамка с глифом внутри. */
function keycap(c: CanvasRenderingContext2D, x: number, y: number, glyph: string): number {
  const w = Math.max(9, textWidth(glyph) + 4);
  c.fillStyle = '#ffe9a8';
  c.fillRect(x + 1, y, w - 2, 1);
  c.fillRect(x + 1, y + 10, w - 2, 1);
  c.fillRect(x, y + 1, 1, 9);
  c.fillRect(x + w - 1, y + 1, 1, 9);
  c.fillStyle = 'rgba(255,233,168,0.18)';
  c.fillRect(x + 1, y + 1, w - 2, 9);
  drawCached(c, glyph, x + Math.round(w / 2), y + 1, { align: 'center', color: '#ffe9a8', shadow: null });
  return w;
}

/**
 * «↑ Действие» над предметом. cx — центр, y — верх подписи (экранные координаты).
 * key — глиф клавиши (на таче — null: там кнопки «вверх» нет, есть стик).
 * act — действие «вверх»: на таче подпись сама служит кнопкой.
 */
export function promptLabel(p: Play, cx: number, y: number, text: string, key: string | null, alpha = 1, act = false): void {
  if (alpha < 0.03) return;
  p.label((c) => {
    hudLayout(p);
    // подписи рисуются в кадре HUD (без вырезов экрана)
    cx = cx * p.cam.zoom - FRAME.il;
    y = y * p.cam.zoom - FRAME.it;
    const kw = key ? Math.max(9, textWidth(key) + 4) + 3 : 0;
    const w = textWidth(text) + kw + 8;
    const h = 13;
    const pos = place(cx - w / 2, y - 2, w, h + 3);
    const moved = pos.moved;
    const t = settle(text, pos.x, pos.y);
    reserve(pos.x, pos.y, w, h + 3);
    const x = Math.round(t.x);
    const yy = Math.round(t.y);
    if (act && alpha > 0.5) addPrompt(x, yy, w, h);
    c.globalAlpha = alpha;
    plate(c, x, yy, w, h, EDGE);
    if (!moved) tail(c, cx, x, yy + h, w, EDGE);
    if (key) keycap(c, x + 4, yy + 1, key);
    drawCached(c, text, x + 4 + kw, yy + 1, { color: '#ffe9a8', shadow: null });
    c.globalAlpha = 1;
  });
}

/** Маленькая метка-загадка («?» над фонарём): кружок-плашка со знаком и хвостиком. cx — центр, y — верх. */
export function markLabel(p: Play, cx: number, y: number, glyph: string, color: string): void {
  p.label((c) => {
    hudLayout(p);
    // подписи рисуются в кадре HUD (без вырезов экрана)
    cx = cx * p.cam.zoom - FRAME.il;
    y = y * p.cam.zoom - FRAME.it;
    const w = Math.max(11, textWidth(glyph) + 6);
    const h = 12;
    const pos = place(cx - w / 2, y - 1, w, h + 3);
    reserve(pos.x, pos.y, w, h + 3);
    const t = settle('\u0002' + glyph + Math.round(cx / 8), pos.x, pos.y);
    const x = Math.round(t.x);
    const yy = Math.round(t.y);
    plate(c, x, yy, w, h, color);
    if (!pos.moved) tail(c, cx, x, yy + h, w, color);
    const bob = Math.round(Math.sin(p.time * 0.1));
    drawCached(c, glyph, x + Math.round(w / 2), yy + 1 + bob, { align: 'center', color, shadow: null });
  });
}

/**
 * Текст таблички над ней. cx — центр таблички, bottom — нижний край подписи (над табличкой).
 * w — ширина плашки (по самой длинной строке + поля).
 */
export function signLabel(p: Play, cx: number, bottom: number, lines: readonly string[], w: number, alpha: number): void {
  if (alpha < 0.05) return;
  p.label((c) => {
    hudLayout(p);
    // подписи рисуются в кадре HUD (без вырезов экрана)
    cx = cx * p.cam.zoom - FRAME.il;
    bottom = bottom * p.cam.zoom - FRAME.it;
    const h = lines.length * 11 + 6;
    const pos = place(cx - w / 2, bottom - h, w, h + 3);
    const moved = pos.moved;
    const t = settle(lines[0] ?? '', pos.x, pos.y);
    reserve(pos.x, pos.y, w, h + 3);
    const x = Math.round(t.x);
    const y = Math.round(t.y);
    c.globalAlpha = alpha;
    plate(c, x, y, w, h, EDGE);
    // уголки-ромбики, как на рамках меню
    c.fillStyle = '#ffd46b';
    c.fillRect(x + 2, y + 2, 1, 1);
    c.fillRect(x + w - 3, y + 2, 1, 1);
    c.fillRect(x + 2, y + h - 3, 1, 1);
    c.fillRect(x + w - 3, y + h - 3, 1, 1);
    if (!moved) tail(c, cx, x, y + h, w, EDGE);
    for (let i = 0; i < lines.length; i++) drawCached(c, lines[i]!, x + 5, y + 3 + i * 11, { color: '#f4ecd8' });
    c.globalAlpha = 1;
  });
}
