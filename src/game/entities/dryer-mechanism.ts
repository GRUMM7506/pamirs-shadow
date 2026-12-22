import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import {BRAKE_LAYOUT} from '../../world/brake-route';
import { T, type Solid } from '../../engine/tilemap';
import { promptLabel } from '../../ui/labels';
import { DRYING_BRAKE_WORDS } from '../../story/expedition-drying-brake';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

export const DRYER_LOCK_FLAG = 'v_dryer_shortcut';
const MATCH_TICKS = 18;
const CLOTH_DIRECTION = 1;
const STEADY = '#b4ceb6';
const OCHRE = '#d1a86d';
const paint = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

const stopped = (p: Play): boolean => (p.save.flags[DRYER_LOCK_FLAG] ?? 0) > 0;
const dry = (p: Play): boolean => p.player.state === 'normal' && !p.player.inWater && !p.player.wading;

export class DryerBelt extends Entity {
  direction: -1 | 1 = -1;
  private matchTicks = 0;
  private matched = false;
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  get synchronized(): boolean { return this.matched; }

  reachable(p: Play): boolean {
    const pl = p.player;
    if (!dry(p) || !pl.onGround || pl.bottom !== this.y + TILE || Math.abs(pl.cx - this.cx) > 21 ||
        !pl.body.onGround(p.map) || p.map.get(this.x / TILE, this.y / TILE + 1) !== T.SOLID) return false;
    for (let x = Math.floor(Math.min(pl.cx, this.cx)); x <= Math.ceil(Math.max(pl.cx, this.cx)); x++)
      if (p.map.solidRect(x, this.y + 7, 1, 1)) return false;
    return true;
  }

  override update(p: Play): void {
    if (p.modal || stopped(p)) return;
    if (p.input.pressed('up') && !p.input.pressed('attack') && this.reachable(p)) {
      p.input.consume();
      this.direction = this.direction === 1 ? -1 : 1;
      sound.sfx('lever', 0.83, 0.48);
    }
    if (this.direction !== CLOTH_DIRECTION) {
      this.matchTicks = 0;
      this.matched = false;
    } else if (!this.matched && ++this.matchTicks >= MATCH_TICKS) {
      this.matched = true;
      p.toastMsg(DRYING_BRAKE_WORDS[p.game.settings.lang].synced, STEADY);
      sound.sfx('clink', 1.24, 0.52);
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = stopped(p), color = done || this.matched ? STEADY : OCHRE;
    paint(ctx, '#3f393a', x - 2, y + 13, 20, 3);
    paint(ctx, '#806449', x + 3, y + 5, 12, 9);
    paint(ctx, '#514b4b', x + 2, y + 3, 14, 4);
    paint(ctx, color, x + (this.direction === 1 || done ? 12 : 2), y - 2, 4, 5);
    if (!done && this.reachable(p)) prompt(p, x + 8, y - 14, DRYING_BRAKE_WORDS[p.game.settings.lang].belt);
  }
}

export class DryerGear extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE - 4;
    this.y = ty * TILE + 1;
    this.w = 24;
    this.h = 14;
    this.hittable = true;
  }

  private belt(p: Play): DryerBelt | undefined {
    return p.ents.find((e): e is DryerBelt => e instanceof DryerBelt);
  }

  override onHit(p: Play, _dmg: number, _dir: number, kind: HitKind): boolean {
    if (p.modal || stopped(p) || kind !== 'melee' || p.attack?.dir !== 'up' ||
        !dry(p) || p.player.onGround || !p.input.down('up') ||
        Math.abs(p.player.cx - this.cx) > 13 || p.player.y < this.cy - 2) return false;
    // This attack is already in Play's real strike window; never reward overlap through a wall.
    const clearance = Math.floor(p.player.y - this.y - this.h);
    if (clearance > 0 && p.map.solidRect(Math.round(p.player.cx), Math.ceil(this.y + this.h), 1, clearance))
      return false;
    const words = DRYING_BRAKE_WORDS[p.game.settings.lang];
    const belt = this.belt(p);
    const stairs = p.ents.find((e): e is DryerLadder => e instanceof DryerLadder);
    if (!belt || !belt.synchronized || belt.direction !== CLOTH_DIRECTION || !stairs) {
      p.toastMsg(words.miss, OCHRE);
      sound.sfx('deny', 0.83, 0.42);
      return false;
    }
    p.save.flags[DRYER_LOCK_FLAG] = 1;
    stairs.engage();
    p.autosave();
    p.toastMsg(words.settled, STEADY);
    sound.sfx('lever', 0.72, 0.56);
    // Let players strike the peg without farming ordinary combat light or hit-count rewards.
    return false;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const belt = this.belt(p), done = stopped(p);
    const dir = belt?.direction ?? -1;
    paint(ctx, '#484046', x + 10, y - 44, 4, 54);
    paint(ctx, '#817064', x + 12, y - 44, 1, 39);
    paint(ctx, '#332e32', x, y + 1, 24, 12);
    paint(ctx, '#8e7161', x + 1, y + 2, 22, 9);
    paint(ctx, '#5e4d4e', x + 3, y + 4, 18, 5);
    const phase = done ? 0 : ((dir * Math.floor(this.t / 3)) % 5 + 5) % 5;
    for (let i = 0; i < 4; i++) paint(ctx, '#b19779', x + 2 + 5 * i + phase, y + 5, 2, 3);
    paint(ctx, done || belt?.synchronized ? STEADY : OCHRE, x + 10, y + 10, 4, 6);
    // Loose pile reads as cloth and bends to the same side before a timing decision is needed.
    paint(ctx, '#4b4043', x + 1, y - 12, 2, 12);
    const taut = done || !!belt?.synchronized;
    const wave = taut ? 0 : Math.floor(this.t / 7) % 3;
    for (let i = 0; i < 8; i++) {
      const sag = (taut ? 0 : Math.floor(i / 3)) + (i > 4 ? wave : 0);
      paint(ctx, i < 5 ? '#9d6a66' : '#c99483', x + 3 + i * 2, y - 12 + sag, 2, 4);
      if (i > 2) paint(ctx, '#d1a695', x + 3 + i * 2, y - 10 + sag, 2, 1);
    }
    if (!done && dry(p) && Math.abs(p.player.cx - this.cx) < 23 && p.player.y >= this.cy - 2 &&
        p.player.y - this.cy < 39)
      promptLabel(p, x + 12, y - 28, DRYING_BRAKE_WORDS[p.game.settings.lang].engage, null);
  }
}

