import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';

export const BELLOWS_PRESSURE_FRAMES = 120;
export const BELLOWS_FILL_FRAMES = 36;
export type BellowsPart = 'left' | 'right' | 'tank';
export type BellowsMode = 'idle' | 'primed' | 'expired' | 'filled';

const COPY = {
  prime: [
    'Левая мембрана держит напор. Теперь ударь по правой сверху.',
    'Пардаи чап фишорро нигоҳ медорад. Акнун аз боло ба пардаи рост бизан.',
    'The left membrane has pressure. Strike the right one from above.',
  ],
  dry: [
    'Справа нет напора. Начни с левой мембраны.',
    'Аз рост фишор нест. Аз пардаи чап сар кун.',
    'No pressure on the right. Start with the left membrane.',
  ],
  spent: [
    'Напор ушёл. Сетка внизу; попробуй ещё раз слева.',
    'Фишор рафт. Шабака поён аст; аз чап боз кӯшиш кун.',
    'Pressure ran out. The net is below; try again from the left.',
  ],
  fill: [
    'Нижний бак наполняется.',
    'Зарфи поён пур шуда истодааст.',
    'The lower tank is filling.',
  ],
} as const;

export class FannBellows extends Entity {
  private primedAt: number | null = null;
  private filledAt: number | null = null;
  private dipAt = -100;
  private announcedExpiry = true;

  constructor(tx: number, ty: number, tw: number, readonly part: BellowsPart) {
    super();
    this.x = tx*TILE;
    this.y = ty*TILE;
    this.w = tw*TILE;
    this.h = part === 'tank' ? 24 : 5;
    this.hittable = part !== 'tank';
  }

  status(now: number): BellowsMode {
    if (this.filledAt !== null) return 'filled';
    if (this.primedAt === null) return 'idle';
    return this.remaining(now) > 0 ? 'primed' : 'expired';
  }

  remaining(now: number): number {
    return this.primedAt === null || this.filledAt !== null ? 0 :
      Math.max(0, Math.min(BELLOWS_PRESSURE_FRAMES, this.primedAt + BELLOWS_PRESSURE_FRAMES - now));
  }

  fillProgress(now: number): number {
    return this.filledAt === null ? 0 : Math.max(0, Math.min(1, (now - this.filledAt)/BELLOWS_FILL_FRAMES));
  }

  private controls(p: Play): FannBellows | undefined {
    return p.ents.find((e): e is FannBellows => e instanceof FannBellows && e.part === 'tank');
  }

  private feedback(p: Play, key: keyof typeof COPY, color: string): void {
    const lang = p.game.settings.lang;
    p.toastMsg(COPY[key][lang === 'tg' ? 1 : lang === 'en' ? 2 : 0], color);
  }

  override update(p: Play): void {
    if (this.part !== 'tank' || this.announcedExpiry || this.status(p.roomTime) !== 'expired') return;
    this.announcedExpiry = true;
    if (Math.abs(p.player.cx - this.cx) <= 12*TILE && Math.abs(p.player.cy - this.cy) <= 6*TILE) {
      this.feedback(p,'spent','#dbb999');
    }
  }

