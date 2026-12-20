/**
 * Бот: простой реактивный контроллер, который выдаёт маску ввода каждый тик.
 * Используется для записи реплеев (первая зона, первый босс) и их детерминированной проверки.
 * Бот не читерит: управляет только через ввод, как игрок.
 */
import { Beam, BossShot, Bouncer, IcePatch, Phantom, RETORT_REACH, Shockwave, SWIRL_BITE, SWIRL_END } from './game/entities/bosses';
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

interface BossLike {
  cx: number;
  cy: number;
  awake: boolean;
  windup: number;
  dead: boolean;
  state: number;
  stateT: number;
  bossId: string;
  w: number;
  retortT: number;
  reach(x: number, y: number): number;
  /** Хвост змея. */
  segs?: { x: number; y: number }[];
  /** Скорость тарана змея. */
  vx2?: number;
  vy2?: number;
}

/** Бот для боя: держит дистанцию удара, бьёт, перепрыгивает телеграфы и снаряды. */
export class BossBot {
  // An authored arena may have internal shutters before the whole room edges.
  constructor(private readonly floorBounds?: readonly [number,number]) {}

  private nearWall(p: Play, direction: number, margin: number): boolean {
    const [left,right]=this.floorBounds ?? [0,p.map.pw];
    return direction===BIT.left ? p.player.cx-left<margin : right-p.player.cx<margin;
  }

  /** Где герой стоял в последний раз (низ тела): по этому уровню бот судит, какой луч «по коленям». */
  private groundY = 0;

