/** «Бой со стражами»: все боссы подряд с полным набором способностей, таймер и рекорд. */
import { offerBestGhost } from '../game/ghost';
import { MOVE, TILE, UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { T } from '../engine/tilemap';
import { drawText, textWidth, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import { Play } from '../game/play';
import { ABILITIES } from '../game/player';
import { newSave, storage, STORE } from '../game/save';
import { formatTime } from '../game/completion';
import { getRoom } from '../world/world';
import { parseRoom } from '../world/room';
import { navigate, UI } from './frame';
import { drawDivider, drawHints, drawPanel, drawScrim, K, menuItem, neonText } from './kit';
import { DIM, drawIcon } from './icons';
import type { Modal } from './modal';
import { unlockAchievement, unlockedSet } from './achievements';
import { AMULETS, usedSlots } from '../game/amulets';
import { RULES, type Difficulty } from '../game/difficulty';
import { BOSS_NAMES } from '../story/bosses';
import { ZONES } from '../world/zones';
import { fillFrame } from './viewframe';
import { drawMotes, updateMotes, zoneVignette } from './titleart';
import { t } from './i18n';

/** Противники: семь сюжетных стражей и те, кого ещё довелось одолеть. minX — левее героя не ставить (ворота, рычаги). */
export interface Foe {
  id: string;
  room: string;
  minX: number;
  /** Не входит в семёрку: в списке появляется, только когда побеждён в игре (по достижению). */
  extra?: boolean;
}
export const FOES: readonly Foe[] = [
  { id: 'serpent', room: 'c_boss', minX: 7 },
  { id: 'dev', room: 'v_bridge', minX: 3 },
  { id: 'nahang', room: 'l_deep', minX: 3 },
  { id: 'bronze', room: 'r_boss', minX: 3 },
  { id: 'dark', room: 'k_boss', minX: 3 },
  { id: 'leopard', room: 'p_peak', minX: 3 },
  { id: 'shadow', room: 'h_throne', minX: 3 },
  { id: 'boar', room: 't_den', minX: 10, extra: true },
  { id: 'albasty', room: 't_heart', minX: 3, extra: true },
  { id: 'khurshed', room: 'a_fold', minX: 10, extra: true },
  { id: 'tigran', room: 'x_stage', minX: 3, extra: true },
];
const SEVEN = FOES.filter((f) => !f.extra);
export const RUSH_ARENAS = SEVEN.map((f) => f.room);
const BEST_KEY = STORE.rush;

/** Правила боя: с кем, на какой сложности, сколько сердец и какие амулеты надеты. */
export interface RushConfig {
  /** 'all' — семеро подряд, иначе id стража. */
  foe: string;
  diff: Difficulty;
  hp: number;
  amulets: string[];
}
export const RUSH_SLOTS = 4;
export const RUSH_HP = [3, 12] as const;
/** Амулеты, от которых на арене есть толк (монет и тайников там нет). */
export const RUSH_AMULETS = AMULETS.filter((a) => !['magnet', 'purse', 'sense'].includes(a.id));
const DIFFS: Difficulty[] = ['easy', 'normal', 'hard'];
export const defaultRush = (): RushConfig => ({ foe: 'all', diff: 'normal', hp: 7, amulets: ['blade', 'quick'] });

/** Противники, доступные игроку сейчас. */
export function foesOpen(): Foe[] {
  const have = unlockedSet();
  return FOES.filter((f) => !f.extra || have.has(f.id));
}

/** Привести правила к допустимым (сохранённые могли устареть или быть испорчены). */
export function cleanRush(c: Partial<RushConfig> | null): RushConfig {
  const d = defaultRush();
  if (!c) return d;
  const foe = c.foe === 'all' || foesOpen().some((f) => f.id === c.foe) ? c.foe! : d.foe;
  const diff = DIFFS.includes(c.diff as Difficulty) ? c.diff! : d.diff;
  const hp = Math.max(RUSH_HP[0], Math.min(RUSH_HP[1], Math.round(Number(c.hp) || d.hp)));
  const amulets: string[] = [];
  for (const id of Array.isArray(c.amulets) ? c.amulets : d.amulets)
    if (RUSH_AMULETS.some((a) => a.id === id) && !amulets.includes(id) && usedSlots([...amulets, id]) <= RUSH_SLOTS) amulets.push(id);
  return { foe, diff, hp, amulets };
}
export function loadRush(): RushConfig {
  try {
    return cleanRush(JSON.parse(storage()?.getItem(STORE.rushCfg) ?? 'null') as Partial<RushConfig> | null);
  } catch {
    return defaultRush();
  }
}
function saveRush(c: RushConfig): void {
  try {
    storage()?.setItem(STORE.rushCfg, JSON.stringify(c));
  } catch {
    /* ignore */
  }
}

/** Зачёт (рекорд и «Семь печатей»): все семеро, не легче нормальной сложности и не больше семи сердец. */
export function rushOfficial(c: RushConfig): boolean {
  return c.foe === 'all' && c.diff !== 'easy' && c.hp <= 7;
}

/** Точка входа на арену: на полу у левого края, но не левее minX (там ворота или рычаг). */
export function arenaEntry(id: string, minX = FOES.find((f) => f.room === id)?.minX ?? 3): { x: number; y: number } {
  const def = getRoom(id)!;
  const m = parseRoom(def).map;
  for (let x = minX; x < m.w - 2; x++)
    for (let y = 2; y < m.h - 1; y++) {
      const here = m.data[y * m.w + x];
      const up = m.data[(y - 1) * m.w + x];
      const below = m.data[(y + 1) * m.w + x];
      if (here === T.EMPTY && up === T.EMPTY && (below === T.SOLID || below === T.ONEWAY)) {
        return { x: x * TILE + TILE / 2 - MOVE.hitboxW / 2, y: (y + 1) * TILE - MOVE.hitboxH };
      }
    }
  return { x: 3 * TILE, y: 3 * TILE };
}

export function startBossRush(game: Game, cfg: RushConfig = loadRush()): void {
  const c = cleanRush(cfg);
  saveRush(c);
  const arenas = c.foe === 'all' ? SEVEN : FOES.filter((f) => f.id === c.foe);
  const s = newSave();
  s.abilities = [...ABILITIES];
  s.difficulty = c.diff;
  s.maxHp = c.hp;
  s.lightMax = 5;
  s.amulets = [...c.amulets];
  s.equipped = [...c.amulets];
  s.slotsMax = RUSH_SLOTS;
  s.flags = { rush: 1 };
  const p = new Play(game, s, -1);
  p.rush = { i: 0, time: 0, done: false, arenas, cfg: c, official: rushOfficial(c) };
  p.startAt = { id: arenas[0]!.room, ...arenaEntry(arenas[0]!.room, arenas[0]!.minX) };
  sound.unlock();
  game.setScene(p, 30);
}

function enterArena(p: Play, i: number): void {
  const a = p.rush!.arenas[i]!;
  p.loadRoom(a.room, arenaEntry(a.room, a.minX));
  p.hp = p.save.maxHp;
  p.light = p.save.lightMax;
  p.toastMsg(`Страж ${i + 1} из ${p.rush!.arenas.length}`, '#ffd46b');
}

export function rushNext(p: Play): void {
  const r = p.rush;
  if (!r) return;
  r.i++;
  if (r.i >= r.arenas.length) {
    r.done = true;
    const best = Number(storage()?.getItem(BEST_KEY) ?? 0);
    const rec = r.official && (!best || p.save.time < best);
    if (rec) storage()?.setItem(BEST_KEY, String(p.save.time));
    if (r.official && p.trail) offerBestGhost('rush', p.trail, p.save.time);
    if (r.official) unlockAchievement('rush');
    // победная карточка — после вспышки и фанфар
    setTimeout(() => {
      if (p.rush === r && p.game.scene === p) p.modal = new RushResult(true, p.save.time, rec ? p.save.time : best, rec, r.arenas.length, r.arenas.length, r.official);
    }, 1400);
    return;
  }
  // небольшая пауза после победы — и дальше
  setTimeout(() => {
    if (p.rush === r && p.game.scene === p) p.game.fadeTo(40, () => enterArena(p, r.i));
  }, 1500);
}

export function rushFail(p: Play): void {
  const best = Number(storage()?.getItem(BEST_KEY) ?? 0);
  p.deathT = 0;
  const r = p.rush;
  p.modal = new RushResult(false, p.save.time, best, false, r?.i ?? 0, r?.arenas.length ?? 7, !!r?.official);
}

/** Выйти из боя: заново с теми же правилами, к настройке или в меню. */
export function rushLeave(p: Play, to: 'again' | 'setup' | 'title'): void {
  const cfg = (p.rush?.cfg ?? loadRush()) as RushConfig;
  if (p.rush) p.rush.done = true;
  if (to === 'again') startBossRush(p.game, cfg);
  else if (to === 'setup') p.game.setScene(new RushSetup(p.game), 30);
  else void import('./title').then((m) => p.game.setScene(new m.Title(p.game, true), 40));
}

const DIFF_NOTE: Record<string, string> = {
  easy: 'Стражи неторопливы, тяжёлых ударов нет.',
  normal: 'Стражи быстрее и крепче, тяжёлый удар — два сердца.',
  hard: 'Стражи злее с первой фазы и терпят меньше ударов в упор.',
};

/** Экран «Бой со стражами»: с кем, как и чем — и кнопка «В бой». */
export class RushSetup implements Scene {
  readonly id = 'RushSetup';
  t = 0;
  cfg: RushConfig = loadRush();
  foes = foesOpen();
  sel = 4;
  /** Открыт список амулетов. */
  picking = false;
  pick = 0;
  constructor(readonly game: Game) {}
  private foeIds(): string[] {
    return ['all', ...this.foes.map((f) => f.id)];
  }
  private cycle(row: number, d: number): void {
    const c = this.cfg;
    if (row === 0) {
      const ids = this.foeIds();
      c.foe = ids[(ids.indexOf(c.foe) + d + ids.length) % ids.length]!;
    } else if (row === 1) c.diff = DIFFS[(DIFFS.indexOf(c.diff) + d + DIFFS.length) % DIFFS.length]!;
    else if (row === 2) {
      const n = RUSH_HP[1] - RUSH_HP[0] + 1;
      c.hp = RUSH_HP[0] + ((c.hp - RUSH_HP[0] + d + n) % n);
    } else return;
    sound.sfx('blip', 1, 0.4);
  }
  update(): void {
    this.t++;
    updateMotes(this.t);
    const inp = this.game.input;
    const ok = inp.pressed('confirm') || inp.pressed('jump');
    const back = (inp.pressed('back') || inp.pressed('pause')) && !ok;
    if (this.picking) {
      const n = RUSH_AMULETS.length + 1;
      const ns = navigate(this.pick, n, inp.pressed('up'), inp.pressed('down'));
      if (ns !== this.pick) sound.sfx('blip', 1.2, 0.3);
      this.pick = ns;
      if (back || (ok && this.pick === n - 1)) {
        this.picking = false;
        sound.sfx('menu');
      } else if (ok) {
        const id = RUSH_AMULETS[this.pick]!.id;
        const on = this.cfg.amulets.includes(id);
        if (on) this.cfg.amulets = this.cfg.amulets.filter((a) => a !== id);
        else if (usedSlots([...this.cfg.amulets, id]) <= RUSH_SLOTS) this.cfg.amulets.push(id);
        else {
          sound.sfx('deny');
          return;
        }
        sound.sfx('equip', on ? 0.8 : 1);
      }
      return;
    }
    const ns = navigate(this.sel, 6, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) sound.sfx('blip', 1.2, 0.3);
    this.sel = ns;
    if (inp.pressed('left')) this.cycle(this.sel, -1);
    if (inp.pressed('right')) this.cycle(this.sel, 1);
    if (this.t > 10 && back) return this.exit();
    if (this.t <= 10 || !ok) return;
    if (this.sel < 3) this.cycle(this.sel, 1);
    else if (this.sel === 3) {
      this.picking = true;
      this.pick = 0;
      sound.sfx('menu');
    } else if (this.sel === 4) {
      sound.sfx('menu');
      startBossRush(this.game, this.cfg);
    } else this.exit();
  }
  private exit(): void {
    sound.sfx('menu');
    saveRush(cleanRush(this.cfg));
    void import('./title').then((m) => this.game.setScene(new m.Title(this.game, true), 20));
  }
  render(ctx: CanvasRenderingContext2D): void {
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, '#1a0a1e');
    bg.addColorStop(1, '#07040d');
    ctx.fillStyle = bg;
    fillFrame(ctx);
    drawMotes(ctx, this.t, 0.6);
    const c = this.cfg;
    const px = 22;
    const py = 26;
    const pw = VIEW_W - 44;
    const ph = 196;
    drawPanel(ctx, px, py, pw, ph, { title: t('Бой со стражами') });
    // слева — правила
    const lx = px + 26;
    const ly = py + 24;
    const vx = px + 196;
    const rules = RULES[c.diff];
    const rows: [string, string, string?][] = [
      ['Противник', c.foe === 'all' ? 'Все семеро подряд' : (BOSS_NAMES[c.foe] ?? c.foe)],
      ['Сложность', rules.name, rules.color],
      ['Сердца', String(c.hp), '#ff7a9a'],
      ['Амулеты', c.amulets.length ? `${c.amulets.length} · ячеек ${usedSlots(c.amulets)}/${RUSH_SLOTS}` : 'без амулетов'],
    ];
    rows.forEach(([name, val, col], i) => {
      const y = ly + i * 20;
      const on = i === this.sel && !this.picking;
      menuItem(ctx, name, lx, y, on, { barW: 196, key: 'rush' });
      const w = textWidth(val);
      drawText(ctx, val, vx - w, y, { color: col ?? (on ? UI.sel : UI.text) });
      if (on && i < 3 && Math.floor(this.t / 20) % 2 === 0) {
        drawText(ctx, '‹', vx - w - 8, y, { color: UI.teal });
        drawText(ctx, '›', vx + 3, y, { color: UI.teal });
      }
    });
    // сердца рядком под строкой — видно, сколько это
    drawDivider(ctx, lx - 8, ly + 84, 196, false);
    menuItem(ctx, 'В бой!', lx, ly + 94, this.sel === 4 && !this.picking, { barW: 196, key: 'rush', color: UI.teal, icon: 'boss' });
    menuItem(ctx, 'Назад', lx, ly + 114, this.sel === 5 && !this.picking, { barW: 196, key: 'rush' });
    // справа — что это значит
    const rx = px + 228;
    const rw = pw - 244;
    const ry = py + 18;
    drawPanel(ctx, rx, ry, rw, ph - 34, { style: 'glass', accent: rules.color, flat: true });
    const foe = FOES.find((f) => f.id === c.foe);
    const zone = getRoom(foe?.room ?? 'c_boss')!.zone;
    ctx.fillStyle = K.ink;
    ctx.fillRect(rx + 5, ry + 5, rw - 10, 30);
    ctx.drawImage(zoneVignette(zone, rw - 12, 28), rx + 6, ry + 6);
    drawText(ctx, c.foe === 'all' ? 'Семь печатей' : (BOSS_NAMES[c.foe] ?? ''), rx + 12, ry + 9, { color: '#ffffff', outline: K.ink });
    drawText(ctx, c.foe === 'all' ? 'от Аждаҳо до Тени, без передышки' : (getRoom(foe!.room)!.name ?? ''), rx + 12, ry + 20, { color: ZONES[zone].accent, outline: K.ink });
    let y = ry + 42;
    for (const l of wrapText(DIFF_NOTE[c.diff] ?? '', rw - 20)) {
      drawText(ctx, l, rx + 10, y, { color: UI.text, shadow: null });
      y += 10;
    }
    y += 3;
    // надетые амулеты
    if (c.amulets.length === 0) drawText(ctx, 'Амулеты: налегке.', rx + 10, y, { color: UI.dim, shadow: null });
    c.amulets.forEach((id, i) => {
      const a = AMULETS.find((x) => x.id === id)!;
      ctx.fillStyle = a.color;
      ctx.fillRect(rx + 11, y + i * 10 + 3, 3, 3);
      drawText(ctx, a.name, rx + 18, y + i * 10, { color: UI.text, shadow: null });
    });
    // зачёт и рекорд — внизу
    const by = ry + ph - 34 - 42;
    drawDivider(ctx, rx + 8, by - 5, rw - 16, false);
    const best = Number(storage()?.getItem(BEST_KEY) ?? 0);
    const off = rushOfficial(c);
    drawIcon(ctx, 'trophy', rx + 14, by + 5, off ? undefined : DIM);
    drawText(ctx, best ? `Рекорд: ${formatTime(best)}` : 'Рекорда пока нет', rx + 24, by, { color: off ? UI.sel : UI.dim });
    wrapText(off ? 'Бой идёт в зачёт.' : 'Свои правила — без рекорда. В зачёт: все семеро, от нормального, до 7 сердец.', rw - 20)
      .slice(0, 3)
      .forEach((l, i) => drawText(ctx, l, rx + 10, by + 11 + i * 9, { color: off ? UI.teal : UI.dim, shadow: null }));
    if (this.picking) this.renderPick(ctx);
    else drawHints(ctx, this.game.input, this.sel < 3 ? [['left', 'меньше'], ['right', 'больше'], ['back', 'назад']] : [['confirm', 'выбрать'], ['back', 'назад']], VIEW_H - 26);
  }
  /** Список амулетов: галочка, цена в ячейках, что делает. */
  private renderPick(ctx: CanvasRenderingContext2D): void {
    drawScrim(ctx, 0.7);
    const n = RUSH_AMULETS.length;
    const w = 444;
    const h = 40 + (n + 1) * 14;
    const x = Math.round((VIEW_W - w) / 2);
    const y = Math.round((VIEW_H - h) / 2) - 4;
    drawPanel(ctx, x, y, w, h, { title: 'Амулеты' });
    const used = usedSlots(this.cfg.amulets);
    drawText(ctx, `Ячейки: ${used} из ${RUSH_SLOTS}`, x + w - 14, y + 10, { align: 'right', color: used >= RUSH_SLOTS ? '#ff9a5a' : UI.teal });
    RUSH_AMULETS.forEach((a, i) => {
      const yy = y + 24 + i * 14;
      const on = this.cfg.amulets.includes(a.id);
      const fits = on || used + a.slots <= RUSH_SLOTS;
      const sel = i === this.pick;
      menuItem(ctx, a.name, x + 44, yy, sel, { barW: w - 24, key: 'rushpick', color: on ? UI.text : fits ? '#b8acc8' : K.faint });
      // галочка и цена
      ctx.fillStyle = K.ink;
      ctx.fillRect(x + 17, yy, 9, 9);
      ctx.fillStyle = on ? a.color : '#2a2038';
      ctx.fillRect(x + 18, yy + 1, 7, 7);
      if (on) {
        ctx.fillStyle = K.ink;
        ctx.fillRect(x + 20, yy + 4, 1, 2);
        ctx.fillRect(x + 21, yy + 5, 1, 2);
        ctx.fillRect(x + 22, yy + 3, 1, 3);
        ctx.fillRect(x + 23, yy + 2, 1, 2);
      }
      for (let k = 0; k < a.slots; k++) {
        ctx.fillStyle = on ? UI.sel : fits ? '#6a5a80' : '#3a2e4a';
        ctx.fillRect(x + 160 + k * 5, yy + 3, 3, 3);
      }
      drawText(ctx, wrapText(a.desc, w - 196)[0] ?? '', x + 182, yy, { color: sel ? UI.text : UI.dim, shadow: null });
    });
    menuItem(ctx, 'Готово', x + 44, y + 24 + n * 14 + 4, this.pick === n, { barW: w - 24, key: 'rushpick', color: UI.teal });
    drawHints(ctx, this.game.input, [['confirm', 'надеть / снять'], ['back', 'готово']], VIEW_H - 14);
  }
}

class RushResult implements Modal {
  done = false;
  t = 0;
  sel = 0;
  private gone = false;
  constructor(
    readonly win: boolean,
    readonly time: number,
    readonly best: number,
    readonly record: boolean,
    readonly reached: number,
    readonly total: number,
    readonly official: boolean,
  ) {
    sound.sfx(win ? 'upgrade' : 'die');
  }
  private items(): string[] {
    return ['Сразиться заново', 'Изменить бой', 'В меню'];
  }
  update(p: Play): void {
    this.t++;
    if (this.t < 40 || this.gone) return;
    const inp = p.input;
    const ns = navigate(this.sel, 3, inp.pressed('up'), inp.pressed('down'));
    if (ns !== this.sel) sound.sfx('blip', 1.2, 0.3);
    this.sel = ns;
    const ok = inp.pressed('confirm') || inp.pressed('jump');
    const back = inp.pressed('back') && !ok;
    if (!ok && !back) return;
    this.gone = true;
    sound.sfx('menu');
    inp.consume();
    rushLeave(p, back ? 'title' : this.sel === 0 ? 'again' : this.sel === 1 ? 'setup' : 'title');
  }
  render(ctx: CanvasRenderingContext2D): void {
    drawScrim(ctx, Math.min(0.8, this.t / 30));
    const w = 264;
    const h = 156;
    const x = (VIEW_W - w) / 2;
    const a = Math.min(1, this.t / 24);
    const yy = Math.round((VIEW_H - h) / 2 + (1 - a) * 8);
    ctx.globalAlpha = a;
    const one = this.total === 1;
    drawPanel(ctx, x, yy, w, h, { title: this.win ? (one ? 'Страж повержен' : 'Все стражи повержены') : 'Бой окончен' });
    // печати: пройденные стражи
    for (let i = 0; i < this.total; i++) {
      const done = this.win || i < this.reached;
      const cx = VIEW_W / 2 - (this.total - 1) * 8 + i * 16;
      drawIcon(ctx, 'boss', cx, yy + 18, done ? undefined : DIM);
    }
    neonText(ctx, formatTime(this.time), VIEW_W / 2, yy + 30, UI.sel, '#ff9a5a', 0.3, 'center', 2);
    if (!this.win && !one) drawText(ctx, `Дошёл до стража ${this.reached + 1} из ${this.total}`, VIEW_W / 2, yy + 54, { align: 'center' });
    else if (!this.win) drawText(ctx, 'В этот раз он сильнее.', VIEW_W / 2, yy + 54, { align: 'center' });
    drawDivider(ctx, x + 20, yy + 66, w - 40);
    if (this.official) {
      drawIcon(ctx, 'trophy', VIEW_W / 2 - 60, yy + 77, this.record || this.best ? undefined : DIM);
      drawText(ctx, this.best ? `Рекорд: ${formatTime(this.best)}` : 'Рекорда пока нет', VIEW_W / 2 + 6, yy + 72, { align: 'center', color: this.record ? UI.teal : UI.dim });
      if (this.record && Math.floor(this.t / 20) % 2 === 0) drawText(ctx, 'Новый рекорд!', VIEW_W / 2, yy + 84, { align: 'center', color: UI.teal });
    } else drawText(ctx, 'Свои правила — без рекорда.', VIEW_W / 2, yy + 74, { align: 'center', color: UI.dim });
    const ma = Math.max(0, Math.min(1, (this.t - 36) / 14));
    ctx.globalAlpha = a * ma;
    this.items().forEach((it, i) => menuItem(ctx, it, VIEW_W / 2, yy + 100 + i * 15, i === this.sel && ma >= 1, { align: 'center', key: 'rushres' }));
    ctx.globalAlpha = 1;
  }
}
