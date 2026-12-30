import { TILE } from '../../config';
import { sound } from '../../audio/sound';
import { disc, line, ring } from '../../gfx/bossfx';
import { drawFannSignal } from '../../gfx/fann-mine';
import { drawText } from '../../gfx/font';
import { Entity } from '../entity';
import type { Play } from '../play';
import { actionLabel } from '../../engine/input';
import { promptLabel } from '../../ui/labels';

import { echoWords } from '../../story/expedition-echo';
import { FANN_ECHO_FLAG } from '../../world/fann-echo';

export const ECHO_FLAG = FANN_ECHO_FLAG;
const CHARGE = 38;
const AWAITED = 2;
const REPLY_FRAMES = 96;
const TARGETS = [
  { name: 'ЗВАВШИЙ', echo: 'Ответ вернулся к тому, кто держал огонь. На тропе по-прежнему темно.', x: -93, y: -59 },
  { name: 'СТОРОЖИХА', echo: 'Отозвалась дверь сторожихи. Она и так знала дорогу.', x: 8, y: -82 },
  { name: 'ПУТНИК', echo: 'Та же сила, другой путь. На дальней стене загораются следы путника, и решётка поднимается.', x: 109, y: -55 },
] as const;
// Выбитые в общей породе желобки. Концы приходят к низу соответствующих ниш.
const CHANNELS: readonly (readonly number[])[] = [
  [8, -19, 8, -31, -21, -37, -61, -44, -93, -43],
  [8, -19, 8, -31, 5, -43, 9, -54, 8, -66],
  [8, -19, 8, -31, 38, -36, 76, -37, 109, -39],
];
const INK = '#171523';
const TEAL = '#b6ddcd';

/** Неглубокая вырубка с рваными краями: значок находится в стене, а не на экране выбора. */
function niche(ctx: CanvasRenderingContext2D, x: number, y: number, kind: 0 | 1 | 2, lit: boolean, authored: boolean): void {
  ctx.fillStyle = '#302b42';
  ctx.fillRect(x - 21, y - 12, 42, 29);
  ctx.fillRect(x - 15, y - 20, 29, 44);
  ctx.fillRect(x - 25, y - 4, 48, 14);
  ctx.fillStyle = '#242031';
  ctx.fillRect(x - 17, y - 11, 34, 29);
  ctx.fillRect(x - 11, y - 17, 22, 38);
  ctx.fillStyle = '#151421';
  ctx.fillRect(x - 13, y - 7, 26, 23);
  ctx.fillRect(x - 8, y - 14, 18, 31);
  ctx.fillStyle = '#60566d';
  line(ctx, x - 21, y - 7, x - 15, y - 16);
  line(ctx, x - 15, y - 16, x - 7, y - 19);
  ctx.fillRect(x + 3, y - 19, 8, 1);
  ctx.fillStyle = '#443c54';
  line(ctx, x + 17, y - 10, x + 21, y + 1);
  line(ctx, x + 21, y + 1, x + 18, y + 16);
  line(ctx, x - 16, y + 19, x - 2, y + 22);
  ctx.fillStyle = lit ? '#b0cab9' : '#655c70';
  ctx.fillRect(x - 11, y + 19, 9, 1);
  ctx.fillRect(x + 5, y + 18, 8, 1);
  if (!authored || kind === 0) drawFannSignal(ctx, kind, x, y + 11, lit);
  else {
    // Same engravings the player saw at the Gallery's latch and boot bench.
    ctx.fillStyle = lit ? (kind === 1 ? '#a4c6c2' : '#b3addb') : '#827281';
    if (kind === 1) {
      ctx.fillRect(x - 8, y - 4, 3, 8);
      ctx.fillRect(x + 7, y - 4, 3, 8);
      ctx.fillRect(x - 5, y - 1, 12, 2);
      ctx.fillRect(x + 1, y + 1, 2, 4);
    } else for (const [u, dy] of [[x - 8, 1], [x + 3, -1]] as const) {
      ctx.fillRect(u, y + dy - 2, 3, 5);
      ctx.fillRect(u + 1, y + dy - 4, 4, 3);
      ctx.fillRect(u + 1, y + dy + 4, 3, 2);
    }
  }
  // Швы продолжаются в окружающей породе и лишают вырубку прямоугольного «обрамления».
  ctx.fillStyle = '#312a43';
  line(ctx, x - 21, y - 9, x - 29, y - 16);
  line(ctx, x - 29, y - 16, x - 34, y - 14);
  line(ctx, x + 20, y + 8, x + 28, y + 15);
}

