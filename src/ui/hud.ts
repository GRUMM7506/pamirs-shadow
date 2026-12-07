/** HUD: сердца, свет, монеты, баннер зоны, подсказки. */
import { VIEW_H, VIEW_W } from '../config';
import { drawSprite } from '../gfx/atlas';
import { drawText, textWidth } from '../gfx/font';
import { fitToast, type ToastFit } from './toastfit';
import type { Play } from '../game/play';
import { formatTime } from '../game/completion';
import { breadLeft } from '../game/quests';
import { drawRooms } from './worldmap';
import { makeCanvas } from '../gfx/canvas';
import { bakeScale } from '../gfx/hd';
import { drawGlow } from '../gfx/light';

let bandCv: HTMLCanvasElement | null = null;
let bandK = 0;
/** Тёмная полоса под надписью: к краям экрана и по вертикали растворяется, а не обрывается. */
export function drawBand(ctx: CanvasRenderingContext2D, y: number, h: number, alpha: number, halfW = VIEW_W / 2, cx = VIEW_W / 2): void {
  const k = bakeScale();
  if (!bandCv || bandK !== k) {
    bandK = k;
    bandCv = makeCanvas(256 * k, 64 * k);
    const c = bandCv.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 256 * k, 0);
    g.addColorStop(0, 'rgba(5,2,10,0)');
    g.addColorStop(0.3, 'rgba(5,2,10,0.82)');
    g.addColorStop(0.7, 'rgba(5,2,10,0.82)');
    g.addColorStop(1, 'rgba(5,2,10,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256 * k, 64 * k);
    const v = c.createLinearGradient(0, 0, 0, 64 * k);
    v.addColorStop(0, 'rgba(0,0,0,1)');
    v.addColorStop(0.22, 'rgba(0,0,0,0)');
    v.addColorStop(0.78, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = v;
    c.fillRect(0, 0, 256 * k, 64 * k);
  }
  const a0 = ctx.globalAlpha;
  ctx.globalAlpha = a0 * alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bandCv, cx - halfW, y, halfW * 2, h);
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = a0;
}

/** Орнамент-линия: расходится от центра, ромб посередине, точки на концах. */
export function drawRule(ctx: CanvasRenderingContext2D, y: number, half: number, color: string): void {
  if (half < 2) return;
  const cx = VIEW_W / 2;
  ctx.fillStyle = color;
  const a0 = ctx.globalAlpha;
  ctx.fillRect(cx - half, y, half - 5, 1);
  ctx.fillRect(cx + 6, y, half - 5, 1);
  // ромб
  ctx.fillRect(cx, y - 2, 1, 5);
  ctx.fillRect(cx - 1, y - 1, 3, 3);
  ctx.fillRect(cx - 2, y, 5, 1);
  ctx.fillRect(cx - half - 3, y, 1, 1);
  ctx.fillRect(cx + half + 3, y, 1, 1);
  ctx.globalAlpha = a0 * 0.35;
  ctx.fillRect(cx - half * 1.3, y, half * 0.3 - 5, 1);
  ctx.fillRect(cx + half + 5, y, half * 0.3 - 5, 1);
  ctx.globalAlpha = a0;
}

/** Лепёшка: значок таймера поручения. */
function drawBread(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#7a4a1a';
  ctx.fillRect(x + 1, y, 7, 7);
  ctx.fillRect(x, y + 1, 9, 5);
  ctx.fillStyle = '#e8a850';
  ctx.fillRect(x + 1, y + 1, 7, 5);
  ctx.fillStyle = '#ffd890';
  ctx.fillRect(x + 2, y + 1, 4, 1);
  ctx.fillStyle = '#a8682a';
  ctx.fillRect(x + 4, y + 3, 1, 1);
  ctx.fillRect(x + 2, y + 4, 1, 1);
  ctx.fillRect(x + 6, y + 4, 1, 1);
}

const ease = (k: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);

/** Раскладка подсказки: считается раз на текст. */
const toastMemo = { text: '', left: 0, right: 0, fit: null as ToastFit | null };

/** Память HUD: прошлые значения, чтобы сердце «лопалось», а не просто гасло. */
const mem = { hp: -1, maxHp: 0, popI: -1, popT: 0, gain: false, light: 0, lightT: 0 };