export class DryerLadder extends Entity {
  readonly steps: readonly Solid[];
  constructor(p: Play, span: readonly [number, number], treads: readonly number[]) {
    super();
    this.x = span[0] * TILE;
    this.y = treads[0]! * TILE;
    this.w = (span[1] - span[0] + 1) * TILE;
    this.h = treads.at(-1)! * TILE - this.y + 7;
    this.steps = treads.map((ty) => ({
      x: this.x, y: ty * TILE, w: this.w, h: 5, active: stopped(p), oneWay: true, dx: 0, dy: 0,
    }));
    p.map.solids.push(...this.steps);
  }

  engage(): void {
    for (const step of this.steps) step.active = true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const drawHeight=BRAKE_LAYOUT.ladder.bottom*TILE-this.y;
    if (!stopped(p)) {
      paint(ctx, '#584946', x, y - 2, this.w, 5);
      paint(ctx, '#9a7857', x + 2, y - 2, this.w - 4, 1);
      paint(ctx, '#6a5651', x + 4, y + 3, 2, drawHeight-3);
      return;
    }
    for (const rail of [x + 3, x + this.w - 6]) {
      paint(ctx, '#554741', rail, y - 2, 3, drawHeight+2);
      paint(ctx, '#8a6b53', rail + 1, y, 1, drawHeight-1);
      paint(ctx, '#6d6a61', rail-3, y+drawHeight-3, 9, 3);
    }
    for (const step of this.steps) {
      const sy = y + step.y - this.y;
      paint(ctx, '#4d3e3c', x, sy, this.w, 5);
      paint(ctx, '#a18764', x + 1, sy, this.w - 2, 2);
      for (let i = 5; i < this.w; i += 11) paint(ctx, '#6e5d52', x + i, sy + 1, 1, 3);
    }
  }
}