function channel(ctx: CanvasRenderingContext2D, x: number, y: number, path: readonly number[], strength: number, phase: number): void {
  ctx.fillStyle = '#171523';
  for (let i = 0; i < path.length - 2; i += 2) line(ctx, x + path[i]!, y + path[i + 1]!, x + path[i + 2]!, y + path[i + 3]!, 3);
  ctx.fillStyle = '#51475f';
  for (let i = 0; i < path.length - 2; i += 2) line(ctx, x + path[i]! - 1, y + path[i + 1]!, x + path[i + 2]! - 1, y + path[i + 3]!);
  if (strength <= 0) return;
  ctx.save();
  ctx.globalAlpha = 0.18 + strength * 0.63;
  ctx.fillStyle = TEAL;
  for (let i = 0; i < path.length - 2; i += 2) line(ctx, x + path[i]!, y + path[i + 1]!, x + path[i + 2]!, y + path[i + 3]!);
  const at = Math.min(0.999, Math.max(0, phase)) * (path.length / 2 - 1);
  const seg = Math.floor(at) * 2;
  const k = at % 1;
  const px = path[seg]! + (path[seg + 2]! - path[seg]!) * k;
  const py = path[seg + 1]! + (path[seg + 3]! - path[seg + 1]!) * k;
  ctx.globalAlpha = strength;
  ctx.fillStyle = '#e0edcf';
  ctx.fillRect(Math.round(x + px), Math.round(y + py), 2, 2);
  ctx.restore();
}

/** Один источник света; поворот каменного резонатора меняет не мощность, а адресата. */
export class EchoDial extends Entity {
  selected = 0;
  charge = 0;
  answered = false;
  /** Короткий ответ остаётся виден в комнате после отпускания света. В слот не записывается. */
  private replyT = 0;
  private replyTarget = 0;
  private keeperStreak = 0;
  private apologyT = 0;
  private releaseFirst = false;

  constructor(tx: number, ty: number, private readonly authored = false) {
    super();
    this.x = tx * TILE;
    this.y = ty * TILE;
  }

  private near(p: Play): boolean {
    return Math.hypot(p.player.cx - this.cx, p.player.cy - this.cy) < 33;
  }

  private solved(p: Play): boolean {
    return (p.save.flags[ECHO_FLAG] ?? 0) > 0;
  }

  override update(p: Play): void {
    if (this.authored) {
      this.updateExpedition(p);
      return;
    }
    if (this.replyT > 0) this.replyT--;
    if (p.modal || this.solved(p)) return;
    const near = this.near(p);
    if (near && p.input.pressed('up')) {
      this.selected = (this.selected + 1) % TARGETS.length;
      this.charge = 0;
      this.answered = false;
      this.replyT = 0;
      p.input.consume();
      sound.sfx('lever');
      return;
    }
    if (!p.lighting || !near) {
      this.charge = Math.max(0, this.charge - 2);
      this.answered = false;
      return;
    }
    if (this.answered || !p.has('double')) return;
    this.charge = Math.min(CHARGE, this.charge + 1);
    if (this.charge < CHARGE) return;
    this.answered = true;
    this.replyT = REPLY_FRAMES;
    this.replyTarget = this.selected;
    const target = TARGETS[this.selected]!;
    if (this.selected === AWAITED) {
      p.save.flags[ECHO_FLAG] = 1;
      p.autosave();
      sound.sfx('lamp');
    }
    p.toastMsg(target.echo, '#d1ece9');
  }

