import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T, type Solid } from '../../engine/tilemap';
import { drawText } from '../../gfx/font';
import { NPC_CX, NPC_FY, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { HOME as H, HOME_RAFT_W, HOME_RAFT_Y, HOME_REWARD } from '../../world/flooded-home';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import type { Play } from '../play';
import { prompt } from './items';
import { registerCast } from './npcs';

export type HomePart = 'gulchehra' | 'kitchen' | 'pin' | 'rubbing';
const PAPER = '#e6cda1';
const WATERLIGHT = '#b0e9de';

function record(p: Play, key: string, text: string): void {
  p.save.flags[key] = 1;
  p.autosave();
  p.toastMsg(text, WATERLIGHT);
  sound.sfx('lever');
}

export class HomeRaft extends Entity {
  readonly top = HOME_RAFT_Y * TILE;
  private solid: Solid;
  constructor(p: Play, tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = p.save.flags[H.raised] ? this.top : ty * TILE;
    this.w = HOME_RAFT_W * TILE;
    this.h = 7;
    this.solid = { x: this.x, y: this.y, w: this.w, h: this.h, oneWay: true, active: this.y === this.top, dx: 0, dy: 0 };
    p.map.solids.push(this.solid);
  }

  override update(p: Play): void {
    if (!p.save.flags[H.raised] || this.y === this.top) return;
    // Пока створка всплывает, она не зажимает пловца и не подбрасывает его.
    this.y = Math.max(this.top, this.y - 1.8);
    this.solid.y = this.y;
    this.solid.active = this.y === this.top;
    if (this.solid.active) sound.sfx('splash');
  }

  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    ctx.fillStyle = '#302d3c';
    ctx.fillRect(x - 1, y - 1, this.w + 2, this.h + 2);
    ctx.fillStyle = '#805747';
    ctx.fillRect(x, y, this.w, this.h);
    ctx.fillStyle = '#ba9874';
    ctx.fillRect(x, y, this.w, 2);
    for (let i = 4; i < this.w - 3; i += 9) ctx.fillRect(x + i, y + 3, 2, 3);
    if (this.solid.active) {
      ctx.fillStyle = WATERLIGHT;
      ctx.fillRect(x + 2, y - 1, this.w - 4, 1);
    }
  }
}

export class FloodedHome extends Entity {
  readonly id: string;

