import {isAuthoredObservatoryBeacon,OBSERVATORY_BEACON_LAYOUT,ownsObservatoryShutter} from '../../world/observatory-beacon-route';
import {STAR_BEACON_COPY} from '../../story/expedition-observatory-beacon';
import { drawGalleryShutter } from '../../gfx/expedition-observatory-shutter';
import { mix } from '../../gfx/canvas';
import { drawPassBeacon } from '../../gfx/expedition-observatory-beacon';
import { promptLabel } from '../../ui/labels';
import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { OBSERVATORY as O } from '../../world/observatory';
import { isAuthoredWatchRear } from '../../world/expedition-watch-rear';
import { isAuthoredObservatoryShutter, OBSERVATORY_SHUTTER_LAYOUT } from '../../world/observatory-shutter-route';
import { STAR_SHUTTER_COPY } from '../../story/expedition-observatory-shutter';
import { T } from '../../engine/tilemap';
import { guidanceLocale, routeGuidanceEnabled, routeGuidanceMode } from '../route-guidance';
import { Entity } from '../entity';
import type { Play } from '../play';
import { windGust } from '../player';
import { prompt } from './items';

export type ObservatoryPart = 'shutter' | 'beacon' | 'marker';
const WARM = '#ffd695';
const CLEAR = '#9eddda';
const CALM = 0.63;
const CHARGE = 30;

export class Observatory extends Entity {
  private warm = 0;
  private beaconLitAt = -1;

  constructor(tx: number, ty: number, readonly part: ObservatoryPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(this.cx - p.player.cx) < 29 && Math.abs(this.cy - p.player.cy) < 23;
  }

  private authoredShutter(p: Play): boolean {
    return this.part === 'shutter' && routeGuidanceEnabled(!!p.rush) && isAuthoredObservatoryShutter(p.def) &&
      this.x === OBSERVATORY_SHUTTER_LAYOUT.station[0] * TILE && this.y === OBSERVATORY_SHUTTER_LAYOUT.station[1] * TILE;
  }

  private authoredBeacon(p:Play):boolean {
    return this.part==='beacon'&&routeGuidanceEnabled(!!p.rush)&&isAuthoredObservatoryBeacon(p.def)&&
      this.x===OBSERVATORY_BEACON_LAYOUT.lens[0]*TILE&&this.y===OBSERVATORY_BEACON_LAYOUT.lens[1]*TILE;
  }

  private workFooting(p: Play): boolean {
    const hero = p.player;
    const floor = this.y + TILE;
    if (!this.near(p) || !hero.onGround || hero.inWater || hero.state !== 'normal' || Math.abs(hero.bottom - floor) > 1) return false;
    const left = Math.floor(hero.body.x / TILE), right = Math.floor((hero.body.x + hero.body.w - 0.01) / TILE);
    for (let tx = left; tx <= right; tx++) if (p.map.get(tx, floor / TILE) !== T.SOLID) return false;
    const dx = this.cx - hero.cx, dy = this.y + 3 - hero.cy;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    for (let i = 1; i <= count; i++) if (p.map.solidRect(hero.cx + dx * i / count, hero.cy + dy * i / count, 1, 1)) return false;
    return true;
  }

  private markerLit(p:Play):boolean {
    const status=p.save.flags[O.beacon]??0;
    const watch=this.part==='marker'&&routeGuidanceEnabled(!!p.rush)&&isAuthoredWatchRear(p.def)&&
      this.x===36*TILE&&this.y===112*TILE;
    return watch?status>0:!!status;
  }

