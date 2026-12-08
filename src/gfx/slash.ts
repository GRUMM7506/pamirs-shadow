/**
 * Дуга удара — полумесяц света. Голова дуги вылетает по кругу с замедлением, хвост догоняет её,
 * и полумесяц истончается: так видно и направление, и скорость взмаха. Слои: мягкий ореол
 * (сложением), тело с градиентом от прозрачного хвоста к яркой голове, белая режущая кромка,
 * пара тонких «скоростных» дуг и искра на острие. Только картинка: зона удара — в логике.
 */
import { snap } from './hd';

export interface SlashAtk {
  t: number;
  dir: 'side' | 'up' | 'down';
  combo: number;
  facing: number;
  kind: 'normal' | 'heavy' | 'thrust';
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const N = 18;
const ox = new Float32Array(N * 2 + 2);
const oy = new Float32Array(N * 2 + 2);

interface Look {
  glow: string;
  body: string;
  edge: string;
  shade: string;
}
const COOL: Look = { glow: '#3fc8ff', body: '#c8f6ff', edge: '#ffffff', shade: '#123a6e' };
const WARM: Look = { glow: '#ff7a2a', body: '#ffe08a', edge: '#ffffff', shade: '#6e2a12' };
const GOLD: Look = { glow: '#ffb347', body: '#fff0b0', edge: '#ffffff', shade: '#6e4a12' };

/** Геометрия дуги в момент t: радиус, углы хвоста и головы, ширина, прозрачность. */
function geom(a: SlashAtk, box: Box): { r: number; o: number; tail: number; head: number; w: number; fade: number; k: number } {
  const big = a.kind === 'heavy';
  const t0 = a.dir === 'down' ? 1 : 2;
  const k = Math.max(0, (a.t - t0) / 8);
  const r = a.dir === 'side' ? box.w * 0.6 : big ? 22 : 16;
  const a0 = big ? -1.8 : -1.4;
  const span = big ? 3.6 : 2.8;
  // голова: быстрый вылет с замедлением; хвост догоняет и съедает дугу
  const hk = Math.min(1, k * 2.4);
  const head = a0 + span * (1 - (1 - hk) * (1 - hk) * (1 - hk));
  const tk = Math.max(0, Math.min(0.92, (k - 0.18) * 1.5));
  const tail = a0 + span * tk * tk * (3 - 2 * tk) * 0.95 - 0.05;
  const w = (big ? 13 : a.combo === 2 ? 10 : 7.5) * (1 - k * 0.55);
  const fade = Math.max(0, 1 - Math.max(0, k - 0.45) * 1.8);
  return { r, o: -r * 0.45, tail, head, w, fade, k };
}

/** Перевести систему координат в систему дуги (повороты и зеркала по направлению удара). */
function frame(ctx: CanvasRenderingContext2D, a: SlashAtk, cx: number, cy: number): void {
  ctx.translate(snap(cx), snap(cy));
  if (a.dir === 'up') ctx.rotate(-Math.PI / 2);
  else if (a.dir === 'down') ctx.rotate(Math.PI / 2);
  else if (a.facing < 0) ctx.scale(-1, 1);
  if (a.combo === 1 && a.kind !== 'heavy') ctx.scale(1, -1);
}

/** Полумесяц: внешняя кромка по окружности, внутренняя смещена на профиль толщины. */
function crescent(ctx: CanvasRenderingContext2D, cxo: number, r: number, tail: number, head: number, w: number, grow: number): void {
  const n = N;
  for (let i = 0; i <= n; i++) {
    const s = i / n;
    const ang = tail + (head - tail) * s;
    // толще ближе к голове, острый хвост, скруглённая голова
    const prof = Math.pow(s, 1.15) * Math.sqrt(Math.max(0, 1 - Math.pow(s, 7)));
    const th = (w * prof) / 0.7 + grow * 2 * (s > 0 && s < 1 ? 1 : 0.4);
    const ro = r + grow;
    ox[i] = cxo + Math.cos(ang) * ro;
    oy[i] = Math.sin(ang) * ro;
    const ri = Math.max(1, ro - th);
    ox[n * 2 + 1 - i] = cxo + Math.cos(ang) * ri;
    oy[n * 2 + 1 - i] = Math.sin(ang) * ri;
  }
  ctx.beginPath();
  ctx.moveTo(ox[0]!, oy[0]!);
  for (let i = 1; i < n * 2 + 2; i++) ctx.lineTo(ox[i]!, oy[i]!);
  ctx.closePath();
}

/** Дуга обычного, третьего и тяжёлого удара; выпад — остриё света. */
export function drawSlash(ctx: CanvasRenderingContext2D, a: SlashAtk, box: Box, pcx: number, pcy: number, camX: number, camY: number): void {
  ctx.save();
  if (a.kind === 'thrust') {
    drawThrust(ctx, a, box, pcx - camX, pcy - camY);
    ctx.restore();
    return;
  }
  const g = geom(a, box);
  if (g.head - g.tail < 0.05 || g.fade <= 0) {
    ctx.restore();
    return;
  }
  frame(ctx, a, box.x + box.w / 2 - camX, box.y + box.h / 2 - camY);
  const look = a.kind === 'heavy' ? GOLD : a.combo === 2 ? WARM : COOL;
  const { r, o, tail, head, w, fade } = g;
  // 1. ореол сложением
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.32 * fade;
  ctx.fillStyle = look.glow;
  crescent(ctx, o, r, tail, head, w, 2.2);
  ctx.fill();
  if (a.kind === 'heavy') {
    // второй, запаздывающий полумесяц тяжёлого удара
    ctx.globalAlpha = 0.28 * fade;
    crescent(ctx, o - 3, r + 6, tail - 0.25, head - 0.35, w * 1.1, 0);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  // тёмная подложка по краю: на снегу и в светлом небе дуга не растворяется
  ctx.globalAlpha = 0.3 * fade;
  ctx.fillStyle = look.shade;
  crescent(ctx, o, r, tail + (head - tail) * 0.2, head, w, 0.9);
  ctx.fill();
  // 2. тело: от прозрачного хвоста к плотной голове
  const tx = o + Math.cos(tail) * r;
  const ty = Math.sin(tail) * r;
  const hx = o + Math.cos(head) * r;
  const hy = Math.sin(head) * r;
  const grad = ctx.createLinearGradient(tx, ty, hx, hy);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.45, look.body);
  grad.addColorStop(1, look.body);
  ctx.globalAlpha = 0.9 * fade;
  ctx.fillStyle = grad;
  crescent(ctx, o, r, tail, head, w, 0);
  ctx.fill();
  // 3. режущая кромка — белая, по внешнему краю
  ctx.globalAlpha = fade;
  ctx.fillStyle = look.edge;
  crescent(ctx, o, r, tail + (head - tail) * 0.25, head, w * 0.32, 0);
  ctx.fill();
  // 4. скоростные дуги снаружи и внутри
  ctx.globalAlpha = 0.55 * fade;
  ctx.strokeStyle = look.body;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(o, 0, r + 3.5, tail + (head - tail) * 0.35, head - 0.08);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(o, 0, Math.max(2, r - w - 2.5), tail + (head - tail) * 0.5, head - 0.15);
  ctx.stroke();
  // 5. искра на острие, пока дуга летит
  if (g.k < 0.5) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - g.k * 2;
    ctx.fillStyle = look.glow;
    ctx.beginPath();
    ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(hx - 0.75, hy - 0.75, 1.5, 1.5);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

/** Выпад: узкое остриё света по ходу рывка, с хвостом-шлейфом. */
function drawThrust(ctx: CanvasRenderingContext2D, a: SlashAtk, box: Box, px: number, py: number): void {
  const k = Math.max(0, (a.t - 2) / 8);
  ctx.translate(snap(px), snap(py) + 1);
  if (a.facing < 0) ctx.scale(-1, 1);
  const len = (box.w + 6) * Math.min(1, 0.35 + k * 2);
  const half = 5 * (1 - k * 0.8);
  const spear = (l: number, h: number, back: number): void => {
    ctx.beginPath();
    ctx.moveTo(-back, 0);
    ctx.quadraticCurveTo(l * 0.35, -h, l, 0);
    ctx.quadraticCurveTo(l * 0.35, h, -back, 0);
    ctx.fill();
  };
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.4 * (1 - k * 0.7);
  ctx.fillStyle = '#3fc8ff';
  spear(len + 6, half + 4, 18);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1 - k * 0.6;
  ctx.fillStyle = '#c8f6ff';
  spear(len, half, 8);
  ctx.fillStyle = '#ffffff';
  spear(len - 3, half * 0.4, 2);
  // поперечные «кольца» скорости вдоль копья
  ctx.globalAlpha = 0.6 * (1 - k);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 0.7;
  for (let i = 1; i <= 2; i++) {
    const x = len * (0.25 + i * 0.22) - k * 10;
    ctx.beginPath();
    ctx.ellipse(x, 0, 1.2, half + 2 + i, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Где сейчас острие дуги (мир) — для искр. false, если дуги нет. */
export function slashTip(a: SlashAtk, box: Box, out: [number, number]): boolean {
  if (a.kind === 'thrust') return false;
  const g = geom(a, box);
  if (g.k <= 0 || g.k >= 0.5) return false;
  let x = g.o + Math.cos(g.head) * g.r;
  let y = Math.sin(g.head) * g.r;
  if (a.combo === 1 && a.kind !== 'heavy') y = -y;
  if (a.dir === 'up') [x, y] = [y, -x];
  else if (a.dir === 'down') [x, y] = [-y, x];
  else if (a.facing < 0) x = -x;
  out[0] = box.x + box.w / 2 + x;
  out[1] = box.y + box.h / 2 + y;
  return true;
}
