import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { LAKE_WINDOW } from '../../world/lake-window';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';
import { registerCast } from './npcs';

const SHUT = 1;
const OPEN = 2;
const PULL_FRAMES = 34;

/** На пути из озера: чужую память можно увидеть, но решать, что с ней делать, не курьеру. */
export class LakeEcho extends Entity {
  readonly id = 'sitora';
  talking = false;
  turned = false;
  private pull = 0;
  private pulling = false;

  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = (ty + 1) * TILE - 24;
    this.h = 24;
    void registerCast();
  }

  visible(p: Play): boolean {
    return !p.rush && (!!p.save.flags['boss:nahang'] || p.save.bosses.includes('nahang'));
  }

  /** Прочитанный журнал меняет согласие, но не двигает ставню вместо игрока. */
  private wants(p: Play): number {
    return p.save.flags.lake_names_restored ? OPEN : SHUT;
  }

  private near(p: Play): boolean {
    const pl = p.player;
    return pl.onGround && Math.abs(pl.cx - (this.x + 20)) < 27 && Math.abs(pl.bottom - (this.y + this.h)) < 10;
  }

  private label(p: Play): string | null {
    const want = this.wants(p);
    if (p.save.flags[LAKE_WINDOW.position] === want) return null;
    if (p.save.flags[LAKE_WINDOW.consent] !== want) return 'Поговорить с Ситорой';
    const hold = p.game.input.device === 'touch' ? 'Стик вверх: ' : 'Удерживай: ';
    return hold + (want === SHUT ? 'опустить ставню' : 'поднять ставню');
  }

  override update(p: Play): void {
    if (!this.visible(p)) return;
    const near = this.near(p);
    if (!this.turned && near) {
      this.turned = true;
      if (!p.save.flags[LAKE_WINDOW.position]) p.toastMsg(
        p.save.flags.lake_names_restored
          ? 'Ситора у окна. «Меҳринисо. Теперь могу произнести. Спасибо за журнал».'
          : 'Ситора отворачивается. «Наше окно. Я ведь сама просила его заколотить».',
        '#b4dded',
      );
    }
    if (p.modal) return;
    const want = this.wants(p);
    if (!near || !p.input.down('up')) this.pulling = false;
    if (!this.pulling) this.pull = Math.max(0, this.pull - 3);
    if (!near || !this.label(p)) return;
    const f = p.save.flags;
    if (f[LAKE_WINDOW.consent] !== want) {
      if (!p.input.pressed('up')) return;
      p.input.consume();
      this.talking = true;
      p.modal = new DialogModal(want === SHUT ? [
        { who: 'sitora', text: 'У того окна мама ждала, пока меня вынесут. Мне казалось, если его больше не видеть, перестану ждать и я.' },
        { who: 'hero', text: 'Я могу постоять рядом.' },
        { who: 'sitora', text: 'Постой. А потом потяни верёвку рядом с собой. Ставню можно будет поднять. Просто сегодня я не хочу смотреть.' },
      ] : [
        { who: 'sitora', text: 'В журнале есть и моё имя, и её. Меҳринисо. Я могу произнести оба и уже не вычёркивать одно ради другого.' },
        { who: 'hero', text: 'Оставить окно открытым?' },
        { who: 'sitora', text: 'Да. Потяни верёвку рядом с собой. Хочу взглянуть, пока не стемнело.' },
      ], (scene) => {
        this.talking = false;
        f[LAKE_WINDOW.consent] = want;
        scene.autosave();
      });
      return;
    }
    if (p.input.pressed('up')) this.pulling = true;
    if (!this.pulling || ++this.pull < PULL_FRAMES) return;
    this.pulling = false;
    this.pull = 0;
    f[LAKE_WINDOW.position] = want;
    sound.sfx('lever');
    p.toastMsg(want === SHUT ? 'Ставня легла на раму. Ситора: «Спасибо. Завтра я сама решу, смотреть ли».'
      : 'Ставня поднялась. Ситора: «Там мамина ладонь. А рядом моя, вдвое меньше».', '#d8e1cf');
    p.autosave();
  }

  private cover(p: Play): number {
    const state = p.save.flags[LAKE_WINDOW.position];
    const rest = state === SHUT ? 1 : state === OPEN ? 0 : 0.38;
    return rest + ((this.wants(p) === SHUT ? 1 : 0) - rest) * (this.pull / PULL_FRAMES);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    if (!this.visible(p)) return;
    const X = Math.round(x);
    const Y = Math.round(y);
    const shutter = this.cover(p);
    const ax = X + 80;
    const ay = Y + 43;
    const draw = (col: string, dx: number, dy: number, w: number, h: number) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(dx), Math.round(dy), w, h);
    };

    ctx.save();
    ctx.translate(X + 5, Y + this.h);
    if (this.turned && !this.talking && this.wants(p) === SHUT) ctx.scale(-1, 1);
    const sprite = npcSprite(this.id, NPCS.sitora!.face);
    ctx.drawImage(npcDetailFrame(this.id, NPCS.sitora!.face, sprite, 0), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
    ctx.restore();

    // Ворот на каменной кромке, верёвка натягивается к отражённому окну.
    const gripX = X + 24;
    draw('#2b3448', gripX - 4, Y + 7, 7, 17);
    draw('#697686', gripX - 3, Y + 8, 2, 14);
    draw('#d0ac79', gripX - 6, Y + 9, 11, 3);
    draw('#e8c48a', gripX - 4, Y + 9, 7, 1);
    ctx.strokeStyle = '#a28775';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(gripX + 4, Y + 11 + Math.min(5, this.pull / 6));
    ctx.lineTo(gripX + 14, Y + 20);
    ctx.lineTo(ax + 11, ay + 3);
    ctx.stroke();

    const coverRows = Math.round(23 * shutter);
    for (let row = 0; row < 24; row++) {
      const rx = ax + Math.round(Math.sin(p.roomTime * 0.065 + row * 0.34) * (0.6 + row / 15));
      const ry = ay + row;
      draw(row < 2 || row > 21 ? '#87bbc8' : '#33576d', rx, ry, 24, 1);
      if (row < 2 || row > 21) continue;
      if (row <= coverRows) {
        draw(row % 4 === 0 ? '#3d3c52' : '#665766', rx + 2, ry, 20, 1);
        if (row % 5 === 2) draw('#8f736a', rx + 2, ry, 16, 1);
        draw('#a88c7b', rx + 4, ry, 1, 1);
        draw('#4c4357', rx + 19, ry, 1, 1);
      } else if (row !== 11 && row !== 12) {
        draw('#edba86', rx + 3, ry, 8, 1);
        draw('#efce96', rx + 13, ry, 8, 1);
        draw('#80adb9', rx + 11, ry, 2, 1);
      }
    }

    const label = this.label(p);
    if (label && this.near(p) && !p.modal) prompt(p, gripX, Y - 18, label);
  }

  override lights(p: Play): void {
    const visible = 1 - this.cover(p);
    if (this.visible(p) && visible > 0.02) p.lightLayer.add(this.x + 91, this.y + 54, 29, '#99daeb', visible * 0.45, 0.15);
  }
}
