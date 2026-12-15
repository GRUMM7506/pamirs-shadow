import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { frameIndex, NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { drawStoryProp } from '../../gfx/story-props';
import { DialogModal } from '../../ui/dialog';
import { LAKE_GUIDE as GUIDE } from '../../world/lake-guide';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import { registerCast } from './npcs';
import type { Play } from '../play';
import { prompt } from './items';

/** Проводник соединяет живого человека на берегу со звонком, не подменяя голос воспоминанием. */
export class LakeGuide extends Entity {
  readonly id: string;
  get talking(): boolean | undefined { return this.part === 'bank' ? false : undefined; }

  constructor(tx: number, ty: number, readonly part: 'bank' | 'bell' | 'fork') {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.id = part === 'bank' ? 'zebo' : 'lake_guide_' + part;
    if (part === 'bank') void registerCast();
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 34;
  }

  override update(p: Play): void {
    if (this.part === 'fork' || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (!p.has('swim')) {
      p.toastMsg('Сначала освой плавание в соседней Пещере пловца.', '#c3dce4');
      return;
    }
    const flags = p.save.flags;
    if (this.part === 'bell') {
      if (!flags[GUIDE.line]) {
        p.toastMsg('Звонку не к чему привязать нить. Возьми проводник у Зебо в Бухте.', '#c3dce4');
        return;
      }
      if (p.player.inWater) {
        p.toastMsg('Поднимись на сухой уступ. Там руки свободны и можно завязать узел.', '#c3dce4');
        return;
      }
      if (!flags[GUIDE.bell]) {
        flags[GUIDE.bell] = 1;
        p.autosave();
        sound.sfx('lamp');
        p.toastMsg('Нижнее течение развернулось. По нему можно вернуться к Зебо.', '#bde8de');
      } else {
        p.toastMsg('Один удар в ответ. Возвращайся по нижнему течению или передохни в верхней нише.', '#bde8de');
      }
      return;
    }
    if (flags[GUIDE.done]) {
      p.toastMsg('Зебо: «Белый флажок поднят. Теперь у Глубины знают, на какой берег возвращаться».', '#bde8de');
      return;
    }
    if (!flags[GUIDE.line]) {
      p.modal = new DialogModal([
        { who: 'zebo', text: 'Возьми трос. За потоком есть звонок: всплыви на уступ и привяжи его. Услышу два удара и отвечу одним.' },
        { who: 'hero', text: 'А как не спутать твой ответ с эхом?' },
        { who: 'zebo', text: 'Возвращайся ко мне. Пока не увижу тебя на берегу, никого в Глубину не пущу.' },
      ], (scene) => {
        scene.save.flags[GUIDE.line] = 1;
        scene.autosave();
        sound.sfx('lever');
        scene.toastMsg('Трос у тебя. Нырни слева от Зебо.', '#bde8de');
      });
      return;
    }
    if (!flags[GUIDE.bell]) {
      p.toastMsg('Зебо ждёт два удара. Звонок на сухой полке за Раздвоенным потоком.', '#c3dce4');
      return;
    }
    p.modal = new DialogModal([
      { who: 'zebo', text: 'Услышала два. А третий звук, который ты мог слышать, это эхо. Оно не знает, кто ждёт на берегу.' },
      { who: 'hero', text: 'Я думал, если зовут, надо сразу идти. Оказывается, важно знать, кто ответит.' },
      { who: 'zebo', text: 'Верно. Поднимаю белый флажок. Теперь и у Глубины есть обратная нитка.' },
    ], (scene) => {
      scene.save.flags[GUIDE.done] = 1;
      scene.autosave();
      sound.sfx('gate');
      scene.toastMsg('Проводник закреплён. Оба спуска в Глубину открыты.', '#bde8de');
    });
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const fixed = !!f[GUIDE.bell];
    if (this.part === 'fork') {
      drawStoryProp(ctx, 'diveLines', x + 8, y + 8, Number(fixed));
      return;
    }
    if (this.part === 'bank') {
      drawStoryProp(ctx, 'diverStation', x - 12, y + 16, Number(!!f[GUIDE.done]));
      const sprite = npcSprite('zebo', NPCS.zebo!.face);
      const time = p.save.time;
      const frame = frameIndex(0, Math.floor(time / 37) % 2, Number(time % 173 > 167), 0);
      ctx.save();
      ctx.translate(Math.round(x + 8), Math.round(y + 15));
      if (p.player.cx < this.cx) ctx.scale(-1, 1);
      ctx.drawImage(npcDetailFrame('zebo', NPCS.zebo!.face, sprite, frame), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
      ctx.restore();
    } else drawStoryProp(ctx, 'signalBell', x + 8, y + 16, Number(fixed));
    if (!this.near(p)) return;
    if (this.part === 'bank') prompt(p, x + 8, y - 49, 'Поговорить с Зебо');
    else if (!f[GUIDE.line]) prompt(p, x + 8, y - 49, 'Нужен проводник Зебо');
    else if (!p.player.inWater) prompt(p, x + 8, y - 49, fixed ? 'Послушать ответ' : 'Привязать и позвонить');
  }

  override lights(p: Play): void {
    if (this.part !== 'fork' && (this.part === 'bank' || p.save.flags[GUIDE.bell]))
      p.lightLayer.add(this.cx, this.y - 8, 46, this.part === 'bank' ? '#b5e3e4' : '#eccf91', 0.46);
  }
}
