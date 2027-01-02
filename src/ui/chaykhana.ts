import {RIM_NEON_END_ROOM,isAuthoredRimNeonEnd} from '../world/neon-rim-end-route';
import {RIM_CLOUD_END_ROOM,isAuthoredRimCloudEnd} from '../world/cloud-rim-end-route';
import {RIM_RIVER_END_ROOM,isAuthoredRimRiverEnd} from '../world/river-rim-end-route';
import {RIM_WIND_END_ROOM,isAuthoredRimWindEnd} from '../world/wind-rim-end-route';
import {CAMP_REST_WORDS} from '../story/expedition-pamir-camp';
import {SHARIF_ARCH_ROOM,isAuthoredSharifArch} from '../world/sharif-arch-route';
import {isAuthoredRestCamp} from '../world/pamir-camp-rest';
import {atlas,expedition} from '../world/expedition-mode';
/** Меню чайханы: амулеты, дорога к другой чайхане, встать. */
import { UI_W as VIEW_W } from '../config';
import { drawText, textWidth } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import type { SavePoint } from '../game/entities/items';
import { navigate } from './frame';
import { drawPanel, K, menuItem } from './kit';
import { drawIcon, type IconName } from './icons';
import { okOrBack, type Modal } from './modal';
import { TravelView } from './travel';
import { phoneUI } from './phone-menu';
import { drawTeaPhoneRow,teaMenuBox,teaMenuRow } from './tea-phone';
import { travelStops } from './worldmap';

export class ChaykhanaMenu implements Modal {
  done = false;
  sel = 0;
  t = 0;
  constructor(readonly sp: SavePoint) {}
  items(p: Play): string[] {
    const out = ['Отдохнуть ещё'];
    if (p.save.amulets.length > 0) out.unshift('Амулеты');
    // дорога открывается, когда есть куда ехать
    if (travelStops(p.save.visited, p.save.flags, p.save.bosses, p.save.abilities, p.save.collected).length > 1) out.push('В путь');
    out.push('Встать');
    return out;
  }
  private localMenu(p:Play) {
    if(!expedition||atlas||p.rush)return null;
    return (this.sp.saveId==='p_camp'&&isAuthoredRestCamp(p.def)||this.sp.saveId===SHARIF_ARCH_ROOM&&isAuthoredSharifArch(p.def)||this.sp.saveId===RIM_WIND_END_ROOM&&isAuthoredRimWindEnd(p.def)||this.sp.saveId===RIM_RIVER_END_ROOM&&isAuthoredRimRiverEnd(p.def)||this.sp.saveId===RIM_CLOUD_END_ROOM&&isAuthoredRimCloudEnd(p.def)||this.sp.saveId===RIM_NEON_END_ROOM&&isAuthoredRimNeonEnd(p.def))
      ? CAMP_REST_WORDS[p.game.settings.lang] : null;
  }
  update(p: Play): void {
    this.t++;
    const items = this.items(p);
    const inp = p.input;
    const ns = navigate(this.sel, items.length, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) {
      this.sel = ns;
      sound.sfx('blip', 1.2, 0.3);
    }
    if (this.t < 10) return;
    const act = okOrBack(inp);
    if (act === 'ok') {
      const it = items[this.sel];
      sound.sfx('menu');
      if (it === 'Амулеты') {
        void import('./amuletsview').then((m) => {
          p.modal = new m.AmuletView(() => {
            p.modal = this;
          });
        });
      } else if (it === 'В путь') {
        p.modal = new TravelView(p, () => {
          p.modal = this;
        },this.localMenu(p)??(phoneUI()?CAMP_REST_WORDS[p.game.settings.lang]:null));
      } else if (it === 'Встать') {
        this.done = true;
        this.sp.standUp(p);
        p.input.consume();
      } else {
        this.done = true;
        p.input.consume();
      }
    } else if (act === 'back') {
      this.done = true;
      this.sp.standUp(p);
      p.input.consume();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    const items = this.items(p);
    if(phoneUI()){
      const lang=p.game.settings.lang,words=CAMP_REST_WORDS[lang],camp=this.localMenu(p);
      const labels={Амулеты:words.amulets,'Отдохнуть ещё':words.stay,'В путь':words.travel,Встать:words.stand};
      const b=teaMenuBox(items.length);
      drawPanel(ctx,b.x,b.y,b.w,b.h,{style:'glass',accent:K.gold,flat:true});
      drawText(ctx,camp?.title??({ru:'Чайхана',tg:'Чойхона',en:'Teahouse'}[lang]),b.x+14,b.y+10,{color:K.sel,scale:1.5});
      const cs=String(p.save.coins);
      drawIcon(ctx,'coin',b.x+b.w-24-textWidth(cs,1.4),b.y+20);
      drawText(ctx,cs,b.x+b.w-12,b.y+12,{align:'right',color:K.coin,scale:1.34});
      items.forEach((it,i)=>drawTeaPhoneRow(ctx,teaMenuRow(items.length,i),i,labels[it as keyof typeof labels]??it,i===this.sel,{icon:ICONS[it],desiredScale:1.5}));
      return;
    }
    const w = 150;
    const h = 24 + items.length * 15;
    const x = VIEW_W - w - 16;
    const y = 52;
    const camp=this.localMenu(p);
    const labels=camp?{Амулеты:camp.amulets,'Отдохнуть ещё':camp.stay,'В путь':camp.travel,Встать:camp.stand}:null;
    drawPanel(ctx, x, y, w, h, { title: camp?.title??'Чайхана' });
    items.forEach((it, i) => menuItem(ctx, labels?.[it as keyof typeof labels]??it, x + 24, y + 16 + i * 15, i === this.sel, { icon: ICONS[it], barW: w - 12 }));
    const cs = String(p.save.coins);
    const cw = textWidth(cs) + 30;
    drawPanel(ctx, x + w / 2 - cw / 2, y + h + 8, cw, 15, { style: 'glass', accent: K.gold, flat: true });
    drawIcon(ctx, 'coin', x + w / 2 - cw / 2 + 10, y + h + 15);
    drawText(ctx, cs, x + w / 2 - cw / 2 + 18, y + h + 11, { color: K.coin });
  }
}

const ICONS: Record<string, IconName> = {
  Амулеты: 'amulet',
  'Отдохнуть ещё': 'tea',
  'В путь': 'map',
  Встать: 'door',
};
