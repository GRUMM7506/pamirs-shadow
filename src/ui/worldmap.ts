/** Отрисовка карты мира: комнаты, проходы, маркеры. Общая для экрана карты и мини-карты. */
import { T } from '../engine/tilemap';
import type { Play } from '../game/play';
import { parseRoom, type RoomDef } from '../world/room';
import { allRooms } from '../world/world';
import { ZONES } from '../world/zones';

export interface RoomInfo {
  def: RoomDef;
  /** Проходы: сторона, номер клетки вдоль стороны. */
  doors: { side: 'l' | 'r' | 'u' | 'd'; cell: number }[];
  save: boolean;
  merchant: boolean;
  npc: boolean;
  shrine: boolean;
  fresco: string[];
}

let infos: Map<string, RoomInfo> | null = null;
export function roomInfos(): Map<string, RoomInfo> {
  if (infos) return infos;
  infos = new Map();
  for (const def of allRooms()) {
    const pr = parseRoom(def);
    const m = pr.map;
    const cw = m.w / def.w;
    const ch = m.h / def.h;
    const open = (x: number, y: number): boolean => m.data[y * m.w + x] !== T.SOLID;
    const doors: RoomInfo['doors'] = [];
    for (let c = 0; c < def.h; c++) {
      let l = false;
      let r = false;
      for (let y = c * ch; y < (c + 1) * ch; y++) {
        if (open(0, y)) l = true;
        if (open(m.w - 1, y)) r = true;
      }
      if (l) doors.push({ side: 'l', cell: c });
      if (r) doors.push({ side: 'r', cell: c });
    }
    for (let c = 0; c < def.w; c++) {
      let u = false;
      let d = false;
      for (let x = c * cw; x < (c + 1) * cw; x++) {
        if (open(x, 0)) u = true;
        if (open(x, m.h - 1)) d = true;
      }
      if (u) doors.push({ side: 'u', cell: c });
      if (d) doors.push({ side: 'd', cell: c });
    }
    infos.set(def.id, {
      def,
      doors,
      save: pr.ents.some((e) => e.type === 'save'),
      merchant: pr.ents.some((e) => e.type === 'merchant'),
      npc: pr.ents.some((e) => e.type === 'npc'),
      shrine: pr.ents.some((e) => e.type === 'shrine'),
      fresco: pr.ents.filter((e) => e.type === 'fresco').map((e) => String(e.id)),
    });
  }
  return infos;
}

export function worldBounds(): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  for (const r of allRooms()) {
    x0 = Math.min(x0, r.x);
    y0 = Math.min(y0, r.y);
    x1 = Math.max(x1, r.x + r.w);
    y1 = Math.max(y1, r.y + r.h);
  }
  return { x0, y0, x1, y1 };
}

export type Known = 'visited' | 'mapped' | null;

export function known(p: Play, def: RoomDef): Known {
  if (p.save.visited.includes(def.id)) return 'visited';
  if (p.save.flags['map:' + def.zone]) return 'mapped';
  return null;
}

/**
 * Нарисовать карту. ox/oy — экранная позиция клетки (0,0) мира, cw/ch — размер клетки в пикселях.
 * Возвращает экранные координаты центра текущей комнаты.
 */
export function drawRooms(ctx: CanvasRenderingContext2D, p: Play, ox: number, oy: number, cw: number, ch: number, t: number, markers: boolean): void {
  const cur = p.def.id;
  for (const info of roomInfos().values()) {
    const d = info.def;
    const k = known(p, d);
    if (!k) continue;
    const z = ZONES[d.zone];
    const x = Math.round(ox + d.x * cw);
    const y = Math.round(oy + d.y * ch);
    const w = d.w * cw - 1;
    const h = d.h * ch - 1;
    ctx.fillStyle = k === 'visited' ? mixA(z.accent, 0.28) : 'rgba(120,100,150,0.12)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = k === 'visited' ? z.accent : 'rgba(160,140,190,0.4)';
    // рамка
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
    // проходы — разрывы рамки
    ctx.fillStyle = k === 'visited' ? mixA(z.accent, 0.28) : 'rgba(30,20,50,1)';
    for (const dr of info.doors) {
      if (dr.side === 'l' || dr.side === 'r') {
        const yy = y + dr.cell * ch + Math.floor(ch / 2) - 1;
        ctx.fillRect(dr.side === 'l' ? x : x + w - 1, yy, 1, Math.max(2, Math.floor(ch / 3)));
      } else {
        const xx = x + dr.cell * cw + Math.floor(cw / 2) - 2;
        ctx.fillRect(xx, dr.side === 'u' ? y : y + h - 1, Math.max(2, Math.floor(cw / 4)), 1);
      }
    }
    if (!markers || k !== 'visited') continue;
    const cx = x + Math.floor(w / 2);
    const cy = y + Math.floor(h / 2);
    if (d.boss) {
      const beaten = !!p.save.flags['boss:' + d.boss];
      ctx.fillStyle = beaten ? '#6a5a7a' : '#ff3d6b';
      ctx.fillRect(cx - 2, cy - 2, 5, 4);
      ctx.fillRect(cx - 1, cy + 2, 3, 1);
      ctx.fillStyle = '#0d0716';
      ctx.fillRect(cx - 1, cy - 1, 1, 1);
      ctx.fillRect(cx + 1, cy - 1, 1, 1);
    } else if (info.save) {
      // пиала
      ctx.fillStyle = '#ffd46b';
      ctx.fillRect(cx - 2, cy - 1, 5, 2);
      ctx.fillRect(cx - 1, cy + 1, 3, 1);
    }
    if (info.merchant) {
      ctx.fillStyle = '#ffb05a';
      ctx.fillRect(x + 2, y + 2, 2, 2);
    }
    if (info.fresco.some((f) => !p.save.frescoes.includes(f))) {
      ctx.fillStyle = '#e0c898';
      ctx.fillRect(x + w - 4, y + 2, 2, 2);
    }
    if (info.shrine && cur !== d.id) {
      ctx.fillStyle = '#fff3c4';
      ctx.fillRect(x + 2, y + h - 4, 2, 2);
    }
  }
  // герой
  const d = p.def;
  const px = ox + d.x * cw + (p.player.cx / p.map.pw) * d.w * cw;
  const py = oy + d.y * ch + (p.player.cy / p.map.ph) * d.h * ch;
  if (Math.floor(t / 15) % 2 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 3, 3);
  }
  ctx.fillStyle = '#3fe0d0';
  ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
  // монеты-тень
  const dr = p.save.dropped;
  if (dr && markers) {
    const r = roomInfos().get(dr.room);
    if (r) {
      ctx.fillStyle = '#c8a0ff';
      ctx.fillRect(Math.round(ox + (r.def.x + 0.5) * cw) - 1, Math.round(oy + (r.def.y + 0.7) * ch), 3, 2);
    }
  }
}

function mixA(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