  /**
   * Новые приёмы стражей: отпор, лучи, двойники, ледяные шипы, валуны, мотыльки, водоворот.
   * Правит уже собранный ход: уводит из-под удара, заставляет прыгнуть или, наоборот, не прыгать.
   */
  private dodge(p: Play, boss: BossLike, m: number): number {
    const pl = p.player;
    if (pl.onGround) this.groundY = pl.bottom;
    const canDash = this.dashCd === 0 && p.has('dash');
    const LR = BIT.left | BIT.right;
    // отпор: кольцо сжимается — выйти из него; не успеваем — рывок сквозь удар (он неуязвим)
    if (boss.retortT > 0) {
      const reach = boss.reach(pl.cx, pl.cy);
      if (reach < RETORT_REACH + 14) {
        let away = pl.cx < boss.cx ? BIT.left : BIT.right;
        const wall = this.nearWall(p,away,54);
        if (wall) away = away === BIT.left ? BIT.right : BIT.left;
        m = (m & ~(LR | BIT.attack | BIT.heal | BIT.dash)) | away;
        if (canDash && boss.retortT <= 8 && reach < RETORT_REACH + 6) {
          m |= BIT.dash;
          this.dashCd = 30;
        }
        return m;
      }
    }
    // водоворот Наҳанга: грести прочь, под самый укус — рывок
    if (boss.bossId === 'nahang' && boss.state === 4 && boss.stateT >= 30 && boss.stateT <= SWIRL_END) {
      const away = pl.cx < boss.cx ? BIT.left : BIT.right;
      m = (m & ~(LR | BIT.attack | BIT.down)) | away | (pl.cy > 70 ? BIT.up : 0);
      if (canDash && boss.stateT > SWIRL_END - 9 && boss.reach(pl.cx, pl.cy) < SWIRL_BITE + 8) {
        m |= BIT.dash;
        this.dashCd = 30;
      }
      return m;
    }
    let noJump = false;
    let jump = false;
    // самый срочный луч разбираем последним: его слово решающее
    const order = p.ents.filter((e) => !e.dead).sort((a, b) => (b instanceof Beam ? b.eta : 0) - (a instanceof Beam ? a.eta : 0));
    for (const e of order) {
      const d = pl.cx - e.cx;
      if (e instanceof Beam) {
        if (e.eta <= -e.burn) continue;
        if (e.vertical) {
          // столб: выйти в ближнюю сторону и не шагать в него
          const half = e.w / 2 + 9;
          if (Math.abs(d) < half) m = (m & ~(LR | BIT.dash)) | (d < 0 ? BIT.left : BIT.right);
          else if (Math.abs(d) < half + 7) m &= ~((d < 0 ? BIT.right : BIT.left) | BIT.dash);
        } else if (e.y < this.groundY && e.y + e.h > this.groundY - 22) {
          // полоса по коленям: быть в воздухе, пока горит
          if (e.eta <= 7) jump = true;
        } else if (e.eta < 36) noJump = true; // полоса поверху: не прыгать
      } else if (e instanceof Phantom) {
        const ahead = (e.cx - pl.cx) * -e.dir; // > 0 — двойник ещё не дошёл
        if (ahead < -20) continue;
        const t = Math.max(0, e.eta) + Math.max(0, ahead) / 6.2;
        if (e.lift > 0) {
          if (t < 34) noJump = true;
        } else if (t <= 3 && canDash && e.eta <= 0) {
          // по земле: проскочить сквозь него рывком
          m = (m & ~(LR | BIT.attack | BIT.jump)) | (e.dir > 0 ? BIT.left : BIT.right) | BIT.dash;
          this.dashCd = 24;
          return m;
        } else if (t <= 11 && this.dashCd > t) jump = true;
      } else if (e instanceof IcePatch) {
        const half = e.w / 2 + 8;
        if (!pl.onGround) {
          // падаем на шипы: увести в сторону, а если не выходит — второй прыжок
          if (Math.abs(d) < half + 4) {
            m = (m & ~LR) | (d < 0 ? BIT.left : BIT.right);
            if (pl.body.vy > 1 && pl.bottom > e.y - 26 && Math.abs(d) < half - 2) this.rescue(p);
          }
        } else if (Math.abs(d) < half) m = (m & ~LR) | (d < 0 ? BIT.left : BIT.right);
        else if (Math.abs(d) < half + 16 && m & (d < 0 ? BIT.right : BIT.left)) jump = true;
      } else if (e instanceof Shockwave) {
        // падаем прямо на волну — второй прыжок
        const near = Math.abs(d) < 30 && d * e.dir > -8;
        if (near && !pl.onGround && pl.body.vy > 0.5 && pl.bottom > e.y - 30) this.rescue(p);
      } else if (e instanceof Bouncer) {
        const coming = d * e.vx > 0;
        if (Math.abs(d) > 50 || !coming) continue;
        const into = e.vx > 0 ? BIT.left : BIT.right; // навстречу валуну
        // навстречу — это к стражу: рывок и шаг туда годятся, только если не влетим в него
        const room = Math.abs(pl.cx - boss.cx) > 96;
        if (e.y + e.h < pl.y - 4) {
          // высокий отскок: не прыгать и не убегать вровень с ним — пропустить над собой
          noJump = true;
          m = (m & ~LR) | (room ? into : 0);
        } else if (canDash && room && Math.abs(d) < 26) {
          m = (m & ~(LR | BIT.attack | BIT.jump)) | into | BIT.dash;
          this.dashCd = 24;
          return m;
        } else if (Math.abs(d) < 38) jump = true;
      } else if (e instanceof BossShot && e.homing > 0) {
        // мотылёк тьмы на уровне груди — развернуться и сбить
        if (Math.abs(d) < 34 && Math.abs(e.cy - pl.cy) < 14) {
          const to = d < 0 ? 1 : -1;
          m = (m & ~(LR | BIT.dash)) | (pl.facing !== to ? (to > 0 ? BIT.right : BIT.left) : 0);
          if (p.time % 8 < 4) m |= BIT.attack;
          else m &= ~BIT.attack;
        }
      }
    }
    if (noJump) {
      this.jumpHold = 0;
      this.djT = 0;
      m &= ~BIT.jump;
    } else if (jump && pl.onGround && this.jumpHold === 0) this.jumpHold = 15;
    return m;
  }

  /** Второй прыжок в воздухе: отпустить кнопку на кадр и нажать снова. */
  private rescue(p: Play): void {
    if (this.dj || this.djT > 0 || !p.has('double')) return;
    this.dj = true;
    this.jumpHold = 0;
    this.djT = 14;
  }

  /** Лечиться можно, только когда рядом ничего не готовится ударить. */
  private calm(p: Play, boss: BossLike): boolean {
    if (boss.retortT > 0) return false;
    const pl = p.player;
    for (const e of p.ents) {
      if (e.dead) continue;
      if (e instanceof Beam && e.eta > -e.burn && (e.vertical ? Math.abs(pl.cx - e.cx) < e.w / 2 + 16 : true)) return false;
      if (e instanceof Phantom || e instanceof Bouncer) return false;
      if (e instanceof IcePatch && Math.abs(pl.cx - e.cx) < 24) return false;
      // волна по полу или снаряд на подлёте
      if (e !== (boss as unknown) && e.touchDamage > 0 && Math.abs(e.cx - pl.cx) < 150 && Math.abs(e.cy - pl.cy) < 60) return false;
    }
    return true;
  }

