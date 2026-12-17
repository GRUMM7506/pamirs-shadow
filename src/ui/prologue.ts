import { FRAME, VIEW_H, VIEW_W } from '../config';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { Play } from '../game/play';
import { newSave } from '../game/save';
import { drawText, textWidth } from '../gfx/font';
import { drawLogo, logoSize } from './titleart';
import { addTap } from './taps';
import { fillFrame } from './viewframe';
import { IntroArt, ramp } from './prologue-art';
import { expedition } from '../world/expedition-mode';

const END = expedition ? 2590 : 2340;
const captions: [number, number, string, string, string][] = [
  [420, 554, 'Ты ведь вернёшься?', 'Ту бармегардӣ, ҳамин тавр?', "You'll come back, won't you?"],
  [568, 664, 'Я обещал.', 'Ман ваъда додам.', 'I promised.'],
  [
    682,
    823,
    'Ты и в прошлый раз обещал.',
    'Дафъаи гузашта ҳам ваъда дода будӣ.',
    'You promised last time, too.',
  ],
  [840, 984, 'Тогда оставь мне свет.', 'Пас рӯшноиро бароям бимон.', 'Then leave me the light.'],
  [1720, 1882, '[ Звонит четвёртая линия ]', '[ Хатти чорум занг мезанад ]', '[ Line four rings ]'],
  [2105, 2209, 'Алло? Да, я на крыше.', 'Ало? Ҳа, ман дар болои бом.', "Hello? Yes, I'm on the roof."],
  [
    2212,
    2339,
    'Я ещё не спускался. А вы где?',
    'Ҳоло поён нафуромадам. Шумо куҷоед?',
    "I'm still up here. Where are you?",
  ],
];
if (expedition) {
  captions[4] = [1720, 1882,
    '[ Вызов по линии 04 ]', '[ Занг аз хати 04 ]', '[ Incoming call on line 04 ]'];
  captions[5] = [2105, 2209,
    'Да, слышу вас. Я на крыше.', 'Ҳа, мешунавам. Ман дар бомам.', 'Yes, I hear you. I’m on the roof.'];
  captions.push(
    [2340, 2465, 'Не можете выйти? Стукните дважды.', 'Баромада наметавонед? Ду бор тақ-тақ кунед.', 'Can’t get out? Knock twice.'],
    [2466, 2514, '[ Тук. Тук. ]', '[ Тақ. Тақ. ]', '[ Knock. Knock. ]'],
    [2515, 2589, 'Слышу. Я приду.', 'Мешунавам. Меоям.', 'I hear you. I’ll come.'],
  );
}
const places: [number, number, string, string, string][] = [
  [69, 326, 'Гиссар  ·  Сорок лет назад', 'Ҳисор  ·  Чил сол пеш', 'Hisor  ·  Forty years ago'],
  [1398, 1650, 'Душанбе  ·  Сегодня', 'Душанбе  ·  Имрӯз', 'Dushanbe  ·  Today'],
];

