import { routeGuidanceEnabled } from '../game/route-guidance';
import { expedition } from '../world/expedition-mode';
import { cityRoute } from '../game/city-route';
/**
 * Экран карты: «светящаяся» карта мира на тёмной кальке. Комнаты в цвете своей зоны с мягким свечением,
 * подписи зон, значки (чайхана, страж, лавка, фреска, святилище, тайник, монеты), пульсирующий герой.
 * Выбор — приблизить/отдалить, стрелки — плавно двигать приближенную карту. Легенда — внизу.
 */
import { mapAnchor } from '../world/room';
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { fillFrame } from './viewframe';
import { phoneUI } from './phone-menu';
import { drawText, textWidth } from '../gfx/font';
import { makeCanvas } from '../gfx/canvas';
import { drawGlow } from '../gfx/light';
import type { Play } from '../game/play';
import { ZONE_ORDER, ZONES, type ZoneId } from '../world/zones';
import type { Modal } from './modal';
import { UI } from './frame';
import { drawRooms, droppedCoinsMapCell, known, MAP_DOOR, MAP_NEW, MAP_SECRET, roomInfos, worldBounds } from './worldmap';
import { completion, roomsSeen, secretsFound } from '../game/completion';
import { t } from './i18n';
import { SONG, songCount } from '../game/lore';
import { sound } from '../audio/sound';
import { drawHints, drawPanel, K } from './kit';
import { DIM, drawIcon, type IconName } from './icons';
import { addTap } from './taps';
import { whereNext } from './wherenext';

/** Размер клетки мира на карте при обычном масштабе. */
const CW = 23;
const CH = 13;

export interface MapCam {
  /** Центр вида в клетках мира. */
  cx: number;
  cy: number;
  /** Масштаб (1 — весь мир). */
  z: number;
}

export interface MapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

let paper: HTMLCanvasElement | null = null;
/** Тёмная калька: сетка, звёздная пыль, роза ветров. Запекается один раз. */
function mapPaper(): HTMLCanvasElement {
  if (paper) return paper;
  const c = makeCanvas(VIEW_W, VIEW_H);
  const g = c.getContext('2d')!;
  const bg = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 20, VIEW_W / 2, VIEW_H / 2, 300);
  bg.addColorStop(0, '#171032');
  bg.addColorStop(1, '#07040f');
  g.fillStyle = bg;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.fillStyle = 'rgba(63,224,208,0.05)';
  for (let x = 4; x < VIEW_W; x += 12) g.fillRect(x, 0, 1, VIEW_H);
  for (let y = 4; y < VIEW_H; y += 12) g.fillRect(0, y, VIEW_W, 1);
  g.fillStyle = 'rgba(63,224,208,0.09)';
  for (let x = 4; x < VIEW_W; x += 48) g.fillRect(x, 0, 1, VIEW_H);
  for (let y = 4; y < VIEW_H; y += 48) g.fillRect(0, y, VIEW_W, 1);
  let s = 99;
  const r = (): number => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(244,236,216,0.25)' : 'rgba(200,160,255,0.18)';
    g.fillRect(Math.floor(r() * VIEW_W), Math.floor(r() * VIEW_H), 1, 1);
  }
  paper = c;
  return c;
}

let rose: HTMLCanvasElement | null = null;
/** Роза ветров 21×21. */
function compass(): HTMLCanvasElement {
  if (rose) return rose;
  const c = makeCanvas(21, 21);
  const g = c.getContext('2d')!;
  const px = (x: number, y: number, col: string): void => {
    g.fillStyle = col;
    g.fillRect(x, y, 1, 1);
  };
  for (let i = 1; i <= 9; i++) {
    const w = Math.max(0, 3 - Math.floor(i / 3));
    for (let k = -w; k <= w; k++) {
      px(10 + k, 10 - i, i > 6 ? '#ff3d6b' : K.gold);
      px(10 + k, 10 + i, K.goldD);
      px(10 - i, 10 + k, K.goldD);
      px(10 + i, 10 + k, K.goldD);
    }
  }
  for (let i = 1; i <= 5; i++) {
    px(10 + i, 10 + i, '#5a3a1a');
    px(10 - i, 10 + i, '#5a3a1a');
    px(10 + i, 10 - i, '#5a3a1a');
    px(10 - i, 10 - i, '#5a3a1a');
  }
  px(10, 10, '#fff3c4');
  rose = c;
  return c;
}