  private set(p: Play, flag: string, line: string): void {
    p.save.flags[flag] = 1;
    p.autosave();
    sound.sfx('lever');
    p.toastMsg(line, CLEAR);
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.authoredShutter(p)) {
      if (f[O.shutter] > 0 || !this.workFooting(p) || !p.input.pressed('up')) return;
      p.input.consume();
      const l = p.game.settings.lang, c = STAR_SHUTTER_COPY;
      if (!(f[O.quest] > 0)) p.toastMsg(guidanceLocale(l, c.mission), WARM);
      else if (!p.has('hook')) p.toastMsg(guidanceLocale(l, c.hook), WARM);
      else if (windGust(p.time) > CALM) {
        p.toastMsg(guidanceLocale(l, routeGuidanceMode(p.save.routeGuidance) === 'help' ? c.gustHelp : c.gust), WARM);
      } else this.set(p, O.shutter, guidanceLocale(l, c.settled));
      return;
    }
    if(this.authoredBeacon(p)){
      if((f[O.beacon]??0)>0)return;
      const ray=(f[O.quest]??0)>0&&ownsObservatoryShutter(p.save)&&p.has('light')&&
        p.input.down('light')&&p.lighting&&this.workFooting(p);
      this.warm=ray?this.warm+1:0;
      if(this.warm>=CHARGE){
        this.beaconLitAt=p.time;
        this.set(p,O.beacon,guidanceLocale(p.game.settings.lang,STAR_BEACON_COPY.lit));
      }
      return;
    }
    if (this.part === 'marker' || f[O[this.part]]) return;
    const near = this.near(p);
    if (this.part === 'shutter') {
      if (!near || !p.input.pressed('up')) return;
      p.input.consume();
      if (!f[O.quest] || !p.has('hook')) {
        p.toastMsg('Спроси Фархода у телескопа, прежде чем трогать ставню.', WARM);
      } else if (windGust(p.time) > CALM) {
        p.toastMsg('Ветер держит створку. Подожди, пока бирюзовый сектор совпадёт со стрелкой.', WARM);
      } else {
        this.set(p, O.shutter, 'Ставня закреплена. Проход к сигнальной лампе открыт.');
      }
      return;
    }

