/** Диалоги: окно с портретом, побуквенный вывод, «голос». */
import { phoneUI } from './phone-menu';
import { FRAME, UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { fillFrame } from './viewframe';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { drawCached } from './textcache';
import { sound } from '../audio/sound';
import { actionLabel } from '../engine/input';
import type { Play } from '../game/play';
import type { Ability } from '../game/player';
import { ABILITY_INFO } from '../game/entities/items';
import { drawFrame, UI } from './frame';
import { drawRule } from './hud';
import { ACTION_COLORS, drawActionIcon } from './touch';
import { drawGlow } from '../gfx/light';
import type { Modal } from './modal';
import { getPortrait, moodOf } from '../gfx/portraits';

export interface Line {
  silent?: boolean;
  /** Optional localized plate without changing the speaker used for portrait and layout. */
  speakerName?: string;
  who: string;
  text: string;
}

export const SPEAKERS: Record<string, { name: string; color: string; pitch: number }> = {
  hero: { name: 'Курьер', color: '#3fe0d0', pitch: 1.1 },
};

export function registerSpeaker(id: string, name: string, color: string, pitch: number): void {
  SPEAKERS[id] = { name, color, pitch };
}

export class DialogModal implements Modal {
  done = false;
  /** HUD уходит, тач-кнопки прячутся: касание где угодно листает реплики. */
  readonly quietHud = true;
  readonly tapAdvance = true;
  i = 0;
  shown = 0;
  t = 0;
  /** Кадров с начала разговора (появление окна). */
  age = 0;
  /** Окно наверху: внизу оно закрыло бы героя и собеседника. Решается один раз на разговор. */
  private top: boolean | null = null;
  lines: string[][] = [];
  /** Телефон: окно всегда наверху — внизу пальцы, пол и сам герой. */
  private readonly phone = phoneUI();
  constructor(
    readonly script: Line[],
    readonly onEnd?: (p: Play) => void,
  ) {
    this.lines = script.map((l) => wrapText(l.text, VIEW_W - 120));
  }
  update(p: Play): void {
    this.t++;
    this.age++;
    const total = this.lines[this.i]!.join(' ').length;
    const inp = p.input;
    const adv = inp.pressed('jump') || inp.pressed('attack') || inp.pressed('confirm') || inp.pressed('up');
    if (this.shown < total) {
      this.shown += inp.down('jump') || inp.down('attack') ? 2 : 0.7;
      const sp = SPEAKERS[this.script[this.i]!.who];
      if (!this.script[this.i]!.silent && Math.floor(this.shown) % 3 === 0 && this.t % 3 === 0)
        sound.voice(this.script[this.i]!.who.length * 7 + this.i, sp?.pitch ?? 1);
      if (adv && this.t > 8) this.shown = total;
      return;
    }
    if (adv) {
      this.i++;
      this.shown = 0;
      this.t = 0;
      sound.sfx('blip', 1, 0.4);
      if (this.i >= this.script.length) {
        this.done = true;
        p.input.consume();
        this.onEnd?.(p);
      }
    }
  }
  render(ctx: CanvasRenderingContext2D, p: Play): void {
    if (this.i >= this.script.length) return;
    const line = this.script[this.i]!;
    const sp = SPEAKERS[line.who] ?? { name: line.who, color: UI.text, pitch: 1 };
    const lines = this.lines[this.i]!;
    const hero = line.who === 'hero';
    // где говорящий: герой, собеседник с этим именем в комнате или тот, с кем герой разговаривает
    const pl = p.player;
    const other = hero ? null : speakerIn(p, line.who);
    // окно рисуется в опорном кадре 480×270, а камера считает от края видимого: на широком или высоком экране — со сдвигом
    const speaker = other ? other.x + other.w / 2 : pl.x + pl.body.w / 2;
    const speakX = (speaker - p.cam.x) * p.cam.zoom - FRAME.ox;
    const lineH = 11;
    const h = Math.max(60, lines.length * lineH + 24);
    const w = VIEW_W - 24;
    const x = 12;
    if (this.phone) this.top = true;
    if (this.top === null) {
      // окно не должно закрыть ни героя, ни кого-то из говорящих в этом разговоре
      let top = pl.y;
      let bottom = pl.y + pl.body.h;
      for (const l of this.script) {
        const e = l.who === 'hero' ? null : speakerIn(p, l.who);
        if (!e) continue;
        top = Math.min(top, e.y);
        bottom = Math.max(bottom, e.y + e.h);
      }
      this.top = (bottom - p.cam.y) * p.cam.zoom - FRAME.oy > VIEW_H - h - 18 &&
        (top - p.cam.y) * p.cam.zoom - FRAME.oy - 14 > h + 24;
    }
    const k = Math.min(1, this.age / 10);
    const slide = Math.round((1 - k) * (1 - k) * 8) * (this.top ? -1 : 1);
    const y = (this.top ? Math.max(14, 10 + FRAME.it - FRAME.oy) : VIEW_H - h - 10) + slide;
    const a0 = ctx.globalAlpha;
    ctx.globalAlpha = k;
    drawFrame(ctx, x, y, w, h);
    // хвостик к говорящему: золотые стороны сходятся в точку, кромка окна под ним разомкнута
    const tx = Math.max(x + 70, Math.min(x + w - 70, Math.round(speakX)));
    const dir = this.top ? 1 : -1;
    const edge = this.top ? y + h - 1 : y;
    ctx.fillStyle = UI.bg;
    ctx.fillRect(tx - 5, edge, 11, 1);
    for (let i = 1; i < 6; i++) ctx.fillRect(tx - 5 + i, edge + dir * i, 11 - i * 2, 1);
    ctx.fillStyle = UI.gold;
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(tx - 6 + i, edge + dir * i, 1, 1);
      ctx.fillRect(tx + 6 - i, edge + dir * i, 1, 1);
    }
    ctx.fillRect(tx, edge + dir * 6, 1, 1);
    // портрет в медальоне: собеседник слева, герой справа
    // портрет говорит, пока бегут буквы, и меняет лицо по настроению реплики
    const portrait = getPortrait(line.who, this.t, this.shown < line.text.length, moodOf(line.text));
    const pw = 52;
    const px = hero ? x + w - pw - 9 : x + 9;
    const py = y + Math.round((h - pw) / 2);
    if (portrait) {
      ctx.fillStyle = '#0a0612';
      ctx.fillRect(px, py, pw, pw);
      ctx.fillStyle = sp.color;
      ctx.globalAlpha = k * 0.16;
      ctx.fillRect(px + 2, py + 2, pw - 4, pw - 4);
      ctx.globalAlpha = k;
      ctx.drawImage(portrait, px + 2, py + 2, 48, 48);
      ctx.fillStyle = UI.goldD;
      ctx.fillRect(px, py, pw, 1);
      ctx.fillRect(px, py + pw - 1, pw, 1);
      ctx.fillRect(px, py, 1, pw);
      ctx.fillRect(px + pw - 1, py, 1, pw);
      ctx.fillStyle = UI.gold;
      for (const [cx, cy] of CORNERS) {
        const qx = px + cx * (pw - 3);
        const qy = py + cy * (pw - 3);
        ctx.fillRect(qx, qy + 1, 3, 1);
        ctx.fillRect(qx + 1, qy, 1, 3);
      }
    }
    const tx0 = portrait && !hero ? px + pw + 10 : x + 14;
    const txR = portrait && hero ? px - 10 : x + w - 14;
    // имя — на ярлычке, приколотом к верхней кромке
    const speakerName = line.speakerName ?? sp.name;
    const nw = textWidth(speakerName) + 14;
    const nx = hero && portrait ? txR - nw + 4 : tx0 - 4;
    const ny = y - 6;
    ctx.fillStyle = '#140c22';
    ctx.fillRect(nx, ny, nw, 13);
    ctx.fillStyle = UI.gold;
    ctx.fillRect(nx + 1, ny, nw - 2, 1);
    ctx.fillRect(nx + 1, ny + 12, nw - 2, 1);
    ctx.fillRect(nx, ny + 1, 1, 11);
    ctx.fillRect(nx + nw - 1, ny + 1, 1, 11);
    ctx.fillStyle = UI.red;
    ctx.fillRect(nx + 2, ny + 2, 1, 1);
    ctx.fillRect(nx + nw - 3, ny + 2, 1, 1);
    ctx.fillRect(nx + 2, ny + 10, 1, 1);
    ctx.fillRect(nx + nw - 3, ny + 10, 1, 1);
    drawCached(ctx, speakerName, nx + nw / 2, ny + 1, { align: 'center', color: sp.color, shadow: null });
    // текст печатается по буквам
    const ty = y + Math.round((h - lines.length * lineH) / 2) - 1;
    let left = Math.floor(this.shown);
    for (let k2 = 0; k2 < lines.length && left > 0; k2++) {
      const l = lines[k2]!;
      if (left >= l.length) drawCached(ctx, l, tx0, ty + k2 * lineH, { color: UI.text });
      else drawText(ctx, l.slice(0, left), tx0, ty + k2 * lineH, { color: UI.text });
      left -= l.length + 1;
    }
    const total = lines.join(' ').length;
    // «дальше»: покачивающийся треугольник; на последней реплике — ромб
    if (this.shown >= total) {
      const last = this.i === this.script.length - 1;
      const bob = Math.round(Math.sin(this.t * 0.15) * 1.5);
      const ix = txR - 2;
      const iy = y + h - 12;
      ctx.fillStyle = UI.sel;
      if (last) {
        ctx.fillRect(ix - 2, iy - 2, 1, 5);
        ctx.fillRect(ix - 3, iy - 1, 3, 3);
        ctx.fillRect(ix - 4, iy, 5, 1);
      } else for (let r = 0; r < 4; r++) ctx.fillRect(ix - 6 + r, iy - 2 + r + bob, 7 - r * 2, 1);
    }
    // страницы разговора: бусины над нижним орнаментом
    if (this.script.length > 1) {
      const n = this.script.length;
      const bx = Math.round((tx0 + txR) / 2 - (n - 1) * 3);
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i === this.i ? UI.sel : i < this.i ? UI.gold : UI.goldD;
        ctx.fillRect(bx + i * 6, y + h - 10, 2, 2);
      }
    }
    ctx.globalAlpha = a0;
  }
}

