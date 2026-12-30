import { callRouter, signalRelay, scanPad } from '../../gfx/city-hardware';
import { lineTerminal } from '../../gfx/line-terminal';
import { expedition } from '../../world/expedition-mode';
import { local } from '../../story/lost-address';
import { deskScene, lineFour } from '../../story/line-four';
import { drawStoryProp } from '../../gfx/story-props';
import { frameIndex, NPC_CX, NPC_FY, NPC_W, NPC_H, npcDetailFrame, npcSprite } from '../../gfx/npcsprites';
import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { DialogModal } from '../../ui/dialog';
import { formatTime } from '../completion';
import { Entity } from '../entity';
import { NPCS } from '../lore';
import { registerCast } from './npcs';
import type { Play } from '../play';
import { prompt } from './items';

const DASH = 'c_dispatch_dash';
const SIGNAL = 'c_dispatch_signal';
const CALLED = 'c_dispatch_called';
const DONE = 'c_dispatch_done';
const START = 'c_dispatch_start_frame';
const LAP = 'c_dispatch_lap_frames';
const WINDOW = 184;
const RECEIVER_TILES = 12;

function closeTo(e: Entity, p: Play, radius: number): boolean {
  return Math.hypot(e.cx - p.player.cx, e.cy - p.player.cy) < radius;
}

function latch(p: Play, flag: string, line: string): void {
  p.save.flags[flag] = 1;
  p.autosave();
  sound.sfx('lever');
  p.toastMsg(line, '#ace4d3');
}


/** Тугая педаль отпускает противовес заслонки при рывке вдоль пола. */
export class DispatchPad extends Entity {
  constructor(tx: number, ty: number) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override update(p: Play): void {
    if (!p.save.flags[DASH] && p.player.state === 'dash' && closeTo(this, p, 17))
      latch(p, DASH, expedition ? local('Датчик поймал рывок. Проход открыт.', 'Датчик рахнаро ҳис кард. Роҳ кушода шуд.', 'Dash detected. Gate open.') : 'Педаль утоплена. Противовес поднял заслонку.');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const ok = !!p.save.flags[DASH];
    const floor = y + TILE;
    if (expedition) {
      scanPad(ctx, x + 8, floor, ok, p.time);
      return;
    }
    const gateX = x + 9 * TILE + 7;
    ctx.strokeStyle = ok ? '#917d68' : '#af8865';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 22, floor - 5);
    ctx.lineTo(gateX + 9, floor - 5);
    ctx.lineTo(gateX + 9, floor - 70);
    ctx.lineTo(gateX, floor - 70);
    ctx.lineTo(gateX, floor - (ok ? 59 : 50));
    ctx.stroke();
    drawStoryProp(ctx, 'pedal', x + 8, floor, ok ? 4 : 0);
    if (!ok && closeTo(this, p, 24)) {
      // Gold edge stays visible above the floor light from either approach.
      ctx.fillStyle = '#cfaa72';
      ctx.fillRect(x - 5, floor - 10, 26, 1);
    }
  }
}

/** Короткая связь между пускателем и приёмником. Тайм-аут безопасен и не мешает повторить попытку. */
export class DispatchSprint extends Entity {
  remaining = 0;

