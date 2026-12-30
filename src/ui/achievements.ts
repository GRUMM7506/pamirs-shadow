import {expedition,atlas} from '../world/expedition-mode';
/** Достижения: общие для всех слотов, проверяются раз в секунду и по событиям. */
import { UI_H as VIEW_H, UI_W as VIEW_W } from '../config';
import { fillFrame } from './viewframe';
import { drawText, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import type { Play } from '../game/play';
import { storage, STORE, type SaveData } from '../game/save';
import { AMULETS } from '../game/amulets';
import { completion, fullSky, roomsSeen, secretsFound } from '../game/completion';
import { FRESCO_IDS, LAMB_IDS, NPCS, trueEnding } from '../game/lore';
import { questsDone } from '../game/quests';
import { skinOfAchievement, SKINS } from '../game/skins';
import { navigate, UI } from './frame';
import { drawBar, drawHints, drawPanel, drawScroll, K } from './kit';
import { DIM, drawIcon } from './icons';
import { drawMotes, updateMotes } from './titleart';

export interface AchDef {
  id: string;
  name: string;
  desc: string;
  check?: (s: SaveData) => boolean;
  /** Тайное: до получения в списке вместо имени и описания — «???». */
  hidden?: boolean;
}

const beat = (b: string) => (s: SaveData) => !!s.flags['boss:' + b];

export const ACHIEVEMENTS: AchDef[] = [
  { id: 'tea', name: 'Первая пиала', desc: 'Отдохнуть в чайхане.', check: (s) => !!s.saveId },
  { id: 'dash', name: 'Быстрее такси', desc: 'Научиться рывку.', check: (s) => s.abilities.includes('dash') },
  { id: 'serpent', name: 'Вывеска погасла', desc: 'Победить Аждаҳо из вывесок.', check: beat('serpent') },
  { id: 'dev', name: 'Мост свободен', desc: 'Победить Дева.', check: beat('dev') },
  { id: 'nahang', name: 'Рыбалка удалась', desc: 'Победить Наҳанга.', check: beat('nahang') },
  { id: 'bronze', name: 'Свет в лицо', desc: 'Победить Бронзового стража.', check: beat('bronze') },
  { id: 'dark', name: 'Ночник', desc: 'Победить Сердце тьмы.', check: beat('dark') },
  { id: 'leopard', name: 'Кис-кис', desc: 'Победить Духа барса.', check: beat('leopard') },
  { id: 'shadow', name: 'Рассвет', desc: 'Победить Тень.', check: beat('shadow') },
  { id: 'boar', name: 'Тропа общая', desc: 'Одолеть Секача в Тигровой балке.', check: beat('boar') },
  { id: 'albasty', name: 'Камыш молчит', desc: 'Одолеть Албасты.', check: beat('albasty') },
  { id: 'khurshed', name: 'Чай вдвоём', desc: 'Усадить чабана Хуршеда в Аште.', check: beat('khurshed'), hidden: true },
  { id: 'tigran', name: 'Последняя строка', desc: 'Дослушать того, кто стоит под картой.', check: beat('tigran'), hidden: true },
  { id: 'lambs', name: 'Все дома', desc: 'Вернуть в загон всех ягнят Ашта.', check: (s) => LAMB_IDS.every((l) => !!s.flags['lamb:' + l]), hidden: true },
  { id: 'sheep', name: 'Батут', desc: 'Запрыгнуть на овечью спину.', check: (s) => !!s.flags['sheep:bounce'], hidden: true },
  { id: 'true', name: 'Девять звёзд', desc: 'Увидеть истинный финал или Рассвет с девятью фресками.', check: (s) => s.ending === 'true' || (s.ending === 'dawn' && trueEnding(s)) },
  { id: 'frescoes', name: 'Искусствовед', desc: 'Найти все фрески.', check: (s) => FRESCO_IDS.every((f) => s.frescoes.includes(f)) },
  { id: 'amulets', name: 'Лучший клиент', desc: 'Купить все амулеты во всех лавках.', check: (s) => AMULETS.every((a) => s.amulets.includes(a.id)) },
  { id: 'rich', name: 'Богач с базара', desc: 'Накопить 500 монет.', check: (s) => s.coins >= 500 },
  { id: 'talker', name: 'Душа компании', desc: 'Поговорить со всеми.', check: (s) => Object.keys(NPCS).filter((n) => NPCS[n]!.talks.length > 0 && !NPCS[n]!.aside).every((n) => Object.keys(s.flags).some((k) => k.startsWith('talk:') && NPCS[n]!.talks.some((t) => 'talk:' + t.id === k))) },
  { id: 'package', name: 'Посылка доставлена', desc: 'Помочь Рафику найти посылку.', check: (s) => !!s.flags['talk:r5'] },
  { id: 'explorer', name: 'Картограф', desc: 'Побывать во всех комнатах.', check: (s) => roomsSeen(s)[0] >= roomsSeen(s)[1] },
  { id: 'hundred', name: 'Всё и сразу', desc: 'Пройти игру на 100%.', check: (s) => completion(s,expedition&&!atlas) === 100 },
  { id: 'deathless', name: 'Ни царапины', desc: 'Победить Тень, ни разу не упав.', check: (s) => beat('shadow')(s) && s.deaths === 0 },
  { id: 'fast', name: 'Курьерская доставка', desc: 'Победить Тень быстрее двух часов.', check: (s) => beat('shadow')(s) && s.time < 2 * 3600 * 60 },
  { id: 'flawless', name: 'Танец со стражем', desc: 'Победить стража без урона.' },
  { id: 'rush', name: 'Семь печатей', desc: 'Пройти бой со стражами.' },
  { id: 'traveller', name: 'Свой человек', desc: 'Проехать тропой чайханщиков.' },
  { id: 'secrets', name: 'Стены слышат', desc: 'Найти все тайники.', check: (s) => secretsFound(s)[0] >= secretsFound(s)[1] },
  { id: 'postman', name: 'Почтальон', desc: 'Разнести все письма из сумки Рафика.', check: (s) => s.flags['q:letters'] === 2 },
  { id: 'hot', name: 'С пылу с жару', desc: 'Донести лепёшки горячими.', check: (s) => s.flags['q:bread'] === 2 },
  { id: 'edge', name: 'Дальше — поля карты', desc: 'Найти край света.', check: (s) => s.flags['q:edge'] === 2, hidden: true },
  { id: 'errands', name: 'Безотказный', desc: 'Выполнить все поручения.', check: (s) => questsDone(s)[0] >= questsDone(s)[1] },
  { id: 'ngplus', name: 'Ещё круг', desc: 'Начать Новую игру+.', check: (s) => s.ngPlus > 0 },
  { id: 'allstars', name: 'Полное небо', desc: 'Получить все остальные достижения.', check: () => allOthers() },
];

function allOthers(have: ReadonlySet<string> = unlockedSet()): boolean {
  return fullSky(ACHIEVEMENTS.map((a) => a.id), have);
}

const KEY = STORE.ach;

/**
 * Открытое, но не записанное: хранилище закрыто или переполнено. До конца сеанса достижение считается
 * открытым — иначе проверка объявляла бы о нём каждую секунду.
 */
const unsaved = new Set<string>();

export function unlockedSet(): Set<string> {
  let set: Set<string>;
  try {
    set = new Set(JSON.parse(storage()?.getItem(KEY) ?? '[]') as string[]);
  } catch {
    set = new Set();
  }
  for (const id of unsaved) set.add(id);
  return set;
}

let pending: string[] = [];
/** Открыть достижение; возвращает true, если новое. */
export function unlockAchievement(id: string): boolean {
  const set = unlockedSet();
  if (set.has(id)) return false;
  const fresh = [id];
  set.add(id);
  // последнее недостающее могло прийти не из сюжета (бой со стражами, где проверка по сохранению молчит):
  // «Полное небо» открывается тут же, а не ждёт следующего захода в сюжет
  if (!set.has('allstars') && allOthers(set)) {
    set.add('allstars');
    fresh.push('allstars');
  }
  let saved = false;
  try {
    const st = storage();
    st?.setItem(KEY, JSON.stringify([...set]));
    saved = !!st;
  } catch {
    /* хранилище переполнено или закрыто: игра идёт дальше, достижение живёт до конца сеанса */
  }
  if (saved) unsaved.clear();
  else for (const f of fresh) unsaved.add(f);
  for (const f of fresh) {
    pending.push(f);
    // достижение открыло облик — следом скажем и о нём
    const skin = skinOfAchievement(f);
    if (skin) pending.push('skin:' + skin.id);
  }
  return true;
}

/**
 * «Полное небо» для тех, у кого остальные достижения уже собраны (последнее пришло вне сюжета ещё до того,
 * как игра научилась проверять это сразу). Зовут экраны достижений и обликов. true — открылось сейчас.
 */
export function settleFullSky(): boolean {
  const set = unlockedSet();
  return !set.has('allstars') && allOthers(set) && unlockAchievement('allstars');
}

/** Проверка по сохранению (в игре — раз в секунду) и показ новых. */
export function checkAchievements(p: Play): void {
  if (p.rush || p.disposablePreview) return;
  const set = unlockedSet();
  for (const a of ACHIEVEMENTS) if (a.check && !set.has(a.id) && a.check(p.save)) unlockAchievement(a.id);
  if (pending.length && !p.toast) {
    const id = pending.shift()!;
    if (id.startsWith('skin:')) {
      const sk = SKINS.find((x) => 'skin:' + x.id === id);
      if (sk) p.toastMsg(`Новый облик «${sk.name}» — в меню «Облик».`, '#7dffb0');
      sound.sfx('upgrade', 1.2, 0.5);
      return;
    }
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (a) {
      p.toastMsg(`★ Достижение: ${a.name}`, '#ffd46b');
      sound.sfx('secret', 1.3, 0.6);
    }
  }
}

export function resetPending(): void {
  pending = [];
}

export class AchievementsScene implements Scene {
  readonly id = 'AchievementsScene';
  sel = 0;
  t = 0;
  set: Set<string>;
  constructor(readonly game: Game) {
    settleFullSky();
    this.set = unlockedSet();
  }
  update(): void {
    this.t++;
    updateMotes(this.t);
    const inp = this.game.input;
    const cols = 2;
    const n = ACHIEVEMENTS.length;
    if (inp.pressed('right')) this.sel = Math.min(n - 1, this.sel + 1);
    if (inp.pressed('left')) this.sel = Math.max(0, this.sel - 1);
    if (inp.pressed('down')) this.sel = Math.min(n - 1, this.sel + cols);
    if (inp.pressed('up')) this.sel = Math.max(0, this.sel - cols);
    void navigate;
    if (this.t > 10 && (inp.pressed('back') || inp.pressed('confirm') || inp.pressed('pause'))) {
      sound.sfx('menu');
      void import('./title').then((m) => this.game.setScene(new m.Title(this.game, true), 20));
    }
  }
  render(ctx: CanvasRenderingContext2D): void {
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    bg.addColorStop(0, '#120a26');
    bg.addColorStop(1, '#07040d');
    ctx.fillStyle = bg;
    fillFrame(ctx);
    drawMotes(ctx, this.t, 0.6);
    drawPanel(ctx, 10, 14, VIEW_W - 20, VIEW_H - 22, { title: 'Достижения' });
    // сколько открыто
    const n = ACHIEVEMENTS.length;
    const got = ACHIEVEMENTS.filter((a) => this.set.has(a.id)).length;
    drawIcon(ctx, 'trophy', 30, 30);
    drawText(ctx, `${got} из ${n}`, 40, 25, { color: UI.sel });
    drawBar(ctx, 96, 29, VIEW_W - 136, got / n, UI.sel, 2);
    const rowsVis = 7;
    const row = Math.floor(this.sel / 2);
    const top = Math.max(0, Math.min(row - 3, Math.ceil(n / 2) - rowsVis));
    ACHIEVEMENTS.forEach((a, i) => {
      const r = Math.floor(i / 2) - top;
      if (r < 0 || r >= rowsVis) return;
      const x = 22 + (i % 2) * 220;
      const y = 40 + r * 29;
      const has = this.set.has(a.id);
      const on = i === this.sel;
      const veiled = a.hidden && !has;
      // карточка
      ctx.fillStyle = has ? 'rgba(255,212,107,0.07)' : 'rgba(255,255,255,0.025)';
      ctx.fillRect(x, y, 214, 26);
      ctx.fillStyle = has ? 'rgba(216,168,74,0.5)' : '#2a2038';
      ctx.fillRect(x, y + 25, 214, 1);
      if (on) {
        // выделение на всю карточку: обе строки остаются читаемыми
        const g = ctx.createLinearGradient(x, 0, x + 214, 0);
        g.addColorStop(0, 'rgba(63,224,208,0.22)');
        g.addColorStop(0.6, 'rgba(63,224,208,0.1)');
        g.addColorStop(1, 'rgba(63,224,208,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, 214, 25);
        const l = ctx.createLinearGradient(x, 0, x + 214, 0);
        l.addColorStop(0, 'rgba(255,212,107,0.6)');
        l.addColorStop(1, 'rgba(255,212,107,0)');
        ctx.fillStyle = l;
        ctx.fillRect(x, y - 1, 214, 1);
        ctx.fillRect(x, y + 25, 214, 1);
        ctx.fillStyle = UI.sel;
        ctx.fillRect(x, y, 1, 26);
      }
      // медаль
      ctx.fillStyle = K.ink;
      ctx.fillRect(x + 4, y + 4, 18, 18);
      ctx.fillStyle = has ? '#3a2a18' : '#1a1228';
      ctx.fillRect(x + 5, y + 5, 16, 16);
      drawIcon(ctx, has ? 'star' : veiled ? 'secret' : 'starOff', x + 13, y + 13, has ? undefined : veiled ? DIM : undefined);
      if (has && Math.floor((this.t + i * 23) / 8) % 40 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 7, y + 7, 1, 1);
      }
      drawText(ctx, veiled ? '???' : a.name, x + 28, y + 3, { color: has ? UI.text : on ? '#d8cce8' : UI.dim });
      const d = veiled ? 'Тайное. Ищи, где не ждут.' : (wrapText(a.desc, 182)[0] ?? '');
      drawText(ctx, d, x + 28, y + 13, { color: has ? UI.teal : on ? '#8a7aa8' : '#4a3e5a', shadow: null });
    });
    drawScroll(ctx, VIEW_W - 16, 40, rowsVis * 29 - 4, top, rowsVis, Math.ceil(n / 2));
    drawHints(ctx, this.game.input, [['back', 'назад']], VIEW_H - 26);
  }
}
