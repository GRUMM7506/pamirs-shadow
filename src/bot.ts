/**
 * Бот: простой реактивный контроллер, который выдаёт маску ввода каждый тик.
 * Используется для записи реплеев (первая зона, первый босс) и их детерминированной проверки.
 * Бот не читерит: управляет только через ввод, как игрок.
 */
import { TILE } from './config';
import { BIT } from './engine/input';
import { isSolid, T } from './engine/tilemap';
import type { Play } from './game/play';

export interface RouteStep {
  room: string;
  /** Куда выходить из комнаты. */
  dir: 'l' | 'r' | 'u' | 'd';
}

export class RouteBot {
  jumpHold = 0;
  stuck = 0;
  lastX = 0;
  backoff = 0;
  constructor(readonly route: RouteStep[]) {}

  step(p: Play): number {
    const pl = p.player;
    const map = p.map;
    const cur = this.route.find((r) => r.room === p.def.id);
    if (!cur) return 0;
    let m = 0;
    const dir = cur.dir === 'l' ? -1 : cur.dir === 'r' ? 1 : this.lastDir(p);
    const want = this.backoff > 0 ? -dir : dir;
    if (this.backoff > 0) this.backoff--;
    m |= want > 0 ? BIT.right : BIT.left;
    // препятствия
    const fx = want > 0 ? pl.body.x + pl.body.w + 4 : pl.body.x - 5;
    const tx = Math.floor(fx / TILE);
    const footY = Math.floor((pl.body.y + pl.body.h - 2) / TILE);
    const headY = Math.floor(pl.body.y / TILE);
    const wall = isSolid(map.get(tx, footY)) || isSolid(map.get(tx, headY));
    let gap = true;
    for (let k = 1; k <= 4; k++) {
      const t = map.get(tx, footY + k);
      if (isSolid(t) || t === T.ONEWAY) {
        gap = false;
        break;
      }
    }
    const spikes = map.get(tx, footY + 1) === T.SPIKE || map.get(tx, footY) === T.SPIKE;
    // враги рядом — бить
    for (const e of p.ents) {
      if (!e.enemy || e.dead) continue;
      const dx = e.cx - pl.cx;
      if (Math.abs(dx) < 34 && Math.abs(e.cy - pl.cy) < 24 && Math.sign(dx) === want) m |= p.time % 6 < 3 ? BIT.attack : 0;
    }
    if (pl.onGround && (wall || gap || spikes) && this.jumpHold === 0) this.jumpHold = 16;
    if (cur.dir === 'u' && pl.onGround && this.jumpHold === 0 && p.time % 40 === 0) this.jumpHold = 16;
    if (this.jumpHold > 0) {
      m |= BIT.jump;
      this.jumpHold--;
      if (this.jumpHold === 0) m &= ~BIT.jump;
    }
    if (cur.dir === 'd') m |= BIT.down;
    // застрял — отступить и попробовать с разбега
    if (Math.abs(pl.x - this.lastX) < 0.2) this.stuck++;
    else this.stuck = 0;
    this.lastX = pl.x;
    if (this.stuck > 50) {
      this.backoff = 24;
      this.stuck = 0;
    }
    return m;
  }

  private lastDir(p: Play): number {
    return p.player.facing;
  }
}

