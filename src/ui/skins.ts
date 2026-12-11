/** «Облик»: выбор костюма героя. Открытые — общие для всех слотов, как достижения. */
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { fillFrame } from './viewframe';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { animFrame, drawFrame, getAtlas } from '../gfx/atlas';
import { setHeroSkin, type SkinId } from '../gfx/hero';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { chooseSkin, loadSkin, skinOwned, skinsShown, type SkinDef } from '../game/skins';
import { settleFullSky } from './achievements';
import { navigate, UI } from './frame';
import { drawDivider, drawHints, drawPanel, K, menuItem } from './kit';
import { drawIcon } from './icons';
import { drawMotes, updateMotes } from './titleart';
import { t as tr } from './i18n';

export class SkinsScene implements Scene {
  readonly id = 'SkinsScene';
  t = 0;
  list: SkinDef[] = skinsShown();
  /** Какой облик надет (сохранён). */
  worn: SkinId = loadSkin();
  sel = Math.max(0, this.list.findIndex((s) => s.id === this.worn));
  /** Вспышка «надето». */
  private okT = 0;
  constructor(readonly game: Game) {
    // последнее достижение могло прийти вне сюжета — «Полное небо» и его облик открываются здесь
    if (settleFullSky()) {
      this.list = skinsShown();
      this.sel = Math.max(0, this.list.findIndex((s) => s.id === this.worn));
    }
  }
  private owned(i: number): boolean {
    return skinOwned(this.list[i]!.id);
  }
  /** Показать на манекене выбранный в списке облик (закрытый — в обычной одежде, но тенью). */
  private preview(): void {
    setHeroSkin(this.owned(this.sel) ? this.list[this.sel]!.id : 'courier');
  }
  update(): void {
    this.t++;
    if (this.okT > 0) this.okT--;
    updateMotes(this.t);
    const inp = this.game.input;
    const ns = navigate(this.sel, this.list.length, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) {
      this.sel = ns;
      sound.sfx('blip', 1.2, 0.3);
    }
    this.preview();
    if (this.t > 10 && (inp.pressed('confirm') || inp.pressed('jump'))) {
      if (this.owned(this.sel)) {
        this.worn = this.list[this.sel]!.id;
        chooseSkin(this.worn);
        this.okT = 30;
        sound.sfx('equip');
      } else sound.sfx('deny');
    } else if (this.t > 10 && (inp.pressed('back') || inp.pressed('pause'))) {
      sound.sfx('menu');
      setHeroSkin(this.worn);
      void import('./title').then((m) => this.game.setScene(new m.Title(this.game, true), 20));
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, '#120a26');
    bg.addColorStop(1, '#07040d');
    ctx.fillStyle = bg;
    fillFrame(ctx);
    drawMotes(ctx, this.t, 0.6);
    const px = 34;
    const py = 34;
    const pw = VIEW_W - 68;
    const ph = 196;
    drawPanel(ctx, px, py, pw, ph, { title: 'Облик' });
    // список слева
    const lx = px + 30;
    const ly = py + 26;
    this.list.forEach((s, i) => {
      const has = this.owned(i);
      const name = has || !s.hidden ? tr(s.name) : '???';
      menuItem(ctx, name, lx, ly + i * 17, i === this.sel, { color: has ? undefined : K.faint, barW: 150, key: 'skins' });
      if (s.id === this.worn) drawIcon(ctx, 'star', lx + 126, ly + i * 17 + 5);
      else if (!has) drawIcon(ctx, 'secret', lx + 126, ly + i * 17 + 5);
    });
    // манекен справа: стоит, потом бежит на месте
    const s = this.list[this.sel]!;
    const has = this.owned(this.sel);
    const bx = px + 196;
    const bw = pw - 212;
    const by = py + 20;
    const bh = 98;
    ctx.fillStyle = K.ink;
    ctx.fillRect(bx, by, bw, bh);
    const g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, '#1a1034');
    g.addColorStop(1, '#2a1a44');
    ctx.fillStyle = g;
    ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
    // пол и пятно света под ногами
    const fy = by + bh - 16;
    ctx.fillStyle = '#120a22';
    ctx.fillRect(bx + 1, fy, bw - 2, bh - (fy - by) - 1);
    ctx.fillStyle = 'rgba(255,212,107,0.10)';
    ctx.beginPath();
    ctx.ellipse(bx + bw / 2, fy + 2, 46, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    const run = this.t % 360 >= 200;
    const an = getAtlas().anims.get(run ? 'hero_run' : 'hero_idle');
    if (an) {
      const f = animFrame(an, run ? this.t * 0.9 : this.t);
      if (!has) ctx.globalAlpha = 0.28;
      drawFrame(ctx, f, bx + bw / 2, fy + 1, false, !has, 3, 3);
      ctx.globalAlpha = 1;
      if (!has) drawText(ctx, '?', bx + bw / 2, by + 34, { align: 'center', color: UI.sel, scale: 2 });
    }
    if (this.okT > 0 && s.id === this.worn) {
      ctx.globalAlpha = this.okT / 30;
      drawText(ctx, 'Надето!', bx + bw / 2, by + 6, { align: 'center', color: UI.teal });
      ctx.globalAlpha = 1;
    }
    // подпись
    const ty = by + bh + 8;
    drawText(ctx, has || !s.hidden ? tr(s.name) : '???', bx + bw / 2, ty, { align: 'center', color: has ? UI.sel : UI.dim });
    drawDivider(ctx, bx + 10, ty + 13, bw - 20, false);
    const text = tr(has ? s.desc : s.hidden ? 'Тайный облик. Ищи, где не ждут.' : s.how);
    // плюшка — первой строкой: закрытому (но не тайному) облику она ещё и повод его добыть
    const perk = (has || !s.hidden) && s.perk ? tr(s.perk) : undefined;
    let dy = ty + 19;
    if (perk) {
      const w = textWidth(perk);
      drawIcon(ctx, 'star', bx + bw / 2 - w / 2 - 7, dy + 5);
      drawText(ctx, perk, bx + bw / 2 + 4, dy, { align: 'center', color: has ? UI.teal : '#5a9a94', shadow: null });
      dy += 12;
    }
    wrapText(text, bw - 8).slice(0, 3).forEach((l, i) => drawText(ctx, l, bx + bw / 2, dy + i * 10, { align: 'center', color: has ? UI.text : UI.dim, shadow: null }));
    drawHints(ctx, this.game.input, has ? [['confirm', s.id === this.worn ? 'надето' : 'надеть'], ['back', 'назад']] : [['back', 'назад']], VIEW_H - 26);
  }
}
