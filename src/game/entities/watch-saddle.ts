import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { promptLabel } from '../../ui/labels';
import { Entity } from '../entity';
import type { Play } from '../play';
import { Eagle, Wolf, type Enemy } from './enemies';
import { prompt } from './items';

export const WATCH_SADDLE_DONE = 'p_watch_saddle_done';
const AMBER = '#ffd49a';
const GREEN = '#9fe1d0';
const RING = { x: 19 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 };
type Stage = 'idle' | 'wolves' | 'ring' | 'eagles';

export class WatchSaddle extends Entity {
  private stage: Stage = 'idle';
  private wave: Enemy[] = [];

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE + TILE / 2;
    this.y = (ty + 1) * TILE;
  }

  private near(p: Play): boolean {
    return Math.abs(p.player.cx - this.x) < 26 && Math.abs(p.player.bottom - this.y) < 16;
  }

  private begin(p: Play, wave: Enemy[]): void {
    this.wave = wave;
    for (const enemy of wave) {
      enemy.challengeOnly = true;
      enemy.px = enemy.x;
      enemy.py = enemy.y;
      p.ents.push(enemy);
    }
  }

  override update(p: Play): void {
    if (p.save.flags[WATCH_SADDLE_DONE] || p.deathT > 0) return;
    const pl = p.player;
    if (this.stage === 'idle') {
      if (!this.near(p) || p.modal || !p.input.pressed('up')) return;
      p.input.consume();
      if (!p.has('hook')) {
        p.toastMsg('Для верхнего фонаря нужна нить света.', AMBER);
        return;
      }
      this.stage = 'wolves';
      this.begin(p, [new Wolf(p, 5, 14), new Wolf(p, 22, 14)]);
      sound.sfx('lever');
      p.toastMsg('1/2 · Отбей снежных волков у нижнего фонаря.', AMBER);
    } else if (this.stage === 'ring') {
      if (pl.state !== 'hook' || pl.hookTarget?.x !== RING.x || pl.hookTarget.y !== RING.y ||
          Math.hypot(pl.cx - RING.x, pl.cy - RING.y) >= 27) return;
      this.stage = 'eagles';
      this.begin(p, [new Eagle(p, 23, 6), new Eagle(p, 26, 7)]);
      sound.sfx('lever');
      p.toastMsg('2/2 · Верхний фонарь зажжён. Отбей беркутов.', AMBER);
    } else if (this.wave.every((e) => e.dead)) {
      const defeated = this.wave.every((e) => e.hp <= 0);
      this.wave = [];
      if (!defeated) {
        this.stage = 'idle';
        p.toastMsg('Дозор прерван. Начни снова у нижнего фонаря.', AMBER);
      } else if (this.stage === 'wolves') {
        this.stage = 'ring';
        p.toastMsg('Прыгни с настила и зацепи верхнее кольцо нитью.', AMBER);
      } else {
        p.save.flags[WATCH_SADDLE_DONE] = 1;
        p.save.coins += 20;
        p.autosave();
        sound.sfx('gate');
        p.toastMsg('Оба фонаря горят. Дозор принят. +20 монет', GREEN);
      }
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[WATCH_SADDLE_DONE];
    this.lantern(ctx, x, y - 21, this.stage !== 'idle' || done ? AMBER : '#9ba7b1');
    const upper = done ? GREEN : this.stage === 'eagles' ? AMBER
      : this.stage === 'ring' && p.time % 42 < 28 ? '#fff6cd' : '#8a99a2';
    this.lantern(ctx, x + (23 * TILE + 8 - this.x), y - 122, upper);
    if (!this.near(p)) return;
    if (done) promptLabel(p, x - 61, y - 39, 'Оба фонаря горят', null);
    else if (this.stage === 'idle') prompt(p, x - 64, y - 39, 'Начать дозор (2 волны)');
    else if (this.stage === 'ring') promptLabel(p, x - 70, y - 39, 'К верхнему кольцу', null);
  }

  private lantern(ctx: CanvasRenderingContext2D, x: number, y: number, color: string): void {
    ctx.fillStyle = '#252c3e';
    ctx.fillRect(x - 5, y + 7, 11, 2);
    ctx.fillRect(x - 4, y - 5, 9, 13);
    ctx.fillRect(x - 6, y - 4, 13, 2);
    ctx.fillStyle = '#987a66';
    ctx.fillRect(x - 2, y - 7, 5, 2);
    ctx.fillStyle = color;
    ctx.fillRect(x - 2, y - 2, 5, 8);
    ctx.fillStyle = '#524653';
    ctx.fillRect(x, y - 2, 1, 8);
  }

  override lights(p: Play): void {
    const done = !!p.save.flags[WATCH_SADDLE_DONE];
    if (done || this.stage !== 'idle') p.lightLayer.add(this.x, this.y - 20, 37, AMBER, 0.44);
    if (done || this.stage === 'eagles' || this.stage === 'ring')
      p.lightLayer.add(23 * TILE + 8, this.y - 122, 43, done ? GREEN : AMBER, 0.5);
  }
}