/** Бот для боя: держит дистанцию удара, бьёт, перепрыгивает телеграфы и снаряды. */
export class BossBot {
  jumpHold = 0;
  dashCd = 0;
  dj = false;
  djT = 0;
  breath = false;
  ramUp = 0;
  step(p: Play): number {
    const pl = p.player;
    const boss = p.bossActive as unknown as { cx: number; cy: number; awake: boolean; windup: number; dead: boolean; state: number; bossId: string } | null;
    let m = 0;
    if (!boss || boss.dead) {
      // войти в арену
      return pl.cx < p.map.pw / 2 ? BIT.right : BIT.left;
    }
    const dx = boss.cx - pl.cx;
    const dist = Math.abs(dx);
    const face = dx > 0 ? 1 : -1;
    // вдох света: страж далеко и не замахивается — залечить рану
    const far = Math.hypot(dx, boss.cy - pl.cy);
    if (!pl.inWater && pl.onGround && p.hp < p.save.maxHp && boss.windup <= 0 && (p.focusT > 0 ? far > 60 : p.light >= 1 && far > 130)) return BIT.heal;
    // ладонь великой Тени над головой — уйти из колонны
    for (const e of p.ents) {
      const ax = (e as unknown as { avoidX?: number }).avoidX;
      if (ax === undefined || e.dead || (e as unknown as { life: number }).life > 62) continue;
      if (Math.abs(pl.cx - ax) < 34) {
        const away = pl.cx < ax ? BIT.left : BIT.right;
        const wall = pl.cx < 40 || pl.cx > p.map.pw - 40;
        return wall ? (pl.cx < ax ? BIT.right : BIT.left) | BIT.dash : away | (p.has('dash') && Math.abs(pl.cx - ax) < 20 ? BIT.dash : 0);
      }
    }
    if (dist > 30) m |= face > 0 ? BIT.right : BIT.left;
    else if (dist < 16) m |= face > 0 ? BIT.left : BIT.right;
    else if (pl.facing !== face) m |= face > 0 ? BIT.right : BIT.left;
    const dy = boss.cy - pl.cy;
    // под водой: кончается воздух или страж идёт на таран — всплыть
    const ram = boss.state === 1 && boss.bossId === 'nahang';
    if (pl.inWater && p.has('swim') && (this.breath || pl.air < 200 || ram)) {
      // воздух — до конца вверх; таран — только в сторону и чуть выше
      this.breath = (this.breath || pl.air < 200) && pl.air < 560;
      m &= ~(BIT.down | BIT.left | BIT.right);
      if (this.breath || this.ramUp++ % 3 === 0) m |= BIT.up;
      if (ram && Math.abs(dx) < 120) m |= dx > 0 ? BIT.left : BIT.right;
      if (this.jumpHold > 0) this.jumpHold--;
      return m | (dist < 40 && p.time % 8 < 4 ? BIT.attack : 0);
    }
    // под водой — выровняться со стражем по высоте, тогда бить
    if (pl.inWater && p.has('swim')) {
      if (dy < -8) m |= BIT.up;
      else if (dy > 8 && !(dy < 40 && dist < 24 && p.has('pogo'))) m |= BIT.down;
      if (dy > 10 && dy < 40 && dist < 24 && p.has('pogo')) m |= BIT.down; // удар вниз
    }
    const above = dy < -20 && !pl.inWater;
    // издалека копит замах на подходе; вблизи отпускает — тяжёлый удар, дальше обычные
    if (dist < 48) {
      if (p.time % 8 < 4) m |= BIT.attack;
    } else if (dist < 150 && boss.windup <= 0) m |= BIT.attack;
    // высоко висящего стража — двойным прыжком
    if (above && dist < 40 && p.has('double') && !pl.onGround && pl.body.vy > -0.5 && !this.dj && dy < -60) {
      this.dj = true;
      this.jumpHold = 0;
      this.djT = 14;
    }
    if (pl.onGround) this.dj = false;
    if (this.djT > 0) {
      // отпустить кнопку на кадр, затем снова прыжок
      if (this.djT < 14) m |= BIT.jump;
      this.djT--;
    }
    if (above && dist < 36) {
      m |= BIT.up;
      // прыжок с ударом вверх, если голова в досягаемости
      if (pl.onGround && boss.cy > pl.cy - (p.has('double') ? 150 : 90) && this.jumpHold === 0) this.jumpHold = 18;
    }
    // уклонение: снаряды рядом — прыжок
    let danger = false;
    for (const e of p.ents) {
      if (e === (boss as unknown) || e.dead || e.touchDamage <= 0) continue;
      if (Math.abs(e.cx - pl.cx) < 40 && Math.abs(e.cy - pl.cy) < 30) danger = true;
    }
    if ((danger || boss.windup > 0) && pl.onGround && this.jumpHold === 0) this.jumpHold = 14;
    if (this.dashCd > 0) this.dashCd--;
    // таран змея — уйти рывком (рывок неуязвим)
    if (boss.bossId === 'serpent' && boss.state === 2 && Math.hypot(dx, boss.cy - pl.cy) < 90 && this.dashCd === 0 && p.has('dash')) {
      m = (m & ~(BIT.left | BIT.right)) | (dx > 0 ? BIT.left : BIT.right) | BIT.dash;
      this.dashCd = 30;
    }
    if (danger && !pl.onGround && this.dashCd === 0 && p.has('dash')) {
      m |= BIT.dash;
      this.dashCd = 40;
    }
    // стражи, которых видно и бьётся только на свету
    if ((boss.bossId === 'bronze' || boss.bossId === 'dark') && p.has('light') && dist < 120 && p.light > 0.3) m |= BIT.light;
    if (this.jumpHold > 0) {
      m |= BIT.jump;
      this.jumpHold--;
    }
    // рывок у бота — только уход: без случайного выпада в сторону от стража
    if (pl.state === 'dash' || m & BIT.dash) m &= ~BIT.attack;
    return m;
  }
}

/** Отпечаток состояния для проверки детерминизма. */
export function stateHash(p: Play): string {
  const pl = p.player;
  const b = p.bossActive as unknown as { hp?: number } | null;
  return [p.def.id, pl.x.toFixed(2), pl.y.toFixed(2), p.hp, p.save.coins, b?.hp ?? -1, p.ents.length, p.rng.state].join('|');
}