  constructor(tx: number, ty: number, readonly part: HomePart) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.id = part === 'gulchehra' ? 'gulchehra' : 'home_' + part;
    if (part === 'gulchehra') void registerCast();
  }

  get talking(): boolean | undefined {
    return this.part === 'gulchehra' ? false : undefined;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 29;
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    const f = p.save.flags;
    if (this.part === 'gulchehra') {
      if (f[H.quest] === 2) {
        p.modal = new DialogModal([{ who: 'gulchehra', text: 'Вот, гляди: отметила внучку выше моей старой черты. Эта доска на берегу, а ту пусть хранит дом.' }]);
      } else if (f[H.rubbing]) {
        p.modal = new DialogModal([
          { who: 'hero', text: 'Доску не тронул. На бумаге девять чёрточек. Седьмая подписана не отцовской рукой: «Гулчехра, в обуви».' },
          { who: 'gulchehra', text: 'Я думала, он выдумал это на лодке, чтобы я перестала плакать. Значит, мама правда успела меня измерить перед отъездом.' },
          { who: 'gulchehra', text: 'Перенесу черту на новую доску. Завтра внучка спросит, с каких пор я такая маленькая.' },
        ], (scene) => {
          if (scene.save.flags[H.quest] === 2) return;
          scene.save.coins += HOME_REWARD;
          scene.save.flags[H.quest] = 2;
          scene.autosave();
          sound.sfx('chest');
          scene.toastMsg('«Затопленный дом» завершено. На берегу появилась новая доска роста. +' + HOME_REWARD + ' монет.', WATERLIGHT);
        });
      } else if (f[H.quest]) {
        p.toastMsg(f[H.raised] ? 'Гулчехра: «Если створка всплыла, по ней можно добраться до косяка наверху».'
          : f[H.kitchen] ? 'Гулчехра: «Из кухни плыви к лестнице. Створка должна быть под водой».'
          : 'Гулчехра: «Слева от этой площадки под водой вход. Над кухней оставалась сухая ниша».', PAPER);
      } else if (!p.has('swim')) {
        p.toastMsg('Гулчехра: «К нашему дому теперь можно только вплавь».', PAPER);
      } else {
        p.modal = new DialogModal([
          { who: 'gulchehra', text: 'После разлива отец говорил: мама успела померить мой рост перед отъездом. Я помню только лодку и её мокрые рукава.' },
          { who: 'gulchehra', text: 'Дом под нами. В кухне под потолком есть воздух. Если найдёшь чёрточки у лестницы, сними оттиск на бумагу. Сам косяк оставь на месте.' },
        ], (scene) => record(scene, H.quest, 'Подводная калитка слева открыта. Найди сухую нишу над кухней.'));
      }
      return;
    }
    const headWet = p.map.at(p.player.cx, p.player.y + 4) === T.WATER;
    if (this.part === 'kitchen') {
      if (headWet) p.toastMsg('Подними голову над водой, чтобы разглядеть нишу.', PAPER);
      else if (!f[H.kitchen] && f[H.quest]) record(p, H.kitchen, 'В нише сухо. На полке царапины от лодочного крюка: отсюда и правда уходили по одному. Под лестницу проход слева.');
      return;
    }
    if (this.part === 'pin') {
      if (!headWet || !p.has('swim')) {
        p.toastMsg('Створку удерживает скоба внизу. Нырни прямо к ней.', PAPER);
      } else if (f[H.kitchen] && !f[H.raised]) {
        record(p, H.raised, 'Скоба отпущена. Створка всплывает: поднимись за ней и прыгни с неё к косяку.');
      }
      return;
    }
    const raft = p.ents.find((e) => e instanceof HomeRaft);
    if (!f[H.raised] || !raft || raft.y !== raft.top || headWet || !p.player.onGround) {
      p.toastMsg('Косяк удобнее читать с сухой полки. Сначала подними створку снизу.', PAPER);
    } else if (!f[H.rubbing]) {
      record(p, H.rubbing, 'Девять отметок на оттиске. Косяк остался на месте. Вернись к Гулчехре через кухню.');
    } else p.toastMsg('Девять чёрточек. Бумаги достаточно, доску не трогай.', PAPER);
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    const done = f[H.quest] === 2;
    if (this.part === 'gulchehra') {
      const sprite = npcSprite(this.id, NPCS.gulchehra!.face);
      ctx.save();
      ctx.translate(x + 8, y + 16);
      if (p.player.cx < this.cx) ctx.scale(-1, 1);
      ctx.drawImage(sprite.frames[0]!, -NPC_CX, -NPC_FY);
      ctx.restore();
      if (done) {
        ctx.fillStyle = '#6d484f';
        ctx.fillRect(x - 21, y - 37, 14, 53);
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i === 1 ? WATERLIGHT : PAPER;
          ctx.fillRect(x - 19, y - 31 + i * 5, i % 2 ? 9 : 6, 1);
        }
        drawText(ctx, 'РОСТ', x - 15, y - 48, { align: 'center', color: PAPER, shadow: null });
      }
      if (this.near(p)) prompt(p, x + 8, y - 40, 'Гулчехра');
      return;
    }

    if (this.part === 'pin') {
      ctx.fillStyle = '#5a5454';
      ctx.fillRect(x - 3, y + 4, 23, 11);
      ctx.strokeStyle = f[H.raised] ? WATERLIGHT : '#d79a76';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, 15, 12);
    } else if (this.part === 'kitchen') {
      ctx.fillStyle = '#624e54';
      ctx.fillRect(x - 37, y - 31, 89, 44);
      ctx.fillStyle = '#9e7162';
      ctx.fillRect(x - 39, y + 9, 94, 6);
      ctx.fillStyle = '#bd9b7d';
      ctx.fillRect(x - 21, y - 3, 17, 11);
      ctx.fillRect(x + 13, y - 15, 25, 23);
      ctx.fillStyle = '#69545c';
      ctx.fillRect(x + 17, y - 11, 16, 8);
      ctx.fillStyle = f[H.kitchen] ? WATERLIGHT : PAPER;
      for (let i = 0; i < 4; i++) ctx.fillRect(x - 2 + i * 3, y + i - 8, 2, 10);
    } else {
      ctx.fillStyle = '#74504c';
      ctx.fillRect(x - 15, y - 28, 34, 44);
      ctx.fillStyle = '#a37a5f';
      ctx.fillRect(x - 6, y - 27, 19, 43);
      ctx.fillStyle = f[H.rubbing] ? WATERLIGHT : PAPER;
      for (let i = 0; i < 9; i++) ctx.fillRect(x - 3, y - 23 + i * 4, i % 2 ? 11 : 7, 1);
    }
    if (this.near(p)) prompt(p, x + 8, y - 42,
      this.part === 'kitchen' ? 'Осмотреть нишу' : this.part === 'pin' ? 'Отпустить скобу' : 'Снять оттиск');
  }

  override lights(p: Play): void {
    if (this.part === 'kitchen' || this.part === 'rubbing') p.lightLayer.add(this.cx, this.cy - 9, 42, PAPER, 0.52);
  }
}