/**
 * Вписать в прямоугольник всё, что герой знает (с полем в клетку): в начале игры карта крупная,
 * к концу — весь мир. Масштаб клетки и центр.
 */
export function fitCam(r: MapRect, p: Play): { cw: number; ch: number; cam: MapCam } {
  let x0 = 1e9;
  let y0 = 1e9;
  let x1 = -1e9;
  let y1 = -1e9;
  for (const info of roomInfos().values()) {
    const d = info.def;
    if (!known(p, d)) continue;
    x0 = Math.min(x0, d.x);
    y0 = Math.min(y0, d.y);
    x1 = Math.max(x1, d.x + d.w);
    y1 = Math.max(y1, d.y + d.h);
  }
  if (x0 > x1) {
    const b = worldBounds();
    [x0, y0, x1, y1] = [b.x0, b.y0, b.x1, b.y1];
  }
  const cols = x1 - x0 + 1.2;
  const rows = y1 - y0 + 1.6;
  // мало комнат — не раздувать: обзор чуть крупнее «родного» масштаба, крупно — по Enter
  const k = Math.min(r.w / (cols * CW), r.h / (rows * CH), 1.4);
  return { cw: CW * k, ch: CH * k, cam: { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 + 0.15, z: 1 } };
}

/** Цель «куда идти»: над комнатой мерцает золотой ромб, а если она за краем — стрелка к ней. */
export function drawGoal(
  ctx: CanvasRenderingContext2D,
  p: Play,
  r: MapRect,
  v: { ox: number; oy: number; cw: number; ch: number },
  time: number,
  /** Занятый угол (тач-крестовина): цель под ним считается «за краем», стрелка его обходит. */
  avoid?: MapRect,
): void {
  if(routeGuidanceEnabled(!!p.rush))return;
  const g = whereNext(p.save, p.def.id);
  if (!g.room) return;
  const d = roomInfos().get(g.room)?.def;
  if (!d) return;
  const gx = v.ox + (d.x + mapAnchor(d)[0]) * v.cw;
  const gy = v.oy + (d.y + mapAnchor(d)[1]) * v.ch;
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.12);
  const m = 12;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const under = (x: number, y: number, pad: number): boolean =>
    !!avoid && x > avoid.x - pad && x < avoid.x + avoid.w + pad && y > avoid.y - pad && y < avoid.y + avoid.h + pad;
  if (gx > r.x + m && gx < r.x + r.w - m && gy > r.y + m && gy < r.y + r.h - m && !under(gx, gy, 4)) {
    ctx.globalAlpha = 0.3 + 0.3 * pulse;
    drawGlow(ctx, '#ffc14a', gx, gy, 16);
    ctx.globalAlpha = 1 - pulse * 0.6;
    ctx.strokeStyle = K.sel;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(gx, gy, 5 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    const y = Math.round(gy - 9 - pulse * 2);
    const x = Math.round(gx);
    ctx.fillStyle = K.ink;
    ctx.beginPath();
    ctx.moveTo(x, y - 5);
    ctx.lineTo(x + 5, y);
    ctx.lineTo(x, y + 5);
    ctx.lineTo(x - 5, y);
    ctx.fill();
    ctx.fillStyle = K.sel;
    ctx.beginPath();
    ctx.moveTo(x, y - 3);
    ctx.lineTo(x + 3, y);
    ctx.lineTo(x, y + 3);
    ctx.lineTo(x - 3, y);
    ctx.fill();
    ctx.fillStyle = '#fff6d0';
    ctx.fillRect(x - 1, y - 1, 1, 1);
    return;
  }
  // за краем: стрелка на кромке в сторону цели
  const dx = gx - cx;
  const dy = gy - cy;
  const k = Math.min((r.w / 2 - m) / Math.max(1e-6, Math.abs(dx)), (r.h / 2 - m) / Math.max(1e-6, Math.abs(dy)));
  let ex = cx + dx * k;
  let ey = cy + dy * k;
  if (avoid && under(ex, ey, 10)) {
    // уводим стрелку из-под крестовины: вверх по правой кромке или влево по нижней — что ближе
    const up = ey - (avoid.y - 12);
    const left = ex - (avoid.x - 12);
    if (up < left) ey = avoid.y - 12;
    else ex = avoid.x - 12;
  }
  const ang = Math.atan2(gy - ey, gx - ex);
  const ax = ex + Math.cos(ang) * pulse * 3;
  const ay = ey + Math.sin(ang) * pulse * 3;
  ctx.globalAlpha = 0.35;
  drawGlow(ctx, '#ffc14a', ax, ay, 12);
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(ang);
  ctx.fillStyle = K.ink;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, -7);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, 7);
  ctx.fill();
  ctx.fillStyle = K.sel;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-3, -5);
  ctx.lineTo(-1, 0);
  ctx.lineTo(-3, 5);
  ctx.fill();
  ctx.restore();
}

