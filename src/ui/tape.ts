/**
 * «Магнитофон»: послушать музыку игры (только то, что уже звучало в пути) и вставить свою кассету —
 * файл с этого устройства, который может играть вместо любой услышанной записи.
 */
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { fillFrame } from './viewframe';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { sound, TAPE, TAPE_SAME } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { cassettes, type Cassette } from '../game/heard';
import { ejectTape, insertTape, pickTape, tapeMeta, tuneTape } from '../game/tape';
import { navigate, UI } from './frame';
import { drawDivider, drawHints, drawPanel, drawScrim, K, menuItem } from './kit';
import { dropTaps, lastTap } from './taps';
import { drawMotes, updateMotes } from './titleart';

/** Сколько строк списка видно разом. */
const ROWS = 9;

export class TapeScene implements Scene {
  readonly id = 'TapeScene';
  t = 0;
  list: Cassette[] = cassettes();
  sel = 0;
  /** Что сейчас играет: id записи, TAPE или null. */
  now: string | null = null;
  /** Сколько кадров играет текущая запись (счётчик ленты). */
  spin = 0;
  /** Открыто окно «своя кассета». */
  own = false;
  ownSel = 0;
  /** Сообщение после выбора файла. */
  note = '';
  private noteT = 0;
  /** Открыто окно выбора файла (номер выбора) или 0. */
  private picking = 0;
  private pickN = 0;
  /** Выбранный файл читается и вставляется. */
  private loading = false;
  /** Игрок ушёл из магнитофона (пока файл читался — кассета уже не заиграет сама). */
  private gone = false;
  constructor(readonly game: Game) {
    sound.music(null, true);
  }
  /** Записи и последняя строка — своя кассета. */
  private rows(): number {
    return this.list.length + 2;
  }
  private play(id: string | null): void {
    this.now = id;
    this.spin = 0;
    sound.intensity(1);
    // тихо: остановка записи боя — не победа, финальный аккорд не нужен
    sound.music(id, true);
  }
  private say(s: string): void {
    this.note = s;
    this.noteT = 240;
  }
  leave(): void {
    this.gone = true;
  }
  private exit(): void {
    this.gone = true;
    sound.sfx('menu');
    sound.intensity(0);
    sound.music(null, true);
    void import('./title').then((m) => this.game.setScene(new m.Title(this.game, true), 20));
  }
  /** На что кассета может встать: всё услышанное. Вторая половина боя идёт вместе с первой — отдельно её не выбирают. */
  private targets(): (string | null)[] {
    return [null, ...this.list.map((c) => c.id).filter((id) => !TAPE_SAME[id])];
  }
  private nameOf(id: string | null): string {
    if (id === null) return 'только здесь';
    const c = this.list.find((x) => x.id === id);
    return c ? c.name : 'только здесь';
  }
  private async choose(): Promise<void> {
    if (this.picking || this.loading) return;
    const my = (this.picking = ++this.pickN);
    // Окно выбора можно закрыть так, что браузер промолчит (старые не шлют cancel) — тогда ответа не будет
    // никогда. Поэтому кнопку держит не ответ: игрок снова в игре (фокус, касание, клавиша) — окно закрыто.
    const evs = ['focus', 'pointerdown', 'keydown'] as const;
    const free = (): void => {
      if (this.picking === my) this.picking = 0;
    };
    const back = (): void => {
      for (const e of evs) window.removeEventListener(e, back);
      // небольшая пауза: ответ с файлом приходит сразу после фокуса и должен успеть первым
      setTimeout(free, 300);
    };
    for (const e of evs) window.addEventListener(e, back);
    let f: File | null;
    try {
      f = await pickTape();
    } finally {
      for (const e of evs) window.removeEventListener(e, back);
      free();
    }
    // ответ от прежнего окна (после него открывали ещё одно) — не в счёт
    if (!f || my !== this.pickN || this.loading) return;
    this.loading = true;
    try {
      const err = await insertTape(f);
      // пока файл читался, игрок мог уйти в меню: там кассета сама не заиграет и ничего не скажет
      if (this.gone || this.game.scene !== this) return;
      if (err) {
        sound.sfx('deny');
        this.say(err);
      } else {
        sound.sfx('equip');
        this.say('Кассета вставлена.');
        this.play(TAPE);
      }
    } finally {
      this.loading = false;
    }
  }
  update(): void {
    this.t++;
    if (this.now) this.spin++;
    if (this.noteT > 0) this.noteT--;
    updateMotes(this.t);
    const inp = this.game.input;
    const ok = inp.pressed('confirm') || inp.pressed('jump');
    const back = (inp.pressed('back') || inp.pressed('pause')) && !ok;
    if (this.own) return this.updateOwn(ok, back);
    const n = this.rows();
    const ns = navigate(this.sel, n, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) sound.sfx('blip', 1.2, 0.3);
    this.sel = ns;
    if (this.t > 10 && back) return this.exit();
    if (this.t <= 10 || !ok) return;
    if (this.sel < this.list.length) {
      const id = this.list[this.sel]!.id;
      sound.sfx('lever', 1.2, 0.6);
      this.play(this.now === id ? null : id);
    } else if (this.sel === this.list.length) {
      this.own = true;
      this.ownSel = 0;
      sound.sfx('menu');
    } else this.exit();
  }
  private updateOwn(ok: boolean, back: boolean): void {
    const inp = this.game.input;
    const m = tapeMeta();
    // без кассеты — только «выбрать файл» и «назад»
    const items = m ? 6 : 2;
    const ns = navigate(Math.min(this.ownSel, items - 1), items, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.ownSel) sound.sfx('blip', 1.2, 0.3);
    this.ownSel = ns;
    if (back) {
      this.own = false;
      sound.sfx('menu');
      return;
    }
    const step = inp.pressed('left') ? -1 : inp.pressed('right') ? 1 : 0;
    if (m && this.ownSel === 1 && (step || ok)) {
      const all = this.targets();
      const i = Math.max(0, all.indexOf(m.as));
      tuneTape({ as: all[(i + (step || 1) + all.length) % all.length]! });
      sound.sfx('blip', 1, 0.4);
      return;
    }
    if (m && this.ownSel === 2 && (step || ok)) {
      tuneTape({ novoice: !m.novoice });
      sound.sfx('blip', 1, 0.4);
      // цепочка деки другая — перезапускаем, если кассета сейчас играет
      if (this.now === TAPE) this.play(TAPE);
      return;
    }
    if (!ok) return;
    if (this.ownSel === 0) void this.choose();
    else if (!m || this.ownSel === 5) {
      this.own = false;
      sound.sfx('menu');
    } else if (this.ownSel === 3) {
      sound.sfx('lever', 1.2, 0.6);
      this.play(this.now === TAPE ? null : TAPE);
    } else if (this.ownSel === 4) {
      if (this.now === TAPE) this.play(null);
      void ejectTape();
      this.ownSel = 0;
      sound.sfx('equip', 0.8);
      this.say('Кассета убрана.');
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, '#1c0f1e');
    bg.addColorStop(1, '#07040d');
    ctx.fillStyle = bg;
    fillFrame(ctx);
    drawMotes(ctx, this.t, 0.6);
    const px = 22;
    const py = 22;
    const pw = VIEW_W - 44;
    const ph = 208;
    drawPanel(ctx, px, py, pw, ph, { title: 'Магнитофон' });
    // слева — кассеты
    const lx = px + 26;
    const ly = py + 22;
    const n = this.list.length;
    const top = Math.max(0, Math.min(n - ROWS, this.sel - Math.floor(ROWS / 2)));
    const listOn = !this.own;
    for (let i = top; i < Math.min(n, top + ROWS); i++) {
      const c = this.list[i]!;
      const y = ly + (i - top) * 15;
      const on = listOn && i === this.sel;
      const playing = this.now === c.id;
      menuItem(ctx, c.name, lx + 10, y, on, { barW: 196, key: 'tape', color: playing ? UI.teal : undefined });
      const tap = lastTap();
      if (tap) tap.x1 = lx + 186;
      // значок: играет — бегущие столбики, иначе — кассета
      if (playing) for (let k = 0; k < 3; k++) {
        const h = 2 + Math.round(3 + 3 * Math.sin(this.t * 0.25 + k * 1.9));
        ctx.fillStyle = UI.teal;
        ctx.fillRect(lx + k * 3, y + 8 - h, 2, h);
      }
      else {
        ctx.fillStyle = K.faint;
        ctx.fillRect(lx, y + 2, 8, 6);
        ctx.fillStyle = K.ink;
        ctx.fillRect(lx + 1, y + 4, 2, 2);
        ctx.fillRect(lx + 5, y + 4, 2, 2);
      }
      drawText(ctx, c.sub, lx + 186, y, { align: 'right', color: on ? UI.text : UI.dim, shadow: null });
    }
    // полоса прокрутки
    if (n > ROWS) {
      const h = ROWS * 15 - 4;
      ctx.fillStyle = '#2a2038';
      ctx.fillRect(lx - 12, ly, 2, h);
      ctx.fillStyle = K.gold;
      ctx.fillRect(lx - 12, ly + Math.round((top / (n - ROWS)) * (h - 14)), 2, 14);
    }
    const by = ly + ROWS * 15 + 4;
    drawDivider(ctx, lx - 8, by - 5, 196, false);
    const m = tapeMeta();
    menuItem(ctx, m ? 'Своя кассета' : 'Вставить свою кассету', lx + 10, by + 2, listOn && this.sel === n, { barW: 196, key: 'tape', color: this.now === TAPE ? UI.teal : UI.sel });
    menuItem(ctx, 'Назад', lx + 10, by + 18, listOn && this.sel === n + 1, { barW: 196, key: 'tape' });
    // справа — дека
    const rx = px + 232;
    const rw = pw - 248;
    this.deck(ctx, rx, py + 20, rw);
    if (this.noteT > 0) {
      ctx.globalAlpha = Math.min(1, this.noteT / 30);
      wrapText(this.note, rw).slice(0, 2).forEach((l, i) => drawText(ctx, l, rx + rw / 2, py + ph - 34 + i * 10, { align: 'center', color: UI.teal }));
      ctx.globalAlpha = 1;
    } else if (n <= 2) wrapText('Записи появляются здесь, когда услышишь их в пути.', rw).slice(0, 2).forEach((l, i) => drawText(ctx, l, rx + rw / 2, py + ph - 34 + i * 10, { align: 'center', color: UI.dim, shadow: null }));
    if (this.own) this.renderOwn(ctx);
    else drawHints(ctx, this.game.input, [['confirm', this.sel < n ? (this.now === this.list[this.sel]?.id ? 'стоп' : 'слушать') : 'выбрать'], ['back', 'назад']], VIEW_H - 26);
  }
  /** Кассетная дека: окно с катушками, счётчик ленты, наклейка с названием. */
  private deck(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
    const h = 100;
    const on = !!this.now;
    // корпус
    ctx.fillStyle = K.ink;
    ctx.fillRect(x, y, w, h);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#3a2c44');
    g.addColorStop(1, '#1e1628');
    ctx.fillStyle = g;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 1, y + 1, w - 2, 1);
    // окно кассеты
    const wx = x + 14;
    const wy = y + 10;
    const ww = w - 28;
    const wh = 44;
    ctx.fillStyle = K.ink;
    ctx.fillRect(wx, wy, ww, wh);
    ctx.fillStyle = '#0e0a16';
    ctx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
    // лента между катушками
    ctx.fillStyle = '#3a2418';
    ctx.fillRect(wx + 30, wy + wh - 12, ww - 60, 3);
    // катушки: левая худеет, правая толстеет
    const k = on ? Math.min(1, this.spin / (60 * 150)) : 0;
    this.reel(ctx, wx + 30, wy + 22, 15 - k * 7, on ? this.spin * 0.14 : 0);
    this.reel(ctx, wx + ww - 30, wy + 22, 8 + k * 7, on ? this.spin * 0.14 : 0);
    // наклейка
    const c = this.now === TAPE ? { name: tapeMeta()?.name ?? 'Своя кассета', sub: 'своя кассета' } : this.list.find((q) => q.id === this.now);
    const ny = wy + wh + 6;
    ctx.fillStyle = '#efe6d4';
    ctx.fillRect(x + 14, ny, w - 28, 27);
    ctx.fillStyle = '#d0383e';
    ctx.fillRect(x + 14, ny, w - 28, 3);
    let name = c ? c.name : 'Тишина';
    while (textWidth(name) > w - 36 && name.length > 3) name = name.slice(0, -2);
    drawText(ctx, name, x + 18, ny + 5, { color: '#2a1e30', shadow: null });
    drawText(ctx, c ? c.sub : 'выбери запись', x + 18, ny + 15, { color: '#8a6a5a', shadow: null });
    // счётчик ленты и огонёк
    const sec = Math.floor(this.spin / 60);
    drawText(ctx, `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, x + w - 18, ny + 10, { align: 'right', color: '#2a1e30', shadow: null });
    ctx.fillStyle = on && Math.floor(this.t / 30) % 2 === 0 ? '#ff5a5a' : '#5a2a34';
    ctx.fillRect(x + w - 10, y + 5, 3, 3);
    // решётка динамика под декой: столбики «дышат» в такт
    const sy = y + h + 6;
    for (let i = 0; i < Math.floor((w - 4) / 6); i++) {
      const a = on ? 0.5 + 0.5 * Math.sin(this.t * 0.21 + i * 0.9) * Math.sin(this.t * 0.063 + i * 0.37) : 0;
      const bh = 2 + Math.round(Math.abs(a) * 12);
      ctx.fillStyle = on ? (bh > 10 ? '#ff7a5a' : UI.teal) : '#2a2038';
      ctx.fillRect(x + 2 + i * 6, sy + 14 - bh, 4, bh);
    }
  }
  private reel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, a: number): void {
    ctx.fillStyle = '#3a2418';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8d0c8';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0e0a16';
    for (let i = 0; i < 3; i++) {
      const q = a + (i * Math.PI * 2) / 3;
      ctx.fillRect(Math.round(cx + Math.cos(q) * 3.5) - 1, Math.round(cy + Math.sin(q) * 3.5) - 1, 2, 2);
    }
  }
  /** Окно своей кассеты: файл, место, «без голоса». */
  private renderOwn(ctx: CanvasRenderingContext2D): void {
    drawScrim(ctx, 0.7);
    dropTaps();
    const m = tapeMeta();
    const w = 340;
    const h = m ? 170 : 118;
    const x = Math.round((VIEW_W - w) / 2);
    const y = Math.round((VIEW_H - h) / 2) - 6;
    drawPanel(ctx, x, y, w, h, { title: 'Своя кассета' });
    const lx = x + 30;
    const vx = x + w - 22;
    let name = m ? m.name : 'выбрать…';
    while (textWidth(name) > 170 && name.length > 3) name = name.slice(0, -2);
    const rows: [string, string][] = m
      ? [
          ['Файл', name],
          ['Играет вместо', this.nameOf(m.as)],
          ['Без голоса', m.novoice ? 'да' : 'нет'],
          [this.now === TAPE ? 'Остановить' : 'Послушать', ''],
          ['Убрать кассету', ''],
          ['Назад', ''],
        ]
      : [
          ['Выбрать файл', ''],
          ['Назад', ''],
        ];
    rows.forEach(([label, val], i) => {
      const yy = y + 24 + i * 16;
      const on = i === this.ownSel;
      menuItem(ctx, label, lx, yy, on, { barW: w - 36, key: 'tapeown' });
      const tap = lastTap();
      if (tap) tap.x1 = vx + 6;
      if (val) drawText(ctx, val, vx, yy, { align: 'right', color: on ? UI.sel : UI.text });
    });
    const ty = y + 24 + rows.length * 16 + 6;
    drawDivider(ctx, x + 16, ty - 3, w - 32, false);
    const text = m ? 'Файл лежит только на этом устройстве: игра его никуда не отправляет.' : 'Любой свой mp3, ogg, wav или m4a. Файл останется на этом устройстве — игра его никуда не отправляет.';
    wrapText(text, w - 40).slice(0, 3).forEach((l, i) => drawText(ctx, l, x + w / 2, ty + 4 + i * 10, { align: 'center', color: UI.dim, shadow: null }));
    const lr = !!m && (this.ownSel === 1 || this.ownSel === 2);
    drawHints(ctx, this.game.input, lr ? [['left', 'сменить'], ['right', 'сменить'], ['back', 'назад']] : [['confirm', 'выбрать'], ['back', 'назад']], VIEW_H - 14);
  }
}
