import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { fillKeys } from '../../engine/input';
import { drawText } from '../../gfx/font';
import { NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { DialogModal } from '../../ui/dialog';
import {
  marketMeasureRoute, marketMeasureScene, marketMeasureStage, marketMeasureStatus, measureFirstSample,
  measureNoStandard, measurePanLabel, measurePinEarly, measurePinHelp, measurePinNoPogo, measurePinReleased,
  measurePinSide, measureRechecked, measureRepeatSample, publicWeighingSign,
} from '../../story/expedition-market';
import { STONE, STONE_REWARD, STONE_WORDS, stoneAfter, stoneNote, stoneScene, stoneStage, zarrinaActionLabel } from '../../story/expedition-stone';
import { bowlArt } from './potter-bowls';
import { clearErrandProof } from '../../story/expedition-errand-state';
import { atlas, expedition } from '../../world/expedition-mode';
import { getRoom } from '../../world/world';
import {
  MEASURE as M, MEASURE_PIVOT, MEASURE_PIVOT_PIN, MEASURE_REWARD, MEASURE_WORKSHOP, isAuthoredMeasureMarket,
  isAuthoredMeasurePivot,
  isAuthoredMeasureWorkshop, measurePivotLinked, measureWorkshopLinked,
} from '../../world/market-measure';
import { SOGD_DAYLIGHT } from '../../world/sogd-shutters';
import { Entity, type HitKind } from '../entity';
import { NPCS } from '../lore';
import { routeGuidanceMode } from '../route-guidance';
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
  private publicSwapStart = -Infinity;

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

  /** Второе поручение Заррины. Публичная проверка веса остаётся доступной до и после него. */
  private stoneTalk(p: Play): boolean {
    const stage = stoneStage(p.save);
    if (stage === 'active') {
      p.toastMsg(stoneNote(p.save), LIGHT);
      return true;
    }
    if (stage !== 'offer' && stage !== 'return') return false;
    p.modal = new DialogModal(stoneScene(stage), scene => {
      if (stoneStage(scene.save) !== stage) return;
      if (stage === 'offer') {
        clearErrandProof(scene.save,STONE.name,STONE.bowl);
        remember(scene, STONE.quest);
        scene.toastMsg(STONE_WORDS.took(), LIGHT);
        return;
      }
      scene.save.coins += STONE_REWARD;
      remember(scene, STONE.quest, 2);
      sound.sfx('chest');
      scene.toastMsg(STONE_WORDS.returned(), TEAL);
    });
    return true;
  }

  private near(p: Play): boolean {
    return Math.hypot(this.cx - p.player.cx, this.cy - p.player.cy) < 29;
  }

  override update(p: Play): void {
    const f = p.save.flags;
    if (this.part === 'beam') {
      // Без клина балка свободна; пока он на месте, даже проба слева не меняет сторону перекоса.
      const repaired = f[M.pin] && (!expedition || atlas || !isAuthoredMeasureWorkshop(p.def) ||
        !!f[M.verified] || measurePivotLinked(p.def, getRoom(MEASURE_PIVOT)));
      const target = repaired ? 0 : f[M.sample] === 1 ? 12 : f[M.sample] === 2 ? 18 : f[M.left] || f[M.right] ? 15 : 0;
      this.tilt += (target - this.tilt) * 0.16;
    }
    if (this.part === 'pin') {
      this.hittable = !f[M.pin];
      this.solidHit = this.hittable;
      return;
    }
    if (this.part === 'beam' || p.modal || !this.near(p) || !p.input.pressed('up')) return;
    p.input.consume();
    if (this.part === 'zarrina') {
      if (expedition && !atlas && !p.rush && isAuthoredMeasureMarket(p.def)) {
        const site = getRoom(MEASURE_WORKSHOP);
        const workshop = measureWorkshopLinked(site, getRoom(SOGD_DAYLIGHT));
        const stage = marketMeasureStage(p.save);
        if (stage === 'done' && this.stoneTalk(p)) return;
        if (stage !== 'active') {
          p.modal = new DialogModal([...marketMeasureScene(stage, workshop),
            ...(stage === 'done' && stoneStage(p.save) === 'done' ? [stoneAfter()] : [])],
            stage === 'offer' ? scene => {
              if (marketMeasureStage(scene.save) !== 'offer') return;
              remember(scene, M.quest);
              scene.toastMsg(marketMeasureRoute.took(), LIGHT);
            } : stage === 'return' ? scene => {
              if (scene.save.flags[M.quest] === 2 || !scene.save.flags[M.verified]) return;
              scene.save.coins += MEASURE_REWARD;
              remember(scene, M.quest, 2);
              scene.toastMsg(marketMeasureRoute.returned(), TEAL);
            } : stage === 'done' ? scene => {
              if (scene.save.flags[M.quest] === 2 && isAuthoredMeasureMarket(scene.def)) this.publicSwapStart = scene.time;
            } : undefined);
          return;
        }
        p.toastMsg(marketMeasureStatus(p.save, workshop, measurePivotLinked(site, getRoom(MEASURE_PIVOT))), LIGHT);
        return;
      }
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

    if (expedition && !atlas && !p.rush && isAuthoredMeasureWorkshop(p.def)) {
      if (!p.player.onGround || p.player.inWater) return;
      if (!f[M.quest]) {
        p.toastMsg(measureNoStandard(), LIGHT);
        return;
      }
      const key = M[this.part], sample = this.part === 'left' ? 1 : 2;
      const pivot = measurePivotLinked(p.def, getRoom(MEASURE_PIVOT));
      if (f[M.verified] || f[M.quest] === 2) {
        p.toastMsg(measureRechecked(), TEAL);
        return;
      }
      if (f[M.left] && f[M.right] && f[M.pin] && pivot) {
        f[M.sample] = sample;
        remember(p, M.verified);
        p.toastMsg(measureRechecked(), TEAL);
        return;
      }
      const fresh = !f[key];
      f[M.sample] = sample;
      if (fresh) remember(p, key);
      else sound.sfx('blip');
      p.toastMsg(f[M.left] && f[M.right]
        ? marketMeasureStatus(p.save, true, pivot)
        : fresh ? measureFirstSample() : measureRepeatSample(), LIGHT);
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

  private authoredPivotPin(p: Play): boolean {
    return expedition && !atlas && !p.rush && isAuthoredMeasurePivot(p.def) &&
      this.x === MEASURE_PIVOT_PIN[0] * TILE && this.y === MEASURE_PIVOT_PIN[1] * TILE + 5;
  }

  private strikePivotPin(p: Play, kind: HitKind): boolean {
    const f = p.save.flags;
    if (!this.authoredPivotPin(p) || !measurePivotLinked(getRoom(MEASURE_WORKSHOP), p.def) || f[M.pin]) return false;
    if (f[M.quest] !== 1 || !f[M.left] || !f[M.right]) {
      p.toastMsg(measurePinEarly(), LIGHT);
      return false;
    }
    if (kind !== 'pogo' || !p.has('pogo')) {
      const mode = routeGuidanceMode(p.save.routeGuidance);
      p.toastMsg(mode === 'help' && p.has('pogo') ? fillKeys(measurePinHelp(), p.input)
        : !p.has('pogo') ? measurePinNoPogo() : measurePinSide(), LIGHT);
      return false;
    }
    remember(p, M.pin);
    this.hittable = this.solidHit = false;
    p.ring(this.cx, this.cy, 27, LIGHT, 16);
    p.toastMsg(measurePinReleased(p.save), TEAL);
    return true;
  }

  override onHit(p: Play, _damage: number, _dir: number, kind: HitKind): boolean {
    if (this.part === 'pin' && expedition && !atlas && p.def?.id === MEASURE_PIVOT)
      return this.strikePivotPin(p, kind);
    if (this.part !== 'pin' || !p.save.flags[M.left] || !p.save.flags[M.right] || p.save.flags[M.pin]) return false;
    if (kind !== 'pogo' || !p.has('pogo')) {
      p.toastMsg('Клин зажат весом балки. Ударь строго сверху: {down} + {attack}.', LIGHT);
      return false;
    }
    remember(p, M.pin);
    this.hittable = false;
    this.solidHit = false;
    p.ring(this.cx, this.cy, 27, LIGHT, 16);
    p.toastMsg('Клин выскочил, ось встала в гнездо. Вернись к любой из чаш и проверь вес ещё раз.', TEAL);
    return true;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const f = p.save.flags;
    if (this.part === 'pin') {
      const repaired = !!f[M.pin];
      const cx = x + 12;
      const px = (col: string, x: number, y: number, w: number, h: number) => {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, w, h);
      };
      const seatY = repaired ? y - 9 : y - 14;
      px('#392e3b', cx - 24, y + 3, 48, 8);
      px('#6b504a', cx - 22, y + 4, 44, 5);
      px('#a78264', cx - 22, y + 3, 44, 1);
      for (const side of [-1, 1]) {
        const jaw = cx + side * 15;
        px('#513843', jaw - 5, y - 26, 10, 30);
        px('#866151', jaw - 4, y - 25, 2, 26);
        px('#a48066', jaw - 6, y - 19, 12, 2);
        px('#c09b72', jaw - 1, y - 18, 2, 2);
      }
      px('#53403e', cx - 6, y - 78, 12, seatY - y + 73);
      px('#a17e5e', cx - 5, y - 77, 2, seatY - y + 70);
      px('#292633', cx - 10, seatY - 1, 20, 10);
      px(repaired ? TEAL : '#a47958', cx - 8, seatY, 16, 7);
      px('#51474a', cx - 3, seatY + 1, 6, 5);
      if (repaired) {
        px('#987054', cx + 20, y + 6, 11, 3);
      } else {
        // Клин забит под шейку оси; широкая светлая грань совпадает с точкой удара.
        px('#684546', cx - 11, y - 2, 21, 6);
        px(GOLD, cx - 10, y - 2, 18, 2);
        px(LIGHT, cx - 5, y - 3, 10, 1);
        if (this.authoredPivotPin(p)) {
          // Contrasting dents locate the vulnerable upper face without an overlay.
          px('#927353', cx - 7, y - 4, 2, 1);
          px('#927353', cx + 4, y - 4, 2, 1);
          if (routeGuidanceMode(p.save.routeGuidance) === 'help' && f[M.quest] === 1 &&
              f[M.left] && f[M.right] && p.has('pogo') &&
              Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 60)
            drawText(ctx, '↓', cx, y - 28, { align: 'center', color: LIGHT, shadow: null });
        } else drawText(ctx, '↓', cx, y - 28, { align: 'center', color: LIGHT, shadow: null });
      }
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
      ctx.drawImage(npcDetailFrame(this.id, NPCS.zarrina!.face, sprite, 0), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
      ctx.restore();
      ctx.fillStyle = '#734850';
      ctx.fillRect(x + 21, y + 6, 18, 10);
      ctx.fillStyle = done ? TEAL : '#a27a58';
      ctx.fillRect(x + 19, y + 4, 23, 3);
      const authored = expedition && !atlas && isAuthoredMeasureMarket(p.def);
      if (done) {
        // Эталон выложен на виду; две чаши и табличка остаются при повторном входе.
        if (authored) this.renderPublicComparison(ctx, p.time, x, y);
        else {
          ctx.fillRect(x + 22, y - 2, 4, 5);
          ctx.fillRect(x + 32, y - 2, 4, 5);
        }
        // У принятого рынка над прилавком настил: вывеска стоит на его кромке, а не под досками.
        const signY = authored ? y - 46 : y - 27;
        ctx.fillRect(x - 20, signY, 63, 10);
        drawText(ctx, authored ? publicWeighingSign() : 'ПРОВЕРЬ САМ', x + 11, signY + (authored ? 2 : 3), { align: 'center', color: '#233040', shadow: null });
        if (authored && f[STONE.quest] === 2) {
          // Общая чаша с водой: звезда купца снята, имя мастера написано на доске под ней.
          ctx.fillStyle = '#6b4a45';
          ctx.fillRect(x + 43, y, 38, 16);
          bowlArt(ctx, x + 62, y, 'both', false);
          ctx.fillStyle = '#8fc6cf';
          ctx.fillRect(x + 54, y - 13, 16, 1);
          ctx.fillStyle = '#e8d9b0';
          ctx.fillRect(x + 41, y + 1, 42, 12);
          ctx.fillStyle = '#b08c63';
          ctx.fillRect(x + 41, y, 42, 1);
          drawText(ctx, STONE_WORDS.name(), x + 62, y + 2, { align: 'center', color: '#4b3336', shadow: null });
        }
      }
      if (this.near(p)) prompt(p, x + 8, authored && done ? y - 58 : y - 45,
        zarrinaActionLabel(p.save,authored&&!p.rush));
      return;
    }

    const bx = x + 8;
    if (this.part === 'beam') {
      const by = y - 76;
      const offset = Math.round(this.tilt);
      const balanced = !!f[M.pin] && (!expedition || atlas || !isAuthoredMeasureWorkshop(p.def) ||
        !!f[M.verified] || measurePivotLinked(p.def, getRoom(MEASURE_PIVOT)));
      ctx.fillStyle = '#5d4645';
      ctx.fillRect(bx - 6, by - 31, 12, 100);
      ctx.fillStyle = '#9c795c';
      ctx.fillRect(bx - 5, by - 29, 1, 90);
      for (let tick = -2; tick <= 2; tick++) {
        ctx.fillStyle = tick === 0 ? LIGHT : '#a38165';
        ctx.fillRect(bx + 14, by - 24 + tick * 4, tick === 0 ? 8 : 4, 1);
      }
      ctx.fillStyle = balanced ? TEAL : GOLD;
      ctx.fillRect(bx + 8, by - 24 + Math.round(offset / 2), 8, 2);
      ctx.strokeStyle = '#533848';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(bx - 113, by - offset + 1);
      ctx.lineTo(bx + 113, by + offset + 1);
      ctx.stroke();
      ctx.strokeStyle = balanced ? TEAL : GOLD;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx - 114, by - offset);
      ctx.lineTo(bx + 114, by + offset);
      ctx.stroke();
      ctx.fillStyle = '#ac8462';
      ctx.fillRect(bx - 6, by - 5, 12, 10);
      ctx.fillStyle = '#58404b';
      ctx.fillRect(bx - 2, by - 2, 4, 4);
      for (const sign of [-1, 1]) {
        const px = bx + sign * 112;
        const py = by + sign * offset + 25;
        ctx.strokeStyle = '#b0826f';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - 1, py - 25);
        ctx.lineTo(px - 11, py);
        ctx.moveTo(px + 1, py - 25);
        ctx.lineTo(px + 11, py);
        ctx.stroke();
        ctx.fillStyle = '#a87558';
        ctx.fillRect(px - 12, py, 25, 2);
        ctx.fillRect(px - 9, py + 2, 19, 2);
        ctx.fillStyle = '#d7a46e';
        ctx.fillRect(px - 10, py, 21, 1);
        if (f[M.sample] === (sign < 0 ? 1 : 2)) {
          ctx.fillStyle = '#60444b';
          ctx.fillRect(px - 6, py - 5, 13, 5);
          ctx.fillStyle = balanced ? TEAL : LIGHT;
          ctx.fillRect(px - 5, py - 6, 11, 3);
          ctx.fillRect(px - 2, py - 9, 5, 2);
        }
      }
      return;
    }
    const lit = !!f[M[this.part]];
    ctx.fillStyle = '#5f4746';
    ctx.fillRect(bx - 9, y + 5, 18, 4);
    ctx.fillRect(bx - 8, y + 8, 2, 8);
    ctx.fillRect(bx + 6, y + 8, 2, 8);
    ctx.fillStyle = '#977559';
    ctx.fillRect(bx - 11, y + 4, 22, 2);
    ctx.fillStyle = lit ? TEAL : GOLD;
    ctx.fillRect(bx - 5, y + 3, 10, 1);
    if (this.near(p)) {
      const scoped = expedition && !atlas && isAuthoredMeasureWorkshop(p.def);
      const repaired = !!f[M.pin] && measurePivotLinked(p.def, getRoom(MEASURE_PIVOT));
      prompt(p, bx, y - 19, scoped ? measurePanLabel(this.part, repaired) :
        f[M.pin] ? 'Проверить вес' : this.part === 'left' ? 'Подать эталон слева' : 'Подать эталон справа');
    }
  }

  private renderPublicComparison(ctx: CanvasRenderingContext2D, time: number, x: number, y: number): void {
    const px = (color: string, dx: number, dy: number, w: number, h: number) => {
      ctx.fillStyle = color;
      ctx.fillRect(x + dx, y + dy, w, h);
    };
    px('#ad825e', 28, -10, 2, 14); // central support
    px('#d4af7d', 21, -10, 16, 1); // horizontal beam
    px(TEAL, 29, -12, 1, 3); // centered pointer
    px('#c99a69', 22, -9, 1, 7); px('#c99a69', 35, -9, 1, 7);
    px('#d4af7d', 20, -2, 6, 1); px('#d4af7d', 33, -2, 6, 1);
    const age = time - this.publicSwapStart;
    const progress = age < 0 ? 0 : Math.min(1, Math.max(0, (age - 14) / 20));
    const moving = age > 14 && age < 34;
    const weight = age < 78 ? 21 + Math.round(progress * 13) : 21;
    px('#51383c', weight - 1, moving ? -15 : -5, 5, 3);
    px(TEAL, weight, moving ? -16 : -6, 3, 2);
  }

  override lights(p: Play): void {
    if (this.part === 'zarrina' && p.save.flags[M.quest] === 2) p.lightLayer.add(this.cx + 18, this.cy - 12, 52, TEAL, 0.5);
  }
}