export function drawHud(ctx: CanvasRenderingContext2D, p: Play): void {
  const s = p.save;
  const st = p.game.settings;
  const sc = st.uiScale;
  if (sc !== 1) {
    ctx.save();
    ctx.scale(sc, sc);
  }
  // сердца: потерянное вспыхивает и гаснет, вернувшееся — подпрыгивает
  if (mem.hp < 0 || mem.maxHp !== s.maxHp) {
    mem.hp = p.hp;
    mem.maxHp = s.maxHp;
  }
  if (p.hp !== mem.hp) {
    mem.gain = p.hp > mem.hp;
    mem.popI = mem.gain ? p.hp - 1 : p.hp;
    mem.popT = 22;
    mem.hp = p.hp;
  }
  if (mem.popT > 0) mem.popT--;
  const low = p.hp === 1 && s.maxHp > 1;
  for (let i = 0; i < s.maxHp; i++) {
    const full = p.hp >= i + 1;
    const hx = 8 + i * 10;
    let hy = 8;
    const pop = mem.popT > 0 && i === mem.popI ? mem.popT / 22 : 0;
    if (pop > 0 && mem.gain) hy -= Math.round(Math.sin(pop * Math.PI) * 3);
    // последнее сердце бьётся
    if (low && i === 0 && p.time % 72 < 8) hy -= 1;
    drawSprite(ctx, full ? 'ui_heart' : 'ui_heart_empty', hx, hy);
    if (pop > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = pop;
      drawGlow(ctx, mem.gain ? '#ffd0e0' : '#ff3d6b', hx + 4, hy + 4, 6 + (1 - pop) * (mem.gain ? 6 : 12));
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  // свет: полный заряд мягко светится
  if (p.light > mem.light + 0.001) mem.lightT = 14;
  mem.light = p.light;
  if (mem.lightT > 0) mem.lightT--;
  for (let i = 0; i < s.lightMax; i++) {
    const v = p.light - i;
    const ox = 8 + i * 9;
    if (v >= 1) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.35 + 0.1 * Math.sin(p.time * 0.08 + i) + (mem.lightT / 14) * 0.4;
      drawGlow(ctx, '#ffc24a', ox + 3.5, 23.5, 7);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    drawSprite(ctx, v >= 1 ? 'ui_orb' : 'ui_orb_empty', ox, 20);
    if (v > 0 && v < 1) {
      ctx.globalAlpha = v;
      drawSprite(ctx, 'ui_orb', ox, 20);
      ctx.globalAlpha = 1;
    }
  }
  // монеты
  drawSprite(ctx, 'ui_coin', 8, 31);
  drawText(ctx, String(s.coins), 17, 30, { color: '#ffe9a8' });
  // хардкор: напоминание, что жизнь одна
  if (p.permadeath) drawText(ctx, 'одна жизнь', 8, 42, { color: '#ff2a4a' });
  // горячие лепёшки: сколько ещё нести
  const hot = breadLeft(s);
  if (hot > 0) {
    const sec = Math.ceil(hot / 60);
    const hurry = sec <= 20 && Math.floor(s.time / 15) % 2 === 0;
    drawBread(ctx, 8, p.permadeath ? 54 : 43);
    drawText(ctx, `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 20, p.permadeath ? 53 : 42, { color: hurry ? '#ff5a3a' : '#ffb05a' });
  }
  if (sc !== 1) ctx.restore();
  if (st.minimap && !p.bossActive) drawMinimap(ctx, p);
  if (st.speedrunTimer || p.rush) {
    const f = s.time;
    const cs = Math.floor(((f % 60) / 60) * 100);
    drawText(ctx, `${formatTime(f)}.${String(cs).padStart(2, '0')}`, VIEW_W - 8, st.minimap ? 50 : 8, { align: 'right', color: '#9aff9a' });
  }

  // баннер зоны: полоса растворяется к краям, орнамент расходится от центра, название всплывает
  if (p.banner && !p.bossIntro) {
    const t = p.banner.t;
    const a = t < 30 ? t / 30 : t > 200 ? (240 - t) / 40 : 1;
    ctx.globalAlpha = Math.max(0, a);
    const w = textWidth(p.banner.title, 2);
    const half = (w / 2 + 26) * ease(t / 45);
    drawBand(ctx, 44, 64, 0.9, Math.min(VIEW_W / 2, w / 2 + 110));
    drawRule(ctx, 55, half, p.zone.accent);
    drawRule(ctx, 97, half, p.zone.accent);
    const rise = Math.round((1 - ease(t / 35)) * 5);
    drawText(ctx, p.banner.title, VIEW_W / 2, 62 + rise, { align: 'center', scale: 2, color: '#f4ecd8', outline: '#05020a' });
    ctx.globalAlpha = Math.max(0, a) * ease((t - 20) / 30);
    drawText(ctx, p.banner.sub, VIEW_W / 2, 84, { align: 'center', color: p.zone.accent });
    ctx.globalAlpha = 1;
  }
  drawBoss(ctx, p);
  drawVictory(ctx, p);
  // карточка поручения: внизу по центру, чтобы не спорить с подсказкой сверху
  if (p.questNote && !p.bossIntro && !p.bossActive) {
    const n = p.questNote;
    const a = n.t < 14 ? n.t / 14 : n.t > 180 ? (210 - n.t) / 30 : 1;
    ctx.globalAlpha = Math.max(0, a);
    const w = Math.max(textWidth(n.name, 1), textWidth(n.head, 1));
    const y = VIEW_H - 62;
    drawBand(ctx, y - 12, 48, 0.92, w / 2 + 70);
    drawRule(ctx, y - 3, (w / 2 + 18) * ease(n.t / 30), n.color);
    drawText(ctx, n.head, VIEW_W / 2, y + 3, { align: 'center', color: n.color });
    drawText(ctx, `«${n.name}»`, VIEW_W / 2, y + 15, { align: 'center', color: '#f4ecd8', outline: '#05020a' });
    ctx.globalAlpha = 1;
  }
  if (p.toast && !p.bossIntro) {
    const t = p.toast.t;
    const a = t < 10 ? t / 10 : t > 150 ? (180 - t) / 30 : 1;
    ctx.globalAlpha = Math.max(0, a);
    // сверху, между сердцами и мини-картой: длинный текст переносится, а не уходит под карту и за экран
    const left = (8 + s.maxHp * 10) * sc + 8;
    const right = st.minimap && !p.bossActive ? VIEW_W - 78 - (p.game.input.device === 'touch' ? 56 : 6) - 8 : VIEW_W - 10;
    if (toastMemo.text !== p.toast.text || toastMemo.left !== left || toastMemo.right !== right) {
      toastMemo.text = p.toast.text;
      toastMemo.left = left;
      toastMemo.right = right;
      toastMemo.fit = fitToast(p.toast.text, left, right);
    }
    const fit = toastMemo.fit!;
    drawBand(ctx, fit.y - 5, 27 + (fit.lines.length - 1) * 11, 1, fit.w / 2 + 46, fit.cx);
    const color = p.toast.color;
    fit.lines.forEach((l, i) => drawText(ctx, l, fit.cx, fit.y + 3 + i * 11, { align: 'center', color, outline: '#05020a' }));
    ctx.globalAlpha = 1;
  }
}

interface BossLike {
  hp: number;
  maxHp: number;
  title: string;
  color: string;
  awake: boolean;
  introT: number;
  dyingT: number;
}

/** Карточка победы: тонкие золотые линии расходятся, имя стража, «печать снята». */
function drawVictory(ctx: CanvasRenderingContext2D, p: Play): void {
  const v = p.victory;
  if (!v || v.t < 20) return;
  const t = v.t - 20;
  const a = Math.min(1, t / 25) * Math.min(1, (240 - t) / 30);
  if (a <= 0) return;
  const y = 92;
  const open = Math.min(1, t / 30);
  const half = Math.round(150 * (1 - Math.pow(1 - open, 3)));
  ctx.globalAlpha = a;
  drawBand(ctx, y - 18, 76, 0.95);
  drawRule(ctx, y - 6, half, '#ffd46b');
  drawRule(ctx, y + 45, half, '#ffd46b');
  drawText(ctx, v.head ?? 'Страж повержен', VIEW_W / 2, y, { align: 'center', color: '#ffd46b' });
  drawText(ctx, v.title, VIEW_W / 2, y + 14, { align: 'center', scale: 2, color: '#f4ecd8', outline: '#05020a' });
  ctx.globalAlpha = 1;
}

let shownHp = 0;
function drawBoss(ctx: CanvasRenderingContext2D, p: Play): void {
  const b = p.bossActive as unknown as BossLike | null;
  // карточка-интро: кинематографичные полосы и имя
  if (p.bossIntro) {
    const t = p.bossIntro.t;
    const k = t < 20 ? t / 20 : t > 130 ? (150 - t) / 20 : 1;
    const bar = Math.round(28 * k);
    ctx.fillStyle = '#05020a';
    ctx.fillRect(0, 0, VIEW_W, bar);
    ctx.fillRect(0, VIEW_H - bar, VIEW_W, bar);
    if (t > 15) {
      const a = Math.min(1, (t - 15) / 20) * Math.min(1, (150 - t) / 20);
      ctx.globalAlpha = Math.max(0, a);
      const slide = Math.round((1 - Math.min(1, (t - 15) / 25)) * 30);
      drawBand(ctx, VIEW_H - 102, 66, 0.9, VIEW_W * 0.75);
      ctx.fillStyle = p.bossIntro.color;
      ctx.fillRect(40 - slide, VIEW_H - 50, 150 + slide * 2, 1);
      ctx.fillRect(38 - slide, VIEW_H - 51, 3, 3);
      drawText(ctx, p.bossIntro.sub, 40 - slide, VIEW_H - 86, { color: p.bossIntro.color });
      drawText(ctx, p.bossIntro.title, 40 + slide, VIEW_H - 74, { scale: 2, color: '#f4ecd8', outline: '#05020a' });
      ctx.globalAlpha = 1;
    }
  }
  if (!b || !b.awake || b.introT > 0 || p.bossIntro) {
    if (!b) shownHp = 0;
    return;
  }
  const f = Math.max(0, b.hp / b.maxHp);
  if (shownHp < f || shownHp === 0) shownHp = f;
  shownHp += (f - shownHp) * 0.06;
  const w = 220;
  const x = Math.round(VIEW_W / 2 - w / 2);
  const y = VIEW_H - 18;
  const a = b.dyingT > 0 ? Math.max(0, 1 - b.dyingT / 60) : 1;
  ctx.globalAlpha = a;
  const tw = textWidth(b.title);
  drawBand(ctx, y - 19, 22, 0.9, tw / 2 + 40);
  drawText(ctx, b.title, VIEW_W / 2, y - 12, { align: 'center', color: '#f4ecd8', outline: '#05020a' });
  ctx.fillStyle = '#0a0612';
  ctx.fillRect(x - 2, y - 2, w + 4, 8);
  ctx.fillStyle = '#3a1a2a';
  ctx.fillRect(x, y, w, 4);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x, y, Math.round(w * shownHp), 4);
  ctx.fillStyle = b.color;
  ctx.fillRect(x, y, Math.round(w * f), 4);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, Math.round(w * f), 1);
  ctx.globalAlpha = 1;
}

function drawMinimap(ctx: CanvasRenderingContext2D, p: Play): void {
  const w = 78;
  const h = 44;
  const x = VIEW_W - w - (p.game.input.device === 'touch' ? 56 : 6);
  const y = 6;
  const cw = 12;
  const ch = 8;
  ctx.fillStyle = 'rgba(7,4,13,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x + 1, y + 1, w - 2, h - 2);
  ctx.clip();
  const d = p.def;
  const pcx = d.x + (p.player.cx / p.map.pw) * d.w;
  const pcy = d.y + (p.player.cy / p.map.ph) * d.h;
  drawRooms(ctx, p, Math.round(x + w / 2 - pcx * cw), Math.round(y + h / 2 - pcy * ch), cw, ch, p.time, false);
  ctx.restore();
  ctx.fillStyle = 'rgba(216,168,74,0.5)';
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
}
