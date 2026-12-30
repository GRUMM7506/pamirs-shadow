import { shutterDrive, signStudio } from '../../gfx/city-hardware';
import { local } from '../../story/lost-address';
import { expedition } from '../../world/expedition-mode';
import { lineFour } from '../../story/line-four';
import { drawStoryProp } from '../../gfx/story-props';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { frameIndex, NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { NPCS } from '../lore';
import { registerCast } from './npcs';
import { DialogModal } from '../../ui/dialog';
import { LAST_CALL as C } from '../../world/last-call';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const AMBER = '#f6cb99';
const GREEN = '#9fe0c9';

export class LastCall extends Entity {
  get talking(): boolean | undefined { return expedition && !this.crank ? false : undefined; }
  readonly id: string;
  private tap: DialogModal | null = null;
  constructor(tx: number, ty: number, private readonly crank: boolean) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.id = crank ? 'shutter' : 'signmaker';
    if (!crank) void registerCast();
  }

  private near(p: Play): boolean {
    return Math.abs(p.player.cx - this.cx) < 27 && Math.abs(p.player.cy - this.cy) < 26;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    const f = p.save.flags;
    p.input.consume();
    if (!f.c_dispatch_done) return;
    const lang = p.game.settings.lang;
    if (this.crank) {
      if (!f[C.open]) {
        f[C.open] = 1;
        p.autosave();
        sound.sfx('lever');
        if (expedition) {
          p.modal = this.tap = new DialogModal(lineFour('tap', lang), (scene) => {
            this.tap = null;
            sound.sfx('step', 0.65);
            scene.toastMsg(lang === 'tg' ? 'Зери фарш садои кафи пой омад.' : lang === 'en' ? 'A sole scraped beneath the boards.' : 'Под настилом скребнула подошва.', AMBER);
          });
          return;
        }
      }
      p.toastMsg('Ставня поднялась. Теперь слышно мастера под настилом.', AMBER);
    } else if (f[C.met]) {
      p.toastMsg('Мастер у лестницы. Теперь ему слышно даже тех, кто зовёт с площади.', GREEN);
    } else if (!f[C.open]) {
      p.toastMsg(expedition ? local('Слышишь стук? Включи привод ставни на настиле справа.', 'Садоро мешунавӣ? Тугмаи пардаро дар тарафи рост пахш кун.', 'Hear that knock? Activate the shutter drive on the right deck.') : 'Через ставню слышно стук. Подними наружную тягу на правом настиле.', AMBER);
    } else {
      p.modal = new DialogModal(expedition ? lineFour('booth', lang) : [
        { who: 'signmaker', text: 'Думал, опять ответит табло. Оно поставило «никого нет», а я весь вечер держал здесь пружину. Отпусти я её, ставня бы захлопнулась.' },
        { who: 'hero', text: 'Отпускай. Я подпер тягу снаружи. Можешь убрать руку и идти к лестнице.' },
        { who: 'signmaker', text: 'Тогда вот что: на площади не верь стрелке «выход». Она сегодня трижды повернулась к стене. Иди на шаги, не на стрелку.' },
        { who: 'hero', text: 'Седа, слышишь? Он у лестницы. Графу «не найден» не заполняй.' },
      ], () => {
        f[C.met] = 1;
        p.autosave();
        sound.sfx('gate');
        p.toastMsg('Мастер выбрался. Дорога к Площади открыта.', GREEN);
      });
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.crank) {
      const open = !!f[C.open];
      if (expedition) shutterDrive(ctx, x + 8, y + 16, p.time, open);
      else {
        // The crank and the actual gate share the same cable.
        const gateX = x - (expedition ? 5 : 7) * TILE + 8;
        const pulleyY = y - 43;
        ctx.lineWidth = 2;
        ctx.strokeStyle = open ? '#c1a278' : '#927b69';
        ctx.beginPath();
        ctx.moveTo(x + 4, y - 29);
        ctx.lineTo(x + 4, pulleyY);
        ctx.lineTo(gateX, pulleyY);
        ctx.lineTo(gateX, y + (open ? 48 : 65));
        ctx.stroke();
        ctx.fillStyle = '#756067';
        ctx.fillRect(gateX - 3, pulleyY - 3, 7, 7);
        ctx.fillRect(x + 1, pulleyY - 3, 7, 7);
        drawStoryProp(ctx, 'crank', x + 2, y + 14, +open);
      }
    } else {
      if (expedition) signStudio(ctx, x + 11, y + 16, !!f[C.open]);
      else drawStoryProp(ctx, 'booth', x + 8, y + 16, +!!f[C.open] + (f[C.met] ? 2 : 0));
      if (f[C.open] && !f[C.met]) {
        const maker = npcSprite('signmaker', NPCS.signmaker!.face);
        const frame = frameIndex(0, Math.floor(p.time / 39) % 2, Number(p.time % 151 > 145), 0);
        ctx.save();
        ctx.translate(Math.round(x + 36), Math.round(y + 16));
        if (p.player.cx < this.cx + 27) ctx.scale(-1, 1);
        ctx.drawImage(npcDetailFrame('signmaker', NPCS.signmaker!.face, maker, frame), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
        ctx.restore();
        if (expedition) {
          // His hands are busy holding the spring. A heel against the pipe answers the courier.
          const crank = p.ents.find((e): e is LastCall => e instanceof LastCall && e.crank);
          const tap = crank?.tap;
          const slide = tap?.i === 1 ? Math.min(3, Math.floor(tap.t / 3)) : 0;
          ctx.fillStyle = '#392434';
          ctx.fillRect(x + 21, y - 4, 14, 3);
          ctx.fillStyle = '#b98b62';
          ctx.fillRect(x + 21, y - 4, 14, 1);
          for (const dy of [-9, -5]) {
            ctx.fillStyle = '#6a4052';
            ctx.fillRect(x + 21, y + dy, 13, 4);
            ctx.fillStyle = '#e6ae7e';
            ctx.fillRect(x + 19, y + dy, 5, 3);
          }
          ctx.fillStyle = '#26182c';
          ctx.fillRect(x + 27 - slide, y + 13, 8, 3);
          ctx.fillStyle = '#ad7852';
          ctx.fillRect(x + 27 - slide, y + 15, 7, 1);
        }
      }
    }
    if (this.near(p)) prompt(p, x + 8, y - (this.crank ? 43 : 62),
      this.crank ? expedition ? f[C.open] ? local('Ставня поднята', 'Парда боло шуд', 'Shutter open') : local('Открыть ставню', 'Пардаро кушо', 'Open shutter') : 'Поднять тягу' : 'Ответить на стук');
  }
}