/** The staged roof cannot write a slot or advance the player's actual save. */
export class Prologue implements Scene {
  readonly id = 'Prologue';
  tick = 0;
  private art = new IntroArt();
  private preview: Play | null = null;
  private music?: ReturnType<NonNullable<typeof sound.score>>;
  private still = false;
  constructor(
    private game: Game,
    private finish: () => void,
  ) {}
  enter() {
    this.still = !this.game.settings.shake || matchMedia('(prefers-reduced-motion: reduce)').matches;
    sound.music(null, true);
    this.music = sound.score?.();
  }
  leave() {
    this.music?.stop();
    this.music = undefined;
    this.art.clear();
    this.preview?.leave();
    this.preview = null;
    this.game.input.consume();
  }
  update() {
    const input = this.game.input;
    if (
      input.pressed('back') ||
      input.pressed('pause') ||
      input.pressed('confirm') ||
      input.pressed('jump') ||
      (this.tick >= 2105 && (input.axisX() || input.axisY()))
    ) {
      this.finish();
      return;
    }
    this.tick++;
    if (this.tick >= END) {
      this.finish();
      return;
    }
    this.music?.tick(this.tick);
    if (expedition && (this.tick === 2467 || this.tick === 2486)) sound.sfx('step', 0.8);
    if (this.tick === 1900) {
      const p = (this.preview = new Play(this.game, newSave(), -1));
      p.cinematic = true;
      p.enter();
      p.banner = null;
    }
    if (this.preview) {
      this.preview.time++;
      this.preview.heroView.update(this.preview);
    }
  }
  render(c: CanvasRenderingContext2D) {
    const t = this.tick,
      lang = this.game.settings.lang;
    const i = lang === 'tg' ? 3 : lang === 'en' ? 4 : 2;
    c.save();
    c.fillStyle = '#050410';
    fillFrame(c);
    if (t < 1920) this.art.render(c, t, this.still);
    else if (this.preview) {
      c.save();
      c.translate(-FRAME.ox, -FRAME.oy);
      this.preview.render(c, 1);
      c.restore();
      const a = Math.min(ramp(t, 1920, 1960), 1 - ramp(t, 2050, 2100));
      c.save();
      c.globalAlpha = 1 - 0.19 * ramp(t, 1920, 1980) - 0.81 * ramp(t, 2050, 2100);
      c.fillStyle = '#050410';
      fillFrame(c);
      if (a > 0) {
        drawLogo(c, 240, 78, a, this.still ? 100 : t - 1960);
        c.globalAlpha = a;
        drawText(c, ['Цена света', 'Нархи рӯшноӣ', 'The Price of Light'][i - 2]!, 240, 91 + logoSize().h, {
          color: '#ffe1a3',
          align: 'center',
          scale: 2,
        });
      }
      c.restore();
    }
    const bars = 17 * (1 - ramp(t, 2030, 2110));
    c.fillStyle = '#060512';
    c.fillRect(-FRAME.ox, -FRAME.oy, VIEW_W, Math.round(bars));
    c.fillRect(-FRAME.ox, VIEW_H - FRAME.oy - Math.round(bars), VIEW_W, Math.round(bars));
    const place = places.find((row) => t >= row[0] && t < row[1]);
    if (place) {
      c.save();
      c.globalAlpha = Math.min(ramp(t, place[0], place[0] + 22), 1 - ramp(t, place[1] - 22, place[1]));
      const label = place[i],
        x = 240 - textWidth(label) / 2;
      for (const u of [x - 16, 480 - x + 16]) {
        c.fillStyle = '#f4bd79';
        c.fillRect(Math.round(u) - 1, 225, 3, 3);
        c.fillRect(Math.round(u) - 2, 226, 5, 1);
      }
      drawText(c, label, 240, 221, { align: 'center', color: '#ffe2a3', outline: '#080518' });
      c.restore();
    }
    const caption = captions.find((row) => t >= row[0] && t <= row[1]);
    if (caption) {
      const w = textWidth(caption[i]) + 28;
      c.fillStyle = '#080617e3';
      c.fillRect(Math.round(240 - w / 2), 218, w, 22);
      drawText(c, caption[i], 240, 224, { align: 'center', color: '#fff1ce' });
    }
    const x = Math.min(471, VIEW_W - FRAME.ox - FRAME.ir - 5),
      y = Math.min(265, VIEW_H - FRAME.oy - FRAME.ib - 3);
    const skip = ['Пропустить', 'Гузаред', 'Skip'][i - 2]!;
    c.fillStyle = '#080617c9';
    c.fillRect(x - 85, y - 16, 85, 17);
    drawText(c, skip, x - 42, y - 13, { align: 'center', color: '#d9c3ad' });
    addTap({ x0: x - 85, x1: x, y0: y - 21, y1: y, ax: x - 42, ay: y - 10, sel: true });
    c.restore();
  }
}