  /**
   * Повадки стражей: на замах не прыгаем наугад, а отвечаем как человек —
   * отходим, проскакиваем рывком сквозь бросок, стоим и бьём, пока можно.
   * Возвращает ход и признак «на замах не прыгать».
   */
  private tactic(p: Play, boss: BossLike, m0: number): [number, boolean] {
    const pl = p.player;
    let m = m0;
    const dx = boss.cx - pl.cx;
    const LR = BIT.left | BIT.right;
    const toward = dx > 0 ? BIT.right : BIT.left;
    const away = dx > 0 ? BIT.left : BIT.right;
    const canDash = this.dashCd === 0 && p.has('dash');
    const gap = boss.reach(pl.cx, pl.cy);
    const walled = this.nearWall(p,away,50);
    /** Держаться не ближе keep; у стены — проскочить сквозь стража. */
    const back = (keep: number): void => {
      m &= ~(LR | BIT.attack | BIT.up);
      if (gap >= keep) return;
      if (!walled) m |= away;
      else if (canDash && gap < 16) {
        m |= toward | BIT.dash;
        this.dashCd = 30;
      } else if (gap >= 16) m |= toward;
    };
    /** Страж несётся по земле: рывок сквозь него, нет рывка — прыжок. */
    const through = (trigger: number): void => {
      if (gap > trigger) return;
      if (canDash) {
        m = (m & ~(LR | BIT.attack | BIT.jump)) | toward | BIT.dash;
        this.dashCd = 30;
      } else if (pl.onGround && this.jumpHold === 0) this.jumpHold = 18;
    };
    switch (boss.bossId) {
      case 'serpent': {
        if (boss.state === 4) return [m, true]; // оглушён — бить
        // голова низко или целится — отойти на пару шагов; под высоко летящим можно стоять
        const low = boss.cy > pl.cy - 56;
        if (boss.state === 2) {
          // таран: сойти с точки, куда он бьёт, и ждать рядом — оглушённого надо успеть достать
          const vy = boss.vy2 ?? 0;
          const hitX = vy > 0.3 ? boss.cx + ((boss.vx2 ?? 0) * (pl.cy - boss.cy)) / vy : boss.cx;
          const off = pl.cx - hitX;
          m &= ~(LR | BIT.attack | BIT.up);
          if (Math.abs(off) < 40) {
            let side = off >= 0 ? BIT.right : BIT.left;
            if ((side === BIT.left && pl.cx < 40) || (side === BIT.right && pl.cx > p.map.pw - 40)) side = side === BIT.left ? BIT.right : BIT.left;
            m |= side;
            // не успеваем шагом — рывком
            const eta = Math.hypot(dx, boss.cy - pl.cy) / 5;
            if (canDash && Math.abs(off) < 26 && eta < 9) {
              m |= BIT.dash;
              this.dashCd = 30;
            }
          }
        } else if (boss.state === 1 || low) back(46);
        else m &= ~(BIT.up | BIT.attack);
        // хвост: не стоять под низкими вывесками
        for (const sg of boss.segs ?? []) {
          if (Math.abs(sg.x - pl.cx) < 20 && Math.abs(sg.y - pl.cy) < 34) {
            m = (m & ~LR) | (sg.x > pl.cx ? BIT.left : BIT.right);
            break;
          }
        }
        return [m, true];
      }
      case 'dev':
        if (boss.state === 1) back(58);
        else if (boss.state === 2) back(96);
        else if (boss.state === 3 && boss.stateT >= 28) {
          m &= ~LR;
          through(30);
        }
        return [m, true];
      case 'leopard':
        if (boss.state === 1 && boss.stateT >= 18) {
          // прыжок на героя: уйти с места, у стены — проскочить под ним
          if (walled && boss.cy < pl.cy - 26 && canDash) {
            m = (m & ~(LR | BIT.attack)) | toward | BIT.dash;
            this.dashCd = 30;
          } else back(84);
        } else if ((boss.state === 3 || boss.state === 5) && boss.stateT >= 26 && boss.stateT < 60) {
          m &= ~LR;
          through(34);
        }
        return [m, true];
    }
    return [m, false];
  }

