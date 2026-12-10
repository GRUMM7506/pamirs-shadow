import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawText } from '../../gfx/font';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';

/** Стопор освобождается сверху; муфта на высокой полке — отдельная часть привода. */
export class MillBrake extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE + 5;
    this.w = 24;
    this.h = 11;
    this.hittable = true;
    this.solidHit = true;
  }

  override onHit(p: Play, _dmg: number, _dir: number, kind: HitKind): boolean {
    if (kind !== 'pogo' || !p.has('pogo')) {
      p.toastMsg('Стопор заклинило. Ударь сверху: {down} + {attack}.', '#ffd46b');
      return false;
    }
    if (!p.save.flags.mill_brake) {
      p.save.flags.mill_brake = 1;
      p.toastMsg(p.save.flags.mill_clutch ? 'Колесо пошло! В сушильню можно пройти.' : 'Стопор снят. Осталась муфта в Шахте противовеса.', '#ffd46b');
      sound.sfx('lever');
      p.autosave();
    }
    return true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const on = !!p.save.flags.mill_brake;
    ctx.fillStyle = '#292534';
    ctx.fillRect(x - 2, y + 5, 28, 6);
    ctx.fillStyle = on ? '#80c5ae' : '#c99361';
    ctx.fillRect(x, y + (on ? 6 : 0), 24, on ? 3 : 8);
    ctx.fillStyle = '#f3db9b';
    for (let i = 2; i < 22; i += 6) ctx.fillRect(x + i, y + (on ? 6 : 0), 3, 2);
    if (!on) drawText(ctx, '↓', x + 9, y - 15, { color: '#ffd46b' });
  }
}

/** Сухое зерно на полке и мешок с хлебом, который остаётся после доставки. */
export class MillCargo extends Entity {
  constructor(tx: number, ty: number, readonly display: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 24;
    this.h = 16;
  }

  override onTouch(p: Play): void {
    if (this.display || p.save.flags['qi:mill_flour'] || !p.save.flags.mill_brake || !p.save.flags.mill_clutch) return;
    p.save.flags['qi:mill_flour'] = 1;
    p.questNote = { head: 'Мешок снят с сушилки', name: 'Последний помол', color: '#ffd46b', t: 0 };
    p.toastMsg('На мешке два имени: Халим и Юсуф. Вернись к Халиму на склад. В приводе есть спуск.', '#ffd46b');
    sound.sfx('chest');
    p.autosave();
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (this.display ? p.save.flags['q:mill_flour'] !== 2 : !!p.save.flags['qi:mill_flour']) return;
    ctx.fillStyle = '#6a4a39';
    ctx.fillRect(x, y + 3, 23, 13);
    ctx.fillStyle = '#c8ab79';
    ctx.fillRect(x + 1, y + 4, 21, 11);
    ctx.fillRect(x + 5, y, 14, 4);
    ctx.fillStyle = '#684d3d';
    ctx.fillRect(x + 4, y + 3, 16, 1);
    ctx.fillStyle = '#8d4d52';
    ctx.fillRect(x + 7, y + 7, 9, 5);
    ctx.fillStyle = '#e5d8aa';
    ctx.fillRect(x + 9, y + 8, 5, 1);
    if (this.display) {
      ctx.fillStyle = '#c38350';
      ctx.fillRect(x - 5, y + 11, 9, 4);
      ctx.fillStyle = '#f6d998';
      ctx.fillRect(x - 4, y + 10, 7, 2);
    }
  }

  override lights(p: Play): void {
    if (!this.display && !p.save.flags['qi:mill_flour']) p.lightLayer.add(this.cx, this.cy, 30, '#ffe3a1', 0.3, 0.1);
  }
}

export class MillDrive extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.w = 80;
    this.h = 80;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const running = !!p.save.flags.mill_clutch && !!p.save.flags.mill_brake;
    ctx.strokeStyle = '#786950';
    ctx.lineWidth = 3;
    for (const dy of [-30, 30]) {
      ctx.beginPath();
      ctx.moveTo(x + 40, y + 40 + dy);
      ctx.lineTo(x + 160, y + 40 + dy / 2);
      ctx.stroke();
    }
    for (const [dx, radius] of [[40, 34], [160, 18]] as const) {
      ctx.save();
      ctx.translate(x + dx, y + 40);
      ctx.rotate(running ? p.roomTime * 0.035 : 0.2);
      ctx.strokeStyle = '#b99a6b';
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      for (let n = 0; n < 6; n++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillStyle = '#827365';
        ctx.fillRect(-2, -radius, 4, radius * 2);
      }
      ctx.restore();
    }
    ctx.fillStyle = running ? '#94d0a5' : '#d19969';
    ctx.fillRect(x + 36, y + 36, 8, 8);
  }
}

/** Сушильные связки, балки и подъёмные канаты — следы работы, отдельные от коллизий. */
export class MillScenery extends Entity {
  constructor(readonly room: string) {
    super();
    this.w = 480;
    this.h = 272;
    this.z = -2;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    ctx.fillStyle = '#4c4140';
    ctx.fillRect(x + 17, y + 22, 446, 5);
    ctx.fillStyle = '#7e6750';
    ctx.fillRect(x + 17, y + 22, 446, 1);
    if (this.room === 'v_mill_drying') {
      for (let n = 0; n < 6; n++) {
        const bx = x + 50 + n * 39;
        const by = y + 43 + (n % 2) * 10;
        ctx.fillStyle = '#8c795a';
        ctx.fillRect(bx, y + 27, 1, by - y - 27);
        ctx.fillStyle = '#86724d';
        for (let stalk = -3; stalk <= 3; stalk += 2) {
          ctx.fillRect(bx + stalk, by, 1, 18 - Math.abs(stalk));
          for (let grain = 0; grain < 5; grain++) {
            ctx.fillStyle = grain % 2 ? '#c3a86a' : '#a88d59';
            ctx.fillRect(bx + stalk - (grain % 2), by + 2 + grain * 2, 2, 1);
          }
        }
        ctx.fillStyle = '#695344';
        ctx.fillRect(bx - 3, by + 12, 7, 1);
      }
      for (let n = 0; n < 4; n++) {
        ctx.fillStyle = '#5d4d41';
        ctx.fillRect(x + 354, y + 100 + n * 23, 91, 3);
        ctx.fillStyle = '#b19a70';
        for (let i = 0; i < 8; i++) ctx.fillRect(x + 358 + i * 11, y + 95 + n * 23, 7, 4);
      }
    } else if (this.room === 'v_mill_bag_chute') {
      for (const dx of [218, 282]) {
        ctx.fillStyle = '#8c7658';
        ctx.fillRect(x + dx, y, 2, 220);
        for (let i = 0; i < 220; i += 7) {
          ctx.fillStyle = '#b39b6e';
          ctx.fillRect(x + dx, y + i, 2, 2);
        }
      }
      ctx.fillStyle = '#614c42';
      ctx.fillRect(x + 214, y + 221, 72, 6);
    } else {
      ctx.fillStyle = '#554846';
      for (const dx of [136, 417]) ctx.fillRect(x + dx, y + 27, 5, 201);
      ctx.fillStyle = '#837057';
      for (let n = 0; n < 8; n++) ctx.fillRect(x + 65 + n * 3, y + 50, 1, 60);
      if (p.save.flags.mill_brake && p.save.flags.mill_clutch) {
        ctx.fillStyle = '#bda77a';
        for (let n = 0; n < 8; n++) ctx.fillRect(x + 355 + n * 3, y + 125 + ((p.roomTime + n * 11) % 38), 1, 2);
      }
    }
  }
}
