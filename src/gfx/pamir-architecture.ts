import { TILE } from '../config';
import { isSolid, T, type Tilemap } from '../engine/tilemap';
import { OBSERVATORY as O } from '../world/observatory';
import { frameIndex, NPC_CX, NPC_FY, npcSprite } from './npcsprites';
import type { FaceDef } from './portraits';

type C2 = CanvasRenderingContext2D;
const ROOMS = new Set([
  'p_watch_gully', 'p_watch_board', 'p_star_eaves', 'p_star_shutter', 'p_star_beacon',
  'p_relief_ledge', 'p_relief_winch', 'p_relief_shelter', 'p_return_vane',
]);
const INK = '#111a2a';
const TIMBER = '#202c3d';
const EDGE = '#344358';

export function hasPamirArchitecture(id: string): boolean {
  return ROOMS.has(id);
}

function rect(c: C2, x: number, y: number, w: number, h: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), w, h);
}

function line(c: C2, x: number, y: number, u: number, v: number, color: string, width = 1): void {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(Math.round(x) + 0.5, Math.round(y) + 0.5);
  c.lineTo(Math.round(u) + 0.5, Math.round(v) + 0.5);
  c.stroke();
}

/** Несущая деталь заднего плана: темнее настоящих заснеженных настилов. */
function beam(c: C2, x: number, y: number, u: number, v: number, width = 5): void {
  line(c, x, y, u, v, INK, width + 2);
  line(c, x, y, u, v, TIMBER, width);
  line(c, x - 1, y, u - 1, v, EDGE);
  rect(c, x - 1, y + 1, 2, 2, '#4b596a');
  rect(c, u - 1, v - 3, 2, 2, '#4b596a');
}

/** Стойки начинаются под реальным настилом и заканчиваются на следующей опоре. */
function supportWalkways(c: C2, map: Tilemap): void {
  const support = (tx: number, ty: number): boolean => isSolid(map.get(tx, ty)) || map.get(tx, ty) === T.ONEWAY;
  for (let ty = 1; ty < map.h - 1; ty++) {
    for (let tx = 1; tx < map.w - 1; tx++) {
      if (map.get(tx, ty) !== T.ONEWAY || map.get(tx - 1, ty) === T.ONEWAY) continue;
      let end = tx + 1;
      while (end < map.w && map.get(end, ty) === T.ONEWAY) end++;
      const y = ty * TILE + 4;
      for (let side = 0; side < 2; side++) {
        const col = side === 0 ? tx : end - 1;
        const x = side === 0 ? col * TILE + 5 : (col + 1) * TILE - 6;
        let below = ty + 1;
        while (below < map.h && !support(col, below)) below++;
        if (below >= map.h) continue;
        const foot = below * TILE;
        beam(c, x, y, x, foot, 3);
        // Подкос упирается в ту же реальную поверхность, а не обрывается в воздухе.
        const inward = side === 0 ? 1 : -1;
        const braceCol = Math.max(tx, Math.min(end - 1, col + inward * 2));
        if (foot - y > 20 && support(braceCol, below))
          beam(c, x, y + 3, braceCol * TILE + 8, foot, 2);
      }
      beam(c, tx * TILE + 2, y, end * TILE - 3, y, 3);
      tx = end - 1;
    }
  }
}

