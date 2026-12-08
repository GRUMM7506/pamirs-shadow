/**
 * Откуда игра берёт сюжет при запуске (каждый следующий слой ложится поверх предыдущего):
 *   1. встроенный — `game/lore.ts`, `game/quests.ts`, комнаты;
 *   2. набор из сборки — `story/story.json` (пустой, пока автор сюжета не положит туда свой файл);
 *   3. набор на этом устройстве — из редактора (кнопка «Играть с этим сюжетом»);
 *      с `?story=draft` — черновик редактора (предпросмотр), с `?story=off` — без наборов устройства.
 */
import shipped from './story.json';
import { applyPack, packSize, readPack, type Issue, type StoryPack } from './pack';

export const STORY_KEY = 'pamir_shadow_story';
export const DRAFT_KEY = 'pamir_shadow_story_draft';

export interface ActiveStory {
  title: string;
  author: string;
  /** build — из сборки, device — набор на устройстве, draft — черновик редактора. */
  source: 'build' | 'device' | 'draft';
}
/** Какие наборы сейчас действуют (для титульного экрана и отладки). */
export const activeStories: ActiveStory[] = [];
/** Замечания последней загрузки (ошибочный набор не применяется — причина здесь). */
export const storyIssues: Issue[] = [];

function use(raw: unknown, source: ActiveStory['source']): void {
  const p: StoryPack | null = readPack(raw);
  if (!p || packSize(p) === 0) return;
  const issues = applyPack(p);
  storyIssues.push(...issues);
  if (issues.some((i) => i.level === 'error')) {
    console.warn(`Набор сюжета (${source}) не применён:`, issues.filter((i) => i.level === 'error'));
    return;
  }
  activeStories.push({ title: p.title || 'Без названия', author: p.author, source });
}

function stored(key: string): unknown {
  try {
    const t = localStorage.getItem(key);
    return t ? (JSON.parse(t) as unknown) : null;
  } catch {
    return null;
  }
}

/** Вызывается один раз, до создания игры: дальше данные сюжета уже не меняются. */
export function loadStory(search = typeof location === 'undefined' ? '' : location.search): void {
  use(shipped, 'build');
  const mode = new URLSearchParams(search).get('story');
  if (mode === 'off') return;
  if (mode === 'draft') use(stored(DRAFT_KEY), 'draft');
  else use(stored(STORY_KEY), 'device');
}