  private updateExpedition(p: Play): void {
    if (this.replyT > 0) this.replyT--;
    if (p.modal || p.deathT || this.solved(p)) return;
    const near = this.near(p);
    const grounded = p.player.onGround;
    const held = p.input.down('light');
    const words = echoWords[p.game.settings.lang];
    if (!held) this.releaseFirst = false;
    if (this.apologyT > 0 && --this.apologyT === 0 && near) p.toastMsg(words.sorry, '#d1ece9');
    if (near && grounded && p.input.pressed('up')) {
      this.selected = (this.selected + 1) % TARGETS.length;
      this.charge = this.apologyT = this.replyT = 0;
      this.answered = false;
      this.releaseFirst = held;
      p.input.consume();
      sound.sfx('lever');
      return;
    }
    if (!near || !grounded || !held || !p.lighting || !p.has('light') || !p.has('double')) {
      this.charge = 0;
      this.answered = false;
      this.releaseFirst = held;
      if (!near) this.apologyT = 0;
      return;
    }
    if (this.releaseFirst || this.answered || ++this.charge < CHARGE) return;
    this.answered = true;
    this.replyT = REPLY_FRAMES;
    this.replyTarget = this.selected;
    const role = this.selected;
    this.keeperStreak = role === 1 ? Math.min(3, this.keeperStreak + 1) : 0;
    if (role === 0) sound.sfx('galleryBell', 0.88, 0.48);
    if (role === 1) {
      sound.sfx('galleryLatch', 0.84, 0.48);
      if (this.keeperStreak === 2) this.apologyT = 58;
    }
    if (role === AWAITED) {
      p.save.flags[ECHO_FLAG] = 1;
      p.autosave();
      sound.sfx('galleryStep', 0.94, 0.58);
    }
    p.toastMsg(words.replies[role]!, '#d1ece9');
  }