/** Стекло с горным силуэтом и переплётом, не отдельная прямоугольная плашка. */
function nightWindow(c: C2, x: number, y: number, w: number, h: number): void {
  c.save();
  c.beginPath();
  c.moveTo(x, y + 13);
  c.lineTo(x + 13, y);
  c.lineTo(x + w - 13, y);
  c.lineTo(x + w, y + 13);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.closePath();
  c.fillStyle = INK;
  c.fill();
  c.strokeStyle = '#4a596c';
  c.lineWidth = 5;
  c.stroke();
  c.clip();
  rect(c, x + 3, y + 3, w - 6, h - 6, '#172842');
  c.fillStyle = '#2c3f5c';
  c.beginPath();
  c.moveTo(x, y + h - 12);
  c.lineTo(x + w * 0.21, y + h * 0.4);
  c.lineTo(x + w * 0.4, y + h * 0.73);
  c.lineTo(x + w * 0.66, y + h * 0.3);
  c.lineTo(x + w, y + h * 0.75);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.closePath();
  c.fill();
  line(c, x + w * 0.13, y + h * 0.56, x + w * 0.21, y + h * 0.4, '#72839d', 2);
  line(c, x + w * 0.54, y + h * 0.5, x + w * 0.66, y + h * 0.3, '#8193a9', 2);
  line(c, x + w * 0.66, y + h * 0.3, x + w * 0.77, y + h * 0.46, '#60738d');
  for (let i = 0; i < 10; i++) {
    const sx = x + 7 + ((i * 19 + 5) % Math.max(1, w - 14));
    const sy = y + 8 + ((i * 13) % Math.max(1, h - 16));
    rect(c, sx, sy, 1, 2, '#8da0b5');
  }
  beam(c, x + w / 2, y + 2, x + w / 2, y + h - 2, 3);
  beam(c, x + 1, y + h * 0.58, x + w - 1, y + h * 0.58, 3);
  c.restore();
  rect(c, x - 3, y + h, w + 6, 3, '#2c384b');
}

function canopy(c: C2, left: number, right: number, y: number, feet: number): void {
  beam(c, left, y, left, feet, 5);
  beam(c, right, y, right, feet, 5);
  beam(c, left - 8, y, right + 8, y, 5);
  beam(c, left - 8, y, (left + right) / 2, y - 18, 4);
  beam(c, (left + right) / 2, y - 18, right + 8, y, 4);
  beam(c, left, y + 24, left + 28, y, 3);
  beam(c, right - 28, y, right, y + 24, 3);
  // Верхняя кромка намеренно без белой полосы снега: это дальняя ферма, не площадка.
  line(c, left + 10, y - 3, right - 10, y - 3, '#253247');
}

