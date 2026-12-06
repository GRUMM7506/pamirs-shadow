/** HUD: сердца, свет, монеты, баннер зоны, подсказки. */
import { VIEW_H, VIEW_W } from '../config';
import { drawSprite } from '../gfx/atlas';
import { drawText, textWidth } from '../gfx/font';
import type { Play } from '../game/play';

export function drawHud(ctx: CanvasRenderingContext2D, p: Play): void {
  const s = p.save;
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
  if (p.toast && !p.bossIntro) {
    const t = p.toast.t;
    const a = t < 10 ? t / 10 : t > 150 ? (180 - t) / 30 : 1;
    ctx.globalAlpha = Math.max(0, a);
    const w = textWidth(p.toast.text);
    ctx.fillStyle = 'rgba(7,4,13,0.75)';
    const ty = p.bossActive ? VIEW_H - 62 : VIEW_H - 44;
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
