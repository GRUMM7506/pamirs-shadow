import {travelWindow,fitTravelName} from './travel-window';
import type {CAMP_REST_WORDS} from '../story/expedition-pamir-camp';
/** Тропа чайханщиков: быстрый путь между чайханами, где герой уже бывал. */
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { drawText } from '../gfx/font';
import {phoneUI} from './phone-menu';
import {drawTeaPhoneRow,teaTravelRow,teaTextScale,TEA_TRAVEL_ROWS} from './tea-phone';
import { sound } from '../audio/sound';
import type { Play } from '../game/play';
import { mapAnchor, type RoomDef } from '../world/room';
import { ZONES } from '../world/zones';
import { navigate, UI } from './frame';
import { okOrBack, type Modal } from './modal';
import { travelStops } from './worldmap';
import { drawWorldMap, fitCam, type MapRect } from './mapview';
import { drawDivider, drawHints, drawPanel, drawScrim, K, menuItem } from './kit';
import { drawIcon } from './icons';

const AREA: MapRect = { x: 18, y: 26, w: 290, h: 200 };

export class TravelView implements Modal {
  done = false;
  t = 0;
  sel: number;
  private readonly stops: RoomDef[];
  constructor(
    p: Play,
    private readonly back: () => void,
    private readonly camp: Pick<(typeof CAMP_REST_WORDS)[keyof typeof CAMP_REST_WORDS],'road'|'here'|'away'|'go'|'back'>|null=null,
  ) {
    this.stops = travelStops(p.save.visited, p.save.flags, p.save.bosses, p.save.abilities, p.save.collected);
    this.sel = Math.max(
      0,
      this.stops.findIndex((d) => d.id === p.def.id),
    );
  }
  update(p: Play): void {
    this.t++;
    const inp = p.input;
    const ns = navigate(this.sel, this.stops.length, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) {
      this.sel = ns;
      sound.sfx('blip', 1.2, 0.3);
    }
    if (this.t < 10) return;
    const act = okOrBack(inp);
    if (act === 'ok') {
      const to = this.stops[this.sel];
      if (!to || to.id === p.def.id) {
        sound.sfx('deny');
        return;
      }
      this.done = true;
      p.input.consume();
      p.travel(to.id);
    } else if (act === 'back') {
      p.input.consume();
      this.back();
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    drawScrim(ctx, 0.92);
    const mobile=phoneUI(),area=mobile?{x:18,y:36,w:208,h:174}:AREA;
    if(mobile){
      drawPanel(ctx,8,8,VIEW_W-16,VIEW_H-16,{style:'glass',accent:K.gold,flat:true});
      drawText(ctx,this.camp?.road??'Тропа чайханщиков',22,13,{color:K.sel,scale:1.8});
    }else drawPanel(ctx, 8, 12, VIEW_W - 16, VIEW_H - 20, { title: this.camp?.road??'Тропа чайханщиков' });
    // карта слева: видно, куда едем
    const f = fitCam(area, p);
    const m = drawWorldMap(ctx, p, area, f.cw, f.ch, f.cam, this.t, false);
    const to = this.stops[this.sel] ?? p.def;
    const here = p.def;
    // дорога: пунктир от этой чайханы к выбранной, бежит
    const cx = (d: RoomDef): number => m.ox + (d.x + mapAnchor(d)[0]) * m.cw;
    const cy = (d: RoomDef): number => m.oy + (d.y + mapAnchor(d)[1]) * m.ch;
    if (to.id !== here.id) {
      ctx.save();
      ctx.strokeStyle = K.sel;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.lineDashOffset = -this.t * 0.4;
      ctx.beginPath();
      const x0 = cx(here);
      const y0 = cy(here);
      const x1 = cx(to);
      const y1 = cy(to);
      // дугой — как тропа через перевал
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - 24, x1, y1);
      ctx.stroke();
      ctx.restore();
    }
    // рамка вокруг выбранной чайханы
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 0.15);
    const bx = Math.round(cx(to) - (to.footprint ? 1 : to.w) * m.cw / 2) - 2;
    const by = Math.round(cy(to) - (to.footprint ? 1 : to.h) * m.ch / 2) - 2;
    const bw = Math.round((to.footprint ? 1 : to.w) * m.cw) + 4;
    const bh = Math.round((to.footprint ? 1 : to.h) * m.ch) + 4;
    ctx.globalAlpha = 0.5 + 0.5 * pulse;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, by, bw, 1);
    ctx.fillRect(bx, by + bh - 1, bw, 1);
    ctx.fillRect(bx, by, 1, bh);
    ctx.fillRect(bx + bw - 1, by, 1, bh);
    ctx.globalAlpha = 1;
    if(mobile){
      const {start,end,scroll}=travelWindow(this.stops.length,this.sel,TEA_TRAVEL_ROWS);
      this.stops.slice(start,end).forEach((d,row)=>{
        const i=start+row,b=teaTravelRow(row),name=d.name??d.id;
        drawTeaPhoneRow(ctx,b,i,fitTravelName(name,174/1.5),i===this.sel,{
          icon:'tea',accent:ZONES[d.zone].accent,disabled:d.id===p.def.id,twoStep:scroll,desiredScale:1.5,
        });
      });
      if(scroll)drawText(ctx,`${start+1}-${end} / ${this.stops.length}`,346,222,{align:'center',color:UI.dim,scale:1.2});
      const z=ZONES[to.zone],label=`${z.name} · ${to.name??''}`;
      drawDivider(ctx,18,217,208);
      drawText(ctx,label,20,235,{color:z.accent,scale:teaTextScale(label,440,1.5)});
      const hint=to.id===here.id?this.camp?.here??'Ты здесь. Чай ещё горячий.':this.camp?.away??'Чайханщик знает короткую дорогу.';
      drawText(ctx,hint,20,250,{color:UI.text,scale:teaTextScale(hint,440,1.25)});
      return;
    }
    // список справа
    const lx = 340;
    const ly = 36;
    const {start,end,step,scroll}=travelWindow(this.stops.length,this.sel);
    // вертикальная золотая нить
    ctx.fillStyle = 'rgba(216,168,74,0.35)';
    ctx.fillRect(318, 30, 1, VIEW_H - 64);
    this.stops.slice(start,end).forEach((d, row) => {
      const i=start+row,y=ly+row*step,z=ZONES[d.zone];
      ctx.fillStyle = z.accent;
      ctx.fillRect(lx - 16, y + 3, 3, 3);
      menuItem(ctx, fitTravelName(d.name ?? d.id), lx, y, i === this.sel, { disabled: d.id === p.def.id, barW: scroll?140:122, icon: 'tea', ...(scroll?{twoStep:true,compactRow:true}:{}) });
    });
    if(scroll)drawText(ctx,`${start+1}-${end} / ${this.stops.length}`,405,224,{align:'center',color:UI.dim});
    const z = ZONES[to.zone];
    drawDivider(ctx, 18, VIEW_H - 44, 290);
    drawIcon(ctx, 'tea', 25, VIEW_H - 33);
    drawText(ctx, `${z.name} · ${to.name ?? ''}`, 34, VIEW_H - 38, { color: z.accent });
    drawText(ctx, to.id === p.def.id ? this.camp?.here??'Ты здесь. Чай ещё горячий.' : this.camp?.away??'Чайханщик знает короткую дорогу.', 34, VIEW_H - 27, { color: UI.dim });
    drawHints(
      ctx,
      p.input,
      [
        ['confirm', this.camp?.go??'в путь'],
        ['back', this.camp?.back??'назад'],
      ],
      VIEW_H - 32,
      398,
    );
  }
}
