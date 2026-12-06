/** «Бой со стражами»: все боссы подряд с полным набором способностей, таймер и рекорд. */
import { offerBestGhost } from '../game/ghost';
import { MOVE, TILE, VIEW_H, VIEW_W } from '../config';
import { T } from '../engine/tilemap';
import { drawText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Game } from '../game/game';
import { Play } from '../game/play';
import { ABILITIES } from '../game/player';
import { newSave, storage } from '../game/save';
import { formatTime } from '../game/completion';
import { getRoom } from '../world/world';
import { parseRoom } from '../world/room';
import { drawFrame, UI } from './frame';
import type { Modal } from './modal';
import { unlockAchievement } from './achievements';

export const RUSH_ARENAS = ['c_boss', 'v_bridge', 'l_deep', 'r_boss', 'k_boss', 'p_peak', 'h_throne'];
const BEST_KEY = 'pamir_shadow_rush_best';

/** Точка входа на арену: у левого края на полу. */
export function arenaEntry(id: string): { x: number; y: number } {
  const def = getRoom(id)!;
  const m = parseRoom(def).map;
  for (let x = 3; x < m.w - 2; x++)
    for (let y = 2; y < m.h - 1; y++) {
      const here = m.data[y * m.w + x];
      const up = m.data[(y - 1) * m.w + x];
      const below = m.data[(y + 1) * m.w + x];
      if (here === T.EMPTY && up === T.EMPTY && (below === T.SOLID || below === T.ONEWAY)) {
        return { x: x * TILE + TILE / 2 - MOVE.hitboxW / 2, y: (y + 1) * TILE - MOVE.hitboxH };
      }
    }
  return { x: 3 * TILE, y: 3 * TILE };
}

export function startBossRush(game: Game): void {
  const s = newSave();
  s.abilities = [...ABILITIES];
  s.maxHp = 7;
  s.lightMax = 5;
  s.amulets = ['blade', 'quick', 'shell'];
  s.equipped = ['blade', 'quick'];
  s.slotsMax = 4;
  s.flags = { rush: 1 };
  const p = new Play(game, s, -1);
  p.rush = { i: 0, time: 0, done: false };
  p.startAt = { id: RUSH_ARENAS[0]!, ...arenaEntry(RUSH_ARENAS[0]!) };
  sound.unlock();
  game.setScene(p, 30);
}

function enterArena(p: Play, i: number): void {
  const id = RUSH_ARENAS[i]!;
  const pos = arenaEntry(id);
  p.loadRoom(id, pos);
  p.hp = p.save.maxHp;
  p.light = p.save.lightMax;
  p.toastMsg(`Страж ${i + 1} из ${RUSH_ARENAS.length}`, '#ffd46b');
}

export function rushNext(p: Play): void {
  const r = p.rush;
  if (!r) return;
  r.i++;
  if (r.i >= RUSH_ARENAS.length) {
    r.done = true;
    const best = Number(storage()?.getItem(BEST_KEY) ?? 0);
    const rec = !best || p.save.time < best;
    if (rec) storage()?.setItem(BEST_KEY, String(p.save.time));
    if (p.trail) offerBestGhost('rush', p.trail, p.save.time);
    unlockAchievement('rush');
    p.modal = new RushResult(true, p.save.time, rec ? p.save.time : best, rec);
    return;
  }
  // небольшая пауза после победы — и дальше
  setTimeout(() => p.game.fadeTo(40, () => enterArena(p, r.i)), 1500);
}

export function rushFail(p: Play): void {
  const best = Number(storage()?.getItem(BEST_KEY) ?? 0);
  p.deathT = 0;
  p.modal = new RushResult(false, p.save.time, best, false, p.rush?.i ?? 0);
}

class RushResult implements Modal {
  done = false;
  t = 0;
  constructor(
    readonly win: boolean,
    readonly time: number,
    readonly best: number,
    readonly record: boolean,
    readonly reached = RUSH_ARENAS.length,
  ) {
    sound.sfx(win ? 'upgrade' : 'die');
  }
  update(p: Play): void {
    this.t++;
    if (this.t > 60 && (p.input.pressed('confirm') || p.input.pressed('jump') || p.input.pressed('back'))) {
      this.done = true;
      void import('./title').then((m) => p.game.setScene(new m.Title(p.game, true), 40));
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = 'rgba(7,4,13,0.7)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const w = 240;
    const h = 110;
    const x = (VIEW_W - w) / 2;
    const y = (VIEW_H - h) / 2;
    drawFrame(ctx, x, y, w, h, this.win ? 'Все стражи повержены' : 'Бой окончен');
    drawText(ctx, `Время: ${formatTime(this.time)}`, VIEW_W / 2, y + 30, { align: 'center', scale: 2, color: UI.sel });
    if (!this.win) drawText(ctx, `Дошёл до стража ${this.reached + 1}`, VIEW_W / 2, y + 56, { align: 'center' });
    drawText(ctx, this.best ? `Рекорд: ${formatTime(this.best)}` : 'Рекорда пока нет', VIEW_W / 2, y + 70, { align: 'center', color: this.record ? UI.teal : UI.dim });
    if (this.record) drawText(ctx, 'Новый рекорд!', VIEW_W / 2, y + 84, { align: 'center', color: UI.teal });
  }
}
