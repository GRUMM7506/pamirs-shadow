/** Титульный экран: живой фон зон, логотип, меню, три слота, экспорт/импорт, настройки, титры. */
import { addTap } from './taps';
import { installHelp, installMode, promptInstall } from './install';
import { applyUpdate, BUILD, checkUpdate, justUpdated, updateReady, updateSupported } from './update';
import { VIEW_H, VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
import { drawBackground, getBackground } from '../gfx/backgrounds';
import { drawGlow } from '../gfx/light';
import { snap } from '../gfx/hd';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { Play } from '../game/play';
import { deleteSlot, exportSave, importSave, loadSlot, newSave, SLOTS, storage, STORE, writeSlot, type SaveData } from '../game/save';
import { completion, formatTime } from '../game/completion';
import { DIFFICULTIES, hardcoreUnlocked, RULES, type Difficulty } from '../game/difficulty';
import { getRoom } from '../world/world';
import { ZONE_ORDER, ZONES } from '../world/zones';
import { drawFrame, drawItem, navigate, UI } from './frame';
import { SettingsPanel } from './settings';
import { takeIncoming, takeIncomingError, TransferPanel } from './transfer';
import { t } from './i18n';

const LAST_KEY = STORE.last;

/** На телефоне кнопок нет — просим коснуться экрана. */
const anyKey = (): string => (matchMedia('(pointer: coarse)').matches ? 'Коснись экрана' : 'Нажми любую кнопку');

export function lastSlot(): number {
  const v = Number(storage()?.getItem(LAST_KEY) ?? -1);
  return Number.isFinite(v) ? v : -1;
}

export function startGame(game: Game, save: SaveData, slot: number): void {
  storage()?.setItem(LAST_KEY, String(slot));
  writeSlot(slot, save);
  sound.unlock();
  game.setScene(new Play(game, save, slot), 40);
}

type Page = 'press' | 'main' | 'slots' | 'slot' | 'diff' | 'confirm' | 'settings' | 'transfer' | 'credits' | 'install';

export class Title implements Scene {
  readonly id = 'Title';
  t = 0;
  page: Page = 'press';
  sel = 0;
  slotSel = 0;
  slotMenuSel = 0;
  /** Выбор сложности для новой игры. */
  diffSel = 1;
  /** Сохранение, которое ждёт выбора сложности (новая игра или NG+). */
  private pending: SaveData | null = null;
  settings: SettingsPanel | null = null;
  transfer: TransferPanel | null = null;
  slots: (SaveData | null)[] = [];
  msg = '';
  msgT = 0;
  zoneI = 0;
  sparks: { x: number; y: number; vy: number; l: number }[] = [];
  constructor(
    readonly game: Game,
    skipPress = false,
  ) {
    this.refresh();
    if (skipPress) this.page = 'main';
    const upd = justUpdated();
    if (upd) this.say(upd, 300);
  }
  /** Короткая строка внизу экрана. */
  say(m: string, frames = 150): void {
    this.msg = m;
    this.msgT = frames;
  }
  /** Новая версия уже скачана, игрок ещё не знает. */
  updateNoticed = false;
  enter(): void {
    sound.music('title');
  }
  leave(): void {
    this.transfer?.dispose();
  }
  refresh(): void {
    this.slots = [];
    for (let i = 0; i < SLOTS; i++) this.slots.push(loadSlot(i));
  }
  mainItems(): string[] {
    const out: string[] = [];
    const last = lastSlot();
    if (last >= 0 && this.slots[last]) out.push('Продолжить');
    if (updateReady()) out.unshift('Обновить игру');
    out.push('Играть');
    if (this.slots.some((s) => s?.flags.cleared)) out.push('Бой со стражами');
    if (installMode()) out.push('Установить игру');
    out.push('Достижения', 'Настройки', 'Перенос прогресса');
    if (updateSupported() && !updateReady()) out.push('Проверить обновления');
    out.push('Титры');
    return out;
  }
  slotItems(): string[] {
    const s = this.slots[this.slotSel];
    if (!s) return ['Новая игра', 'Импорт', 'Назад'];
    const out = ['Играть'];
    if (s.flags.cleared) out.push('Новая игра+');
    out.push('Экспорт', 'Импорт', 'Стереть', 'Назад');
    return out;
  }
  update(): void {
    this.t++;
    if (this.msgT > 0) this.msgT--;
    if (updateReady() && !this.updateNoticed) {
      this.updateNoticed = true;
      this.say('Вышла новая версия — «Обновить игру» в меню', 300);
    }
    if (this.t % 600 === 0) this.zoneI = (this.zoneI + 1) % ZONE_ORDER.length;
    if (this.t % 5 === 0) this.sparks.push({ x: Math.random() * VIEW_W, y: VIEW_H + 4, vy: -0.3 - Math.random() * 0.5, l: 300 });
    for (const s of this.sparks) {
      s.y += s.vy;
      s.x += Math.sin((s.y + s.l) * 0.03) * 0.2;
      s.l--;
    }
    this.sparks = this.sparks.filter((s) => s.l > 0);
    const inp = this.game.input;
    const ok = inp.pressed('confirm') || inp.pressed('jump');
    const back = inp.pressed('back') && !ok;
    switch (this.page) {
      case 'press':
        if (this.t > 10 && (inp.cur !== 0 || this.anyTouch)) {
          sound.unlock();
          sound.sfx('menu');
          this.page = 'main';
          inp.consume();
        }
        break;
      case 'main': {
        // открыли игру по ссылке переноса — сразу спросить, принимать ли
        const arrived = takeIncoming();
        if (arrived) {
          this.transfer = new TransferPanel(this.game, arrived);
          this.page = 'transfer';
          break;
        }
        const err = takeIncomingError();
        if (err) this.say(err, 360);
        const items = this.mainItems();
        this.sel = this.nav(this.sel, items.length);
        if (ok) this.mainPick(items[this.sel]!);
        break;
      }
      case 'transfer': {
        const tr = this.transfer!;
        tr.update(inp);
        if (tr.done) {
          tr.dispose();
          if (tr.result) this.say(tr.result, 300);
          this.transfer = null;
          this.refresh();
          if (tr.applied) {
            this.page = 'slots';
            this.slotSel = Math.max(0, lastSlot());
          } else this.page = 'main';
        }
        break;
      }
      case 'slots':
        {
          const inp = this.game.input;
          const ns = navigate(this.slotSel, SLOTS, inp.pressed('up') || inp.pressed('left'), inp.pressed('down') || inp.pressed('right'));
          if (ns !== this.slotSel) sound.sfx('blip', 1.2, 0.3);
          this.slotSel = ns;
        }
        if (ok) {
          sound.sfx('menu');
          this.page = 'slot';
          this.slotMenuSel = 0;
        } else if (back) this.page = 'main';
        break;
      case 'slot': {
        const items = this.slotItems();
        this.slotMenuSel = this.nav(this.slotMenuSel, items.length);
        if (ok) this.slotPick(items[this.slotMenuSel]!);
        else if (back) this.page = 'slots';
        break;
      }
      case 'diff': {
        this.diffSel = this.nav(this.diffSel, DIFFICULTIES.length);
        if (ok) {
          const d = DIFFICULTIES[this.diffSel]!;
          if (d === 'hardcore' && !hardcoreUnlocked(this.slots)) {
            sound.sfx('deny');
            this.say('Хардкор откроется после первого прохождения.');
          } else if (this.pending) {
            sound.sfx('menu');
            this.pending.difficulty = d;
            startGame(this.game, this.pending, this.slotSel);
            this.pending = null;
          }
        } else if (back) {
          this.page = 'slot';
          this.pending = null;
        }
        break;
      }
      case 'confirm':
        this.slotMenuSel = this.nav(this.slotMenuSel, 2);
        if (ok) {
          if (this.slotMenuSel === 0) {
            deleteSlot(this.slotSel);
            sound.sfx('break');
            this.refresh();
            this.say('Слот стёрт.');
          }
          this.page = 'slots';
        } else if (back) this.page = 'slot';
        break;
      case 'settings':
        this.settings!.update(inp);
        if (this.settings!.done) {
          this.page = 'main';
          this.settings = null;
          sound.setVolumes(this.game.settings.music, this.game.settings.sfx);
        }
        break;
      case 'credits':
      case 'install':
        if (ok || back) this.page = 'main';
        break;
    }
  }
  anyTouch = false;
  installHelp: string[] = [];
  private nav(sel: number, n: number): number {
    const inp = this.game.input;
    const ns = navigate(sel, n, inp.pressed('up'), inp.pressed('down'));
    if (ns !== sel) sound.sfx('blip', 1.2, 0.3);
    return ns;
  }
  mainPick(it: string): void {
    sound.sfx('menu');
    switch (it) {
      case 'Продолжить': {
        const i = lastSlot();
        const s = this.slots[i];
        if (s) startGame(this.game, s, i);
        break;
      }
      case 'Играть':
        this.page = 'slots';
        this.slotSel = Math.max(0, lastSlot());
        break;
      case 'Бой со стражами':
        void import('./bossrush').then((m) => m.startBossRush(this.game));
        break;
      case 'Достижения':
        void import('./achievements').then((m) => this.game.setScene(new m.AchievementsScene(this.game), 20));
        break;
      case 'Настройки':
        this.settings = new SettingsPanel(this.game);
        this.page = 'settings';
        break;
      case 'Перенос прогресса':
        this.transfer = new TransferPanel(this.game);
        this.page = 'transfer';
        break;
      case 'Титры':
        this.page = 'credits';
        break;
      case 'Обновить игру':
        if (applyUpdate()) this.say('Обновляю…', 600);
        break;
      case 'Проверить обновления':
        this.say('Проверяю…', 1200);
        void checkUpdate().then((res) => {
          if (res === 'ready') this.updateNoticed = true;
          this.say(
            res === 'ready' ? 'Новая версия скачана — выбери «Обновить игру»' : res === 'offline' ? 'Нет сети — проверю позже' : `У тебя последняя версия (${BUILD})`,
            300,
          );
        });
        break;
      case 'Установить игру': {
        const mode = installMode();
        if (mode === 'prompt')
          void promptInstall().then((ok) => {
            this.msg = ok ? 'Готово! Ищи значок на главном экране.' : 'Можно установить позже — пункт останется в меню.';
            this.msgT = 200;
          });
        else if (mode) {
          this.installHelp = installHelp(mode);
          this.page = 'install';
        }
        break;
      }
    }
  }
  /** Перед новой игрой — экран сложности; курсор на предложенной. */
  pickDifficulty(save: SaveData, suggest: Difficulty): void {
    this.pending = save;
    this.diffSel = Math.max(0, DIFFICULTIES.indexOf(suggest));
    this.page = 'diff';
  }
  slotPick(it: string): void {
    sound.sfx('menu');
    const i = this.slotSel;
    const s = this.slots[i];
    switch (it) {
      case 'Новая игра':
        this.pickDifficulty(newSave(), 'normal');
        break;
      case 'Играть':
        if (s) startGame(this.game, s, i);
        break;
      case 'Новая игра+': {
        if (!s) break;
        const n = newSave();
        n.ngPlus = s.ngPlus + 1;
        n.amulets = [...s.amulets];
        n.slotsMax = s.slotsMax;
        n.frescoes = [];
        n.flags = { cleared: 1 };
        this.pickDifficulty(n, s.difficulty);
        break;
      }
      case 'Экспорт':
        if (s) {
          exportSave(s, i);
          this.say('Файл сохранён.');
        }
        break;
      case 'Импорт':
        void importSave().then((d) => {
          if (d) {
            writeSlot(i, d);
            this.refresh();
            this.say('Сохранение загружено.');
            sound.sfx('chest');
          } else this.say('Файл не подошёл.');
        });
        break;
      case 'Стереть':
        this.page = 'confirm';
        this.slotMenuSel = 1;
        break;
      case 'Назад':
        this.page = 'slots';
        break;
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    const z = ZONE_ORDER[this.zoneI]!;
    const bg = getBackground(z);
    drawBackground(ctx, bg, this.t * 0.6, 0, this.t);
    // плавная смена зон
    const ph = this.t % 600;
    if (ph < 30 || ph > 570) {
      ctx.fillStyle = '#07040d';
      ctx.globalAlpha = ph < 30 ? 1 - ph / 30 : (ph - 570) / 30;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = 'rgba(7,4,13,0.35)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.min(1, s.l / 60);
      ctx.fillStyle = '#ffd46b';
      ctx.fillRect(snap(s.x), snap(s.y), 1, 1);
    }
    ctx.globalAlpha = 1;
    // логотип
    const ly = this.page === 'press' || this.page === 'main' ? 44 : 14;
    const glow = 0.6 + 0.4 * Math.sin(this.t * 0.05);
    // неоновое зарево за логотипом
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 + 0.1 * glow;
    for (let i = -2; i <= 2; i++) drawGlow(ctx, '#ff3d8b', VIEW_W / 2 + i * 44, ly + 11, 46);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawText(ctx, 'ТЕНЬ ПАМИРА', VIEW_W / 2, ly, { align: 'center', scale: 3, color: '#ff3d8b', outline: '#2a0a1a' });
    ctx.globalAlpha = glow * 0.5;
    drawText(ctx, 'ТЕНЬ ПАМИРА', VIEW_W / 2, ly - 1, { align: 'center', scale: 3, color: '#ffd0e0', shadow: null });
    ctx.globalAlpha = 1;
    if (this.page === 'press' || this.page === 'main')
      drawText(ctx, 'свет, горы и один курьер', VIEW_W / 2, ly + 30, { align: 'center', color: '#3fe0d0' });
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    drawText(ctx, ZONES[z].name, VIEW_W - 6, VIEW_H - 12, { align: 'right', color: UI.dim });

    switch (this.page) {
      case 'press':
        if (Math.floor(this.t / 30) % 2 === 0) drawText(ctx, t(anyKey()), VIEW_W / 2, 190, { align: 'center', color: UI.sel });
        break;
      case 'main': {
        const items = this.mainItems();
        // длинное меню (обновление, установка, бой со стражами) ужимается, чтобы не наехать на строку внизу
        const step = items.length > 8 ? 13 : 15;
        const y0 = items.length > 9 ? 112 : 120;
        items.forEach((it, i) => drawItem(ctx, t(it), VIEW_W / 2, y0 + i * step, i === this.sel, false, 'center'));
        break;
      }
      case 'slots':
      case 'slot':
      case 'confirm':
        this.renderSlots(ctx);
        break;
      case 'diff':
        this.renderDiff(ctx);
        break;
      case 'settings':
        this.settings!.render(ctx);
        break;
      case 'transfer':
        this.transfer!.render(ctx);
        break;
      case 'install':
        drawFrame(ctx, 70, 60, VIEW_W - 140, 150, t('Установить игру'));
        this.installHelp.forEach((l, i) => drawText(ctx, l, VIEW_W / 2, 84 + i * 15, { align: 'center', color: i >= 4 ? UI.teal : UI.text }));
        drawText(ctx, t(anyKey()), VIEW_W / 2, 190, { align: 'center', color: UI.dim });
        break;
      case 'credits':
        drawFrame(ctx, 70, 50, VIEW_W - 140, 180, t('Титры'));
        [
          'Тень Памира',
          'Всё — графика, музыка, звуки и шрифт —',
          'сгенерировано кодом. Ни одного скачанного файла.',
          '',
          'Мир и персонажи придуманы с нуля.',
          'Вдохновлено горами Таджикистана',
          'и запахом чая в чайхане.',
          '',
          'Спасибо, что играешь.',
        ].forEach((l, i) => drawText(ctx, l, VIEW_W / 2, 74 + i * 15, { align: 'center', color: i === 0 ? UI.sel : UI.text }));
        break;
    }
    if (this.msgT > 0) {
      ctx.globalAlpha = Math.min(1, this.msgT / 20);
      drawText(ctx, this.msg, VIEW_W / 2, VIEW_H - 24, { align: 'center', color: UI.teal });
      ctx.globalAlpha = 1;
    }
    drawText(ctx, BUILD, 6, VIEW_H - 12, { color: '#4a3e5a', shadow: null });
  }
  renderDiff(ctx: CanvasRenderingContext2D): void {
    const open = hardcoreUnlocked(this.slots);
    drawFrame(ctx, 60, 38, VIEW_W - 120, 212, t('Сложность'));
    DIFFICULTIES.forEach((d, i) => {
      const r = RULES[d];
      const locked = d === 'hardcore' && !open;
      const y = 60 + i * 40;
      drawItem(ctx, locked ? `${r.name} — закрыто` : r.name, 96, y, i === this.diffSel, locked);
      ctx.fillStyle = locked ? '#3a2e4a' : r.color;
      ctx.fillRect(80, y + 2, 5, 5);
      const lines = locked ? ['Откроется после первого прохождения игры.'] : r.desc;
      lines.forEach((l, k) => drawText(ctx, l, 96, y + 12 + k * 10, { color: i === this.diffSel ? UI.text : UI.dim }));
    });
    drawText(ctx, t('Сложность выбирается один раз — на всё прохождение.'), VIEW_W / 2, 226, { align: 'center', color: UI.teal });
  }
  renderSlots(ctx: CanvasRenderingContext2D): void {
    const w = 128;
    const gap = 12;
    const x0 = (VIEW_W - (w * 3 + gap * 2)) / 2;
    const y = 60;
    for (let i = 0; i < SLOTS; i++) {
      const s = this.slots[i];
      const x = x0 + i * (w + gap);
      drawFrame(ctx, x, y, w, 120, `${t('Слот')} ${i + 1}`);
      if (this.page === 'slots') addTap({ x0: x, x1: x + w, y0: y, y1: y + 120, ax: x, ay: y, sel: i === this.slotSel });
      if (i === this.slotSel) {
        ctx.strokeStyle = UI.teal;
        ctx.strokeRect(x - 2.5, y - 2.5, w + 5, 125);
      }
      if (!s) {
        drawText(ctx, t('Пусто'), x + w / 2, y + 50, { align: 'center', color: UI.dim });
        continue;
      }
      const room = getRoom(s.room);
      const zone = room ? ZONES[room.zone] : ZONES.city;
      const lines = wrapText(zone.name, w - 16);
      lines.forEach((l, k) => drawText(ctx, l, x + w / 2, y + 24 + k * 11, { align: 'center', color: zone.accent }));
      drawText(ctx, `${t('Время')}: ${formatTime(s.time)}`, x + 10, y + 52);
      drawText(ctx, `${t('Пройдено')}: ${completion(s)}%`, x + 10, y + 64);
      // сердца и способности
      for (let k = 0; k < s.maxHp; k++) {
        ctx.fillStyle = '#ff3d6b';
        ctx.fillRect(x + 10 + k * 6, y + 80, 4, 4);
      }
      for (let k = 0; k < s.abilities.length; k++) {
        ctx.fillStyle = '#ffd46b';
        ctx.fillRect(x + 10 + k * 6, y + 88, 4, 4);
      }
      if (s.ngPlus > 0) drawText(ctx, `NG+${s.ngPlus}`, x + w - 10, y + 96, { align: 'right', color: UI.teal });
      if (s.flags.cleared) drawText(ctx, '★', x + 10, y + 96, { color: UI.sel });
      drawText(ctx, RULES[s.difficulty].name, x + w / 2, y + 106, { align: 'center', color: RULES[s.difficulty].color });
    }
    if (this.page === 'slot') {
      const items = this.slotItems();
      const bx = x0 + this.slotSel * (w + gap) + 14;
      drawFrame(ctx, bx, 190, w - 28, 12 + items.length * 13);
      items.forEach((it, i) => drawItem(ctx, t(it), bx + 20, 196 + i * 13, i === this.slotMenuSel));
    } else if (this.page === 'confirm') {
      drawFrame(ctx, VIEW_W / 2 - 70, 190, 140, 50, t('Точно стереть?'));
      drawItem(ctx, t('Да'), VIEW_W / 2 - 30, 214, this.slotMenuSel === 0, false, 'center');
      drawItem(ctx, t('Нет'), VIEW_W / 2 + 30, 214, this.slotMenuSel === 1, false, 'center');
    }
  }
}
