/** Экран амулетов: надеть/снять (ограниченные слоты). */
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import { amuletCatalog,COPPER_GLINT_ID,expeditionAmuletMode,isExpeditionAmuletId, usedSlots } from '../game/amulets';
import { navigate, UI } from './frame';
import type { Modal } from './modal';
import { drawDivider, drawFramed, drawHints, drawPanel, drawScrim, K, menuItem } from './kit';
import { drawIcon, icon } from './icons';
import {t} from './i18n';
import {phoneUI} from './phone-menu';
import {drawTeaPhoneRow,teaGearRow,teaTextScale} from './tea-phone';

export class AmuletView implements Modal {
  done = false;
  sel = 0;
  t = 0;
  constructor(readonly back: () => void) {}
  update(p: Play): void {
    this.t++;
    const owned = amuletCatalog(expeditionAmuletMode(p)).filter((a) => p.save.amulets.includes(a.id));
    if (owned.length === 0) {
      this.back();
      return;
    }
    const inp = p.input;
    this.sel = navigate(this.sel, owned.length, inp.pressed('up'), inp.pressed('down'));
    // «назад» и «удар» по умолчанию на одной клавише (X): здесь она уводит назад, а не снимает амулет
    const back = inp.pressed('back') || inp.pressed('pause');
    const ok = inp.pressed('confirm') || inp.pressed('jump') || (inp.pressed('attack') && !back);
    if (ok) {
      const a = owned[this.sel]!;
      const eq = p.save.equipped;
      // сердца считаются вместе с зерном граната: надел у самовара, будучи целым, — оно сразу полное
      const whole = p.hp >= p.maxHearts;
      if (eq.includes(a.id)) {
        eq.splice(eq.indexOf(a.id), 1);
        // сняли зерно граната — лишнее сердце уходит вместе с ним
        p.hp = Math.min(p.hp, p.maxHearts);
        sound.sfx('blip', 0.8);
      } else if (usedSlots(eq,expeditionAmuletMode(p)) + a.slots <= p.save.slotsMax) {
        eq.push(a.id);
        if (whole) p.hp = p.maxHearts;
        sound.sfx('equip');
      } else {
        sound.sfx('deny');
        p.toastMsg(a.id===COPPER_GLINT_ID?t('Не хватает ячеек. Сними что-нибудь.'):'Не хватает ячеек. Сними что-нибудь.', '#ff7aa0');
      }
    } else if (back) {
      p.input.consume();
      this.back();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    drawScrim(ctx, 0.7);
    const owned = amuletCatalog(expeditionAmuletMode(p)).filter((a) => p.save.amulets.includes(a.id));
    if(phoneUI()){
      const lang=p.game.settings.lang,used=usedSlots(p.save.equipped,expeditionAmuletMode(p));
      const word={ru:{slots:'Ячейки',on:'Надет',off:'Снят'},tg:{slots:'Ҷойҳо',on:'Пӯшида',off:'Гирифта'},en:{slots:'Slots',on:'Equipped',off:'Unequipped'}}[lang];
      drawPanel(ctx,10,8,VIEW_W-20,VIEW_H-16,{style:'glass',accent:K.gold,flat:true});
      drawText(ctx,t('Амулеты'),22,13,{color:K.sel,scale:1.8});
      drawText(ctx,word.slots+' '+used+'/'+p.save.slotsMax,314,15,{align:'right',color:UI.teal,scale:1.45});
      drawDivider(ctx,20,32,420);
      owned.forEach((a,i)=>{
        const on=p.save.equipped.includes(a.id);
        drawTeaPhoneRow(ctx,teaGearRow(owned.length,i),i,isExpeditionAmuletId(a.id)?t(a.name):a.name,i===this.sel,{
          icon:'amulet',accent:a.color,color:on?UI.teal:UI.text,suffix:(on?'+ ':'')+a.slots,suffixColor:on?UI.teal:UI.dim,desiredScale:1.5,
        });
      });
      const a=owned[this.sel];
      if(a){
        const on=p.save.equipped.includes(a.id),name=isExpeditionAmuletId(a.id)?t(a.name):a.name,desc=isExpeditionAmuletId(a.id)?t(a.desc):a.desc;
        drawDivider(ctx,20,219,440);
        drawText(ctx,name,24,222,{color:K.sel,scale:teaTextScale(name,285,1.5)});
        drawText(ctx,on?word.on:word.off,454,222,{align:'right',color:on?UI.teal:UI.dim,scale:1.4});
        const lines=wrapText(desc,420/1.4);
        lines.forEach((line,i)=>drawText(ctx,line,24,239+i*14,{color:UI.text,scale:teaTextScale(line,430,1.4)}));
      }
      return;
    }
    drawPanel(ctx, 30, 18, VIEW_W - 60, VIEW_H - 36, { title: 'Амулеты' });
    // ячейки: занятые светятся золотом
    const used = usedSlots(p.save.equipped,expeditionAmuletMode(p));
    drawText(ctx, 'Ячейки', 48, 30, { color: UI.dim });
    for (let i = 0; i < p.save.slotsMax; i++) drawIcon(ctx, i < used ? 'slotOn' : 'slotOff', 92 + i * 11, 35);
    drawText(ctx, `${used}/${p.save.slotsMax}`, 98 + p.save.slotsMax * 11, 30, { color: UI.teal });
    drawDivider(ctx, 40, 46, VIEW_W - 80);
    // длинный список сжимается, чтобы уместиться в рамку
    const compact=owned.length>15;
    const step = owned.length > 14 ? 11 : owned.length > 12 ? 13 : 15;
    owned.forEach((a, i) => {
      const on = p.save.equipped.includes(a.id);
      const y = (compact?50:54) + i * step;
      drawIcon(ctx, 'amulet', 58, y + 5, on ? { t: a.color, T: a.color } : { t: a.color, T: a.color, g: '#7a6a8a', G: '#3a2e4a' });
      menuItem(ctx, isExpeditionAmuletId(a.id)?t(a.name):a.name, 70, y, i === this.sel, { barW: 176, color: on ? UI.text : UI.dim, compactRow:compact });
      // цена в ячейках — точками справа
      for (let k = 0; k < a.slots; k++) {
        ctx.fillStyle = on ? K.sel : '#4a3e5a';
        ctx.fillRect(226 - k * 5, y + 4, 3, 3);
      }
      if (on) drawIcon(ctx, 'check', 238, y + 5);
    });
    // витрина выбранного
    const a = owned[this.sel];
    if (a) {
      const on = p.save.equipped.includes(a.id);
      const x = 262;
      drawPanel(ctx, x, 56, 176, 150, { style: 'glass', accent: a.color, flat: true });
      const ic = icon('amulet', { t: a.color, T: a.color });
      const bob = Math.round(Math.sin(this.t * 0.06) * 2);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = a.color;
      ctx.fillRect(x + 88 - 22, 66 + bob, 44, 44);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      drawFramed(ctx, ic, x + 88 - 16 - 1, 72 + bob, ic.width * 3, ic.height * 3, a.color);
      drawText(ctx, isExpeditionAmuletId(a.id)?t(a.name):a.name, x + 88, 116, { align: 'center', color: UI.sel });
      wrapText(isExpeditionAmuletId(a.id)?t(a.desc):a.desc, 160)
        .slice(0, 3)
        .forEach((l, i) => drawText(ctx, l, x + 88, 130 + i * 11, { align: 'center', color: UI.text }));
      drawText(ctx, `Ячеек: ${a.slots}`, x + 88, 168, { align: 'center', color: UI.dim });
      drawText(ctx, on ? 'Надет' : 'Снят', x + 88, 182, { align: 'center', color: on ? UI.teal : UI.dim });
    }
    drawHints(
      ctx,
      p.input,
      [
        ['confirm', 'надеть / снять'],
        ['back', 'назад'],
      ],
      // The seventeenth row reaches y=237; keep the keyboard legend beneath it.
      // At 18 items this layout will need scrolling, not a smaller touch target.
      owned.length===17?VIEW_H-30:VIEW_H - 42,
    );
  }
}
