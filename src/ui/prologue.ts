import { FRAME, VIEW_H, VIEW_W } from '../config';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { Play } from '../game/play';
import { newSave } from '../game/save';
import { drawBackground, getBackground } from '../gfx/backgrounds';
import { drawGlow } from '../gfx/light';
import { drawText } from '../gfx/font';
import { drawLogo, logoSize } from './titleart';
import { addTap } from './taps';
import { fillFrame } from './viewframe';

type C = CanvasRenderingContext2D;
const ramp = (x: number, a: number, b: number) => Math.max(0, Math.min(1, (x - a) / (b - a)));
const ease = (x: number) => x * x * (3 - 2 * x);
const END = 4440;
const lines: [number, number, string, string, string][] = [
  [72, 261, '[ Дыхание. Падают две капли. ]', '[ Нафас. Ду қатра мечакад. ]', '[ Breathing. Two drops fall. ]'],
  [482, 636, '[ Ветер в бойницах ]', '[ Шамол дар тиркашҳо ]', '[ Wind in the battlements ]'],
  [669, 851, 'Ты ведь вернёшься?', 'Ту бармегардӣ, ҳамин тавр?', 'You will come back, will not you?'],
  [912, 1050, 'Я обещал.', 'Ман ваъда додам.', 'I promised.'],
  [1102, 1301, 'Ты и в прошлый раз обещал.', 'Дафъаи гузашта ҳам ваъда дода будӣ.', 'You promised last time, too.'],
  [1420, 1600, 'Тогда оставь мне свет.', 'Пас рӯшноиро бароям бимон.', 'Then leave me the light.'],
  [3420, 3540, '[ Внизу открывают лавки ]', '[ Поён дӯконҳоро мекушоянд ]', '[ Shutters opening below ]'],
  [4160, 4287, 'Алло? Да я здесь, на крыше.', 'Ало? Ҳа, ман ин ҷо, дар болои бом.', 'Hello? Yes, I am here on the roof.'],
  [4290, 4439, 'Нет, вниз не спускался. А вы где?', 'Не, поён нафуромадам. Шумо куҷоед?', 'No, I have not gone down. Where are you?'],
];
function rect(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function masonry(c: C, x: number, y: number, w: number, h: number, seed: number) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  rect(c, x, y, w, h, '#130f1c');
  for (let j = 0; j < h / 13; j++)
    for (let i = -1; i < w / 35; i++) {
      const u = x + i * 35 + (j % 2) * 17,
        v = y + j * 13,
        n = (i * 151 + j * 43 + seed + 500) % 5;
      rect(c, u, v, 34, 12, ['#382e3c', '#473747', '#302939', '#3a3043', '#463848'][n]!);
      rect(c, u + 1, v, 32, 1, '#615060');
      rect(c, u + 3 + n * 3, v + 3, 5 + n, 2, '#272034');
      rect(c, u + 21, v + 7, 6, 1, '#524255');
      rect(c, u + 1, v + 10, 31, 2, '#282031');
    }
  c.restore();
}
function lantern(c: C, x: number, y: number, t: number) {
  const flame = Math.sin(t * 0.22) * 1.5;
  drawGlow(c, '#ff8737', x, y, 72 + flame * 3);
  rect(c, x - 5, y - 8, 11, 17, '#472635');
  rect(c, x - 4, y - 6, 9, 12, '#ffa632');
  rect(c, x - 2, y - 2 + flame, 5, 7 - flame, '#fff9ba');
  rect(c, x - 6, y + 7, 13, 2, '#e28936');
  rect(c, x - 2, y - 11, 5, 4, '#a86944');
  rect(c, x - 6, y - 8, 13, 2, '#ffbc5a');
}
function figure(c: C, x: number, y: number, dir: number, t: number, arm: number, lit: boolean, shadow = false) {
  c.save();
  c.translate(Math.round(x), y);
  c.scale(dir, 1);
  for (let k = 0; k < 2; k++) {
    const u = k * 11 - 8;
    rect(c, u, -18, 6, 17, '#130f21');
    rect(c, u, -4, 10, 4, '#0c0914');
  }
  for (let j = 0; j < 35; j++) {
    const w = 10 + Math.floor(j / 8);
    rect(c, -w, -50 + j, 2 * w, 1, '#171324');
    rect(c, w - 3, -50 + j, 3, 1, lit ? '#91504a' : '#443347');
  }
  rect(c, -7, -46, 3, 28, '#2c2237');
  rect(c, -10, -35, 21, 4, '#603047');
  rect(c, -7, -61, 15, 13, '#21182b');
  rect(c, -5, -65, 11, 4, '#342838');
  rect(c, -8, -62, 17, 2, '#815444');
  if (lit) {
    rect(c, 4, -59, 4, 9, '#ca7950');
    rect(c, 7, -56, 3, 3, '#f9ac61');
    rect(c, 4, -57, 2, 2, '#201328');
  }
  const reach = arm + Math.sin(t * 0.52) * 0.9;
  for (let j = 0; j < 14; j++) rect(c, 7 + j, -46 + (j * reach) / 14, 3, 6, shadow ? '#110c1b' : j > 10 ? '#e19a62' : '#423047');
  for (let j = 0; j < 4; j++) rect(c, 19, -46 + reach + j * 2, 6 - j, 1, shadow ? '#100d1d' : '#ffd488');
  c.restore();
}
function ring(c: C, x: number, y: number, r: number, t: number, light: number) {
  c.save();
  c.translate(x, y);
  for (const [size, col] of [
    [1, '#1b1423'],
    [0.94, '#97674d'],
    [0.88, '#382532'],
    [0.81, '#d19456'],
    [0.77, '#201a2c'],
  ] as const) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(0, 0, r * size, 0, Math.PI * 2);
    c.fill();
  }
  for (let j = 0; j < 28; j++) {
    c.rotate(Math.PI / 14);
    rect(c, -1, -r * 0.93, 2, 5, '#f8bb6e');
    if (j % 4 === 0) {
      c.save();
      c.translate(0, -r * 0.63);
      c.rotate(Math.PI / 4);
      rect(c, -5, -5, 10, 10, '#916242');
      rect(c, -3, -3, 6, 6, j / 4 < light ? '#ffdf83' : '#311927');
      c.restore();
    }
  }
  c.rotate(t * 0.002);
  for (let j = 0; j < 8; j++) {
    c.rotate(Math.PI / 4);
    rect(c, -1, -r * 0.45, 2, r * 0.45, '#946046');
    rect(c, -3, -r * 0.4, 6, 6, '#ffd876');
  }
  drawGlow(c, '#ff9c3d', 0, 0, r * 0.53);
  c.restore();
}
function fort(c: C, t: number, still: boolean) {
  const a = still ? 0 : t,
    arrival = ease(ramp(t, 120, 574)),
    close = still ? 0 : ease(ramp(t, 1405, 1650));
  drawBackground(c, getBackground('hisor'), arrival * 98, 0, a);
  rect(c, 0, 0, 480, 270, '#0d0c24a3');
  for (let i = 0; i < 48; i++) rect(c, (i * 71) % 480, 130 + ((i * 47) % 38), 2, 2, '#ffc36a');
  c.save();
  c.translate(258, 143);
  c.scale(1 + close * 1.15, 1 + close * 1.15);
  c.translate(-258, -143);
  masonry(c, 0, 198, 480, 72, 12);
  masonry(c, 0, 0, 80, 200, 25);
  masonry(c, 318, 0, 162, 200, 50);
  for (let j = 0; j < 7; j++) {
    masonry(c, 78, 12 * j, Math.max(0, 65 - j * 11), 12, j);
    masonry(c, 245 + j * 11, 12 * j, 74 - j * 11, 12, j);
  }
  for (let j = 0; j < 11; j++) {
    rect(c, 76 + j * 22, 179, 21, 18, '#31283b');
    rect(c, 76 + j * 22, 179, 21, 2, '#75505a');
  }
  masonry(c, 221, 58, 86, 142, 74);
  for (let i = 0; i < 7; i++) rect(c, 225 + i * 12, 62, 6, 6, '#cc9658');
  ring(c, 264, 141, 48, a, 7 * ramp(t, 730, 1830));
  const lx = -18 + arrival * 206,
    lt = 154 + Math.sin(a * 0.13) * 1.7;
  const shadow = 9 * ease(ramp(t, 1680, 1830));
  c.save();
  c.globalAlpha = 0.68;
  c.translate(340 + shadow, 198);
  c.transform(1, 0, -0.31, 1.19, 0, 0);
  figure(c, 0, 0, -1, a, -8 + 18 * ramp(t, 1660, 1830), false, true);
  c.restore();
  figure(c, 301, 198, -1, a, -8 + 6 * ramp(t, 1600, 1755), t > 1440 && t < 1790);
  figure(c, lx - 18, 198, 1, a, -6, t > 780 && t < 1500);
  lantern(c, lx, lt, t);
  if (t > 1630) {
    c.save();
    c.globalAlpha = ramp(t, 1630, 1790);
    rect(c, 240, 102, 3, 70, '#fff6ad');
    drawGlow(c, '#ffb642', 241, 145, 66);
    c.restore();
  }
  c.restore();
  // The watcher sees around the fingers, slightly off centre.
  for (let j = 0; j < 5; j++) rect(c, 0, 0, 154 - j * 27, 19 + j * 7, '#090914');
  const fade = Math.max(1 - ramp(t, 60, 395), ramp(t, 1805, 1870));
  c.globalAlpha = fade;
  rect(c, 0, 0, 480, 270, '#040309');
  c.globalAlpha = 1;
}
function years(c: C, t: number, still: boolean) {
  const n = t - 1980,
    u = still ? 0 : n,
    season = Math.floor(n / (still ? 360 : 172)) % 4,
    age = ramp(n, 0, 1360);
  drawBackground(c, getBackground('city'), 0, 12, 0);
  for (let i = 0; i < 240; i++) {
    const y = 118 + Math.sin(i * 0.074) * 9 + Math.cos(i * 0.151) * 5 + Math.cos(i * 0.3) * 2;
    rect(c, i * 2, y, 2, 142, '#473d59');
    rect(c, i * 2, y, 2, 3, '#756580');
    rect(c, i * 2, 143 + Math.cos(i * 0.11) * 7, 2, 96, '#35324d');
  }
  for (let j = 0; j < 23; j++) {
    const y = 155 - ((j * 177) % 23) - Math.floor(age * (j % 4) * 7);
    rect(c, j * 21, y, 18, 66, '#292643');
    for (let k = 1; k < 7; k++) if ((j + k) % 3) rect(c, j * 21 + 3 + (k % 3) * 5, y + Math.floor(k / 3) * 7 + 3, 2, 3, '#bc9168');
  }
  rect(c, 0, 0, 480, 270, ['#738eaf66', '#29496377', '#ffba655c', '#9b463845'][season]!);
  for (let j = 0; j < 11; j++) {
    const x = j * 44,
      y = 174 - Math.floor(age * 12) * ((j % 4) + 1);
    rect(c, x, y, 39, 78, '#363048');
    rect(c, x - 1, y - 2, 41, 2, '#937067');
    for (let k = 0; k < 4; k++) rect(c, x + 5 + k * 8, y + 4, 4, 6, '#ffc982');
  }
  rect(c, 0, 210, 480, 60, '#594052');
  const px = ((u * 0.85) % 610) - 68;
  figure(c, px, 224, 1, u, 7, false);
  for (let j = 0; j < 6; j++) rect(c, px - j * 19 - 13, 222 + (j % 2) * 3, 7, 2, '#372235');
  rect(c, 142, 128, 7, 83, '#372335');
  for (let j = 0; j < 26; j++) {
    rect(c, 144 - j, 151 - j, 4, 3, '#49303a');
    rect(c, 144 + j, 155 - j, 3, 3, '#49303a');
  }
  for (let j = 0; j < 34; j++) {
    const x = 142 + Math.cos(j * 7) * (j % 22) * 1.4,
      y = 126 + Math.sin(j * 7) * 16;
    rect(c, x - 6, y, 17, 12, ['#adbcc9', '#a1ab70', '#52685e', '#d88742'][season]!);
    rect(c, x - 6, y + 9, 13, 4, ['#778da4', '#699361', '#455a51', '#af5c34'][season]!);
    rect(c, x - 5, y + 1, 8, 2, ['#e9eaf4', '#c9d581', '#94af66', '#efb45a'][season]!);
  }
  if (age > 0.52) {
    rect(c, 237, 151, 124, 6, '#be5c47');
    rect(c, 241, 157, 4, 54, '#693937');
    rect(c, 351, 157, 4, 54, '#693937');
  }
  for (let j = 0; j < 75; j++) {
    const x = (j * 97 + u * 0.4 + Math.sin(j + u * 0.04) * 8) % 490,
      y = (j * 61 + u * (season === 1 ? 3 : 0.66)) % 249;
    if (season !== 2) rect(c, x, y, season === 3 ? 4 : 1, season === 1 ? 6 : 2, ['#fff5ed', '#9bbac5', '', '#e89644'][season]!);
  }
  masonry(c, 0, 0, 65, 270, 32);
  masonry(c, 407, 0, 73, 270, 13);
  masonry(c, 0, 232, 480, 40, 78);
  for (let i = 0; i < age * 20; i++) rect(c, 31 + Math.floor(i / 4) * 3 + (i % 2) * 2, 94 + i * 5, 3, 6, '#161421');
  for (let j = 0; j < 6; j++) rect(c, 0, 0, 183 - j * 23, 16 + j * 6, '#0e0d19');
  c.globalAlpha = Math.max(1 - ramp(n, 0, 80), ramp(n, 1330, 1440));
  rect(c, 0, 0, 480, 270, '#040309');
  c.globalAlpha = 1;
}
function morning(c: C, t: number, still: boolean) {
  const n = t - 3420,
    k = still ? 0 : ease(ramp(n, 0, 438));
  drawBackground(c, getBackground('city'), 240 - 203 * k, 60 * (1 - k), still ? 0 : n);
  const x = 292 - Math.round(93 * k),
    up = 48 * ease(ramp(n, 76, 287));
  rect(c, 0, 222, 480, 48, '#241f38');
  rect(c, x, 141, 130, 81, '#5a3749');
  rect(c, x + 8, 163, 114, 59, '#f1a451');
  rect(c, x + 10, 172, 110, 50, '#542e39');
  rect(c, x + 47, 167, 3, 55, '#302236');
  for (let i = 0; i < 8; i++) rect(c, x + 7, 162 + i * (7 - up / 8), 116, 6 - up / 9, '#344053');
  rect(c, x - 6, 138, 142, 24, '#1e2539');
  drawText(c, 'ЧОЙХОНА', x + 65, 144, { color: '#ffba69', align: 'center' });
  drawGlow(c, '#ff9743', x + 73, 169, 62);
  for (let i = 0; i < 6; i++) rect(c, i * 90 - 63 * k, 235, 24, 2, '#b6987f');
  const u = still ? 98 : 515 - 1.6 * n;
  rect(c, u, 190, 85, 35, '#e9d1ab');
  rect(c, u - 8, 204, 10, 21, '#ab846c');
  rect(c, u, 211, 85, 5, '#227785');
  for (let i = 0; i < 5; i++) rect(c, u + 2 + 16 * i, 194, 14, 13, '#342739');
  for (const dx of [10, 65]) {
    rect(c, u + dx, 218, 12, 12, '#0f1120');
    rect(c, u + dx + 3, 221, 6, 6, '#846d75');
  }
  drawGlow(c, '#fff2af', u - 8, 211, 32);
  c.globalAlpha = 1 - ramp(n, 0, 48);
  rect(c, 0, 0, 480, 270, '#040309');
  c.globalAlpha = 1;
}

