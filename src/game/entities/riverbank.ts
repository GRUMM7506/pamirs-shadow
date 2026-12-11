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
    if (!p.save.flags[C.sluice]) set(p, C.sluice, 'Заслонка села. Вода пошла мимо нижнего настила. На Обрыве закрепи настил и подойди к рейке уровня воды.');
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
    if (p.modal || !this.near(p)) return;
    const f = p.save.flags;
    if (this.part === 'gauge') {
      // The rack is an indicator, not a hidden switch. Walk up to it on the shelf.
      const dry = !!f[C.sluice] || !!f[C.crossing] || !!f['boss:dev'];
      const ready = dry && !!f[C.braced];
      if (ready && !f[C.crossing] && !f['boss:dev'] && p.player.onGround) {
        set(p, C.crossing, 'Вода ниже красной черты, настил держится. Прыгай по настилам наверх, к мосту Дева.');
        return;
      }
      if (!p.input.pressed('up')) return;
      p.input.consume();
      if (f['boss:dev'] || f[C.crossing]) {
        p.toastMsg('Вода ниже красной черты, настил держится. К мосту — по настилам наверх.', '#e3d0a6');
      } else if (!dry) {
        p.toastMsg('Вода закрывает красную черту. Вернись к заслонке в Камнепаде.', '#e3d0a6');
      } else if (!ready) {
        p.toastMsg('Вода ушла, но настил не закреплён. Ударь сверху по левому устою, затем по правой скобе.', '#e3d0a6');
      } else {
        p.toastMsg('Приземлись на уступ рядом с рейкой. Отсюда видно, ниже ли вода красной черты.', '#e3d0a6');
      }
      return;
    }
    if (!p.input.pressed('up')) return;
    p.input.consume();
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
      const dry = !!f[C.sluice] || !!f[C.crossing] || !!f['boss:dev'];
      const pass = !!f[C.crossing] || !!f['boss:dev'];
      const timber = '#594340';
      // A narrow measuring rack, not a billboard. Wood, iron and water have separate silhouettes.
      ctx.fillStyle = '#272936';
      ctx.fillRect(x - 11, y - 37, 38, 53);
      ctx.fillStyle = timber;
      ctx.fillRect(x - 11, y - 37, 5, 53);
      ctx.fillRect(x + 22, y - 37, 5, 53);
      ctx.fillStyle = '#997459';
      ctx.fillRect(x - 9, y - 36, 1, 50);
      ctx.fillRect(x + 23, y - 36, 1, 50);
      ctx.fillStyle = '#8a8270';
      ctx.fillRect(x - 4, y - 34, 24, 45);
      ctx.fillStyle = '#ab9676';
      ctx.fillRect(x - 2, y - 33, 21, 43);
      ctx.fillStyle = '#413f45';
      for (let i = 0; i < 6; i++) ctx.fillRect(x, y - 27 + 6 * i, i % 2 === 0 ? 11 : 6, 1);
      const level = dry ? y + 5 : y - 20;
      ctx.fillStyle = '#557f8c';
      ctx.fillRect(x + 14, level, 5, y + 10 - level);
      ctx.fillStyle = '#9ac8cc';
      ctx.fillRect(x + 14, level, 5, 1);
      ctx.fillStyle = '#b95c49';
      ctx.fillRect(x - 2, y - 11, 21, 2);
      ctx.fillStyle = '#3e343a';
      for (const dx of [-9, 24]) for (const dy of [-34, 9]) ctx.fillRect(x + dx, y + dy, 2, 2);
      if (f[C.sluice] || pass) {
        ctx.fillStyle = pass ? '#94cfbb' : '#d0a175';
        ctx.fillRect(x + 31, y - 30, 4, 8);
      }
      drawText(ctx, pass ? 'К МОСТУ НАВЕРХ' : 'УРОВЕНЬ ВОДЫ', x + 8, y - 51, {
        align: 'center', color: pass ? '#b5e6c9' : '#efd5b1',
      });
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
    if (this.near(p) && this.part === 'beacon') prompt(p, x + 8, y - 54, 'Зажечь верхний фонарь');
  }

  override lights(p: Play): void {
    if (this.part === 'beacon' && p.save.flags[BEACON]) p.lightLayer.add(this.cx, this.y - 20, 100, '#ffc682', 0.62);
  }
}
