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
    const boss = p.bossActive as unknown as { cx: number; cy: number; awake: boolean; windup: number; dead: boolean; state: number; stateT: number; bossId: string } | null;
    let m = 0;
    if (!boss || boss.dead) {
      // войти в арену
      return pl.cx < p.map.pw / 2 ? BIT.right : BIT.left;
    }
    const dx = boss.cx - pl.cx;
    const dist = Math.abs(dx);
    const face = dx > 0 ? 1 : -1;
    if (boss.bossId === 'shadow') return this.shadow(p, boss, dist, face);
    const hand = this.hand(p);
    if (hand >= 0) return hand;
    // вдох света: страж далеко и не замахивается — залечить рану
    const far = Math.hypot(dx, boss.cy - pl.cy);
    if (!pl.inWater && pl.onGround && p.hp < p.save.maxHp && boss.windup <= 0 && (p.focusT > 0 ? far > 60 : p.light >= 1 && far > 130)) return BIT.heal;
    if (dist > 30) m |= face > 0 ? BIT.right : BIT.left;
    else if (dist < 16) m |= face > 0 ? BIT.left : BIT.right;
    else if (pl.facing !== face) m |= face > 0 ? BIT.right : BIT.left;
    const dy = boss.cy - pl.cy;
    // Наҳанг длинный: держаться у носа или хвоста на длине удара, а не внутри тела
    const wide = boss.bossId === 'nahang';
    if (wide) {
      m &= ~(BIT.left | BIT.right);
      if (dist > 44) m |= face > 0 ? BIT.right : BIT.left;
      else if (dist < 34 && Math.abs(dy) < 24) m |= face > 0 ? BIT.left : BIT.right;
      else if (pl.facing !== face) m |= face > 0 ? BIT.right : BIT.left;
    }
    // под водой: кончается воздух или страж идёт на таран — всплыть
    const ram = boss.state === 1 && boss.bossId === 'nahang';
    if (pl.inWater && !pl.wading && p.has('swim') && (this.breath || pl.air < 200 || ram)) {
      // воздух — до конца вверх; таран — только в сторону и чуть выше
      this.breath = (this.breath || pl.air < 200) && pl.air < 560;
      m &= ~(BIT.down | BIT.left | BIT.right);
      if (this.breath || this.ramUp++ % 3 === 0) m |= BIT.up;
      if (ram && Math.abs(dx) < 120) m |= dx > 0 ? BIT.left : BIT.right;
      if (this.jumpHold > 0) this.jumpHold--;
      return m | (dist < (wide ? 56 : 40) && p.time % 8 < 4 ? BIT.attack : 0);
    }
    // под водой — выровняться со стражем по высоте, тогда бить
    if (pl.inWater && !pl.wading && p.has('swim')) {
      if (dy < -8) m |= BIT.up;
      else if (dy > 8 && !(dy < 40 && dist < 24 && p.has('pogo'))) m |= BIT.down;
      if (dy > 10 && dy < 40 && dist < 24 && p.has('pogo')) m |= BIT.down; // удар вниз
    }
    const above = dy < -20 && !pl.inWater;
    // издалека копит замах на подходе; вблизи отпускает — тяжёлый удар, дальше обычные
    if (dist < (wide ? 58 : 48)) {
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
    if (boss.bossId === 'dark') {
      // Сердце тьмы висит над головой: бить снизу, не влетая в него
      const gap = pl.y - (boss.cy + 13);
      if (gap < 18 && dist < 34) {
        this.jumpHold = 0;
        this.djT = 0;
        m &= ~BIT.jump;
      }
      // щупальца из пола: сойти с глаза-метки на полшага в сторону
      for (const t of (boss as unknown as { tentacles: { x: number; t: number }[] }).tentacles) {
        if (t.t <= 8 || t.t >= 72) continue;
        const d = Math.abs(pl.cx - t.x);
        const into = pl.cx < t.x ? BIT.right : BIT.left;
        // вплотную — отойти; рядом — не шагать навстречу (иначе бот топчется на границе)
        if (d < 15) m = (m & ~(BIT.left | BIT.right)) | (into === BIT.right ? BIT.left : BIT.right);
        else if (d < 24) m &= ~into;
      }
    }
    if (this.jumpHold > 0) {
      m |= BIT.jump;
      this.jumpHold--;
    }
    // рывок у бота — только уход: без случайного выпада в сторону от стража
    if (pl.state === 'dash' || m & BIT.dash) m &= ~BIT.attack;
    return m;
  }

  /** Ладонь великой Тени над головой — уйти из колонны. −1, если ладони нет. */
  private hand(p: Play): number {
    const pl = p.player;
    for (const e of p.ents) {
      const ax = (e as unknown as { avoidX?: number }).avoidX;
      if (ax === undefined || e.dead || (e as unknown as { life: number }).life > 62) continue;
      if (Math.abs(pl.cx - ax) < 34) {
        const away = pl.cx < ax ? BIT.left : BIT.right;
        const wall = pl.cx < 40 || pl.cx > p.map.pw - 40;
        return wall ? (pl.cx < ax ? BIT.right : BIT.left) | BIT.dash : away | (p.has('dash') && Math.abs(pl.cx - ax) < 20 ? BIT.dash : 0);
      }
    }
    return -1;
  }

  /**
   * Тень Памира — зеркало героя, и биться с ней надо как человек, а не прыгать на каждый замах:
   * рывок Тени пропускаем сквозь себя своим рывком, от прыжка отходим, искры сбиваем ударом, волну перепрыгиваем.
   */
  private shadow(p: Play, boss: { cx: number; cy: number; windup: number; state: number; stateT: number }, dist: number, face: number): number {
    const pl = p.player;
    if (this.dashCd > 0) this.dashCd--;
    // рывок доводим до конца: прыжок его обрывает, а вместе с ним и неуязвимость
    if (pl.state === 'dash') return 0;
    this.urgent = false;
    let m = this.shadowPlan(p, boss, dist, face);
    if (m & BIT.heal) return BIT.heal;
    // рядом столб света от ладони великой Тени: в него не заходим
    const col = this.column(p);
    if (!this.urgent && col !== null && Math.abs(pl.cx - col) >= 36 && Math.abs(pl.cx - col) < 48) {
      const into = col > pl.cx ? BIT.right : BIT.left;
      if (m & into) m &= ~(into | BIT.dash);
    }
    if (m & BIT.dash) {
      this.dashCd = 20;
      this.tapped = false;
      return m & ~(BIT.jump | BIT.attack);
    }
    if (this.jumpHold > 0) {
      m |= BIT.jump;
      this.jumpHold--;
    }
    // второй прыжок: кадр без кнопки, затем снова нажать
    if (pl.onGround) this.dj = false;
    if (this.djT > 0) {
      if (this.djT < 12) m |= BIT.jump;
      else m &= ~BIT.jump;
      this.djT--;
    }
    // удар — всегда свежим нажатием: зажатая кнопка копит замах, а не бьёт
    if (m & BIT.attack) {
      if (this.tapped) m &= ~BIT.attack;
      this.tapped = !this.tapped;
    } else if (dist >= 48) {
      // вдали от Тени копим замах: отпустим на подходе или по летящей искре
      m |= BIT.attack;
      this.tapped = true;
    } else this.tapped = false;
    return m;
  }

  private tapped = false;
  /** Ход — ответ на летящую искру: его запрет «не входить в столб» не отменяет. */
  private urgent = false;

  /** Столб света, куда вот-вот ударит ладонь великой Тени (его середина по x), или null. */
  private column(p: Play): number | null {
    let best: number | null = null;
    for (const e of p.ents) {
      const ax = (e as unknown as { avoidX?: number }).avoidX;
      if (ax === undefined || e.dead || (e as unknown as { life: number }).life > 62) continue;
      if (best === null || Math.abs(ax - p.player.cx) < Math.abs(best - p.player.cx)) best = ax;
    }
    return best;
  }

  private shadowPlan(p: Play, boss: { cx: number; cy: number; windup: number; state: number; stateT: number }, dist: number, face: number): number {
    const pl = p.player;
    const toward = face > 0 ? BIT.right : BIT.left;
    const away = face > 0 ? BIT.left : BIT.right;
    const canDash = this.dashCd === 0 && p.has('dash');
    // под ладонью великой Тени: выйти из столба шагом — в сторону от Тени, если там не стена
    const col = this.column(p);
    if (col !== null && Math.abs(pl.cx - col) < 36) {
      let dir = Math.abs(pl.cx - col) > 6 ? (pl.cx < col ? BIT.left : BIT.right) : away;
      if ((dir === BIT.left && col < 80) || (dir === BIT.right && col > p.map.pw - 80)) dir = dir === BIT.left ? BIT.right : BIT.left;
      // выход ведёт сквозь Тень — рывком, он неуязвим
      const through = dir === toward && dist < 40;
      return through && canDash ? dir | BIT.dash : dir;
    }
    // ближайшая угроза кроме самой Тени и её ладоней: искра или волна по полу
    let threat: { cx: number; cy: number } | null = null;
    let td = 1e9;
    for (const e of p.ents) {
      if (e === (boss as unknown) || e.dead || e.touchDamage <= 0 || (e as unknown as { avoidX?: number }).avoidX !== undefined) continue;
      const d = Math.hypot(e.cx - pl.cx, (e.cy - pl.cy) * 1.4);
      if (d < td) {
        td = d;
        threat = e;
      }
    }
    if (threat && td < 46) {
      const tdir = threat.cx > pl.cx ? BIT.right : BIT.left;
      const tback = tdir === BIT.right ? BIT.left : BIT.right;
      if ((threat as unknown as { hittable?: boolean }).hittable === true) {
        if (Math.abs(threat.cy - pl.cy) < 16) {
          this.urgent = true;
          // искра летит в грудь: сбить ударом, не успели — проскочить рывком
          if (td < 15 && canDash && dist > 70) return tdir | BIT.dash;
          if ((threat.cx > pl.cx ? 1 : -1) !== pl.facing) return tdir;
          return BIT.attack;
        }
        // искра сверху (дождь, веер): шаг в сторону
        if (Math.abs(threat.cx - pl.cx) < 14) return canDash && td < 24 ? tback | BIT.dash : tback;
      } else if (td < 14 && canDash && dist > 75) return tdir | BIT.dash; // волна вплотную: проскочить
      else if (pl.onGround && td < 32 && this.jumpHold === 0) this.jumpHold = 14; // волна: перепрыгнуть
      else if (!pl.onGround && pl.body.vy > 0.5 && td < 40 && !this.dj && this.jumpHold === 0 && p.has('double')) {
        // падаем прямо на волну: второй прыжок
        this.dj = true;
        this.djT = 12;
      }
    }
    // зажали в угол — рывком сквозь Тень на простор
    const cornered = (pl.cx < 44 && face > 0) || (pl.cx > p.map.pw - 44 && face < 0);
    const grounded = boss.state === 0 || boss.state === 4 || ((boss.state === 2 || boss.state === 3 || boss.state === 5) && boss.stateT < 20);
    if (cornered && canDash && dist < 46 && grounded) return toward | BIT.dash;
    // вдох света — только когда рядом ничего не летит и Тень далеко
    const far = Math.hypot(boss.cx - pl.cx, boss.cy - pl.cy);
    if (pl.onGround && p.hp < p.save.maxHp && boss.windup <= 0 && td > 110 && (p.focusT > 0 ? far > 60 : p.light >= 1 && far > 120)) return BIT.heal;
    if (boss.state === 1) {
      // рывок сквозь героя: встретить своим рывком в последний миг
      if (boss.stateT >= 19 && boss.stateT < 30 && dist < 84) {
        // этот рывок важнее запрета входить в столб ладони
        this.urgent = true;
        if (canDash) return toward | BIT.dash;
        return 0;
      }
      // рывок ещё не готов — заранее уйти вверх
      if (boss.stateT >= 11 && boss.stateT < 19 && dist < 110 && this.dashCd > 19 - boss.stateT && pl.onGround && this.jumpHold === 0) this.jumpHold = 16;
      // издалека под рывок не подходить
      if (boss.stateT >= 12 && dist >= 84) return dist < 130 ? away : 0;
      if (boss.stateT >= 30) return away;
    }
    // прыжок с ударом вниз: уйти из-под неё
    if (boss.state === 2 && boss.stateT >= 18) {
      // у стены отходить некуда: проскочить под ней, пока она в воздухе
      if (cornered) return canDash && boss.cy < pl.cy - 24 && boss.stateT < 38 ? toward | BIT.dash : 0;
      return canDash && dist < 30 && boss.cy < pl.cy - 12 ? away | BIT.dash : away;
    }
    // очередь искр: отойти, чтобы успевать их сбивать
    if (boss.state === 3 && dist < 80 && !cornered) return away;
    // отскок и залп веером: держать дистанцию, чтобы веер разошёлся
    if (boss.state === 5 && boss.stateT >= 20) return dist < 70 ? away : 0;
    // сближение: держаться на расстоянии удара, не входя в тело
    let m = 0;
    if (dist > 34) m |= toward;
    else if (dist < 22) m |= away;
    else if (pl.facing !== face) m |= toward;
    // в воздухе над Тенью не висеть
    if (!pl.onGround && dist < 34) m = (m & ~(BIT.left | BIT.right)) | away;
    if (dist < 48) m |= BIT.attack;
    return m;
  }
}

/** Отпечаток состояния для проверки детерминизма. */
export function stateHash(p: Play): string {
  const pl = p.player;
  const b = p.bossActive as unknown as { hp?: number } | null;
  return [p.def.id, pl.x.toFixed(2), pl.y.toFixed(2), p.hp, p.save.coins, b?.hp ?? -1, p.ents.length, p.rng.state].join('|');
}