    // Уйти с площадки или отпустить чароғ — сбросить только незавершённый нагрев.
    this.warm = f[O.shutter] && near && p.player.onGround && p.lighting ? this.warm + 1 : 0;
    if (this.warm >= CHARGE) this.set(p, O.beacon, 'За перевалом появился тёплый огонь. Внизу ответили двумя вспышками.');
  }

  private vane(ctx: CanvasRenderingContext2D, x: number, y: number, gust: number, time: number, height = 40): void {
    const strength = Math.max(0, Math.min(1, (gust - 0.5) * 2));
    const width = 13 + Math.round(strength * 26);
    const drop = Math.round((1 - strength) * 16);
    const calm = gust <= CALM;
    ctx.fillStyle = '#465369';
    ctx.fillRect(x, y, 3, height);
    ctx.fillStyle = '#c1bba9';
    ctx.fillRect(x, y, 1, height - 2);
    for (let i = 0; i < width; i++) {
      const bend = Math.round(drop * (i / width) ** 2 + Math.sin(time / 5 + i / 6) * i / 16);
      const h = 8 - Math.floor(i * 5 / width);
      ctx.fillStyle = i % 13 < 5 ? '#d1bf9c' : '#ac6661';
      ctx.fillRect(x - i, y + 4 + bend, 1, h);
    }
    ctx.fillStyle = calm ? '#9dd9bc' : '#e7ac74';
    ctx.fillRect(x - 2, y - 2, 7, 4);
  }

  private lens(ctx: CanvasRenderingContext2D, x: number, floor: number, heat: number, lit: boolean): void {
    const y = floor - 47;
    const pane = mix('#3d586d', '#ffd990', heat);
    if (lit) {
      // The narrow beam stays behind the light source and falls across the view to the pass.
      const beam = ctx.createLinearGradient(x, y, x + 60, y);
      beam.addColorStop(0, 'rgba(255,214,137,0.47)');
      beam.addColorStop(1, 'rgba(255,214,137,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x + 12, y - 5);
      ctx.lineTo(x + 60, y - 15);
      ctx.lineTo(x + 60, y + 15);
      ctx.lineTo(x + 12, y + 5);
      ctx.fill();
    }
    ctx.fillStyle = '#302a36';
    ctx.fillRect(x - 12, y + 4, 24, floor - y - 4);
    ctx.fillStyle = '#645662';
    ctx.fillRect(x - 10, y + 9, 5, floor - y - 11);
    ctx.fillRect(x + 6, y + 9, 5, floor - y - 11);
    ctx.fillStyle = '#ab8d70';
    ctx.fillRect(x - 17, floor - 6, 34, 4);
    for (let i = -15; i <= 15; i++) {
      const rise = Math.floor(Math.sqrt(256 - i * i) * 0.92);
      ctx.fillStyle = '#262738';
      ctx.fillRect(x + i, y - rise - 1, 1, 2 * rise + 3);
      ctx.fillStyle = Math.abs(i) > 12 ? '#9e8270' : pane;
      ctx.fillRect(x + i, y - rise + 2, 1, Math.max(1, 2 * rise - 2));
      if (i % 4 === 0 && Math.abs(i) < 13) {
        ctx.fillStyle = mix('#6b8290', '#fff1c1', heat);
        ctx.fillRect(x + i, y - rise + 4, 1, 2 * rise - 7);
      }
    }
    ctx.fillStyle = mix('#b2c3cf', '#fff6cc', heat);
    ctx.fillRect(x - 9, y - 7, 5, 2);
    if (lit) ctx.fillRect(x - 2, y - 3, 5, 7);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const cx = x + 8;
    if (this.part === 'shutter') {
      const gust = windGust(p.time);
      const gallery = this.authoredShutter(p);
      const fixed = gallery ? f[O.shutter] > 0 : !!f[O.shutter];
      if (gallery) drawGalleryShutter(ctx, cx, y + TILE, gust, p.time, fixed);
      drawStoryProp(ctx, 'winch', cx, y + 16, +fixed);
      if (gallery) {
        // A real stone apron lies just below the fixed mast, not a floating prop.
        this.vane(ctx, x + 112, y - 90, gust, p.time, 42);
      } else this.vane(ctx, x + 112, y - 90, gust, p.time);
      // Левая окрашенная секция точно соответствует порогу затишья.
      const needle = cx - 8 + Math.round(Math.max(0, Math.min(1, (gust - 0.5) * 2)) * 16);
      ctx.fillStyle = '#8ebbaf';
      ctx.fillRect(cx - 8, y - 10, 5, 4);
      ctx.fillStyle = '#b78072';
      ctx.fillRect(cx - 3, y - 10, 12, 4);
      ctx.fillStyle = '#352e36';
      ctx.fillRect(needle, y - 11, 1, 8);
      ctx.fillStyle = WARM;
      ctx.fillRect(needle, y - 10, 1, 2);
      if (!fixed && gallery && this.workFooting(p)) {
        const mode = routeGuidanceMode(p.save.routeGuidance), c = STAR_SHUTTER_COPY;
        prompt(p, cx, y - 26, guidanceLocale(p.game.settings.lang, mode === 'explore' ? c.action : mode === 'help' && gust <= CALM ? c.ready : c.watch));
      } else if (!fixed && !gallery && this.near(p)) {
        prompt(p, cx, y - 26, gust <= CALM ? 'Зафиксировать ставню' : 'Подождать затишья');
      }
      return;
    }
    if(this.authoredBeacon(p)){
      const lit=(f[O.beacon]??0)>0;
      drawPassBeacon(ctx,cx,y+TILE,lit?1:this.warm/CHARGE,lit,this.beaconLitAt<0?-1:p.time-this.beaconLitAt);
      if(!lit&&this.workFooting(p)){
        const mode=routeGuidanceMode(p.save.routeGuidance);
        const words=mode==='help'&&p.has('light')&&(f[O.quest]??0)>0
          ? STAR_BEACON_COPY.help : mode==='hints' ? STAR_BEACON_COPY.hint : STAR_BEACON_COPY.machine;
        promptLabel(p,cx,y-51,guidanceLocale(p.game.settings.lang,words),null);
      }
      return;
    }
    const lit = !!f[O.beacon];
    if (this.part === 'marker') {
      drawStoryProp(ctx, 'lantern', cx, y + 16, this.markerLit(p) ? 3 : 2);
      return;
    }
    this.lens(ctx, cx, y + 16, lit ? 1 : this.warm / CHARGE, lit);
    if (this.near(p) && !lit) drawText(ctx, 'ДЕРЖИ ЧАРОҒ', cx - 61, y - 27, { align: 'center', color: WARM });
  }

  override lights(p: Play): void {
    if(this.authoredBeacon(p)){
      const lit=(p.save.flags[O.beacon]??0)>0;
      const heat=lit?1:this.warm/CHARGE;
      if(heat>0)p.lightLayer.add(this.cx,this.y+TILE-44,31+heat*66,WARM,.2+heat*.53);
      return;
    }
    const lit = !!p.save.flags[O.beacon];
    if (this.part === 'beacon' && (lit || this.warm > 0)) {
      const heat = lit ? 1 : this.warm / CHARGE;
      p.lightLayer.add(this.cx + 3, this.cy - 38, 33 + heat * 83, WARM, 0.22 + heat * 0.54);
    }
    if (this.part === 'marker' && this.markerLit(p)) p.lightLayer.add(this.cx, this.cy - 22, 68, WARM, 0.72);
  }
}
