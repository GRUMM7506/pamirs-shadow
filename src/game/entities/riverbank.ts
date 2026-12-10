import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawText } from '../../gfx/font';
import { CLIFF as C } from '../../world/varzob-cliff';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const BEACON = 'v_upper_lantern';

function set(p: Play, flag: string, line: string): void {
  p.save.flags[flag] = 1;
  p.autosave();
  sound.sfx('lever');
  p.toastMsg(line, '#e3d0a6');
}

/** Каменный груз на заслонке: обычный удар не сдвигает её, отскок безопасен. */
export class RiverBrake extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE + 5;
    this.w = 24;
    this.h = 11;
    this.hittable = true;
    this.solidHit = true;
  }

  override onHit(p: Play, _damage: number, _dir: number, kind: HitKind): boolean {
    if (kind !== 'pogo' || !p.has('pogo')) {
      p.toastMsg('Камень держит заслонку. Нужен удар сверху: {down} + {attack}.', '#e3d0a6');
      return false;
    }
    if (!p.save.flags[C.sluice]) set(p, C.sluice, 'Заслонка села. Вода пошла мимо нижнего настила. Проверь мерку на Обрыве.');
    return true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const closed = !!p.save.flags[C.sluice];
    ctx.fillStyle = '#41333c';
    ctx.fillRect(x - 5, y + 4, 34, 9);
    ctx.fillStyle = '#786257';
    ctx.fillRect(x + 1, y + (closed ? 4 : 0), 23, closed ? 4 : 8);
    ctx.fillStyle = closed ? '#8cddcf' : '#ddb361';
    for (let i = 3; i < 22; i += 5) ctx.fillRect(x + i, y + 5, 2, 2);
    if (!closed) drawText(ctx, '↓', x + 12, y - 14, { align: 'center', color: '#e4bf79', shadow: null });
  }
}

export class RiverSignal extends Entity {
  constructor(tx: number, ty: number, readonly part: 'gauge' | 'beacon') {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 35;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    const f = p.save.flags;
    if (this.part === 'gauge') {
      if (f['boss:dev'] || f[C.crossing]) {
        p.toastMsg('Нижняя метка сухая. Верёвку через мост не снимай.', '#e3d0a6');
      } else if (!f[C.sluice]) {
        p.toastMsg('Вода закрывает нижнюю метку. Вернись к заслонке в Камнепаде.', '#e3d0a6');
      } else if (!f[C.braced]) {
        p.toastMsg('Нижняя метка видна, но настил не закреплён. Начни с левого устоя и догони скобу.', '#e3d0a6');
      } else {
        set(p, C.crossing, 'Мерка сухая, настил держится. Ҳамид идёт отводить людей от моста. К Деву — один.');
      }
      return;
    }
    if (!p.has('wall')) {
      p.toastMsg('Сюда ведут цепкие руки. Святилище за мостом.', '#e3d0a6');
      return;
    }
    if (!f[BEACON]) {
      set(p, BEACON, 'На той стороне машут: огонь заметили. Рыбак может идти к тем, кто его давно ждёт. Спуск открыт.');
    } else {
      p.toastMsg('Фонарь горит. Теперь дорога к озеру видна с обоих берегов.', '#e3d0a6');
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'gauge') {
      ctx.fillStyle = '#4d3a3d';
      ctx.fillRect(x - 23, y - 27, 63, 44);
      ctx.fillStyle = '#c8a487';
      ctx.fillRect(x - 16, y - 24, 40, 34);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#624e51';
        ctx.fillRect(x - 13, y - 22 + 7 * i, 13 + (i % 2) * 7, 1);
      }
      ctx.fillStyle = '#67aebf';
      const h = f[C.sluice] || f['boss:dev'] || f[C.crossing] ? 6 : 23;
      ctx.fillRect(x - 2, y + 9 - h, 24, h);
      drawText(ctx, f[C.crossing] || f['boss:dev'] ? 'МОЖНО' : 'МЕРКА', x + 8, y - 41, { align: 'center', color: '#e9c6a4', shadow: null });
    } else {
      ctx.fillStyle = '#503640';
      ctx.fillRect(x + 2, y - 35, 13, 50);
      ctx.fillStyle = '#a47763';
      ctx.fillRect(x - 6, y - 29, 29, 21);
      ctx.fillStyle = f[BEACON] ? '#ffe29b' : '#453547';
      ctx.fillRect(x - 3, y - 26, 23, 15);
      ctx.fillStyle = '#624549';
      ctx.fillRect(x + 6, y - 27, 2, 17);
      if (f[BEACON]) {
        ctx.fillStyle = '#f3aa6d';
        ctx.fillRect(x + 23, y - 20, 15, 1);
        ctx.fillRect(x - 20, y - 20, 14, 1);
      }
    }
    if (this.near(p)) prompt(p, x + 8, y - 54, this.part === 'gauge' ? 'Проверить мерку' : 'Зажечь верхний фонарь');
  }

  override lights(p: Play): void {
    if (this.part === 'beacon' && p.save.flags[BEACON]) p.lightLayer.add(this.cx, this.y - 20, 100, '#ffc682', 0.62);
  }
}
