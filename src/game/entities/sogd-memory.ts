import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { Entity } from '../entity';
import type { Play } from '../play';

const PANELS = {
  edict: { flag: 'sogd_edict:open', title: 'ПРИКАЗ', mark: 'ВСЕ ВЫШЛИ', line: 'Под печатью проступает приказ: «Западные ворота закрыть. Записать: все вышли».' },
  cloth: { flag: 'sogd_cloth:open', title: 'ПОЛОТНО', mark: 'МЫ ОСТАЛИСЬ', line: 'На полотне: «Нас заперли с этой стороны». Под строкой — имена, вышитые разными руками.' },
  names: { flag: 'sogd_public:open', title: 'ЗАЛ ИМЁН', mark: 'ИМЕНА ВЕРНУЛИСЬ', line: 'В зале проступают имена. Дарья: «Вот имя матери. Ворота открой. А её дверь оставь закрытой».' },
} as const;

export type SogdPanel = keyof typeof PANELS;

/** Свет возвращает изображение на стену; уже открытая память видна после загрузки. */
export class SogdMemory extends Entity {
  private revealed: boolean;
  private heard = false;

  constructor(p: Play, tx: number, ty: number, readonly panel: SogdPanel) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.revealed = this.isRevealed(p);
  }

  private isRevealed(p: Play): boolean {
    return !!p.save.flags[PANELS[this.panel].flag];
  }

  override update(p: Play): void {
    if (!this.isRevealed(p)) return;
    if (!this.revealed) {
      this.revealed = true;
      p.autosave();
    }
    if (this.heard || p.modal || Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) > 112) return;
    this.heard = true;
    p.toastMsg(PANELS[this.panel].line, '#f3d19c');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const lit = this.isRevealed(p);
    if (this.panel === 'cloth') y += 64;
    const frame = this.panel === 'cloth' ? '#854661' : '#784e47';
    const gold = lit ? '#f1ce91' : '#8e7378';
    ctx.fillStyle = '#242038';
    ctx.fillRect(x - 39, y - 41, 94, 35);
    ctx.fillStyle = frame;
    ctx.fillRect(x - 37, y - 39, 90, 31);
    ctx.fillStyle = '#3a2639';
    ctx.fillRect(x - 33, y - 36, 82, 24);
    ctx.fillStyle = gold;
    for (let i = -33; i < 49; i += 8) {
      ctx.fillRect(x + i, y - 39, 3, 2);
      ctx.fillRect(x + i + 3, y - 11, 3, 2);
    }
    const data = PANELS[this.panel];
    drawText(ctx, data.title, x + 8, y - 34, { align: 'center', color: '#d2aaa2', shadow: null });
    drawText(ctx, lit ? data.mark : '···', x + 8, y - 23, { align: 'center', color: gold, shadow: null });
    if (this.panel !== 'names') return;
    // Дверь, у которой Дарья остаётся после оглашения, не открывается вместе с решёткой.
    ctx.fillStyle = '#372735';
    ctx.fillRect(x - 83, y - 19, 27, 35);
    ctx.fillStyle = '#573541';
    ctx.fillRect(x - 79, y - 15, 19, 31);
    ctx.fillStyle = '#2a202e';
    ctx.fillRect(x - 82, y + 3, 25, 4);
    ctx.fillStyle = '#c9a277';
    ctx.fillRect(x - 64, y - 1, 2, 3);
    const dx = x + (lit ? -55 : -99);
    ctx.fillStyle = '#8c5369';
    ctx.fillRect(dx, y, 8, 16);
    ctx.fillStyle = '#c78280';
    ctx.fillRect(dx + 1, y - 8, 7, 9);
    ctx.fillStyle = '#e9bb8f';
    ctx.fillRect(dx + (lit ? 1 : 4), y - 4, 3, 5);
  }

  override lights(p: Play): void {
    if (this.isRevealed(p)) p.lightLayer.add(this.cx, this.y + (this.panel === 'cloth' ? 37 : -27), 49, '#e0a477', 0.47, 0.06);
  }
}
