import { UI_W } from '../config';
import type { Play } from '../game/play';
import { drawText, wrapText } from '../gfx/font';
import { local } from '../story/lost-address';
import { navigate } from './frame';
import { drawHints, drawPanel, drawScrim, menuItem } from './kit';
import { okOrBack, type Modal } from './modal';
import { lastTap } from './taps';

const margin = 42;
const width = UI_W - 2 * margin;
const tr = local;
const rows = () => [
  tr('Приказ отменён', 'Фармон бекор шуд', 'Order cancelled'),
  tr('Смена принята', 'Навбат қабул шуд', 'Relief arrived'),
  tr('Сменщик назначен', 'Ивазкунанда таъйин шуд', 'Relief assigned'),
  tr('Отложить перо', 'Қаламро гузоштан', 'Put down the pen'),
];

// No flag for opening the spread, trying a wording, or cancelling. A half-written
// entry is not testimony and should not survive a reload.
export class HisorLedgerEntry implements Modal {
  done = false;
  readonly quietHud = true;
  selected = 0;
  private feedback = '';
  constructor(private readonly accept: () => void) {}

  update(p: Play): void {
    const input = p.input;
    const action = okOrBack(input, true);
    if (action === 'back') { this.done = true; input.consume(); return; }
    const next=navigate(this.selected,4,input.pressed('up'),input.pressed('down'));
    // A rejected interpretation's evidence belongs to that row, not to
    // a different highlighted entry (including queued touch navigation).
    if(next!==this.selected){this.selected=next;this.feedback='';}
    if (action !== 'ok') return;
    input.consume();
    if (this.selected === 3) { this.done = true; return; }
    if (this.selected === 2) { this.done = true; this.accept(); return; }
    this.feedback = this.selected === 0
      ? tr('Отмена? Печать цела. Под ней нет зачёркнутых строк.',
        'Бекор шуд? Муҳр бутун аст. Зери он сатре хат зада нашудааст.',
        'Cancelled? The seal is intact. No line was struck out.')
      : tr('Прибыл? В графе приёма нет подписи, время тоже не указано.',
        'Омад? Дар сутуни қабул имзо нест, вақт ҳам сабт нашудааст.',
        'Arrived? The arrivals column has neither a signature nor a time.');
  }

  render(ctx: CanvasRenderingContext2D, p: Play): void {
    drawScrim(ctx, .84);
    drawPanel(ctx, 20, 13, UI_W - 40, 244, {
      title: tr('Архив Хисора', 'Бойгонии Ҳисор', 'Hisor archive'),
    });
    const lines = (s: string, x: number, y: number, w: number, color: string) =>
      wrapText(s, w).forEach((v,i) => drawText(ctx,v,x,y+i*11,{color}));
    const half = Math.floor((width-12)/2);
    const slip = (x:number, title:string, value:string) => {
      ctx.fillStyle='#433843';ctx.fillRect(x,32,half,48);
      ctx.fillStyle='#bba17d';ctx.fillRect(x,32,2,48);
      lines(title,x+8,38,half-16,'#f2c88f');
      lines(value,x+8,53,half-16,'#f6e9cb');
    };
    slip(margin,tr('ПРИКАЗ','ФАРМОН','ORDER'),
      tr('Сменщику заступить. Печать цела.','Навбатдор ба посгоҳ ояд. Муҳр бутун аст.','Relief to report for duty. Seal intact.'));
    slip(margin+half+12,tr('КНИГА ПРИЁМА','КИТОБИ ҚАБУЛ','ARRIVALS'),
      tr('Время: __   Подпись: __','Вақт: __   Имзо: __','Time: __   Signature: __'));
    lines(tr('Какую запись подтверждают книги?', 'Китобҳо кадом сабтро тасдиқ мекунанд?', 'Which entry do the records support?'),
      margin,88,width,'#fff1d7');
    rows().forEach((v,i)=>{
      const x=margin+12,y=108+22*i;
      menuItem(ctx,v,x,y,this.selected===i,{barW:width,twoStep:false,key:'hisor-ledger-entry'});
      // Match the width of the visible row, not the localized label's width.
      // preciseY makes the 22px rows adjacent without hitTap's normal padding.
      const tap=lastTap();
      if(tap)Object.assign(tap,{x0:x-14,x1:x-14+width,y0:y-5,y1:y+17,preciseY:true});
    });
    // Route hints/help are requested explicitly from Pause. The table
    // itself presents the source documents, not an automatic conclusion.
    // Explain a rejected inscription only after the player tries it.
    if(this.feedback)lines(this.feedback,margin,199,width,'#e9d8b6');
    drawHints(ctx,p.input,[['confirm',tr('Записать','Сабт','Enter')],['back',tr('Отложить','Бастан','Put down')]],237);
  }
}
