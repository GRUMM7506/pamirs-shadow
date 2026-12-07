/** HUD: сердца, свет, монеты, баннер зоны, подсказки. */
import { VIEW_H, VIEW_W } from '../config';
import { drawSprite } from '../gfx/atlas';
import { drawText, textWidth } from '../gfx/font';
import type { Play } from '../game/play';
import { formatTime } from '../game/completion';
import { drawRooms } from './worldmap';

export function drawHud(ctx: CanvasRenderingContext2D, p: Play): void {
  const s = p.save;
  const st = p.game.settings;
  const sc = st.uiScale;
  if (sc !== 1) {
    ctx.save();
    ctx.scale(sc, sc);
  }
  // сердца
  for (let i = 0; i < s.maxHp; i++) {
    const full = p.hp >= i + 1;
    drawSprite(ctx, full ? 'ui_heart' : 'ui_heart_empty', 8 + i * 10, 8);
  }
  // свет
  for (let i = 0; i < s.lightMax; i++) {
    const v = p.light - i;
    drawSprite(ctx, v >= 1 ? 'ui_orb' : 'ui_orb_empty', 8 + i * 9, 20);
    if (v > 0 && v < 1) {
      ctx.globalAlpha = v;
      drawSprite(ctx, 'ui_orb', 8 + i * 9, 20);
      ctx.globalAlpha = 1;
    }
  }
  // монеты
  drawSprite(ctx, 'ui_coin', 8, 31);
  drawText(ctx, String(s.coins), 17, 30, { color: '#ffe9a8' });
  if (sc !== 1) ctx.restore();
  if (st.minimap && !p.bossActive) drawMinimap(ctx, p);
  if (st.speedrunTimer || p.rush) {
    const f = s.time;
    const cs = Math.floor(((f % 60) / 60) * 100);
    drawText(ctx, `${formatTime(f)}.${String(cs).padStart(2, '0')}`, VIEW_W - 8, st.minimap ? 50 : 8, { align: 'right', color: '#9aff9a' });
  }

  // баннер зоны
  if (p.banner && !p.bossIntro) {
    const t = p.banner.t;
    const a = t < 30 ? t / 30 : t > 200 ? (240 - t) / 40 : 1;
    ctx.globalAlpha = Math.max(0, a);
    const w = textWidth(p.banner.title, 2);
    ctx.fillStyle = 'rgba(7,4,13,0.6)';
    ctx.fillRect(VIEW_W / 2 - w / 2 - 16, 54, w + 32, 44);
    ctx.fillStyle = p.zone.accent;
    ctx.fillRect(VIEW_W / 2 - w / 2 - 16, 54, w + 32, 1);
    ctx.fillRect(VIEW_W / 2 - w / 2 - 16, 97, w + 32, 1);
    drawText(ctx, p.banner.title, VIEW_W / 2, 60, { align: 'center', scale: 2, color: '#f4ecd8' });
    drawText(ctx, p.banner.sub, VIEW_W / 2, 84, { align: 'center', color: p.zone.accent });
    ctx.globalAlpha = 1;
  }
  drawBoss(ctx, p);
  drawVictory(ctx, p);
  if (p.toast && !p.bossIntro) {
    const t = p.toast.t;
    const a = t < 10 ? t / 10 : t > 150 ? (180 - t) / 30 : 1;
    ctx.globalAlpha = Math.max(0, a);
    const w = textWidth(p.toast.text);
    ctx.fillStyle = 'rgba(7,4,13,0.75)';
    // сверху по центру: не закрывает пол арены и героя
    const ty = 12;
    ctx.fillRect(VIEW_W / 2 - w / 2 - 8, ty, w + 16, 17);
    drawText(ctx, p.toast.text, VIEW_W / 2, ty + 3, { align: 'center', color: p.toast.color });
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
  ctx.globalAlpha = a * 0.6;
  ctx.fillStyle = '#05020a';
  ctx.fillRect(0, y - 6, VIEW_W, 52);
  ctx.globalAlpha = a;
  ctx.fillStyle = '#ffd46b';
  ctx.fillRect(VIEW_W / 2 - half, y - 6, half * 2, 1);
  ctx.fillRect(VIEW_W / 2 - half, y + 45, half * 2, 1);
  ctx.fillStyle = v.color;
  ctx.fillRect(VIEW_W / 2 - 2, y - 8, 5, 5);
  ctx.fillRect(VIEW_W / 2 - 2, y + 43, 5, 5);
  drawText(ctx, 'Страж повержен', VIEW_W / 2, y, { align: 'center', color: '#ffd46b' });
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
      ctx.fillStyle = 'rgba(7,4,13,0.55)';
      ctx.fillRect(0, VIEW_H - 92, VIEW_W, 46);
      ctx.fillStyle = p.bossIntro.color;
      ctx.fillRect(0, VIEW_H - 92, VIEW_W, 1);
      ctx.fillRect(0, VIEW_H - 47, VIEW_W, 1);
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
  ctx.fillStyle = 'rgba(7,4,13,0.7)';
  ctx.fillRect(VIEW_W / 2 - tw / 2 - 6, y - 14, tw + 12, 12);
  drawText(ctx, b.title, VIEW_W / 2, y - 12, { align: 'center', color: '#f4ecd8' });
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
  const w = 72;
  const h = 40;
  const x = VIEW_W - w - (p.game.input.device === 'touch' ? 56 : 6);
  const y = 6;
  const cw = 10;
  const ch = 6;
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
