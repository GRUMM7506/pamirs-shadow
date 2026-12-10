import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { drawText } from '../../gfx/font';
import { NPC_CX, NPC_FY, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { SURVEY as Q, SURVEY_REWARD } from '../../world/tugai-survey';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';
import { registerCast } from './npcs';

export type SurveyPart = 'arzu' | 'bridge' | 'reeds' | 'ford' | 'brush' | 'bank' | 'trail';
const BARK = '#614846';
const OCHRE = '#dbba78';
const JADE = '#a4dfb4';

const LABELS: Record<Exclude<SurveyPart, 'arzu' | 'trail'>, string> = {
  bridge: 'Осмотреть мост',
  reeds: 'Осмотреть камыш',
  ford: 'Старая переправа',
  brush: 'Камышовый лаз',
  bank: 'Сухой вал',
};

export class TugaiSurvey extends Entity {
  readonly id: string;

  constructor(tx: number, ty: number, readonly part: SurveyPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.id = part === 'arzu' ? 'arzu' : 'survey_' + part;
    if (part === 'arzu') void registerCast();
  }

  get talking(): boolean | undefined {
    return this.part === 'arzu' ? false : undefined;
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 30;
  }

  override update(p: Play): void {
    if (this.part === 'trail' || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    const f = p.save.flags;
    if (this.part === 'arzu') {
      if (f[Q.quest] === 2) {
        p.modal = new DialogModal([{ who: 'arzu', text: 'Две семьи уже прошли по валу. Обе не заходили в камыш. Зухра получит только эту линию.' }]);
      } else if (f[Q.route]) {
        p.modal = new DialogModal([
          { who: 'hero', text: 'Под мостом нет опоры. В лазу гнёзда. Отметил сухой вал.' },
          { who: 'arzu', text: 'Вот почему моя бабушка рисовала путь по кромке листа. Я думала, у неё не хватило бумаги.' },
          { who: 'arzu', text: 'Верну на карту дорогу, но не гнёзда. Теперь можно и людей проводить, и камыш не тревожить.' },
        ], (scene) => {
          if (scene.save.flags[Q.quest] === 2) return;
          scene.save.coins += SURVEY_REWARD;
          scene.save.flags[Q.quest] = 2;
          scene.autosave();
          sound.sfx('chest');
          scene.toastMsg('«Белое пятно» завершено. Карта на кордоне обновлена. +' + SURVEY_REWARD + ' монет.', JADE);
        });
      } else if (f[Q.quest]) {
        p.toastMsg(f[Q.bridge] && f[Q.reeds] ? 'Арзу: «На развилке отметь дорогу, по которой можно вести людей».' : 'Арзу: «На восточной вышке две смотровые площадки. Нужны обе».', OCHRE);
      } else {
        p.modal = new DialogModal([
          { who: 'arzu', text: 'Я делаю полевую копию для Зухры. Тут белое пятно. Две семьи хотят пройти к переправе, а старую дорогу никто не помнит одинаково.' },
          { who: 'arzu', text: 'С восточной вышки проверь, что осталось от моста и куда ведёт лаз. Внизу три знака. Пометь путь, по которому можно провести людей, не заходя в гнёзда.' },
        ], (scene) => {
          scene.save.flags[Q.quest] = 1;
          scene.autosave();
          sound.sfx('lever');
        });
      }
      return;
    }
    if (!f[Q.quest]) {
      p.toastMsg('Сначала возьми полевую карту у Арзу на кордоне.', OCHRE);
      return;
    }
    if (this.part === 'bridge' || this.part === 'reeds') {
      const key = Q[this.part];
      if (!f[key]) {
        f[key] = 1;
        p.autosave();
        sound.sfx('blip');
      }
      p.toastMsg(this.part === 'bridge'
        ? 'У старого моста с этого берега целый настил, но среднюю опору смыло. Дальше не пройти.'
        : 'За белым камнем в камышовом лазу видны гнёзда и свежий пух. Туда людей не поведёшь.', OCHRE);
      return;
    }
    if (f[Q.route]) {
      p.toastMsg('Сухой вал уже отмечен. За западной калиткой путь обратно на кордон.', JADE);
    } else if (!f[Q.bridge] || !f[Q.reeds]) {
      p.toastMsg('На карте пока не хватает наблюдений с вышки.', OCHRE);
    } else if (this.part !== 'bank') {
      p.toastMsg(this.part === 'ford' ? 'Проверь запись об опоре: мост обрывается над водой.' : 'Проверь запись о камыше: в лазу гнёзда.', OCHRE);
    } else {
      f[Q.route] = 1;
      p.autosave();
      sound.sfx('lever');
      p.toastMsg('Сухой вал отмечен. Западный проход открыт; отнеси карту Арзу.', JADE);
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const done = !!f[Q.route];
    if (this.part === 'arzu') {
      const sprite = npcSprite(this.id, NPCS.arzu!.face);
      ctx.fillStyle = '#514240';
      ctx.fillRect(x + 17, y - 29, 37, 39);
      ctx.fillRect(x + 18, y + 7, 4, 9);
      ctx.fillRect(x + 48, y + 7, 4, 9);
      ctx.fillStyle = '#d2b28a';
      ctx.fillRect(x + 20, y - 25, 31, 27);
      ctx.strokeStyle = '#75a28d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 27, y - 24);
      ctx.lineTo(x + 40, y - 12);
      ctx.lineTo(x + 33, y);
      ctx.stroke();
      if (f[Q.quest] === 2) {
        ctx.strokeStyle = '#3b6b4e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 49, y - 22);
        ctx.lineTo(x + 43, y - 14);
        ctx.lineTo(x + 48, y - 5);
        ctx.stroke();
        drawText(ctx, 'СУХОЙ ВАЛ', x + 36, y + 4, { align: 'center', color: JADE, shadow: null });
      } else {
        ctx.fillStyle = '#eee1bb';
        ctx.fillRect(x + 39, y - 21, 9, 14);
      }
      ctx.save();
      ctx.translate(x + 8, y + 16);
      if (p.player.cx < this.cx) ctx.scale(-1, 1);
      ctx.drawImage(sprite.frames[0]!, -NPC_CX, -NPC_FY);
      ctx.restore();
      if (this.near(p)) prompt(p, x + 7, y - 39, 'Арзу');
      return;
    }
    if (this.part === 'trail' && !done) return;
    const observation = this.part === 'bridge' || this.part === 'reeds';
    const marked = this.part === 'trail' || (this.part === 'bank' && done) || (observation && !!f[Q[this.part]]);
    ctx.fillStyle = BARK;
    ctx.fillRect(x + 6, y - 12, 4, 28);
    ctx.fillRect(x - 12, y - 25, 40, 17);
    ctx.fillStyle = marked ? '#355b4b' : '#674d42';
    ctx.fillRect(x - 10, y - 23, 36, 13);
    ctx.fillStyle = marked ? JADE : OCHRE;
    const bridge = this.part === 'bridge' || this.part === 'ford';
    const reeds = this.part === 'brush' || this.part === 'reeds';
    if (bridge) {
      ctx.fillRect(x - 2, y - 20, 20, 3);
      ctx.fillRect(x, y - 17, 2, 5);
      ctx.fillRect(x + 14, y - 17, 2, 5);
    } else if (reeds) {
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 1 + i * 4, y - 22 + (i % 2) * 3, 2, 8);
    } else {
      const direction = this.part === 'trail' ? 1 : -1;
      ctx.fillRect(x - 1, y - 17, 18, 2);
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 8 + direction * (8 - i), y - 17 - i, 2, 2 + i * 2);
    }
    if (this.part !== 'trail' && this.near(p)) prompt(p, x + 8, y - 33, LABELS[this.part]);
  }
}
