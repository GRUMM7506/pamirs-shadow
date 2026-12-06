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
  if (p.banner) {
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
  if (p.toast) {
    const t = p.toast.t;
    const a = t < 10 ? t / 10 : t > 150 ? (180 - t) / 30 : 1;
    ctx.globalAlpha = Math.max(0, a);
    const w = textWidth(p.toast.text);
    ctx.fillStyle = 'rgba(7,4,13,0.75)';
    ctx.fillRect(VIEW_W / 2 - w / 2 - 8, VIEW_H - 44, w + 16, 17);
    drawText(ctx, p.toast.text, VIEW_W / 2, VIEW_H - 41, { align: 'center', color: p.toast.color });
    ctx.globalAlpha = 1;
  }
}