/** Позиция героя в клетках мира. */
export function heroCell(p: Play): [number, number] {
  const d = p.def;
  return [d.x + (p.player.cx / p.map.pw) * d.w, d.y + (p.player.cy / p.map.ph) * d.h];
}

/**
 * Нарисовать светящуюся карту в прямоугольнике r. cw/ch — клетка при z=1.
 * Возвращает экранное начало клетки (0,0) и размеры клетки с учётом масштаба.
 */
export function drawWorldMap(ctx: CanvasRenderingContext2D, p: Play, r: MapRect, cw0: number, ch0: number, cam: MapCam, time: number, labels = true): { ox: number; oy: number; cw: number; ch: number } {
  const cw = cw0 * cam.z;
  const ch = ch0 * cam.z;
  const ox = r.x + r.w / 2 - cam.cx * cw;
  const oy = r.y + r.h / 2 - cam.cy * ch;
  ctx.save();
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.clip();
  const all = roomInfos();
  // свечение под пройденными комнатами
  ctx.globalCompositeOperation = 'lighter';
  for (const info of all.values()) {
    const d = info.def;
    if (known(p, d) !== 'visited') continue;
    const z = ZONES[d.zone];
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = z.accent;
    if (d.footprint) {
      d.footprint.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')ctx.fillRect(ox+(d.x+i)*cw,oy+(d.y+j)*ch,cw,ch);}));
      continue;
    }
    ctx.fillRect(ox + d.x * cw - 2, oy + d.y * ch - 2, d.w * cw + 4, d.h * ch + 4);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  drawRooms(ctx, p, ox, oy, cw, ch, time, false);
  // значки
  const big = cw >= 34;
  const cur = p.def.id;
  for (const info of all.values()) {
    const d = info.def;
    if (known(p, d) !== 'visited') continue;
    const x = ox + d.x * cw;
    const y = oy + d.y * ch;
    const w = d.w * cw;
    const [ax,ay]=mapAnchor(d);
    const cx = x + ax*cw;
    const cy = y + ay*ch;
    let main: IconName | null = null;
    let dim = false;
    if (d.boss) {
      main = 'boss';
      dim = !!p.save.flags['boss:' + d.boss];
    } else if (info.save) main = 'tea';
    else if (info.shrine && cur !== d.id) main = 'shrine';
    if (main) {
      if (!dim) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.35 + 0.1 * Math.sin(time * 0.06 + d.x);
        drawGlow(ctx, main === 'boss' ? '#ff3d6b' : '#ffd46b', cx, cy, 9);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      drawIcon(ctx, main, cx, cy, dim ? DIM : undefined);
    }
    // уголки: лавка, фреска, тайник, святилище при страже/чайхане
    const corner: IconName[] = [];
    if (info.merchant) corner.push('shop');
    if (info.fresco.some((f) => !p.save.frescoes.includes(f))) corner.push('fresco');
    if (p.save.flags['map:secrets'] && info.hintedSecrets.some((k) => !p.save.collected.includes(k))) corner.push('secret');
    corner.forEach((ic, i) => {
      if (big) drawIcon(ctx, ic, x + w - 7 - i * 11, y + 7);
      else {
        ctx.fillStyle = K.ink;
        ctx.fillRect(x + w - 6 - i * 5, y + 2, 5, 5);
        ctx.fillStyle = ic === 'shop' ? '#ffb05a' : ic === 'fresco' ? '#e0c898' : MAP_NEW;
        ctx.fillRect(x + w - 5 - i * 5, y + 3, 3, 3);
      }
    });
  }
  // монеты-тень
  const drop = droppedCoinsMapCell(p, 0.72);
  if (drop) {
    const cx = ox + drop[0] * cw;
    const cy = oy + drop[1] * ch;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    drawGlow(ctx, '#c8a0ff', cx, cy, 8);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawIcon(ctx, 'coins', cx, cy);
  }
  // герой: кольцо расходится, точка в центре
  const [hx, hy] = heroCell(p);
  const sx = ox + hx * cw;
  const sy = oy + hy * ch;
  const ring = (time % 60) / 60;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.6;
  drawGlow(ctx, K.teal, sx, sy, 10);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = `rgba(63,224,208,${1 - ring})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(sx, sy, 2 + ring * 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 1, 3, 3);
  ctx.fillStyle = K.teal;
  ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
  if (labels) zoneLabels(ctx, p, r, ox, oy, cw, ch);
  ctx.restore();
  return { ox, oy, cw, ch };
}

/** Рамка разведанной части зоны в клетках: [x0, y0, x1, y1] или null. */
function zoneBox(p: Play, z: ZoneId): [number, number, number, number] | null {
  let b: [number, number, number, number] | null = null;
  for (const info of roomInfos().values()) {
    const d = info.def;
    if (d.zone !== z || !known(p, d)) continue;
    if (!b) b = [d.x, d.y, d.x + d.w, d.y + d.h];
    else {
      b[0] = Math.min(b[0], d.x);
      b[1] = Math.min(b[1], d.y);
      b[2] = Math.max(b[2], d.x + d.w);
      b[3] = Math.max(b[3], d.y + d.h);
    }
  }
  return b;
}

/**
 * Подписи зон: над разведанной частью, а если там комнаты или другая подпись — под ней, слева, справа.
 * Ни одна подпись не ложится на комнату, если есть хоть одно свободное место.
 */
function zoneLabels(ctx: CanvasRenderingContext2D, p: Play, r: MapRect, ox: number, oy: number, cw: number, ch: number): void {
  const rooms: [number, number, number, number][] = [];
  for (const info of roomInfos().values()) {
    const d = info.def;
    if (known(p, d)) rooms.push([ox + d.x * cw, oy + d.y * ch, ox + (d.x + d.w) * cw, oy + (d.y + d.h) * ch]);
  }
  const placed: [number, number, number, number][] = [];
  const hit = (a: [number, number, number, number]): boolean =>
    a[0] < r.x || a[1] < r.y || a[2] > r.x + r.w || a[3] > r.y + r.h || [...rooms, ...placed].some((b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]);
  for (const zid of ZONE_ORDER) {
    const box = zoneBox(p, zid);
    if (!box) continue;
    const z = ZONES[zid];
    const w = textWidth(z.name) + 4;
    const bx0 = ox + box[0] * cw;
    const by0 = oy + box[1] * ch;
    const bx1 = ox + box[2] * cw;
    const by1 = oy + box[3] * ch;
    const mx = (bx0 + bx1) / 2;
    const my = (by0 + by1) / 2;
    const cands: [number, number][] = [
      [mx - w / 2, by0 - 12],
      [mx - w / 2, by1 + 2],
      [bx0 - w - 3, my - 5],
      [bx1 + 3, my - 5],
      [bx0, by0 - 12],
      [bx1 - w, by0 - 12],
      [bx0, by1 + 2],
      [bx1 - w, by1 + 2],
    ];
    let pick = cands[0]!;
    for (const c of cands) {
      const a: [number, number, number, number] = [c[0], c[1], c[0] + w, c[1] + 10];
      if (!hit(a)) {
        pick = c;
        break;
      }
    }
    placed.push([pick[0], pick[1], pick[0] + w, pick[1] + 10]);
    drawText(ctx, z.name, pick[0] + 2, pick[1] - 1, { color: z.accent, outline: K.ink });
  }
}

const AREA: MapRect = { x: 16, y: 24, w: VIEW_W - 32, h: 178 };
/** Тач-крестовина карты: центр в 26 px от правого нижнего угла, кнопки ±19, радиус 8. */
const PAD_C = 26;
const PHONE_PAD_C = 37;
const phonePadBox: MapRect = {x: AREA.x+AREA.w-74,y: AREA.y+AREA.h-74,w:74,h:74};
const PAD_BOX: MapRect = { x: AREA.x + AREA.w - PAD_C - 28, y: AREA.y + AREA.h - PAD_C - 28, w: PAD_C + 28, h: PAD_C + 28 };

export class MapView implements Modal {
  done = false;
  t = 0;
  /** Текущая камера (плавно догоняет цель) и цель. */
  cam: MapCam;
  goal: MapCam;
  private readonly cw: number;
  private readonly ch: number;
  constructor(readonly play: Play) {
    const f = fitCam(AREA, play);
    this.cw = f.cw;
    this.ch = f.ch;
    this.cam = { ...f.cam };
    this.goal = { ...f.cam };
  }
  get zoomed(): boolean {
    return this.goal.z > 1;
  }
  update(p: Play): void {
    this.t++;
    const inp = p.input;
    if (this.t > 4 && (inp.pressed('map') || inp.pressed('back') || inp.pressed('pause'))) {
      this.done = true;
      p.input.consume();
      return;
    }
    const f = fitCam(AREA, p);
    if (this.t > 4 && (inp.pressed('confirm') || inp.pressed('jump'))) {
      if (this.zoomed) this.goal = { ...f.cam };
      else {
        const [hx, hy] = heroCell(p);
        this.goal = { cx: hx, cy: hy, z: Math.max(1.6, (2 * CW) / this.cw) };
      }
      sound.sfx('blip', this.zoomed ? 1.3 : 0.9, 0.4);
    }
    if (this.zoomed) {
      // стрелки: держишь — едет, касание кнопки — шаг
      const sp = 0.09;
      let dx = (inp.down('right') ? sp : 0) - (inp.down('left') ? sp : 0);
      let dy = (inp.down('down') ? sp : 0) - (inp.down('up') ? sp : 0);
      if (inp.pressed('right')) dx += 1.2;
      if (inp.pressed('left')) dx -= 1.2;
      if (inp.pressed('down')) dy += 1.2;
      if (inp.pressed('up')) dy -= 1.2;
      const b = worldBounds();
      // край мира не уходит дальше середины экрана
      const hw = AREA.w / 2 / (this.cw * this.goal.z);
      const hh = AREA.h / 2 / (this.ch * this.goal.z);
      this.goal.cx = clampMid(this.goal.cx + dx, b.x0 + hw * 0.6, b.x1 - hw * 0.6);
      this.goal.cy = clampMid(this.goal.cy + dy, b.y0 + hh * 0.6, b.y1 - hh * 0.6);
    }
    const k = 0.18;
    this.cam.cx += (this.goal.cx - this.cam.cx) * k;
    this.cam.cy += (this.goal.cy - this.cam.cy) * k;
    this.cam.z += (this.goal.z - this.cam.z) * k;
    if (Math.abs(this.goal.z - this.cam.z) < 0.002) this.cam.z = this.goal.z;
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    // за калькой — тёмное поле во весь экран (в широком кадре игра и HUD не просвечивают по бокам)
    ctx.fillStyle = '#07040f';
    fillFrame(ctx);
    ctx.drawImage(mapPaper(), 0, 0);
    drawPanel(ctx, 6, 12, VIEW_W - 12, VIEW_H - 18, { title: t('Карта'), flat: true, style: 'royal' });
    // калька внутри рамки
    ctx.save();
    ctx.beginPath();
    ctx.rect(10, 16, VIEW_W - 20, VIEW_H - 26);
    ctx.clip();
    ctx.globalAlpha = 0.92;
    ctx.drawImage(mapPaper(), 0, 0);
    ctx.globalAlpha = 1;
    ctx.restore();
    const v = drawWorldMap(ctx, p, AREA, this.cw, this.ch, this.cam, this.t);
    drawGoal(ctx, p, AREA, v, this.t, p.input.device === 'touch' ? (phoneUI()?phonePadBox:PAD_BOX) : undefined);
    ctx.globalAlpha = 0.55;
    ctx.drawImage(compass(), AREA.x + AREA.w - 26, AREA.y + 4);
    ctx.globalAlpha = 1;
    // A pencilled sole on the binding, away from room cells and touch controls.
    if (p.def.id === 'k_sharif_shop' && p.save.flags.fj_sharif_map) {
      ctx.save();
      ctx.translate(10, 116);
      ctx.strokeStyle = '#e3c18b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, 9);
      ctx.quadraticCurveTo(-1, 4, -3, -3);
      ctx.bezierCurveTo(-5, -14, 4, -15, 4, -6);
      ctx.bezierCurveTo(4, -1, 2, 3, 3, 9);
      ctx.quadraticCurveTo(0, 13, -2, 9);
      ctx.moveTo(-2, 6);
      ctx.lineTo(3, 6);
      ctx.moveTo(-2, -3);
      ctx.lineTo(3, -5);
      ctx.stroke();
      ctx.restore();
    }
    // строка состояния
    const z = ZONES[p.def.zone];
    const iy = AREA.y + AREA.h + 3;
    ctx.fillStyle = 'rgba(7,4,13,0.6)';
    ctx.fillRect(14, iy - 1, VIEW_W - 28, 12);
    ctx.fillStyle = z.accent;
    ctx.fillRect(18, iy + 3, 4, 4);
    drawText(ctx, z.name + (p.def.name ? ' · ' + p.def.name : ''), 26, iy, { color: z.accent });
    const [sn, st] = secretsFound(p.save);
    const summary = expedition ? `Комнаты ${roomsSeen(p.save).join('/')} · Тайники ${sn}/${st}` : `Песня ${songCount(p.save)}/${SONG.length} · Тайники ${sn}/${st} · ${t('Пройдено')}: ${completion(p.save)}%`;
    drawText(ctx, summary, VIEW_W - 18, iy, { align: 'right', color: UI.dim });
    // легенда
    const hy = this.legend(ctx, p, iy + 14);
    // зоны, отмеченные картографом
    const mapped = ZONE_ORDER.filter((zz) => p.save.flags['map:' + zz]).length;
    if (expedition || (mapped === 0 && this.t < 400)) {
      ctx.globalAlpha = expedition ? 1 : Math.min(1, (400 - this.t) / 40);
      drawText(ctx, expedition ? (routeGuidanceEnabled(!!p.rush)?t('Карта отмеченных комнат'):cityRoute(p.save).text) : 'Картограф Зухра у озера дорисует остальное.', VIEW_W / 2, AREA.y + AREA.h - 14, { align: 'center', color: '#b0a0d0', outline: K.ink });
      ctx.globalAlpha = 1;
    }
    if (p.input.device === 'touch') this.touchPad(ctx);
    else
      drawHints(
        ctx,
        p.input,
        [
          ['confirm', this.zoomed ? 'отдалить' : 'приблизить'],
          ['map', 'закрыть'],
        ],
        hy,
      );
  }
  /** Легенда в одну-две строки; возвращает y под ней. */
  private legend(ctx: CanvasRenderingContext2D, p: Play, y: number): number {
    const items: [IconName | string, string][] = [
      ['tea', 'чайхана'],
      ['boss', 'страж'],
      ['shrine', 'святилище'],
      ['shop', 'лавка'],
      ['fresco', 'фреска'],
      ['coins', 'монеты'],
      [MAP_DOOR, 'проход'],
      [MAP_NEW, 'не разведано'],
    ];
    if (expedition) {
      const infos = [...roomInfos().values()];
      const absent = new Set<string>(['boss']);
      if (!infos.some((i) => i.merchant)) absent.add('shop');
      if (!infos.some((i) => i.fresco.length)) absent.add('fresco');
      for (let i = items.length - 1; i >= 0; i--) if (absent.has(items[i]![0])) items.splice(i, 1);
    }
    if (p.save.flags['map:secrets']) items.splice(5, 0, ['secret', 'тайник']);
    // о тайных ходах легенда молчит, пока не найден первый
    if (Object.keys(p.save.flags).some((k) => k.startsWith('pass:'))) items.push([MAP_SECRET, 'тайный ход']);
    // в одну строку или в две — сколько влезет
    const sc=phoneUI()?1.3:1, lineH=phoneUI()?15:12;
    const iw = (l: string): number => 13 + textWidth(l,sc) + 8;
    const rows: (typeof items)[] = [[]];
    let acc = 0;
    for (const it of items) {
      if (acc + iw(it[1]) > VIEW_W - 40 && rows[rows.length - 1]!.length) {
        rows.push([]);
        acc = 0;
      }
      rows[rows.length - 1]!.push(it);
      acc += iw(it[1]);
    }
    rows.forEach((row, r) => {
      let w = 0;
      for (const [, l] of row) w += iw(l);
      let x = Math.round((VIEW_W - w + 8) / 2);
      const yy = y + r * lineH;
      for (const [ic, l] of row) {
        if (ic.startsWith('#')) {
          ctx.fillStyle = ic;
          ctx.fillRect(x + 1, yy + 4, 8, 3);
        } else drawIcon(ctx, ic as IconName, x + 5, yy + 5);
        drawText(ctx, l, x + 13, yy, { scale:sc, color: UI.dim, shadow: null });
        x += iw(l);
      }
    });
    return y + rows.length * lineH + 1;
  }
  /** Тач: крестовина двигает приближенную карту, кнопка в центре — масштаб. */
  private touchPad(ctx: CanvasRenderingContext2D): void {
    const phone=phoneUI(), c=phone?PHONE_PAD_C:PAD_C, radius=phone?12:8, gap=phone?25:19;
    const cx = AREA.x + AREA.w - c;
    const cy = AREA.y + AREA.h - c;
    const btn = (x: number, y: number, label: string, sel: boolean, on: boolean): void => {
      ctx.globalAlpha = on ? 0.85 : 0.35;
      ctx.fillStyle = 'rgba(13,7,22,0.85)';
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = sel ? K.sel : '#8a7aa8';
      ctx.lineWidth = 1;
      ctx.stroke();
      drawText(ctx, label, x, y - (phone?7:5), { scale:phone?1.4:1, align: 'center', color: sel ? K.sel : '#c8bfd8', shadow: null });
      ctx.globalAlpha = 1;
      addTap({ x0: x - radius-1, x1: x + radius+1, y0: y - radius-1, y1: y + radius+1, ax: x, ay: y, sel, noConfirm: !sel });
    };
    const z = this.zoomed;
    btn(cx, cy, z ? '-' : '+', true, true);
    btn(cx, cy - gap, '↑', false, z);
    btn(cx, cy + gap, '↓', false, z);
    btn(cx - gap, cy, '←', false, z);
    btn(cx + gap, cy, '→', false, z);
  }
}

function clampMid(v: number, lo: number, hi: number): number {
  if (lo > hi) return (lo + hi) / 2;
  return Math.max(lo, Math.min(hi, v));
}
