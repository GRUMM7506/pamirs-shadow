import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawStoryProp } from '../../gfx/story-props';
import { DialogModal } from '../../ui/dialog';
import { expedition, atlas } from '../../world/expedition-mode';
import { isAuthoredExpeditionPier } from '../../world/expedition-diver';
import { expeditionFloodStandLines, readFloodNames } from '../../story/expedition-flood-record';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

/** Журнал на аварийной полке и стенд, который меняется после его возвращения. */
export class FloodRecord extends Entity {
  constructor(tx: number, ty: number, readonly display: boolean, private readonly authoredPickup?: (p: Play) => boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 16;
    this.h = 16;
  }

  override onTouch(p: Play): void {
    if (this.display || p.save.flags['qi:flood_record'] || (this.authoredPickup && !this.authoredPickup(p))) return;
    p.save.flags['qi:flood_record'] = 1;
    if (this.authoredPickup) {
      const lang = p.game.settings.lang;
      const [head, name, text] = lang === 'tg'
        ? ['Дафтари обхезӣ ёфт шуд', 'Сатри нӯҳум', 'Дар сатри хатзада номи Ситораро дидӣ. Дафтарро ба ӯ дар Бандар баргардон.']
        : lang === 'en' ? ['Flood ledger found', 'The Ninth Line', 'Sitora’s name is on the crossed-out line. Bring the ledger to her at the Pier.']
          : ['Найден журнал разлива', 'Девятая строка', 'В зачёркнутой строке имя Ситоры. Отнеси журнал ей на Пирс.'];
      p.questNote = { head, name, color: '#ffd46b', t: 0 };
      p.toastMsg(text, '#ffd46b');
      sound.sfx('chest');
      p.autosave();
      return;
    }
    p.questNote = { head: 'Найден журнал разлива', name: 'Девятая строка', color: '#ffd46b', t: 0 };
    p.toastMsg('Девятая строка зачёркнута. Под красной ниткой имя Ситоры. Отнеси журнал на Пирс.', '#ffd46b');
    sound.sfx('chest');
    p.autosave();
  }

  private onExpeditionPier(p: Play): boolean {
    return expedition && !atlas && !!p.def && isAuthoredExpeditionPier(p.def);
  }

  private withinReadingRange(p: Play): boolean {
    return Math.abs(p.player.cx - this.cx) <= 28 && Math.abs(p.player.cy - this.cy) <= 28;
  }

  override update(p: Play): void {
    if (!this.display || !p.save.flags.lake_names_restored || p.modal) return;
    if (!this.withinReadingRange(p) || !p.input.pressed('up')) return;
    p.input.consume();
    p.modal = new DialogModal(this.onExpeditionPier(p) ? expeditionFloodStandLines() : [
      { who: 'hero', text: 'Спасены девять человек. Последней вынесли Ситору, семь лет. На полях другим почерком — «Меҳринисо ждала у окна».' },
      { who: 'hero', text: 'Зачёркнутое имя вписано заново. К бумаге привязана сухая веточка тутовника.' },
    ]);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.display && p.save.flags['qi:flood_record']) return;
    const restored = !!p.save.flags.lake_names_restored;
    if (this.display) {
      drawStoryProp(ctx, 'floodStand', x + 8, y + 16, Number(restored));
      if (restored && (this.onExpeditionPier(p) ? this.withinReadingRange(p) : Math.abs(p.player.cx - this.cx) < 28)) {
        prompt(p, x + 3, y - 23, this.onExpeditionPier(p) ? readFloodNames() : 'Прочитать имена');
      }
      return;
    }
    drawStoryProp(ctx, 'floodBook', x + 8, y + 16);
  }

  override lights(p: Play): void {
    if (this.display && p.save.flags.lake_names_restored) p.lightLayer.add(this.cx, this.y, 42, '#ffd49a', 0.5);
  }
}
