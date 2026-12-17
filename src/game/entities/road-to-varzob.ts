import { expedition } from '../../world/expedition-mode';
import { nasibaCall } from '../../story/varzob';
import { local } from '../../story/lost-address';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import type { Solid } from '../../engine/tilemap';
import { drawText } from '../../gfx/font';
import { drawStoryProp } from '../../gfx/story-props';
import { NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { CITY_NAME } from '../../world/city-name';
import { ROAD as R, ROAD_CARRIAGE_FIRST, ROAD_CARRIAGE_LAST, ROAD_CARRIAGE_W } from '../../world/road-to-varzob';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';
import { registerCast } from './npcs';

const PALE = '#ffdf9f';
const GREEN = '#a9dfba';
function latch(p: Play, key: string, line: string): void {
  p.save.flags[key] = 1;
  p.autosave();
  sound.sfx('lever');
  p.toastMsg(line, PALE);
}

export class RoadCarriage extends Entity {
  private solid: Solid;
  readonly first = ROAD_CARRIAGE_FIRST * TILE;
  readonly last = ROAD_CARRIAGE_LAST * TILE;

  constructor(p: Play, ty: number) {
    super();
    this.x = p.save.flags[R.crossed] ? this.last : this.first;
    this.y = ty * TILE;
    this.w = ROAD_CARRIAGE_W * TILE;
    this.h = 8;
    this.solid = { x: this.x, y: this.y, w: this.w, h: this.h, active: true, oneWay: true, dx: 0, dy: 0 };
    p.map.solids.push(this.solid);
  }

  private riding(p: Play): boolean {
    const pl = p.player;
    return Math.abs(pl.bottom - this.y) < 1 && pl.x + pl.body.w > this.x && pl.x < this.x + this.w && pl.body.vy >= 0;
  }

  reset(p: Play): boolean {
    if (this.riding(p) || p.save.flags[R.signal] || this.x === this.first) return false;
    this.x = this.px = this.solid.x = this.first;
    this.solid.dx = 0;
    return true;
  }

  override update(p: Play): void {
    this.solid.dx = 0;
    if (this.x === this.last || p.save.flags[R.signal] || !p.save.flags[R.brief] || !this.riding(p)) return;
    const x = Math.max(this.last, this.x - 2);
    const dx = x - this.x;
    this.x = this.solid.x = x;
    this.solid.dx = dx;
    p.player.body.moveX(p.map, dx);
    if (x === this.last && !p.save.flags[R.crossed]) latch(p, R.crossed, 'Каретка у настила. Шагни влево и подними флаг.');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const leftEnd = x + this.last - this.x;
    const mid = x + this.w / 2;
    ctx.fillStyle = '#2d2b39';
    ctx.fillRect(leftEnd, y - 57, this.first - this.last + this.w, 3);
    ctx.fillStyle = '#a28a72';
    ctx.fillRect(leftEnd, y - 57, this.first - this.last + this.w, 1);
    ctx.strokeStyle = '#9d8067';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 10, y);
    ctx.lineTo(mid, y - 54);
    ctx.lineTo(x + this.w - 10, y);
    ctx.stroke();
    for (const dx of [-5, 3]) {
      ctx.fillStyle = '#362d36';
      ctx.fillRect(mid + dx - 2, y - 59, 6, 6);
      ctx.fillStyle = '#a98e70';
      ctx.fillRect(mid + dx, y - 58, 2, 2);
    }
    ctx.fillStyle = '#4b343b';
    ctx.fillRect(x - 1, y - 1, this.w + 2, this.h + 2);
    ctx.fillStyle = '#987055';
    ctx.fillRect(x, y + 1, this.w, this.h - 1);
    ctx.fillStyle = p.save.flags[R.crossed] ? GREEN : '#d2aa76';
    ctx.fillRect(x, y, this.w, 1);
    for (let i = 5; i < this.w; i += 8) {
      ctx.fillStyle = i % 3 ? '#735244' : '#a77f5a';
      ctx.fillRect(x + i, y + 3, 4, 1);
      ctx.fillStyle = '#48363e';
      ctx.fillRect(x + i, y + 7, 2, 1);
    }
  }
}

export type RoadPart = 'nasiba' | 'reset' | 'flag' | 'post';

export class RoadToVarzob extends Entity {
  readonly id: string;
  constructor(tx: number, ty: number, readonly part: RoadPart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.id = part === 'nasiba' ? 'nasiba' : 'road_' + part;
    if (part === 'nasiba') void registerCast();
  }

  get talking(): boolean | undefined {
    return this.part === 'nasiba' ? false : undefined;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 31;
  }

  private atFlagDeck(p: Play): boolean {
    return this.near(p) && p.player.onGround && Math.abs(p.player.bottom - (this.y + TILE)) < 1;
  }