  constructor(tx: number, ty: number, readonly returnHatch = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  override update(p: Play): void {
    if (p.save.flags[SIGNAL] || p.modal) return;
    if (closeTo(this, p, 29) && p.input.pressed('up')) {
      p.input.consume();
      if (this.returnHatch) p.toast = null;
      this.remaining = WINDOW;
      sound.sfx('neon_on');
    }
    if (this.remaining <= 0) return;
    if (this.atReceiver(p) && p.input.pressed('up')) {
      p.input.consume();
      this.remaining = 0;
      latch(p, SIGNAL, this.returnHatch ? local('Сигнал принят. Люк над передатчиком открыт.', 'Сигнал қабул шуд. Даричаи болои фиристанда кушода шуд.', 'Signal received. Hatch above transmitter open.') : 'Линия замкнулась. Из шахты ответил звонок.');
      return;
    }
    if (--this.remaining === 0) p.toastMsg(expedition ? local('Сигнал пропал. Перезапусти передатчик.', 'Сигнал гум шуд. Фиристандаро боз фаъол кун.', 'Signal lost. Restart the transmitter.') : 'Сигнал погас. Вернись к рычагу.', '#ddbc9b');
  }

  private atReceiver(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx - RECEIVER_TILES * TILE, p.player.cy - this.cy) < 27;
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const ok = !!p.save.flags[SIGNAL];
    const live = this.remaining > 0;
    const dx = RECEIVER_TILES * TILE;
    if (expedition) signalRelay(ctx, x + 8, y + 16, p.time, live ? 1 - this.remaining / WINDOW : 0, ok);
    else {
      drawStoryProp(ctx, 'relayReceiver', x + dx + 8, y + 16, ok ? 2 : +live);
      // Twin weathered wires follow the wall instead of forming a luminous UI rectangle.
      for (let line = 0; line < 2; line++) {
        ctx.strokeStyle = line ? '#9b8061' : '#393342';
        ctx.lineWidth = line ? 1 : 3;
        ctx.beginPath();
        ctx.moveTo(x + 8, y - 12);
        ctx.lineTo(x + 8, y - 43);
        ctx.lineTo(x + 8 + dx / 2, y - 39);
        ctx.lineTo(x + 8 + dx, y - 43);
        ctx.lineTo(x + 8 + dx, y - 12);
        ctx.stroke();
      }
      drawStoryProp(ctx, 'relay', x + 8, y + 16, (ok ? 2 : +live));
      if (live) {
        const t = 1 - this.remaining / WINDOW;
        ctx.fillStyle = '#e6c48a';
        ctx.fillRect(x + 6 + Math.round(dx * t), y - 44 + Math.round((1 - Math.abs(2 * t - 1)) * 4), 4, 2);
        ctx.fillStyle = '#bd9765';
        ctx.fillRect(x - 3, y - 25, Math.round(22 * this.remaining / WINDOW), 1);
      }
    }
    if (ok && this.returnHatch) {
      // Three successive lights point back from the receiver to the hatch.
      for (let i=0;i<3;i++) {
        ctx.fillStyle = Math.floor(p.time/10)%3===i ? '#baffde' : '#499383';
        for (let j=-4;j<=4;j++) ctx.fillRect(x+dx-35-i*10+Math.abs(j), y-56+j, 2, 1);
      }
    }
    if (!ok && closeTo(this, p, 29)) prompt(p, x + 8, y - 56, live ? 'Запустить снова' : expedition ? local('Передать сигнал', 'Сигнал фирист', 'Send signal') : 'Поднять рычаг');
    if (!ok && live && this.atReceiver(p)) prompt(p, x + dx + 8, y - 56, 'Замкнуть линию');
  }

  override lights(p: Play): void {
    if (this.remaining > 0 || p.save.flags[SIGNAL]) p.lightLayer.add(this.cx + RECEIVER_TILES * TILE, this.cy - 5, 42, '#86e0c4', 0.56);
  }
}

export type DispatchPart = 'start' | 'switch' | 'end';

/** Разговор не заменяет действие, а связывает найденный голос, доступ к площади и решение курьера. */
export class DispatchBoard extends Entity {
  readonly id: string;
  get talking(): boolean | undefined { return this.part === 'switch' || (expedition && this.part === 'end') ? undefined : false; }

  private returning = false;

  constructor(tx: number, ty: number, readonly part: DispatchPart, readonly paired = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
    this.id = part === 'switch' ? 'dispatch_switch' : expedition && part === 'end' ? 'dispatch_phone' : 'seda';
    if (part !== 'switch') void registerCast();
  }

