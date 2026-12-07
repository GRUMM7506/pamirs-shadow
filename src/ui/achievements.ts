/** Достижения: общие для всех слотов, проверяются раз в секунду и по событиям. */
import { VIEW_H, VIEW_W } from '../config';
import { drawText, wrapText } from '../gfx/font';
import { sound } from '../audio/sound';
import type { Game, Scene } from '../game/game';
import type { Play } from '../game/play';
import { storage, type SaveData } from '../game/save';
import { AMULETS } from '../game/amulets';
import { completion, secretsFound } from '../game/completion';
import { FRESCO_IDS, LAMB_IDS, NPCS } from '../game/lore';
import { questsDone } from '../game/quests';
import { allRooms } from '../world/world';
import { drawFrame, navigate, UI } from './frame';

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
  { id: 'lambs', name: 'Все дома', desc: 'Вернуть в загон всех ягнят Ашта.', check: (s) => LAMB_IDS.every((l) => !!s.flags['lamb:' + l]), hidden: true },
  { id: 'sheep', name: 'Батут', desc: 'Запрыгнуть на овечью спину.', check: (s) => !!s.flags['sheep:bounce'], hidden: true },
  { id: 'true', name: 'Девять звёзд', desc: 'Увидеть истинную концовку.', check: (s) => s.ending === 'true' },
  { id: 'frescoes', name: 'Искусствовед', desc: 'Найти все фрески.', check: (s) => FRESCO_IDS.every((f) => s.frescoes.includes(f)) },
  { id: 'amulets', name: 'Лучший клиент', desc: 'Купить все амулеты во всех лавках.', check: (s) => AMULETS.every((a) => s.amulets.includes(a.id)) },
  { id: 'rich', name: 'Богач с базара', desc: 'Накопить 500 монет.', check: (s) => s.coins >= 500 },
  { id: 'talker', name: 'Душа компании', desc: 'Поговорить со всеми.', check: (s) => Object.keys(NPCS).filter((n) => NPCS[n]!.talks.length > 0 && !NPCS[n]!.aside).every((n) => Object.keys(s.flags).some((k) => k.startsWith('talk:') && NPCS[n]!.talks.some((t) => 'talk:' + t.id === k))) },
  { id: 'package', name: 'Посылка доставлена', desc: 'Помочь Рафику найти посылку.', check: (s) => !!s.flags['talk:r5'] },
  { id: 'explorer', name: 'Картограф', desc: 'Побывать во всех комнатах.', check: (s) => s.visited.length >= allRooms().length },
  { id: 'hundred', name: 'Всё и сразу', desc: 'Пройти игру на 100%.', check: (s) => completion(s) >= 100 },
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
];

const KEY = 'pamir_shadow_ach';

export function unlockedSet(): Set<string> {
  try {
    return new Set(JSON.parse(storage()?.getItem(KEY) ?? '[]') as string[]);
  } catch {
    return new Set();
  }
}

let pending: string[] = [];
/** Открыть достижение; возвращает true, если новое. */
export function unlockAchievement(id: string): boolean {
  const set = unlockedSet();
  if (set.has(id)) return false;
  set.add(id);
  storage()?.setItem(KEY, JSON.stringify([...set]));
  pending.push(id);
  return true;
}

/** Проверка по сохранению (в игре — раз в секунду) и показ новых. */
export function checkAchievements(p: Play): void {
  if (p.rush) return;
  const set = unlockedSet();
  for (const a of ACHIEVEMENTS) if (a.check && !set.has(a.id) && a.check(p.save)) unlockAchievement(a.id);
  if (pending.length && !p.toast) {
    const id = pending.shift()!;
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
  set = unlockedSet();
  constructor(readonly game: Game) {}
  update(): void {
    this.t++;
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
    ctx.fillStyle = '#0d0716';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawFrame(ctx, 10, 8, VIEW_W - 20, VIEW_H - 16, `Достижения ${this.set.size}/${ACHIEVEMENTS.length}`);
    const rowsVis = 8;
    const row = Math.floor(this.sel / 2);
    const top = Math.max(0, Math.min(row - 3, Math.ceil(ACHIEVEMENTS.length / 2) - rowsVis));
    ACHIEVEMENTS.forEach((a, i) => {
      const r = Math.floor(i / 2) - top;
      if (r < 0 || r >= rowsVis) return;
      const x = 22 + (i % 2) * 222;
      const y = 26 + r * 26;
      const got = this.set.has(a.id);
      ctx.fillStyle = i === this.sel ? 'rgba(63,224,208,0.15)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(x, y, 214, 24);
      drawText(ctx, got ? '★' : '☆', x + 4, y + 2, { color: got ? UI.sel : '#4a3e5a' });
      const veiled = a.hidden && !got;
      drawText(ctx, veiled ? '???' : a.name, x + 16, y + 2, { color: got ? UI.text : UI.dim });
      const d = veiled ? 'Тайное. Ищи, где не ждут.' : (wrapText(a.desc, 190)[0] ?? '');
      drawText(ctx, d, x + 16, y + 12, { color: got ? UI.teal : '#4a3e5a' });
    });
  }
}