  override update(p: Play): void {
    if (this.part === 'post' || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    const f = p.save.flags;
    if (this.part === 'reset') {
      const c = p.ents.find((e) => e instanceof RoadCarriage);
      if (c?.reset(p)) {
        sound.sfx('lever');
        p.toastMsg('Площадку подтянули к правому настилу. На ней стой, пока не доедет.', PALE);
      } else p.toastMsg(f[R.signal] ? 'Флаг поднят. Обратно можно пройти понизу.' : 'Каретка у правого настила. Запрыгни на неё.', GREEN);
      return;
    }
    if (this.part === 'flag') {
      if (f[R.crossed] && !f[R.signal] && this.atFlagDeck(p)) latch(p, R.signal, 'Дневной флаг поднят. Возвращайся к Насибе по нижней дороге.');
      return;
    }
    if (!f['boss:serpent'] && !p.save.bosses.includes('serpent')) {
      p.toastMsg('Насиба: «Над городом ещё Змей. Пока пассажиры ждут здесь».', PALE);
    } else if (expedition) {
      p.modal = new DialogModal(nasibaCall(p.save), scene => {
        if (f[R.signal] && !f[R.done]) {
          latch(scene, R.done, local('Вверх к реке, направо к Камнепаду.', 'Ба дарё боло, ба Сангрез рост.', 'Up to the river, right to the rockfall.'));
        } else if (!f[R.brief]) {
          latch(scene, R.brief, local('Открыт путь под навесы слева.', 'Роҳи чап кушода шуд.', 'The road to the left is open.'));
        }
      });
    } else if (f[R.done]) {
      p.modal = new DialogModal([{ who: 'nasiba', text: 'Первые уже свернули к реке. Только теперь и вправду видно, куда ведёт эта дорога.' }]);
    } else if (f[R.signal]) {
      p.modal = new DialogModal([
        { who: 'hero', text: 'Днём флажок виден с поворота. Знак на электронном табло больше не нужен.' },
        { who: 'nasiba', text: 'Я хотела первым рейсом всех увезти. А мальчик спросил: «А из ущелья домой теперь тоже можно?»' },
        { who: 'nasiba', text: 'Оставлю проход в обе стороны. Город не закрывается, когда из него кто-то уезжает.' },
      ], (scene) => latch(scene, R.done, 'Дорога открыта в обе стороны. К реке наверх, к Камнепаду направо.'));
    } else if (f[R.brief]) {
      p.toastMsg('Насиба: «Под навесами налево. На каретке стой до упора, потом подними флажок у будки».', PALE);
    } else {
      p.modal = new DialogModal([
        { who: 'nasiba', text: f[CITY_NAME]
          ? 'Ты вернул ленту. «Манижа. Первый рейс». Я всю неделю открывала двери у пустого фонаря. Теперь вспомнила: там садилась Манижа.'
          : 'На площади проступило имя: Манижа. Я всю неделю открывала двери у пустого фонаря. Только сегодня вспомнила: там садилась Манижа.' },
        { who: 'nasiba', text: 'Странно. Имя вернулось, а стрелка на Варзоб пропала. Уже двое пассажиров спрашивали, куда теперь идти.' },
        { who: 'nasiba', text: 'Помоги поднять дневной флаг в старой путевой будке. Людям надо видеть поворот и без электричества. Вход под навесы слева.' },
      ], (scene) => latch(scene, R.brief, 'Открыт вход под навесы. Иди на запад к путевой будке.'));
    }
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'nasiba') {
      ctx.fillStyle = '#544043';
      ctx.fillRect(x + 22, y - 35, 53, 31);
      ctx.fillStyle = f[R.done] ? '#4f775b' : '#814f49';
      ctx.fillRect(x + 24, y - 33, 49, 25);
      drawText(ctx, 'ВАРЗОБ', x + 49, y - 28, { align: 'center', color: PALE, shadow: null });
      drawText(ctx, f[R.done] ? 'ОТКРЫТО' : f[CITY_NAME] ? 'МАНИЖА' : 'ЖДЁМ', x + 49, y - 18, { align: 'center', color: f[R.done] ? GREEN : PALE, shadow: null });
      const npc = npcSprite(this.id, NPCS.nasiba!.face);
      ctx.save();
      ctx.translate(x + 8, y + 16);
      if (p.player.cx < this.cx) ctx.scale(-1, 1);
      ctx.drawImage(npcDetailFrame(this.id, NPCS.nasiba!.face, npc, 0), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
      ctx.restore();
      if (this.near(p)) prompt(p, x + 8, y - 41, 'Насиба');
    } else if (this.part === 'reset') {
      drawStoryProp(ctx, 'winch', x + 8, y + 16, +!!f[R.crossed]);
      if (!f[R.signal] && this.near(p)) prompt(p, x + 8, y - 38, 'Вернуть каретку');
    } else {
      const up = !!f[R.signal];
      drawStoryProp(ctx, 'mast', x + 13, y + 16, +up);
      const fy = up ? y - 61 : y - 22;
      for (let i = 0; i < 27; i++) {
        const dy = i < 6 ? 0 : Math.round(2 * Math.sin(i / 4 - p.time / 13) * (i / 26));
        const tip = i > 22 ? i - 22 : 0;
        ctx.fillStyle = up ? '#b95552' : '#875b60';
        ctx.fillRect(x + 13 + i, fy + dy + tip, 1, 12 - tip * 2);
        ctx.fillStyle = up ? '#efbe82' : '#b4906f';
        ctx.fillRect(x + 13 + i, fy + dy + 5, 1, 2);
      }
      if (this.part === 'flag' && f[R.crossed] && !up && this.atFlagDeck(p)) prompt(p, x + 10, y - 69, 'Поднять дневной флаг');
    }
  }
}
