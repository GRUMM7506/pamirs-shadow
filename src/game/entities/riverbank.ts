import { drawStoryProp } from '../../gfx/story-props';
import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { drawText } from '../../gfx/font';
import { expedition } from '../../world/expedition-mode';
import { CLIFF as C, UPPER_BEACON as BEACON } from '../../world/varzob-cliff';
import { Entity, type HitKind } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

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
    if (!p.save.flags[C.sluice]) set(p, C.sluice, p.def?.id === 'v_gorge' ? 'Заслонка поднялась. Справа стоянка у реки.' : 'Вода спала. На Обрыве закрепи трос, чтобы поднять настил к мосту.');
    return true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const closed = !!p.save.flags[C.sluice];
    drawStoryProp(ctx, 'riverBrake', x + 12, y + 13, +closed);
    if (!closed) drawText(ctx, '↓', x + 12, y - 14, { align: 'center', color: '#e4bf79', shadow: null });
  }
}

const expeditionBeaconText = {
  ru: {
    action: 'Зажечь фонарь', done: 'Ответный огонь. Решётка слева на Перевале открыта.',
    repeat: 'К Берегу через Канал, Ключ и левую решётку Перевала.',
    need: 'Нужен дар стены. Знак скоб в Расщелине за Мостом Дева.', lit: 'Фонарь горит',
  },
  tg: {
    action: 'Чароғро фурӯзон кун', done: 'Аз он сӯ чароғ ҷавоб дод. Панҷараи чапи Ағба боз шуд.',
    repeat: 'Ба Соҳил аз Нова, Чашма ва панҷараи чапи Ағба рав.',
    need: 'Дари девор лозим аст. Нишони чангакҳо дар Шикоф, пас аз Пули Дев.', lit: 'Чароғ фурӯзон аст',
  },
  en: {
    action: 'Light the beacon', done: 'A light answers. The left grille at the Pass is open.',
    repeat: 'For Shore, go back through the Channel and Spring to the left grille at the Pass.',
    need: 'You need the wall gift. The bronze mark is in the Fissure beyond Dev’s Bridge.', lit: 'Beacon lit',
  },
} as const;

export class RiverSignal extends Entity {
  private reply = 0;

  private beaconText(p: Play) {
    return expedition && p.def?.id === 'v_upper_beacon'
      ? expeditionBeaconText[p.game?.settings.lang ?? 'ru'] : null;
  }
  constructor(tx: number, ty: number, readonly part: 'gauge' | 'beacon', readonly manual = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 35;
  }

  override update(p: Play): void {
    if (this.reply > 0) this.reply--;
    if (p.modal || !this.near(p)) return;
    const f = p.save.flags;
    if (this.part === 'gauge') {
      // The gauge reports the state of the crossing; approaching it changes nothing.
      const dry = !!f[C.sluice] || !!f[C.crossing] || !!f['boss:dev'];
      if (!p.input.pressed('up')) return;
      p.input.consume();
      if ((f['boss:dev'] && !this.manual) || f[C.crossing]) {
        p.toastMsg(this.manual ? 'Вода ниже красной черты. Настил держится; нижний срез открыт.'
          : 'Вода ниже красной черты, настил держится. К мосту — по настилам наверх.', '#e3d0a6');
      } else if (this.manual && f[C.braced]) {
        p.toastMsg('Скоба держит. Закрепи настил у стопора справа; мерка только показывает уровень.', '#e3d0a6');
      } else if (!dry) {
        p.toastMsg('Вода закрывает красную черту. Вернись к заслонке в Камнепаде.', '#e3d0a6');
      } else {
        p.toastMsg('Вода ушла, но настил не закреплён. Ударь сверху по левому устою, затем по правой скобе.', '#e3d0a6');
      }
      return;
    }
    if (!p.input.pressed('up')) return;
    p.input.consume();
    const copy = this.beaconText(p);
    if (!p.has('wall')) {
      p.toastMsg(copy?.need ?? 'Сюда ведут цепкие руки. Святилище за мостом.', '#e3d0a6');
      return;
    }
    if (!f[BEACON]) {
      set(p, BEACON, copy?.done ?? 'На той стороне машут: огонь заметили. Рыбак может идти к тем, кто его давно ждёт. Спуск открыт.');
      if (copy) this.reply = 142;
    } else {
      p.toastMsg(copy?.repeat ?? 'Фонарь горит. Теперь дорога к озеру видна с обоих берегов.', '#e3d0a6');
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'gauge') {
      const dry = !!f[C.sluice] || !!f[C.crossing] || !!f['boss:dev'];
      const pass = !!f[C.crossing] || (!this.manual && !!f['boss:dev']);
      drawStoryProp(ctx, 'gauge', x + 8, y + 16, +dry + (pass ? 2 : 0));
      drawText(ctx, pass ? this.manual ? 'НАСТИЛ ДЕРЖИТСЯ' : 'К МОСТУ НАВЕРХ' : dry ? 'НАСТИЛ ОПУЩЕН' : 'ВОДА ВЫШЕ МЕТКИ', x + 8, y - 51, {
        align: 'center', color: pass ? '#b5e6c9' : '#efd5b1',
      });
    } else {
      drawStoryProp(ctx, 'mountainBeacon', x + 8, y + 16, +!!f[BEACON]);
    }
    if (this.part !== 'beacon') return;
    const copy = this.beaconText(p);
    if (this.near(p)) {
      if (copy && f[BEACON]) drawText(ctx, copy.lit, x + 8, y - 54, { align: 'center', color: '#f1ce95' });
      else prompt(p, x + 8, y - 54, copy?.action ?? 'Зажечь верхний фонарь');
    }
    // The distant answer is part of the scene, not another interactable.
    // It only plays on the first accepted press and never sets a save flag.
    const t = 142 - this.reply;
    if (copy && this.reply > 0 && (t >= 29 && t <= 53 || t >= 67 && t <= 91)) {
      ctx.save();
      // The western sky is clear; the eastern rock conceals the
      // maintenance niche and must never be lit by this reply.
      const cx = x - 101, cy = y - 94;
      ctx.globalAlpha = .25;
      ctx.fillStyle = '#e6ad73';
      ctx.fillRect(cx - 3, cy - 3, 7, 7);
      ctx.globalAlpha = .9;
      ctx.fillStyle = '#ffe0a5';
      ctx.fillRect(cx - 1, cy - 1, 3, 3);
      ctx.restore();
    }
  }

  override lights(p: Play): void {
    if (this.part === 'beacon' && p.save.flags[BEACON]) p.lightLayer.add(this.cx, this.y - 20, 100, '#ffc682', 0.62);
  }
}