/** No timers or simulation updates. The roof is a read-only staging copy with slot -1. */
export class Prologue implements Scene {
  readonly id = 'Prologue';
  tick = 0;
  private preview: Play | null = null;
  private music?: { tick(t: number): void; stop(): void };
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
      (this.tick >= 4160 && (input.axisX() || input.axisY())) ||
      this.tick >= END
    ) {
      this.finish();
      return;
    }
    this.music?.tick(++this.tick);
    if (this.tick === 3700) {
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
  render(c: C) {
    const t = this.tick,
      lang = this.game.settings.lang,
      i = lang === 'tg' ? 3 : lang === 'en' ? 4 : 2;
    c.save();
    c.fillStyle = '#040309';
    fillFrame(c);
    if (this.preview && t >= 3800) {
      c.save();
      c.translate(-FRAME.ox, -FRAME.oy);
      this.preview.render(c, 1);
      if (t > 4160 && t < 4320) {
        const x = this.preview.player.cx - this.preview.cam.x,
          y = this.preview.player.bottom - this.preview.cam.y;
        const lift = this.still ? 0 : Math.sin(((t - 4160) * Math.PI) / 160) * 4;
        rect(c, x - 8, y - 12 - lift, 7, 3, '#713847');
        rect(c, x - 3, y - 14 - lift, 4, 3, '#ffc993');
      }
      c.restore();
    }
    if (t < 3900) {
      c.save();
      c.beginPath();
      c.rect(0, 0, 480, 270);
      c.clip();
      if (t < 1980) fort(c, t, this.still);
      else if (t < 3420) years(c, t, this.still);
      else {
        c.globalAlpha = 1 - ramp(t, 3800, 3900);
        if (t >= 3800) {
          const a = c.globalAlpha;
          c.globalAlpha = 1;
          c.fillStyle = 'rgba(6,6,19,' + a + ')';
          fillFrame(c);
        } else {
          morning(c, t, this.still);
          c.globalAlpha = ramp(t, 3750, 3800);
          rect(c, 0, 0, 480, 270, '#060613');
          c.globalAlpha = 1;
        }
      }
      c.restore();
    }
    if (t >= 3740 && t <= 4170) {
      const a = Math.min(ramp(t, 3740, 3850), 1 - ramp(t, 4070, 4170));
      c.save();
      c.globalAlpha = 0.52 * a;
      c.fillStyle = '#08061a';
      fillFrame(c);
      drawLogo(c, 240, 70, a, this.still ? 0 : t);
      c.globalAlpha = a;
      drawText(c, ['Цена света', 'Нархи рӯшноӣ', 'The Price of Light'][i - 2]!, 240, 78 + logoSize().h, { color: '#ffe1a3', align: 'center', scale: 2 });
      c.restore();
    }
    const line = lines.find((row) => t >= row[0] && t <= row[1]);
    if (line) {
      rect(c, 54, 221, 372, 23, '#080614db');
      drawText(c, line[i], 240, 227, { align: 'center', color: '#fff0cf' });
    }
    const x = Math.min(471, VIEW_W - FRAME.ox - FRAME.ir - 5),
      y = Math.min(264, VIEW_H - FRAME.oy - FRAME.ib - 4);
    rect(c, x - 85, y - 17, 86, 18, '#0a071bc9');
    drawText(c, ['Пропустить', 'Гузаред', 'Skip'][i - 2]!, x - 42, y - 14, { align: 'center', color: '#eddfbc' });
    addTap({ x0: x - 85, x1: x, y0: y - 21, y1: y, ax: x - 42, ay: y - 10, sel: true });
    c.restore();
  }
}