  jumpHold = 0;
  dashCd = 0;
  dj = false;
  djT = 0;
  breath = false;
  ramUp = 0;
  step(p: Play): number {
    const pl = p.player;
    const boss = p.bossActive as unknown as BossLike | null;
    let m = 0;
    if (!boss || boss.dead) {
      // войти в арену
      return pl.cx < p.map.pw / 2 ? BIT.right : BIT.left;
    }
    const dx = boss.cx - pl.cx;
    const dist = Math.abs(dx);
    const face = dx > 0 ? 1 : -1;
    if (boss.bossId === 'shadow') return this.shadow(p, boss, dist, face);
    // рывок доводим до конца: прыжок или удар его обрывают, а с ним и неуязвимость
    if (pl.state === 'dash') {
      if (this.dashCd > 0) this.dashCd--;
      if (this.jumpHold > 0) this.jumpHold--;
      return 0;
    }
    const hand = this.hand(p);
    if (hand >= 0) return hand;
    // вдох света: страж далеко и не замахивается — залечить рану
    const far = Math.hypot(dx, boss.cy - pl.cy);
    if (!pl.inWater && pl.onGround && p.hp < p.save.maxHp && boss.windup <= 0 && this.calm(p, boss) && (p.focusT > 0 ? far > 60 : p.light >= 1 && far > 130)) return BIT.heal;
    // широкого стража держим на длине удара от бока, а не от середины
    const hw = boss.w / 2;
    if (dist > Math.max(30, hw + 14)) m |= face > 0 ? BIT.right : BIT.left;
    else if (dist < Math.max(16, hw + 9)) m |= face > 0 ? BIT.left : BIT.right;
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
    const above = dy < -20 && !pl.inWater && (boss.bossId !== 'serpent' || boss.state === 4);
    // издалека копит замах на подходе; вблизи отпускает — тяжёлый удар, дальше обычные
    if (dist < (wide ? 58 : Math.max(48, hw + 32))) {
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
    if (this.dashCd > 0) this.dashCd--;
    const [tm, calmWindup] = this.tactic(p, boss, m);
    m = tm;
    // уклонение: снаряд на уровне тела — прыжок; падает сверху — шаг в сторону
    let danger = false;
    for (const e of p.ents) {
      if (e === (boss as unknown) || e.dead || e.touchDamage <= 0) continue;
      if (e instanceof Beam || e instanceof Phantom || e instanceof IcePatch || e instanceof Bouncer) continue; // их разбирает dodge
      const ex = e.cx - pl.cx;
      const ey = e.cy - pl.cy;
      if (e instanceof BossShot && e.homing === 0 && e.vy > 0.5 && Math.abs(e.vx) < 1.2 && ey < 6) {
        // падает сверху: не прыгать навстречу, а выйти из-под него
        if (ey > -120 && Math.abs(ex) < 16) {
          const side = ex > 0 ? BIT.left : BIT.right;
          const wall = this.nearWall(p,side,30);
          m = (m & ~(BIT.left | BIT.right)) | (wall ? (side === BIT.left ? BIT.right : BIT.left) : side);
        }
        continue;
      }
      if (Math.abs(ex) < 40 && Math.abs(ey) < 30) danger = true;
    }
    if ((danger || (boss.windup > 0 && !calmWindup)) && pl.onGround && this.jumpHold === 0) this.jumpHold = 14;
    if (danger && !pl.onGround && this.dashCd === 0 && p.has('dash') && !(m & BIT.dash)) {
      // рядом со стражем — только прочь от него: рывок кончится, а он всё ещё жжётся
      if (dist < 90) {
        const away=dx>0?BIT.left:BIT.right;
        m=(m&~(BIT.left|BIT.right))|(this.floorBounds&&this.nearWall(p,away,65)?(dx>0?BIT.right:BIT.left):away);
      }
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
    // над наземным стражем не висеть: приземлишься ему на рога
    if ((boss.bossId === 'dev' || boss.bossId === 'leopard') && !pl.onGround && dist < hw + 26) {
      const away=dx>0?BIT.left:BIT.right;
      m=(m&~(BIT.left|BIT.right))|(this.floorBounds&&this.nearWall(p,away,45)?(dx>0?BIT.right:BIT.left):away);
    }
    m = this.dodge(p, boss, m);
    if (this.jumpHold > 0) {
      m |= BIT.jump;
      this.jumpHold--;
    }
    // рывок у бота — только уход: без случайного выпада в сторону от стража
    if (m & BIT.dash) m &= ~BIT.attack;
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
  private shadow(p: Play, boss: BossLike, dist: number, face: number): number {
    const pl = p.player;
    if (this.dashCd > 0) this.dashCd--;
    // рывок доводим до конца: прыжок его обрывает, а вместе с ним и неуязвимость
    if (pl.state === 'dash') return 0;
    this.urgent = false;
    let m = this.shadowPlan(p, boss, dist, face);
    if (m & BIT.heal && this.calm(p, boss)) return BIT.heal;
    m = this.dodge(p, boss, m);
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