  override render(ctx: CanvasRenderingContext2D, p: Play, x: number, y: number): void {
    const solved = this.solved(p);
    const selected = solved ? AWAITED : this.selected;
    const strength = solved ? 1 : this.charge / CHARGE;
    const reply = this.replyT / REPLY_FRAMES;
    const words = this.authored ? echoWords[p.game.settings.lang] : null;
    ctx.save();
    for (let i = 0; i < TARGETS.length; i++) {
      const target = TARGETS[i]!;
      const responding = this.replyT > 0 && this.replyTarget === i;
      const lit = i === selected && (strength > 0.2 || responding);
      const power = i === selected ? Math.max(strength, responding ? reply * 0.75 : 0) : 0;
      // Неверный отклик возвращается по тому же желобку. Путь к выходу остаётся тёмным.
      const phase = responding && !solved ? reply : solved ? (this.t % 65) / 65 : strength;
      channel(ctx, x, y, CHANNELS[i]!, power, phase);
      niche(ctx, x + target.x, y + target.y, i as 0 | 1 | 2, lit, this.authored);
      if (responding && !solved) {
        ctx.globalAlpha = Math.min(0.8, reply * 1.8);
        ctx.fillStyle = i === 0 ? '#f4cf94' : '#bdd7cf';
        if (i === 0) {
          // Огонь отозвался у звавшего, но за ним нет дороги: вспышка гаснет в очаге.
          const lift = Math.floor((1 - reply) * 12);
          ctx.fillRect(x + target.x, y + target.y - 6 - lift, 2, 4);
          ctx.fillRect(x + target.x - 4, y + target.y + 3 - (lift >> 1), 1, 2);
        } else {
          // Узкий свет за створкой сторожихи. Каменная дверь не становится выходом.
          const slit = this.authored && this.keeperStreak >= 2 ? Math.max(1, Math.floor(reply * 10)) : 15;
          ctx.fillRect(x + target.x + 5, y + target.y + 10 - slit, 1, slit);
          ctx.fillRect(x + target.x - 5, y + target.y + 10, 10, 1);
        }
        ctx.globalAlpha = 1;
      }
    }

    // Резонатор опирается на каменную пяту в полу. В круге — три выщербленных положения.
    ctx.fillStyle = INK;
    ctx.fillRect(x - 16, y + 11, 47, 5);
    ctx.fillRect(x - 10, y + 4, 35, 10);
    ctx.fillStyle = '#40384f';
    ctx.fillRect(x - 12, y + 11, 41, 4);
    ctx.fillRect(x - 8, y + 5, 31, 9);
    ctx.fillStyle = '#716579';
    line(ctx, x - 8, y + 5, x + 20, y + 5);
    ctx.fillStyle = INK;
    disc(ctx, x + 8, y - 7, 15);
    ctx.fillStyle = '#756b7d';
    disc(ctx, x + 8, y - 8, 13);
    ctx.fillStyle = '#423b53';
    disc(ctx, x + 8, y - 7, 11);
    ctx.fillStyle = '#292435';
    ring(ctx, x + 8, y - 7, 8);
    ctx.fillStyle = '#a89a7e';
    for (let i = 0; i < 3; i++) {
      const a = -2.55 + i * 0.98;
      const dx = Math.round(Math.cos(a) * 11);
      const dy = Math.round(Math.sin(a) * 11);
      ctx.fillRect(x + 8 + dx, y - 7 + dy, 2, 2);
    }
    ctx.fillStyle = '#191725';
    disc(ctx, x + 8, y - 7, 4);
    const angle = -2.55 + selected * 0.98;
    ctx.fillStyle = strength > 0 ? TEAL : '#bfb69e';
    line(ctx, x + 8, y - 7, x + 8 + Math.cos(angle) * 9, y - 7 + Math.sin(angle) * 9, 2);
    ctx.fillStyle = TEAL;
    for (let n = 0; n < Math.floor(strength * 12); n++) {
      const a = 0.1 + n * 0.24;
      ctx.fillRect(Math.round(x + 8 + Math.cos(a) * 10), Math.round(y - 7 + Math.sin(a) * 10), 1, 2);
    }

    if (solved) {
      // Тот же знак путника из галереи продолжается материальными следами до настоящей решётки.
      const count = this.authored ? 16 : 11;
      const head = Math.floor(this.t / 7) % (count + 1);
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = i === head ? '#e0edcf' : '#9fb9ac';
        ctx.fillRect(x + 30 + i * 15, y + 12 - (i % 2) * 3, 4, 2);
        ctx.fillRect(x + 33 + i * 15, y + 16 - (i % 2) * 3, 2, 1);
      }
      ctx.fillStyle = '#698c8b';
      line(ctx, x + 122, y - 34, x + 141, y - 21);
      line(ctx, x + 141, y - 21, x + 163, y - 18);
      ctx.fillStyle = TEAL;
      ctx.fillRect(x + 164, y - 19, 2, 6);
      ctx.fillRect(x + 169, y - 19, 2, 6);
    }
    ctx.restore();
    if (!solved && this.near(p) && !p.modal && (!this.authored || p.player.onGround)) {
      // Имя только у выбранного углубления; сами три следа остаются видны издалека.
      const target = TARGETS[selected]!;
      drawText(ctx, words?.names[selected] ?? target.name, x + target.x, y + target.y + 27, { align: 'center', color: '#d1cbb4', shadow: '#171523' });
      const input = p.input;
      const up = input.device === 'touch' ? words?.upTouch ?? 'Стик ↑' : actionLabel(input, 'up');
      const charge = p.perk('starjump') ? 'стой рядом' : `держи ${actionLabel(input, 'light')}`;
      const text = words
        ? !p.has('double') ? words.wings : !p.has('light') ? words.lamp
          : `${up}: ${words.choose} · ${actionLabel(input, 'light')}: ${words.hold}`
        : p.has('double') ? `${up}: выбор · ${charge}` : 'Сначала освой второй прыжок';
      promptLabel(p, x + 8, y - 111, text, null);
    }
  }

  override lights(p: Play): void {
    const solved = this.solved(p);
    const selected = solved ? AWAITED : this.selected;
    const target = TARGETS[selected]!;
    const fraction = solved ? 1 : Math.max(this.charge / CHARGE, this.replyT > 0 ? this.replyT / REPLY_FRAMES * 0.75 : 0);
    if (fraction > 0) p.lightLayer.add(this.x + target.x, this.y + target.y, 38, selected === 0 ? '#d8bd8c' : '#92cabc', fraction * 0.42);
    if (solved) p.lightLayer.add(this.x + 160, this.y + 7, 38, '#a8d8c3', 0.28);
    if (solved && this.authored) p.lightLayer.add(this.x + 237, this.y + 9, 40, '#aacbb9', .33);
  }
}
