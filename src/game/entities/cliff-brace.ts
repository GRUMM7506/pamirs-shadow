import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import type { Solid } from '../../engine/tilemap';
import { drawText } from '../../gfx/font';
import { CLIFF as C, CLIFF_BRACE_FRAMES, CLIFF_RING_TRAVEL, CLIFF_STEP_WIDTH } from '../../world/varzob-cliff';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';

function cliffLocked(p: Play): boolean {
  return !!(p.save.flags[C.braced] || p.save.flags[C.crossing] || p.save.flags['boss:dev']);
}

/** Первый удар натягивает трос. Пока он ползёт к упору, второй отскок защёлкивает свободный конец. */
export class CliffBrace extends Entity {
  private readonly startX: number;
  private until = 0;

  constructor(tx: number, ty: number, readonly part: 'anchor' | 'catch') {
    super();
    this.x = this.startX = tx * TILE;
    this.y = ty * TILE + 5;
    this.w = 26;
    this.h = 10;
    this.hittable = this.solidHit = true;
  }

  private anchor(p: Play): CliffBrace | undefined {
    return p.ents.find((e): e is CliffBrace => e instanceof CliffBrace && e.part === 'anchor');
  }

  private remaining(p: Play): number {
    return Math.max(0, (this.part === 'anchor' ? this.until : this.anchor(p)?.until ?? 0) - p.time);
  }

  override update(p: Play): void {
    if (this.part === 'catch') {
      // A 3.13.5 slot may have the latch fixed but not the old proximity check.
      const f = p.save.flags;
      if (f[C.braced] && f[C.sluice] && !f[C.crossing]) {
        f[C.crossing] = 1;
        p.autosave();
      }
      const t = this.remaining(p);
      const travel = cliffLocked(p) ? 1 : t ? 1 - t / CLIFF_BRACE_FRAMES : 0;
      this.x = this.startX + Math.round(travel * CLIFF_RING_TRAVEL * TILE);
    } else if (this.until > 0 && this.until <= p.time && !cliffLocked(p)) {
      this.until = 0;
      p.toastMsg('Трос ослаб. Первый устой можно ударить снова.', '#e3d0a6');
    }
  }

  override onHit(p: Play, _damage: number, _dir: number, kind: HitKind): boolean {
    if (cliffLocked(p)) return false;
    if (!p.has('pogo') || kind !== 'pogo') return false;
    if (!p.save.flags[C.sluice]) {
      p.toastMsg('Трос под водой. Сначала опусти заслонку в Камнепаде.', '#e3d0a6');
      return true;
    }
    if (this.part === 'anchor') {
      this.until = p.time + CLIFF_BRACE_FRAMES;
      p.toastMsg('Трос натянут. Догони скобу справа и ударь её сверху!', '#ffe09b');
    } else if (this.remaining(p) > 0) {
      p.save.flags[C.braced] = 1;
      p.save.flags[C.crossing] = 1;
      p.autosave();
      sound.sfx('lever');
      p.toastMsg('Скоба подняла настил. Путь к мосту открыт: поднимайся по правому уступу.', '#a9dfba');
    } else {
      p.toastMsg('Без натяжения скоба не держит. Начни с левого устоя.', '#e3d0a6');
    }
    return true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const t = this.remaining(p);
    const locked = cliffLocked(p);
    const lit = locked ? '#a9dfba' : t > 0 ? '#ffe09b' : '#bc996d';
    if (this.part === 'catch') {
      ctx.fillStyle = '#3b3338';
      ctx.fillRect(x + this.startX - this.x - 3, y + 10, CLIFF_RING_TRAVEL * TILE + this.w + 6, 4);
      const a = this.anchor(p);
      if (a) {
        ctx.strokeStyle = locked || t > 0 ? '#af946d' : '#65575a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + a.cx - this.x, y + a.y - this.y + 6);
        if (!locked && t === 0) ctx.lineTo(x - 26, y + 33);
        ctx.lineTo(x + 2, y + 6);
        ctx.stroke();
      }
    }
    drawStoryProp(ctx, 'brace', x + this.w / 2, y + 13, +locked);
    if (!locked) {
      drawText(ctx, this.part === 'anchor' ? '1' : '2', x + this.w / 2, y - 13, { align: 'center', color: lit, shadow: null });
      if (this.part === 'catch' && t > 0) {
        ctx.fillStyle = '#312e39';
        ctx.fillRect(x - 2, y - 4, this.w + 4, 4);
        ctx.fillStyle = t < 42 ? '#ff9e79' : lit;
        ctx.fillRect(x, y - 3, Math.ceil(this.w * t / CLIFF_BRACE_FRAMES), 2);
      }
    }
  }
}

/** После натяжения у правого уступа появляется ступень, которая не даёт настилу качаться. */
export class CliffStep extends Entity {
  private readonly solid: Solid;

  constructor(p: Play, tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = CLIFF_STEP_WIDTH * TILE;
    this.h = 8;
    this.solid = { x: this.x, y: this.y, w: this.w, h: this.h, oneWay: true, active: cliffLocked(p), dx: 0, dy: 0 };
    p.map.solids.push(this.solid);
  }

  override update(p: Play): void {
    this.solid.active = cliffLocked(p);
  }

  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    ctx.fillStyle = '#583e43';
    ctx.fillRect(x + this.w - 7, y - 5, 7, 18);
    if (!this.solid.active) {
      // The folded deck stays attached to its axle; the gap shows what the brace will lift.
      ctx.save();
      ctx.translate(x + this.w - 6, y + 4);
      ctx.rotate(-0.56);
      ctx.fillStyle = '#503b42';
      ctx.fillRect(-(this.w - 4), -3, this.w - 4, 9);
      ctx.fillStyle = '#9c7655';
      ctx.fillRect(-(this.w - 4), -2, this.w - 4, 2);
      ctx.fillStyle = '#75533f';
      for (let i = 9; i < this.w - 4; i += 12) ctx.fillRect(-i, 0, 1, 5);
      ctx.restore();
      return;
    }
    ctx.fillRect(x, y, this.w, this.h);
    ctx.fillStyle = '#896347';
    ctx.fillRect(x, y + 1, this.w, 3);
    ctx.fillStyle = '#b28c5d';
    ctx.fillRect(x, y, this.w, 1);
    for (let i = 4; i < this.w - 2; i += 8) {
      ctx.fillStyle = '#4c3b41';
      ctx.fillRect(x + i, y + 1, 1, 6);
      ctx.fillStyle = '#d4a872';
      ctx.fillRect(x + i + 2, y + 2, 2, 1);
    }
    ctx.fillStyle = '#70544c';
    ctx.fillRect(x + 5, y + 8, 3, 8);
    ctx.fillRect(x + this.w - 8, y + 8, 3, 8);
  }
}
