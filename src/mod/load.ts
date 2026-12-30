/**
 * Откуда игра берёт данные при запуске:
 *   1. встроенная игра — код и данные в `src/`;
 *   2. поверх — набор игры из сборки, `mod/game.json` или `mod/expedition.json` (его пишет редактор; пустой — игра как есть).
 *
 * Только при разработке (`npm run dev`, сервер редактора) работают два переключателя адресной строки:
 *   `?pack=draft` — вместо набора из сборки взять черновик редактора (предпросмотр);
 *   `?pack=off`   — без набора вообще: встроенная игра как есть.
 * В опубликованной игре их нет: игрок видит только то, что лежит в сборке.
 */
import classicPack from './game.json';
import expeditionPack from './expedition.json';
import { atlas, expedition } from '../world/expedition-mode';
import { DRAFT_KEY } from './keys';
import { applyPack, packSize, readPack, type GamePack, type Issue } from './pack';

export interface ActivePack {
  title: string;
  author: string;
  /** build — из сборки, draft — черновик редактора. */
  source: 'build' | 'draft';
}
/** Какой набор сейчас действует (для титульного экрана и отладки). */
export const activeStories: ActivePack[] = [];
/** Замечания последней загрузки (ошибочный набор не применяется — причина здесь). */
export const storyIssues: Issue[] = [];

function use(raw: unknown, source: ActivePack['source']): void {
  let p: GamePack | null = null;
  let issues: Issue[];
  try {
    p = readPack(raw);
    if (!p || packSize(p) === 0) return;
    issues = applyPack(p);
  } catch (e) {
    // кривой набор не должен помешать игре запуститься: что успело примениться — осталось, остальное пропущено
    issues = [{ level: 'error', at: 'набор', text: `сбой при применении: ${e instanceof Error ? e.message : String(e)}` }];
  }
  storyIssues.push(...issues);
  if (!p || issues.some((i) => i.level === 'error')) {
    console.warn(`Набор игры (${source}) не применён:`, issues.filter((i) => i.level === 'error'));
    return;
  }
  activeStories.push({ title: p.title, author: p.author, source });
}

function stored(key: string): unknown {
  try {
    const t = localStorage.getItem(key);
    return t ? (JSON.parse(t) as unknown) : null;
  } catch {
    return null;
  }
}

/**
 * Вызывается один раз, до создания игры: дальше данные уже не меняются.
 * `dev` — только для тестов: в сборке `import.meta.env.DEV` ложно, и ветка с черновиком в неё не попадает.
 */
export function loadPack(search = typeof location === 'undefined' ? '' : location.search, dev = true): void {
  if (import.meta.env.DEV && dev) {
    const mode = new URLSearchParams(search).get('pack');
    if (mode === 'off') return;
    if (mode === 'draft') return use(stored(DRAFT_KEY), 'draft');
  }
  if (!atlas) use(expedition ? expeditionPack : classicPack, 'build');
}
