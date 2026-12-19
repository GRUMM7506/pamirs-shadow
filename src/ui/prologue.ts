import { FRAME, TILE, VIEW_H, VIEW_W } from '../config';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { Play } from '../game/play';
import { newSave } from '../game/save';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { snap } from '../gfx/hd';
import { drawLogo, logoSize } from './titleart';
import { addTap } from './taps';
import { fillFrame } from './viewframe';
import { IntroArt, ramp } from './prologue-art';
import { expedition } from '../world/expedition-mode';

const END = expedition ? 2590 : 2340;
const lineCuts = 2420;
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
  // The caller is heard by the courier, never by the audience. No address arrives.
  captions[6] = [2212, 2309,
    'Ставню заклинило? Вы целы?', 'Дарича дармонд? Осеб надидед?', 'The shutter’s stuck? Are you hurt?'];
  captions.push(
    [2311, lineCuts - 2, 'Я приду. Скажите только, где вы.', 'Меоям. Фақат гӯед, ки куҷоед.', 'I’ll come. Just tell me where you are.'],
    [lineCuts, 2477, '[ Треск. Связь оборвалась. ]', '[ Хиширрос. Алоқа канда шуд. ]', '[ Static. The line goes dead. ]'],
    [2479, 2589, 'На базаре ещё не спят. Спрошу там.', 'Дар бозор ҳоло ҳам одам ҳаст. Он ҷо мепурсам.', 'The bazaar’s still open. I’ll ask there.'],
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
  private finished = false;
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
  private complete() {
    if (this.finished) return;
    this.finished = true;
    this.game.input.consume();
    this.finish();
  }
  update() {
    if (this.finished) return;
    const input = this.game.input;
    if (
      input.pressed('back') ||
      input.pressed('pause') ||
      input.pressed('confirm') ||
      input.pressed('jump') ||
      (this.tick >= 2105 && (input.axisX() || input.axisY()))
    ) {
      this.complete();
      return;
    }
    this.tick++;
    if (this.tick >= END) {
      this.complete();
      return;
    }
    this.music?.tick(this.tick);
    if (expedition && this.tick === lineCuts) sound.sfx('cut', 0.38);
    if (this.tick === 1900) {
      const p = (this.preview = new Play(this.game, newSave(), -1));
      p.cinematic = true;
      p.enter();
      p.banner = null;
    }
    if (this.preview) {
      if (expedition) this.preview.cinematicLine = this.tick < 2105 ? 'call' : this.tick < lineCuts ? 'linked' : 'idle';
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
      if (expedition && !this.still && t >= lineCuts && t < lineCuts + 92) this.contactSparks(c, t - lineCuts, this.preview);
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
    if (expedition) {
      this.expeditionControls(c, caption?.[i] ?? null, i - 2);
      c.restore();
      return;
    }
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
  private contactSparks(c: CanvasRenderingContext2D, age: number, p: Play) {
    const { zoom, viewW, viewH } = p.cam;
    // Same anchor as the line 04 waveform: 12 px for its post and 13 px for the screen offset.
    const sx = (35 * TILE + 1 - Math.min(p.map.pw - viewW, snap(p.cam.rx(1) * zoom) / zoom)) * zoom - FRAME.ox;
    const sy = (24 * TILE - 25 - Math.min(p.map.ph - viewH, snap(p.cam.ry(1) * zoom) / zoom)) * zoom - FRAME.oy;
    c.save();
    c.beginPath();
    c.rect(-FRAME.ox, -FRAME.oy, VIEW_W, 166 + FRAME.oy);
    c.clip();
    // One brief discharge from the terminal, not two replies from the caller.
    for (let i = 0; i < 33; i++) {
      const progress = (age - (i % 5) * 2) / (i % 5 ? 44 + (i % 6) * 3 : 82);
      if (progress <= 0 || progress >= 1) continue;
      const spread = 1 - (1 - progress) ** 3;
      const angle = Math.PI * (1.06 + ((i * 37) % 29) / 29 * .86);
      const x = Math.round(sx + Math.cos(angle) * spread * (23 + (i * 17) % 50) + 13 * progress ** 2);
      const y = Math.round(sy + Math.sin(angle) * spread * (26 + (i * 11) % 52) - 18 * progress ** 2);
      const size = i % 5 === 0 || i % 7 === 0 ? 2 : 1;
      const alpha = Math.min(1, progress * 19) * (1 - progress) ** 1.25;
      c.fillStyle = i % 5 === 0 ? '#fff1c1' : i % 3 === 0 ? '#ffc080' : i % 2 === 0 ? '#8ce3d1' : '#719fba';
      c.globalAlpha = .94 * alpha;
      c.fillRect(x, y, size, size);
      if (size === 2 && progress > .13 && progress < .63) {
        c.globalAlpha = .28 * alpha;
        c.fillRect(x - Math.sign(x - sx), y + 2, 1, 2);
      }
    }
    c.restore();
  }
  private expeditionControls(c: CanvasRenderingContext2D, caption: string | null, language: number) {
    const left = Math.max(8, FRAME.il - FRAME.ox + 8);
    const right = Math.min(472, VIEW_W - FRAME.ox - FRAME.ir - 8);
    const bottom = Math.min(262, VIEW_H - FRAME.oy - FRAME.ib - 8);
    const center = Math.round((left + right) / 2);
    const top = bottom - 25, width = Math.min(100, right - left), x = right - width;
    const label = ['Пропустить', 'Гузаштан', 'Skip'][language]!;
    if (caption) {
      const lines = wrapText(caption, Math.max(40, Math.min(392, right - left - 28)));
      const w = Math.max(...lines.map((s) => textWidth(s))) + 24;
      const h = lines.length * 12 + 9;
      const y = Math.min(232, bottom - 52) - h;
      c.fillStyle = '#080617f2';
      c.fillRect(center - Math.round(w / 2), y, w, h);
      for (const [j, row] of lines.entries()) drawText(c, row, center, y + 5 + j * 12, { align: 'center', color: '#fff1ce' });
    }
    c.fillStyle = '#0c0b1ceb';
    c.fillRect(x, top, width, 25);
    c.strokeStyle = '#9b8064';
    c.strokeRect(x + 0.5, top + 0.5, width - 1, 24);
    drawText(c, label, x + width / 2, top + 8, { align: 'center', color: '#ffe1a3' });
    addTap({ x0: x, x1: right, y0: bottom - 48, y1: bottom, ax: x + width / 2, ay: top + 12, sel: true });
  }

}