type Spot = { x: number; y: number; w: number; h: number };
/** Собеседник в комнате: сущность с флагом разговора и нужным id; иначе тот, кто сейчас разговаривает. */
function speakerIn(p: Play, who: string): Spot | null {
  let talking: Spot | null = null;
  for (const e of p.ents) {
    const n = e as unknown as { talking?: boolean; id?: string };
    if (typeof n.talking !== 'boolean') continue;
    if (n.id === who) return e;
    if (n.talking) talking = e;
  }
  return talking;
}

const CORNERS: readonly (readonly [number, number])[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
];

/** Окно новой способности: значок в сияющем медальоне, название, короткая подсказка, кнопка. */
export function abilityModal(
  p: Play, a: Ability,
  lesson?: { title: string; subtitle: string; keyLabel: string; hint: string; touchKey?: string; tapAdvance?: boolean },
): Modal {
  const info = ABILITY_INFO[a];
  const title = lesson?.title ?? info.name;
  const lines = wrapText(lesson?.hint ?? info.hint, 260);
  let t = 0;
  return {
    done: false,
    tapAdvance: lesson?.tapAdvance,
    quietHud: lesson?.tapAdvance,
    update(pl: Play): void {
      t++;
      if (t > 40 && (pl.input.pressed('jump') || pl.input.pressed('attack') || pl.input.pressed('confirm'))) {
        this.done = true;
        pl.input.consume();
      }
    },
    render(ctx: CanvasRenderingContext2D, pl: Play): void {
      const k = Math.min(1, t / 20);
      ctx.fillStyle = `rgba(7,4,13,${0.62 * k})`;
      fillFrame(ctx);
      if (t < 8) return;
      const o = Math.min(1, (t - 8) / 14);
      const e = 1 - (1 - o) * (1 - o) * (1 - o);
      const w = 300;
      const h = 104 + (lines.length - 1) * 11;
      const x = Math.round((VIEW_W - w) / 2);
      const y = Math.round((VIEW_H - h) / 2 - 8 + (1 - e) * 10);
      const a0 = ctx.globalAlpha;
      ctx.globalAlpha = o;
      drawFrame(ctx, x, y, w, h);
      const color = ACTION_COLORS[info.action] ?? UI.sel;
      // медальон со значком, над верхней кромкой
      const mx = VIEW_W / 2;
      const my = y;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = o * (0.55 + 0.15 * Math.sin(t * 0.08));
      drawGlow(ctx, color, mx, my, 26);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = o;
      ctx.fillStyle = '#140c22';
      ctx.beginPath();
      ctx.arc(mx, my, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = UI.gold;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(mx, my, 12.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.arc(mx, my, 10.5, 0, Math.PI * 2);
      ctx.stroke();
      drawActionIcon(ctx, info.action, mx, my, color);
      drawCached(ctx, lesson?.subtitle ?? 'Новая способность', mx, y + 17, { align: 'center', color: UI.dim, shadow: null });
      drawCached(ctx, title, mx, y + 29, { align: 'center', scale: 2, color: UI.sel, outline: '#05020a' });
      drawRule(ctx, y + 56, Math.round((textWidth(title, 2) / 2 + 20) * e), UI.gold, mx);
      lines.forEach((l, i) => drawCached(ctx, l, mx, y + 63 + i * 11, { align: 'center' }));
      // кнопка: на клавиатуре — клавиша, на таче — диск со значком
      const ky = y + h - 22;
      const touch = pl.input.device === 'touch';
      const key = actionLabel(pl.input, info.action as never);
      const cap = touch ? 13 : Math.max(11, textWidth(key) + 6);
      const label = lesson?.keyLabel ?? 'Кнопка';
      const total = textWidth(label) + 6 + cap;
      const kx = Math.round(mx - total / 2);
      drawCached(ctx, label, kx, ky + 1, { color: UI.teal, shadow: null });
      const cx = kx + textWidth(label) + 6;
      if (touch) {
        ctx.fillStyle = 'rgba(10,6,20,0.9)';
        ctx.beginPath();
        ctx.arc(cx + 6.5, ky + 6, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.arc(cx + 6.5, ky + 6, 7, 0, Math.PI * 2);
        ctx.stroke();
        drawCached(ctx, lesson?.touchKey ?? key, cx + cap + 4, ky + 1, { color, shadow: null });
        ctx.save();
        ctx.translate(cx + 6.5, ky + 6);
        ctx.scale(0.75, 0.75);
        drawActionIcon(ctx, info.action, 0, 0, color);
        ctx.restore();
      } else {
        ctx.fillStyle = 'rgba(255,233,168,0.14)';
        ctx.fillRect(cx + 1, ky - 1, cap - 2, 13);
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(cx + 1, ky - 2, cap - 2, 1);
        ctx.fillRect(cx + 1, ky + 12, cap - 2, 1);
        ctx.fillRect(cx, ky - 1, 1, 13);
        ctx.fillRect(cx + cap - 1, ky - 1, 1, 13);
        ctx.fillStyle = '#7a5222';
        ctx.fillRect(cx + 1, ky + 11, cap - 2, 1);
        drawCached(ctx, key, cx + cap / 2, ky + 1, { align: 'center', color: '#ffe9a8', shadow: null });
      }
      // «дальше»
      if (t > 40) {
        const bob = Math.round(Math.sin(t * 0.15) * 1.5);
        ctx.fillStyle = UI.sel;
        for (let r = 0; r < 4; r++) ctx.fillRect(x + w - 20 + r, y + h - 14 + r + bob, 7 - r * 2, 1);
      }
      ctx.globalAlpha = a0;
    },
  } as Modal;
  void p;
}