  override update(p: Play): void {
    if (p.modal || !closeTo(this, p, 38)) return;
    const f = p.save.flags;
    if (this.part === 'start' && !f[START] && !f[DONE]) {
      // Локальные игровые кадры, без телеметрии; +1 оставляет ноль признаком отсутствия замера.
      f[START] = p.save.time + 1;
      p.autosave();
    }
    if (!p.input.pressed('up')) return;
    p.input.consume();
    const lang = p.game.settings.lang;
    if (expedition && (this.part === 'start' || (this.part === 'end' && f[DONE]))) {
      const scene = deskScene(f);
      p.modal = new DialogModal(lineFour(scene, lang), () => {
        f['talk:line4:' + scene] = 1;
        if (scene === 'printed') f['talk:line4:walk'] = 1;
        p.autosave();
      });
      return;
    }
    if (this.part === 'start') {
      p.modal = new DialogModal([
        { who: 'seda', text: f[DONE] ? 'Выход на площадь снова принимает вызовы. Там тебя услышат.' : 'Звонок с площади пропал. Из подземной будки стучат в трубу, а табло пишет, что там никого.' },
        { who: 'hero', text: f[DONE] ? 'Не выключайте, пока я спускаюсь.' : 'Я найду коммутатор. Не вычёркивайте вызов, пока я не вернусь.' },
      ]);
      return;
    }
    if (this.part === 'switch') {
      if (!f[SIGNAL]) {
        p.toastMsg('Нет сигнала. Вернись к реле во дворе.', '#e8c39d');
        return;
      }
      if (this.paired && !f[CALLED]) {
        // Pick up on the right, then carry the call to the left terminal.
        const side = (p.player.cx - this.cx) * (this.returning ? -1 : 1);
        if (side < 8 || !p.player.onGround) {
          sound.sfx('neon_off');
          p.toastMsg(this.returning ? local('Подтверди слева.', 'Аз чап тасдиқ кун.', 'Confirm on the left.') : local('Вызов справа.', 'Занг аз рост.', 'Incoming call on the right.'), '#efc284');
          return;
        }
        if (!this.returning) {
          p.toast = null;
          this.returning = true;
          sound.sfx('neon_on');
          return;
        }
      }
      if (!f[CALLED]) latch(p, CALLED, expedition
        ? local('Четвёртая линия. Два удара. Ответь на нижнем терминале.', 'Хати чорум. Ду зарба. Аз терминали поён ҷавоб деҳ.', 'Line four. Two knocks. Answer at the lower terminal.')
        : 'В трубке: «Я здесь. Не отмечай, что меня не нашли». Голос ушёл в соседнее окно.');
      else p.toastMsg(expedition ? local('Терминал 04 внизу, за люлькой.', 'Терминали 04 дар поён, паси гаҳвора аст.', 'Terminal 04 is below, across the cradle.') : 'Линия занята вызовом. Дежурная в соседнем окне.', '#ace4d3');
      return;
    }
    if (f[DONE]) {
      const lap = f[LAP];
      const duration = lap === undefined ? '' : ' Игровое время на маршруте: ' + formatTime(lap) + '.';
      p.toastMsg('Седа: «Площадь снова на связи. Мастер ждёт за коммутатором».' + duration, '#ace4d3');
      return;
    }
    if (!f[CALLED]) {
      p.toastMsg('Седа: «Сначала прими вызов в коммутаторе».', '#e8c39d');
      return;
    }
    p.modal = new DialogModal(expedition ? lineFour('window', lang) : [
      { who: 'seda', text: 'Теперь и я его слышу. В ведомости строка пустая. Кому записывать вызов?' },
      { who: 'hero', text: 'Запиши, что я иду. Я сам сидел у закрытого подъезда: знал, что меня ждут, а в приложении уже стояло «не найден».' },
      { who: 'seda', text: 'Тогда не ставлю точку. Зажигаю вход на площадь, и в будке поймут, что ты идёшь.' },
    ], (scene) => {
      const flags = scene.save.flags;
      if (flags[START]) flags[LAP] = Math.max(0, scene.save.time - (flags[START]! - 1));
      latch(scene, DONE, 'Вызов принят. Будка мастера справа, за Коммутатором.');
    });
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const done = !!p.save.flags[DONE];
    const lit = this.part === 'switch' ? !!p.save.flags[CALLED] : done;
    if (expedition && this.part === 'end') {
      lineTerminal(ctx, x - 8, y + 16, done ? 'linked' : p.save.flags[CALLED] ? 'call' : 'idle', p.time);
      if (closeTo(this, p, 38)) prompt(p, x + 4, y - 49, done || !p.save.flags[CALLED]
        ? local('Связь с Седой', 'Тамос бо Седа', 'Call Seda') : local('Ответить', 'Ҷавоб додан', 'Answer'));
      return;
    }
    if (expedition && this.part === 'start') lineTerminal(ctx, x - 21, y + 16, done ? 'linked' : 'call', p.time, 'desk');
    else if (expedition) callRouter(ctx, x + 8, y + 16, p.time, !!p.save.flags[SIGNAL], this.returning, lit);
    else drawStoryProp(ctx, 'switchboard', x + (this.part === 'switch' ? 8 : -22), y + 16, Number(lit) + (this.part === 'switch' ? 0 : this.part === 'start' ? 2 : 4));
    if (!expedition && this.paired && this.part === 'switch' && p.save.flags[SIGNAL]) {
      const pulse = p.time % 48;
      for (const side of [-1, 1]) {
        const active = !lit && side === (this.returning ? -1 : 1);
        const port = x + 8 + side * 24;
        ctx.fillStyle = '#23182b';
        ctx.fillRect(port - 6, y - 8, 13, 10);
        ctx.fillStyle = lit || (side === 1 && this.returning) ? '#72dabb'
          : active && pulse < 34 ? '#ffcc70' : '#705464';
        ctx.fillRect(port - 4, y - 6, 9, 4);
        if (active) {
          ctx.fillStyle = '#ffe8a8';
          const h = y - 14 - Math.floor(pulse / 12);
          for (let i = -4; i <= 4; i++) ctx.fillRect(port + i, h - Math.abs(i), 1, 2);
        }
      }
      if (this.returning || lit) {
        ctx.fillStyle = '#98f9dc';
        ctx.fillRect(x + 32 - Math.floor(pulse), y - 10, 3, 2);
      }
    }
    if (this.part !== 'switch') {
      const seda = npcSprite('seda', NPCS.seda!.face);
      const listening = done && p.time % 192 < 88;
      const plugging = !listening && p.time % 133 < 52;
      const frame = frameIndex(listening ? 2 : plugging ? 1 : 0, Math.floor(p.time / 37) % 2,
        Number(p.time % 173 > 167), Number(!plugging && p.player.cx > this.cx + 15));
      ctx.save();
      ctx.translate(Math.round(x + 23), Math.round(y + 16));
      ctx.drawImage(npcDetailFrame('seda', NPCS.seda!.face, seda, frame), -NPC_CX, -NPC_FY, NPC_W, NPC_H);
      ctx.restore();
    }
    if (!closeTo(this, p, 38)) return;
    const label = this.part !== 'switch' ? local('Поговорить с Седой', 'Бо Седа суҳбат кун', 'Talk to Seda')
      : lit || !p.save.flags[SIGNAL] ? local('Проверить линию', 'Хатро санҷ', 'Check line')
      : this.returning ? local('Соединить слева', 'Аз чап пайваст кун', 'Connect on left')
      : this.paired ? local('Принять справа', 'Аз рост қабул кун', 'Answer on right')
      : local('Принять вызов', 'Зангро қабул кун', 'Answer call');
    prompt(p, x + 7, y - 73, label);
  }

  override lights(p: Play): void {
    if (expedition && this.part !== 'switch') {
      const desk = this.part === 'start';
      const linked = !!p.save.flags[DONE];
      p.lightLayer.add(this.x - (desk ? 21 : 8), this.y - (desk ? 26 : 16), 55,
        linked ? '#57ffcf' : desk || p.save.flags[CALLED] ? '#ff518c' : '#6883ae', 0.36, 0.04);
      if (desk) p.lightLayer.add(this.x + 23, this.y - 6, 35, '#ffd2ab', 0.43);
      return;
    }
    if (p.save.flags[DONE]) p.lightLayer.add(this.cx, this.cy - 24, 52, '#88d9c5', 0.48, 0.08);
  }
}
