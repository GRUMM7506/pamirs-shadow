import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { NPC_CX, NPC_FY, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { MEASURE as M, MEASURE_REWARD } from '../../world/market-measure';
import { Entity, type HitKind } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';
import { registerCast } from './npcs';

const GOLD = '#e1ac69';
const LIGHT = '#f9d690';
const TEAL = '#a0d7c2';
export type MeasurePart = 'zarrina' | 'left' | 'right' | 'pin' | 'beam';

function remember(p: Play, flag: string, value = 1): void {
  p.save.flags[flag] = value;
  p.autosave();
  sound.sfx('lever');
}

export class MarketMeasure extends Entity {
  readonly id: string;
  /** Идентификатор собеседницы нужен для хвостика диалога. */
  get talking(): boolean | undefined {
    return this.part === 'zarrina' ? false : undefined;
  }

  private tilt = 0;

  constructor(tx: number, ty: number, readonly part: MeasurePart) {
    super();
    this.id = part === 'zarrina' ? 'zarrina' : 'measure_' + part;
    if (part === 'zarrina') void registerCast();
    this.x = tx * TILE;
    this.y = ty * TILE;
    if (part === 'pin') {
      this.y += 5;
      this.w = 24;
      this.h = 11;
      this.hittable = true;
      this.solidHit = true;
    }
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 29;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.part === 'beam') {
      const target = f[M.pin] ? 0 : f[M.left] || f[M.right] ? 16 : 0;
      this.tilt += (target - this.tilt) * 0.16;
    }
    if (this.part === 'pin' || this.part === 'beam' || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (this.part === 'zarrina') {
      if (f[M.quest] === 2) {
        p.modal = new DialogModal([{ who: 'zarrina', text: 'Смотри, покупатель сам меняет чаши местами. Раньше я просила верить на слово.' }]);
      } else if (f[M.verified]) {
        p.modal = new DialogModal([
          { who: 'hero', text: 'Проверил обе чаши. Гиря честная. Под балкой железный клин, без него стрелка встала посередине.' },
          { who: 'zarrina', text: 'Клин мой. Балка качалась, а за мной уже очередь. Я хотела, чтобы перестала. Не заметила, что она теперь и пустая клонится вправо.' },
          { who: 'zarrina', text: 'Поставлю эталон здесь, перед прилавком. И напишу имя под ошибкой. Если весы снова врут, пусть скажут мне, а не друг другу.' },
        ], (scene) => {
          if (scene.save.flags[M.quest] === 2) return;
          scene.save.coins += MEASURE_REWARD;
          remember(scene, M.quest, 2);
          scene.toastMsg('«Вес слова» завершено. У прилавка открыта проверка. +' + MEASURE_REWARD + ' монет.', TEAL);
        });
      } else if (f[M.quest]) {
        p.toastMsg(f[M.pin] ? 'Заррина: «Перевесь после ремонта. Не хочу второй раз поверить на глаз».'
          : f[M.left] && f[M.right] ? 'Заррина: «Одна сторона? Тогда ищи перекос под балкой, внизу у механизма».'
          : 'Заррина: «В мастерской проверь обе стороны одним и тем же эталоном».', LIGHT);
      } else {
        p.modal = new DialogModal([
          { who: 'zarrina', text: 'Вчера старик вернул половину покупки. Решил, что учитель обвесил его. Только учителя уже месяц нет, и за весами стояла я.' },
          { who: 'hero', text: 'Может, гиря чужая?' },
          { who: 'zarrina', text: 'Вот рыночный эталон. Проверь им обе чаши. Мастерская слева от дневного окна. Я подожду здесь, если старик вернётся.' },
        ], (scene) => remember(scene, M.quest));
      }
      return;
    }

    if (!f[M.quest]) {
      p.toastMsg('Без эталона вес не проверить. Его держит Заррина на рынке.', LIGHT);
    } else if (f[M.pin]) {
      if (!f[M.verified]) {
        f[M.sample] = this.part === 'left' ? 1 : 2;
        remember(p, M.verified);
        p.toastMsg('Чаши на одной высоте. Отнеси эталон Заррине на рынок.', TEAL);
      } else p.toastMsg('Обе чаши по-прежнему вровень.', TEAL);
    } else {
      const key = M[this.part];
      f[M.sample] = this.part === 'left' ? 1 : 2;
      if (!f[key]) remember(p, key);
      else {
        sound.sfx('blip');
        p.autosave();
      }
      p.toastMsg(f[M.left] && f[M.right] ? 'Одна и та же чаша опускается дважды. Слева открылся доступ под балку.'
        : 'Правая чаша ниже. Попробуй тот же эталон с другой стороны.', LIGHT);
    }
  }

  override onHit(p: Play, _damage: number, _dir: number, kind: HitKind): boolean {
    if (this.part !== 'pin' || !p.save.flags[M.left] || !p.save.flags[M.right] || p.save.flags[M.pin]) return false;
    if (kind !== 'pogo' || !p.has('pogo')) {
      p.toastMsg('Клин зажат весом балки. Ударь строго сверху: {down} + {attack}.', LIGHT);
      return false;
    }
    remember(p, M.pin);
    this.hittable = false;
    p.toastMsg('Клин выскочил, ось встала в гнездо. Вернись к любой из чаш и проверь вес ещё раз.', TEAL);
    return true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'pin') {
      ctx.fillStyle = '#36293b';
      ctx.fillRect(x - 11, y + 4, 46, 7);
      ctx.fillStyle = '#826052';
      ctx.fillRect(x - 6, y + 2, 36, 5);
      ctx.fillStyle = f[M.pin] ? TEAL : GOLD;
      ctx.fillRect(x + (f[M.pin] ? 18 : 6), y + (f[M.pin] ? 5 : -2), 12, 5);
      if (!f[M.pin]) drawText(ctx, '↓', x + 12, y - 14, { align: 'center', color: LIGHT, shadow: null });
      return;
    }
    if (this.part === 'zarrina') {
      const done = f[M.quest] === 2;
      ctx.fillStyle = '#483047';
      ctx.fillRect(x - 25, y - 32, 73, 5);
      ctx.fillRect(x - 22, y - 27, 2, 43);
      ctx.fillRect(x + 43, y - 27, 2, 43);
      ctx.fillStyle = '#b67165';
      for (let i = -23; i < 47; i += 7) ctx.fillRect(x + i, y - 29, 4, 7);
      const sprite = npcSprite(this.id, NPCS.zarrina!.face);
      const faceLeft = p.player.cx < this.cx;
      ctx.save();
      ctx.translate(x + 8, y + 16);
      if (faceLeft) ctx.scale(-1, 1);
      ctx.drawImage(sprite.frames[0]!, -NPC_CX, -NPC_FY);
      ctx.restore();
      ctx.fillStyle = '#734850';
      ctx.fillRect(x + 21, y + 6, 18, 10);
      ctx.fillStyle = done ? TEAL : '#a27a58';
      ctx.fillRect(x + 19, y + 4, 23, 3);
      if (done) {
        // Эталон выложен на виду; две чаши и табличка остаются при повторном входе.
        ctx.fillRect(x + 22, y - 2, 4, 5);
        ctx.fillRect(x + 32, y - 2, 4, 5);
        ctx.fillRect(x - 20, y - 27, 63, 10);
        drawText(ctx, 'ПРОВЕРЬ САМ', x + 11, y - 24, { align: 'center', color: '#233040', shadow: null });
      }
      if (this.near(p)) prompt(p, x + 8, y - 45, 'Заррина');
      return;
    }

    const bx = x + 8;
    if (this.part === 'beam') {
      const by = y - 76;
      const offset = Math.round(this.tilt);
      const balanced = !!f[M.pin];
      ctx.fillStyle = '#634551';
      ctx.fillRect(bx - 6, by - 30, 12, 101);
      ctx.fillStyle = balanced ? TEAL : GOLD;
      ctx.fillRect(bx - 9, by - 7, 18, 14);
      ctx.strokeStyle = balanced ? TEAL : GOLD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx - 114, by - offset);
      ctx.lineTo(bx + 114, by + offset);
      ctx.stroke();
      for (const sign of [-1, 1]) {
        const px = bx + sign * 112;
        const py = by + sign * offset + 25;
        ctx.fillStyle = '#b0826f';
        ctx.fillRect(px - 9, py - 25, 1, 26);
        ctx.fillRect(px + 9, py - 25, 1, 26);
        ctx.fillRect(px - 12, py, 25, 3);
        if (p.save.flags[M.sample] === (sign < 0 ? 1 : 2)) {
          ctx.fillStyle = balanced ? TEAL : LIGHT;
          ctx.fillRect(px - 5, py - 6, 11, 5);
        }
      }
      return;
    }
    const lit = !!f[M[this.part]];
    ctx.fillStyle = '#513748';
    ctx.fillRect(bx - 14, y + 3, 28, 13);
    ctx.fillStyle = lit ? TEAL : GOLD;
    ctx.fillRect(bx - 8, y + 1, 16, 3);
    if (this.near(p)) prompt(p, bx, y - 19, f[M.pin] ? 'Проверить вес' : this.part === 'left' ? 'Подать эталон слева' : 'Подать эталон справа');
  }

  override lights(p: Play): void {
    if (this.part === 'zarrina' && p.save.flags[M.quest] === 2) p.lightLayer.add(this.cx + 18, this.cy - 12, 52, TEAL, 0.5);
  }
}
