import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import type { Solid } from '../../engine/tilemap';
import { FANN_SALT_LIFT_BRAKE, SALT_LIFT_LAYOUT, saltLiftNext, type SaltDock } from '../../world/fann-salt-lift';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';

export class FannSaltCage extends Entity {
  readonly solid: Solid;
  private dock: SaltDock = 0;
  private target: SaltDock = 0;
  private standing = 0;

  constructor(p: Play, x: number, y: number, w: number) {
    super();
    this.x = x*TILE; this.y = y*TILE; this.w = w*TILE; this.h = 8;
    this.solid = {x:this.x,y:this.y,w:this.w,h:this.h,active:true,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.solid);
  }

  call(dock: SaltDock, brakeReleased: boolean): void {
    if (dock === 2 && !brakeReleased) return;
    this.target = dock;
    this.standing = 0;
  }

  override update(p: Play): void {
    const pl = p.player;
    const rides = pl.bottom === this.y && pl.x + pl.body.w > this.x && pl.x < this.x + this.w && pl.body.vy >= 0;
    const goal = SALT_LIFT_LAYOUT.docks[this.target]*TILE;
    if (goal === this.y) {
      this.dock = this.target;
      this.standing = rides ? this.standing+1 : 0;
      if (this.standing >= (this.dock === 1 ? 90 : 60)) this.call(saltLiftNext(this.dock, !!p.save.flags[FANN_SALT_LIFT_BRAKE]), true);
      this.solid.dy = 0;
      return;
    }
    const speed = Math.sign(goal-this.y)*Math.min(6, Math.abs(goal-this.y));
    this.y += speed;
    if (this.y === goal && Math.abs(pl.cy-this.y) < 20*TILE) sound.sfx('clink');
    this.solid.y = this.y;
    this.solid.dy = speed;
    // Carriage travel is vertically clear. Move its passenger exactly as on an ordinary platform.
    if (rides) {
      pl.body.moveY(p.map,speed);
      if (speed < 0) pl.body.y = this.y-pl.body.h;
    }
  }

  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    ctx.fillStyle='#7b6546';
    ctx.fillRect(x+5,y-19,1,20);
    ctx.fillRect(x+this.w-6,y-19,1,20);
    ctx.fillStyle='#201917';
    ctx.fillRect(x,y,this.w,8);
    ctx.fillStyle='#bd9b63';
    ctx.fillRect(x+1,y,this.w-2,3);
  }
}

export class FannSaltCall extends Entity {
  constructor(x: number, y: number, readonly dock: SaltDock, readonly brake: boolean) {
    super();
    this.x = x*TILE+3; this.y = y*TILE+2; this.w = 10; this.h = 14;
    this.hittable = true;
  }

  override onHit(p: Play, _dmg: number, _dir: number, kind: HitKind): boolean {
    if (kind !== 'melee') return false;
    if (this.brake) {
      if (p.save.flags[FANN_SALT_LIFT_BRAKE]) return false;
      p.save.flags[FANN_SALT_LIFT_BRAKE] = 1;
      p.autosave();
      const lang = p.game.settings.lang;
      p.toastMsg(lang === 'tg' ? 'Тормоз кушода шуд. Қафас то боло меравад.' :
        lang === 'en' ? 'Brake released. The cage can reach the upper dock.' :
          'Стопор снят. Клеть поднимется к верхней площадке.', '#f5bd73');
      return false;
    }
    const cage = p.ents.find((e): e is FannSaltCage => e instanceof FannSaltCage);
    cage?.call(this.dock, !!p.save.flags[FANN_SALT_LIFT_BRAKE]);
    return false; // a service handle is not a combat hit
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    ctx.fillStyle='#201917';
    ctx.fillRect(x,y,this.w,this.h);
    ctx.fillStyle=this.brake && !p.save.flags[FANN_SALT_LIFT_BRAKE] ? '#f5bd73' : '#7adabe';
    ctx.fillRect(x+2,y+3,6,3);
    ctx.fillRect(x+4,y+6,2,5);
  }
}
