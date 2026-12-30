import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { frameIndex, NPC_CX, NPC_FY, npcSprite, type NpcSprite } from '../../gfx/npcsprites';
import type { FaceDef } from '../../gfx/portraits';
import { FinaleChoice } from '../../ui/finale-choice';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { isPriceEnding, priceEndingPending, PRICE_FINALE } from '../price-ending';
import { prompt } from './items';

// Хранитель Хисора, не его тёзка из Ашта. Лицо появляется только после боя.
export const KEEPER_FACE: FaceDef = {
  skin: '#bc886b', hair: '#9ea3b5', eyes: '#333044', hat: 'hood',
  hatColor: '#514657', hatColor2: '#b89980', beard: 'short', beardColor: '#c0b7b4',
  cloth: '#665267', cloth2: '#bb986d', old: true,
};

/** Как у малого затвора: поток виден, но наружу через обод не проходит. */
function heldVoices(ctx: CanvasRenderingContext2D, cx: number, cy: number, tick: number): void {
  ctx.fillStyle = '#292239';
  ctx.beginPath();
  ctx.arc(cx, cy, 17.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4 + 0.15 * Math.sin(tick / 22 + i);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const t = ((tick + i * 7) % 46) / 46;
    // Едва коснувшись кромки, голоса поворачивают назад, а не вылетают наружу.
    const radius = 4 + 12 * Math.sin(t * Math.PI);
    ctx.strokeStyle = t > 0.38 && t < 0.63 ? '#f0c3db' : '#af7da8';
    ctx.beginPath();
    ctx.moveTo(cx + dx * (radius - 5) - dy * 2, cy + dy * (radius - 5) + dx * 2);
    ctx.quadraticCurveTo(cx + dx * (radius - 1), cy + dy * (radius - 1),
      cx + dx * radius + dy, cy + dy * radius - dx);
    ctx.stroke();
  }
}

function actor(ctx: CanvasRenderingContext2D, sprite: NpcSprite, x: number, y: number,
  direction: 1 | -1, tick: number, leaning: boolean): void {
  const frame = frameIndex(+leaning, Math.floor(tick / 23) % 2, Number(tick % 143 >= 137), 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(direction, 1);
  ctx.drawImage(sprite.frames[frame]!, -NPC_CX, -NPC_FY);
  ctx.restore();
}

/** После боя Сафар и Хуршед остаются у обода; сохранённый исход меняет эту сцену. */
export class FinaleKeeper extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 40;
  }

  override update(p: Play): void {
    if (p.rush || p.modal || p.endingT || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (priceEndingPending(p.save)) p.modal = new FinaleChoice();
    else if (isPriceEnding(p.save.ending)) p.replayPriceEnding();
  }

  protected voicesPending(p:Play):boolean {
    return priceEndingPending(p.save);
  }

  protected keeperHint(p:Play):string|undefined {
    if (!p.endingT&&!p.modal&&this.near(p))return isPriceEnding(p.save.ending)?'Повторить эпилог':'Подойти к Сафару';
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const end = p.save.ending;
    const bright = end === 'dawn';
    const closed = end === 'defer';
    const accent = bright ? '#f9d698' : closed ? '#977783' : '#c9ac83';
    const cx = x + 8, cy = y - 40, base = y + 16;
    ctx.save();
    // Обод врезан в нишу, два каменных устоя опираются на тот же пол, что и герои.
    ctx.beginPath();
    ctx.moveTo(cx - 29, base); ctx.lineTo(cx - 29, cy - 13);
    ctx.lineTo(cx - 22, cy - 24); ctx.lineTo(cx - 11, cy - 31);
    ctx.lineTo(cx + 11, cy - 31); ctx.lineTo(cx + 22, cy - 24);
    ctx.lineTo(cx + 29, cy - 13); ctx.lineTo(cx + 29, base);
    ctx.closePath();
    ctx.fillStyle = '#282132'; ctx.fill();
    ctx.strokeStyle = '#64505a'; ctx.lineWidth = 2; ctx.stroke();
    for (const side of [-1, 1]) {
      const pier = cx + side * 24;
      ctx.fillStyle = '#45313d';
      ctx.fillRect(pier - 3, cy - 9, 6, base - cy + 5);
      ctx.fillStyle = '#89645c';
      ctx.fillRect(pier - 1, cy + 7, 2, 30);
      ctx.fillRect(pier - 4, base - 5, 8, 3);
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.strokeStyle = '#79616c'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.stroke();
    if (this.voicesPending(p)) {
      heldVoices(ctx, cx, cy, p.roomTime);
    } else if (closed) {
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#514159'; ctx.fill();
      ctx.strokeStyle = '#755b71'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = '#98778a';
      ctx.fillRect(cx - 1, cy - 11, 2, 22);
      ctx.fillRect(cx - 9, cy - 1, 18, 2);
    } else {
      const flames = bright ? [-15, -5, 6, 16] : [0];
      for (let i = 0; i < flames.length; i++) {
        const fx = cx + flames[i]!, fy = cy + 5;
        const h = 9 + Math.round(Math.sin(p.roomTime * 0.12 + i) * 3);
        ctx.beginPath();
        ctx.moveTo(fx, fy - h); ctx.lineTo(fx + 3, fy - 3);
        ctx.lineTo(fx + 1, fy + 1); ctx.lineTo(fx - 2, fy);
        ctx.lineTo(fx - 3, fy - 3); ctx.closePath();
        ctx.fillStyle = accent; ctx.fill();
        ctx.fillStyle = '#fff0d0';
        ctx.fillRect(fx, fy - 4, 1, 4);
      }
    }
    ctx.restore();
    actor(ctx, npcSprite('hisor_bobo', NPCS.bobo!.face), x + (end === 'duty' ? 24 : -42),
      base, end === 'duty' ? -1 : 1, p.roomTime, end === 'duty');
    actor(ctx, npcSprite('hisor_final_keeper', KEEPER_FACE), x + (bright ? 65 : 51),
      base, -1, p.roomTime + 37, closed || !end);
    if (isPriceEnding(end)) drawText(ctx, PRICE_FINALE[end].name, x + 8, y - 85, { align: 'center', color: accent, shadow: null });
    const hint=this.keeperHint(p);
    if(hint)prompt(p,x+8,y-103,hint);
  }

  override lights(p: Play): void {
    const end = p.save.ending;
    if (end !== 'defer') p.lightLayer.add(this.cx, this.y - 40, end === 'dawn' ? 116 : 55, '#efbb7c', end === 'dawn' ? 0.66 : 0.32);
  }
}