  override onHit(p: Play, _dmg: number, _dir: number, kind: HitKind): boolean {
    const pl = p.player, swing = p.attack;
    if (!this.hittable || kind !== 'pogo' || !p.has('pogo') || !swing || swing.dir !== 'down' ||
        swing.pogoDone || pl.onGround || pl.inWater || pl.state !== 'normal' || pl.body.vy <= 0 ||
        pl.bottom < this.y-20 || pl.bottom > this.y+2) return false;
    const tank = this.controls(p);
    if (!tank) return false;
    const now = p.roomTime;
    this.dipAt = now;
    sound.sfx('clink');
    // Reuse the actual pogo impulse without reporting a combat hit. That would
    // mint Light, hit streaks and possibly persistent tutorial progress.
    swing.pogoDone = true;
    pl.pogo();
    p.attackCd = Math.min(p.attackCd,10);
    pl.pogoSafe = 12;
    p.event('pogo',pl.cx,pl.bottom);

    const mode = tank.status(now);
    if (mode === 'filled') return false;
    if (this.part === 'left') {
      tank.primedAt = now;
      tank.announcedExpiry = false;
      this.feedback(p,'prime','#f5c176');
    } else if (mode === 'primed') {
      tank.filledAt = now;
      sound.sfx('lever');
      this.feedback(p,'fill','#9ddcce');
    } else {
      tank.announcedExpiry = true;
      this.feedback(p,mode === 'expired' ? 'spent' : 'dry','#dbb999');
    }
    return false;
  }

  override render(c: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const now = p.roomTime;
    const tank = this.part === 'tank' ? this : this.controls(p);
    const mode = tank?.status(now) ?? 'idle';
    const warm = mode === 'primed', filled = mode === 'filled';
    if (this.part !== 'tank') {
      const dip = Math.max(0,3-Math.floor((now-this.dipAt)/3));
      c.fillStyle='#271e28'; c.fillRect(x+1,y+1,this.w-2,10);
      c.fillStyle='#785344'; c.fillRect(x+2,y+3,4,7); c.fillRect(x+this.w-6,y+3,4,7);
      c.fillStyle='#ad8059'; c.fillRect(x+3,y+1,this.w-6,3);
      c.fillStyle=filled?'#86c9bc':warm?'#e7b36f':'#a56e50';
      c.fillRect(x+6,y+dip,this.w-12,3);
      c.fillStyle=warm?'#ffe0a2':'#c88e5f';
      for (let dx=8;dx<this.w-7;dx+=7) c.fillRect(x+dx,y+1+dip,3,1);
      // Asymmetric physical marks: one notch left, two right; not a colour puzzle.
      c.fillStyle='#443236';
      c.fillRect(x+Math.floor(this.w/2)-4,y+5,2,3);
      if (this.part==='right') c.fillRect(x+Math.floor(this.w/2)+1,y+5,2,3);
      return;
    }

    const rim = Math.round(this.w*.17), w = this.w-2*rim;
    c.fillStyle='#2d2a36'; c.fillRect(x-16,y+8,this.w+32,6);
    c.fillStyle='#63554f'; c.fillRect(x-16,y+8,this.w+32,1);
    if (warm) {
      const remaining=this.remaining(now);
      c.fillStyle='#ebad69';
      for (let i=0;i<3;i++) {
        if (remaining<=i*BELLOWS_PRESSURE_FRAMES/3) continue;
        const dx=((now*2+i*26)%(this.w+30));
        c.fillRect(x-15+dx,y+10,4,1);
      }
    } else if (filled) {
      c.fillStyle='#8bc9b6'; c.fillRect(x+w/3,y+10,this.w-w*2/3,1);
    }
    c.fillStyle='#322733'; c.fillRect(x+rim-4,y+3,w+8,21);
    c.fillStyle='#a07d61'; c.fillRect(x+rim-2,y+2,w+4,3); c.fillRect(x+rim-2,y+21,w+4,2);
    c.fillStyle='#4a454d'; c.fillRect(x+rim,y+5,w,16);
    const level = Math.floor(15*this.fillProgress(now));
    if (level>0) {
      c.fillStyle='#3a807e'; c.fillRect(x+rim+1,y+21-level,w-2,level);
      c.fillStyle='#8bcebd'; c.fillRect(x+rim+1,y+21-level,w-2,1);
      if (level>=4) { c.fillStyle='#529b8e'; c.fillRect(x+rim+4,y+23-level,w-9,1); }
    }
    c.fillStyle='#735e53';
    for (let n=0;n<4;n++) c.fillRect(x+rim+w-7,y+7+n*3,4,1);
  }
}