/** Только статическая архитектура девяти комнат; запекается в прежний слой back. */
export function paintPamirArchitecture(c: C2, id: string, map: Tilemap): void {
  if (!hasPamirArchitecture(id)) return;
  c.save();
  supportWalkways(c, map);
  switch (id) {
    case 'p_watch_gully':
      beam(c, 216, 16, 216, 54, 4);
      beam(c, 443, 16, 443, 240, 5);
      beam(c, 216, 54, 443, 54, 3);
      beam(c, 409, 54, 443, 88, 3);
      rect(c, 420, 78, 22, 155, '#172132');
      line(c, 420, 80, 420, 231, '#2e3d51');
      line(c, 441, 80, 441, 231, '#2e3d51');
      break;
    case 'p_watch_board':
      canopy(c, 80, 440, 48, 240);
      nightWindow(c, 91, 86, 58, 73);
      line(c, 156, 204, 156, 72, '#26384b', 5);
      line(c, 157, 204, 157, 72, '#4e5d6b', 2);
      line(c, 156, 72, 412, 72, '#26384b', 5);
      line(c, 157, 72, 412, 72, '#4e5d6b', 2);
      rect(c, 154, 202, 8, 5, '#59636a');
      break;
    case 'p_star_eaves':
      c.strokeStyle = '#2d4059';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(112, 192);
      c.bezierCurveTo(113, 24, 361, 24, 372, 192);
      c.stroke();
      c.strokeStyle = '#475b72';
      c.lineWidth = 1;
      c.stroke();
      c.strokeStyle = '#23344d';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(176, 192);
      c.bezierCurveTo(156, 58, 222, 45, 242, 48);
      c.bezierCurveTo(274, 51, 316, 83, 307, 192);
      c.stroke();
      beam(c, 242, 48, 242, 192, 2);
      beam(c, 196, 66, 196, 89, 3);
      beam(c, 292, 51, 292, 77, 3);
      rect(c, 190, 65, 13, 5, '#536075');
      rect(c, 286, 49, 13, 5, '#536075');
      break;
    case 'p_star_shutter':
      beam(c, 216, 16, 216, 65, 4);
      beam(c, 352, 16, 352, 58, 4);
      beam(c, 128, 78, 448, 52, 6);
      beam(c, 128, 68, 448, 42, 3);
      beam(c, 216, 70, 216, 192, 4);
      beam(c, 352, 58, 352, 192, 4);
      beam(c, 216, 101, 247, 67, 3);
      beam(c, 321, 63, 352, 92, 3);
      for (let x = 144; x < 442; x += 28) {
        const y = 77 - (x - 128) * 26 / 320;
        line(c, x, y - 10, x + 12, y - 1, '#2e3d52');
      }
      break;
    case 'p_star_beacon':
      nightWindow(c, 73, 66, 151, 76);
      nightWindow(c, 326, 31, 117, 72);
      beam(c, 320, 16, 320, 112, 5);
      beam(c, 449, 16, 449, 112, 5);
      beam(c, 320, 30, 340, 16, 4);
      beam(c, 429, 16, 449, 30, 4);
      break;
    case 'p_relief_ledge':
      // Раскосы продолжают четыре рабочие площадки, оставляя всю нижнюю зону для повтора.
      beam(c, 165, 84, 165, 144, 3);
      beam(c, 165, 84, 200, 144, 2);
      rect(c, 237, 72, 21, 8, '#26374b');
      rect(c, 240, 74, 2, 2, '#75869a');
      rect(c, 253, 74, 2, 2, '#75869a');
      break;
    case 'p_relief_winch':
      canopy(c, 104, 320, 76, 240);
      beam(c, 144, 76, 144, 16, 3);
      beam(c, 288, 76, 288, 16, 3);
      beam(c, 144, 77, 248, 98, 3);
      beam(c, 288, 77, 248, 98, 3);
      beam(c, 248, 76, 248, 98, 3);
      rect(c, 237, 90, 23, 5, '#29384b');
      rect(c, 112, 225, 16, 15, '#253247');
      rect(c, 115, 228, 10, 2, '#45515e');
      break;
    case 'p_relief_shelter':
      canopy(c, 140, 344, 112, 240);
      nightWindow(c, 160, 132, 43, 52);
      line(c, 267, 113, 267, 208, '#182230', 10);
      line(c, 264, 114, 264, 207, '#465060', 2);
      rect(c, 262, 144, 10, 3, '#263143');
      rect(c, 262, 184, 10, 3, '#263143');
      rect(c, 192, 223, 53, 4, '#3c3c46');
      rect(c, 195, 227, 4, 13, '#263044');
      rect(c, 237, 227, 4, 13, '#263044');
      rect(c, 193, 223, 51, 1, '#65616a');
      rect(c, 304, 160, 21, 3, '#394252');
      rect(c, 307, 163, 2, 4, '#848071');
      rect(c, 319, 163, 2, 4, '#848071');
      rect(c, 304, 167, 7, 10, '#626e7e');
      rect(c, 316, 167, 7, 10, '#626e7e');
      rect(c, 302, 168, 2, 5, '#455166');
      rect(c, 323, 168, 2, 5, '#455166');
      break;
    case 'p_return_vane':
      // Задняя арка держит каменную тумбу. Спуск x240..272 и проход под ней свободны.
      beam(c, 182, 192, 182, 240, 4);
      beam(c, 236, 192, 236, 240, 4);
      beam(c, 182, 216, 195, 201, 3);
      beam(c, 195, 201, 223, 201, 3);
      beam(c, 223, 201, 236, 216, 3);
      rect(c, 176, 236, 12, 4, '#29384b');
      rect(c, 231, 236, 9, 4, '#29384b');
      break;
  }
  c.restore();
}

