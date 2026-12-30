import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T, type Solid } from '../../engine/tilemap';
import { drawStoryProp } from '../../gfx/story-props';
import { NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import { HOME as H, HOME_RAFT_W, HOME_RAFT_Y, HOME_REWARD, isExpeditionHomeBell, isExpeditionHomeKitchen, isExpeditionHomeStairs } from '../../world/flooded-home';
import { STAIRS_LAYOUT } from '../../world/expedition-home-stairs';
import { expedition, atlas } from '../../world/expedition-mode';
import {
  homeAccepted, homeAfterKitchen, homeBellName, homeCompleteLine, homeCompletion, homeInspect, homeKitchenLines,
  homeOfferLines, homePinReleased, homeReleasePin, homeRemembered, homeReturnLines, homeRubbingTaken, homeSwimFirst, homeTakeRubbing,
} from '../../story/expedition-flooded-home';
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
  readonly top: number;
  private solid: Solid;
  constructor(p: Play, tx: number, ty: number, private readonly authored = false) {
    super();
    this.top = (authored ? STAIRS_LAYOUT.raft.top : HOME_RAFT_Y) * TILE;
    this.x = tx * TILE;
    this.y = (authored ? (p.save.flags[H.raised] ?? 0) > 0 : p.save.flags[H.raised]) ? this.top : ty * TILE;
    this.w = HOME_RAFT_W * TILE;
    this.h = 7;
    this.solid = { x: this.x, y: this.y, w: this.w, h: this.h, oneWay: true,
      active: authored || this.y === this.top, dx: 0, dy: 0 };
    p.map.solids.push(this.solid);
  }

  override update(p: Play): void {
    if (this.authored) {
      const lift = (p.save.flags[H.raised] ?? 0) > 0 ? Math.min(3, this.y-this.top) : 0;
      this.solid.dy = -lift;
      if (lift <= 0) return;
      const pl = p.player, body=pl.body;
      const riding = Math.abs(pl.bottom-this.y) <= 1 && body.x+body.w > this.x &&
        body.x < this.x+this.w && body.vy >= -.25 && !p.input.down('down');
      this.y -= lift;
      this.solid.y = this.y;
      // Move a rider using normal map collisions. Never push a swimmer who
      // is below the board, crossing underneath it, or already taking off.
      if (riding && !body.moveY(p.map,-lift,true)) {
        body.y=this.y-body.h;
        body.vy=0;
        body.ry=0;
      }
      if (this.y===this.top) sound.sfx('splash');
      return;
    }
    if (!p.save.flags[H.raised] || this.y === this.top) return;
    // Пока створка всплывает, она не зажимает пловца и не подбрасывает его.
    this.y = Math.max(this.top, this.y - 1.8);
    this.solid.y = this.y;
    this.solid.active = this.y === this.top;
    if (this.solid.active) sound.sfx('splash');
  }

  override render(ctx: CanvasRenderingContext2D, _p: Play, x: number, y: number): void {
    drawStoryProp(ctx, 'shutterRaft', x + this.w / 2, y, Number(this.y === this.top));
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

  private expeditionPart(p: Play): boolean {
    if (!expedition || atlas || p.rush || !p.def) return false;
    if (this.part === 'gulchehra') return isExpeditionHomeBell(p.def);
    if (this.part === 'kitchen') return isExpeditionHomeKitchen(p.def);
    return isExpeditionHomeStairs(p.def);
  }

  private canInspect(p: Play): boolean {
    return this.near(p) && p.player.onGround && p.player.state === 'normal' && !p.player.inWater &&
      p.map.at(p.player.cx, p.player.y + 4) !== T.WATER &&
      p.map.at(p.player.cx, p.player.bottom - 1) !== T.WATER;
  }

  private canReleasePin(p: Play): boolean {
    return this.near(p) && p.has('swim') && p.player.inWater && p.player.swimming &&
      (p.player.state === 'normal' || p.player.state === 'swim') &&
      p.map.at(p.player.cx, p.player.y + 4) === T.WATER &&
      p.map.at(this.cx, this.cy) === T.WATER &&
      !!p.save.flags[H.quest] && !!p.save.flags[H.kitchen] && !p.save.flags[H.raised];
  }

  private canTakeRubbing(p: Play): boolean {
    const f = p.save.flags;
    return this.canInspect(p) && p.has('swim') && !!f[H.quest] && !!f[H.kitchen] && !!f[H.raised] &&
      !f[H.rubbing] && p.ents.some(e => e instanceof HomeRaft && e.y === e.top &&
        Math.abs(p.player.bottom - e.top) < 1 && p.player.cx > e.x && p.player.cx < e.x + e.w);
  }

  private expeditionUpdate(p: Play): void {
    if (!p.input.pressed('up')) return;
    const f = p.save.flags;
    if (this.part === 'pin') {
      if (this.canReleasePin(p)) {
        p.input.consume();
        record(p, H.raised, homePinReleased());
      }
      return;
    }
    if (this.part === 'rubbing') {
      if (this.canTakeRubbing(p)) {
        p.input.consume();
        record(p, H.rubbing, homeRubbingTaken());
      }
      return;
    }
    if (!this.canInspect(p)) return;
    if (this.part === 'kitchen') {
      if (!p.has('swim') || !f[H.quest] || f[H.kitchen]) return;
      p.input.consume();
      p.modal = new DialogModal(homeKitchenLines(), scene => {
        if (this.expeditionPart(scene) && this.canInspect(scene) && scene.has('swim') &&
            scene.save.flags[H.quest] && !scene.save.flags[H.kitchen])
          record(scene, H.kitchen, homeRemembered());
      });
      return;
    }
    p.input.consume();
    if (f[H.quest] === 2) {
      p.modal = new DialogModal([{ who: 'gulchehra', speakerName: homeBellName(), text: homeCompleteLine() }]);
    } else if (f[H.rubbing]) {
      // Older imports can carry an earned rubbing without their other branch flags.
      // Deliver the item as-is; do not reconstruct the underwater interactions.
      p.modal = new DialogModal(homeReturnLines(), scene => {
        if (!this.expeditionPart(scene) || !this.canInspect(scene) || !scene.save.flags[H.rubbing] ||
            scene.save.flags[H.quest] === 2) return;
        scene.save.coins += HOME_REWARD;
        scene.save.flags[H.quest] = 2;
        scene.autosave();
        sound.sfx('chest');
        scene.toastMsg(homeCompletion(HOME_REWARD), WATERLIGHT);
      });
    } else if (f[H.kitchen]) {
      p.modal = new DialogModal([{ who: 'gulchehra', speakerName: homeBellName(), text: homeAfterKitchen() }]);
    } else if (!p.has('swim')) {
      p.toastMsg(homeSwimFirst(), PAPER);
    } else if (f[H.quest]) {
      p.toastMsg(homeAccepted(), PAPER);
    } else {
      p.modal = new DialogModal(homeOfferLines(), scene => {
        if (this.expeditionPart(scene) && this.canInspect(scene) && scene.has('swim') && !scene.save.flags[H.quest])
          record(scene, H.quest, homeAccepted());
      });
    }
  }

  override update(p: Play): void {
    if (p.modal || !this.near(p)) return;
    if (this.expeditionPart(p)) {
      this.expeditionUpdate(p);
      return;
    }
    if (expedition) return;
    const f = p.save.flags;
    const headWet = p.map.at(p.player.cx, p.player.y + 4) === T.WATER;
    // Осмотр ниши следует из самого всплытия, а не из повторного нажатия той же кнопки.
    if (this.part === 'kitchen') {
      if (p.has('swim') && f[H.quest] && !f[H.kitchen] && !headWet)
        record(p, H.kitchen, 'В нише сухо. Под кухней виден проход к лестнице, слева.');
      return;
    }
    if (!p.input.pressed('up')) return;
    p.input.consume();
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
      ctx.drawImage(npcDetailFrame(this.id, NPCS.gulchehra!.face, sprite, 0), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
      ctx.restore();
      if (done) drawStoryProp(ctx, 'markedJamb', x - 22, y + 16, this.expeditionPart(p) ? 3 : 1);
      if (expedition ? this.expeditionPart(p) && this.canInspect(p) : this.near(p))
        prompt(p, x + 8, y - 40, expedition ? homeBellName() : 'Гулчехра');
      return;
    }

    if (this.part === 'pin') {
      drawStoryProp(ctx, 'shutterLatch', x + 8, y + 16, Number(!!f[H.raised]));
      if (this.expeditionPart(p) ? this.canReleasePin(p) : !expedition && this.near(p) && !f[H.raised])
        prompt(p, x + 8, y - 20, expedition ? homeReleasePin() : 'Отцепить створку');
    } else if (this.part === 'kitchen') {
      const localShelf = this.expeditionPart(p);
      drawStoryProp(ctx, 'drownedKitchen', x + 8, y + 15, (localShelf ? 2 : 0) | Number(!!f[H.kitchen]));
      if (localShelf && this.canInspect(p) && p.has('swim') && f[H.quest] && !f[H.kitchen])
        prompt(p, x + 8, y - 23, homeInspect());
    } else {
      drawStoryProp(ctx, 'markedJamb', x + 8, y + 16, Number(!!f[H.rubbing]));
      if (this.expeditionPart(p) ? this.canTakeRubbing(p) : !expedition && this.near(p) && f[H.raised] && !f[H.rubbing])
        prompt(p, x + 8, y - 39, expedition ? homeTakeRubbing() : 'Снять оттиск');
    }
  }

  override lights(p: Play): void {
    if (this.part === 'kitchen' || this.part === 'rubbing') p.lightLayer.add(this.cx, this.cy - 9, 42, PAPER, 0.52);
  }
}