/** Слабина и натяжение читаются обычными пикселями, независимо от glow/particles. */
export function pamirCable(c: C2, x: number, y: number, u: number, v: number, sag = 0, taut = true): void {
  c.beginPath();
  c.moveTo(x + 0.5, y + 0.5);
  c.quadraticCurveTo((x + u) / 2, (y + v) / 2 + sag * 2, u + 0.5, v + 0.5);
  c.lineWidth = 3;
  c.strokeStyle = '#152132';
  c.stroke();
  c.lineWidth = 1;
  c.strokeStyle = taut ? '#bba67a' : '#69788a';
  c.stroke();
}

export function pamirPulley(c: C2, x: number, y: number, turn = 0): void {
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const u = Math.round(x + Math.cos(a) * 7) + 0.5;
    const v = Math.round(y + Math.sin(a) * 7) + 0.5;
    if (i === 0) c.moveTo(u, v);
    else c.lineTo(u, v);
  }
  c.closePath();
  c.fillStyle = '#182231';
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = '#68717a';
  c.stroke();
  for (let i = 0; i < 4; i++) {
    const a = turn + i * Math.PI / 2;
    line(c, x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 5, '#9b8b6d');
  }
  rect(c, x - 1, y - 1, 3, 3, '#c6b485');
}

/** Отрисовка следует фактическому Gate.open, не угадывает время открытия по флагу. */
export function paintPamirGate(c: C2, id: string, flag: string, open: number, x: number, y: number, w: number, h: number): boolean {
  const shutter = id === 'p_star_shutter' && flag === O.shutter;
  const station = id === 'p_relief_winch' && flag === 'pamir_relief_done';
  if (!shutter && !station) return false;
  c.save();
  const vis = Math.max(0, Math.round(h * (1 - open)));
  rect(c, x - 4, y - 6, w + 8, 9, '#27354a');
  rect(c, x - 3, y, 3, h, '#243348');
  rect(c, x + w, y, 3, h, '#243348');
  line(c, x - 1, y, x - 1, y + h, '#59667a');
  line(c, x + w, y, x + w, y + h, '#59667a');
  rect(c, x, y, w, vis, '#17202f');
  for (let yy = 0; yy < vis; yy += 7) {
    const hh = Math.min(5, vis - yy);
    rect(c, x + 1, y + yy, w - 2, hh, shutter ? '#566070' : '#504b53');
    rect(c, x + 1, y + yy, w - 2, 1, shutter ? '#8994a0' : '#7b7270');
    rect(c, x + 3, y + yy + 1, 1, Math.min(3, hh - 1), '#a0947c');
  }
  if (vis > 0) rect(c, x, y + vis - 2, w, 2, '#b1b7be');
  // Убранные ламели остаются у верхней направляющей, а не исчезают бесследно.
  const rolled = Math.round(open * 8);
  for (let yy = 0; yy < rolled; yy += 2) rect(c, x + 1, y - 2 - yy, w - 2, 1, '#6c798a');
  rect(c, x - 2, y - 5, 2, 2, open > 0.6 ? '#bcd9ba' : '#8e8276');
  c.restore();
  return true;
}

const WATCHMAN_FACE: FaceDef = {
  skin: '#c49a7d', hair: '#292735', eyes: '#242b37',
  hat: 'hood', hatColor: '#4f6377', hatColor2: '#c2b99f',
  cloth: '#79515e', cloth2: '#9aa8b0', beard: 'short', beardColor: '#51505a',
};

/** Графический ключ отдельный: он не меняет ни одного NPC, флага или записи сейва. */
export function drawPamirWatchman(c: C2, x: number, feet: number, time: number, rescued: boolean): void {
  const spr = npcSprite('pamir-relief-figure', WATCHMAN_FACE);
  const breath = Math.floor(time / (rescued ? 49 : 78)) % 2;
  const blink = time % 181 < 5 ? 1 : 0;
  const f = spr.frames[frameIndex(rescued ? 0 : 1, breath, blink, 0)]!;
  c.drawImage(f, Math.round(x) - NPC_CX, Math.round(feet) - NPC_FY);
  if (!rescued) {
    rect(c, x - 5, feet - 12, 12, 7, '#526576');
    rect(c, x - 5, feet - 12, 12, 1, '#7e8c96');
  }
}
