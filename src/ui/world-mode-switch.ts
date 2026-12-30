import type { Lang } from '../game/settings';

export type PlayableWorld = 'classic' | 'expedition';
/** Stable action ID; the visible label always names the destination edition. */
export const WORLD_SWITCH_ITEM = 'Сменить издание';

export function otherWorld(expedition: boolean): PlayableWorld {
  return expedition ? 'classic' : 'expedition';
}

/** Atlas, internal archive maps and other special preview profiles keep their own entry points. */
export function worldSwitchAvailable(atlas: boolean, search: string): boolean {
  const mode = new URLSearchParams(search).get('world');
  return !atlas && (mode === null || mode === '' || mode === 'classic' || mode === 'expedition');
}

const displayParams = {
  hd: /^[0-9]$/,
  lite: /^[01]$/,
  safe: /^\d{1,4}(?:,\d{1,4}){3}$/,
  assets: /^(?:baked|procedural)$/,
  atmos: /^(?:baked|procedural)$/,
  water: /^canvas$/,
  perf: /^[01]$/,
} as const;

/** Navigation, not a migration. Preserve the origin, pathname (including PWA
 * installation scope) and known display parameters only. Never carry direct
 * room/ability overrides, editor packs, or a one-use save-transfer hash. */
export function worldSwitchUrl(href: string, destination: PlayableWorld): string {
  const url = new URL(href);
  const from = url.searchParams;
  const pairs = ['world=' + destination];
  for (const [key, check] of Object.entries(displayParams)) {
    const value = from.get(key);
    if (value !== null && check.test(value)) pairs.push(key + '=' + value);
  }
  // safe=... is consumed by a raw query regex in the existing display code,
  // so keep its validated commas literal rather than escaping them as %2C.
  url.search = '?' + pairs.join('&');
  url.hash = '';
  return url.href;
}

type Text = readonly [ru: string, tg: string, en: string];
const edition: Record<PlayableWorld, { active: Text; action: Text }> = {
  classic: {
    active: ['Classic · исходные сохранения', 'Classic · сабтҳои аслӣ', 'Classic · original saves'],
    action: ['Открыть Classic', 'Ба Classic', 'Open Classic'],
  },
  expedition: {
    active: ['4.0 Экспедиция · отдельные сохранения', '4.0 Экспедитсия · сабтҳои ҷудо', '4.0 Expedition · separate saves'],
    action: ['Открыть 4.0', 'Ба 4.0', 'Open 4.0'],
  },
};

const note: Text = [
  'У каждого издания свои миры. Сохранения останутся на месте.',
  'Ҳар нашр ҷаҳонҳои худро дорад. Сабтҳо дар ҷояшон мемонанд.',
  'Each edition has its own worlds. All your saves stay as they are.',
];
const stay: Text = ['Остаться', 'Дар ҳамин нашр мон', 'Stay here'];

export function worldSwitchWords(expedition: boolean, lang: Lang) {
  const idx = lang === 'ru' ? 0 : lang === 'tg' ? 1 : 2;
  const active = edition[expedition ? 'expedition' : 'classic'];
  const next = edition[otherWorld(expedition)];
  return { active: active.active[idx], action: next.action[idx], note: note[idx], stay: stay[idx] };
}

/** Fixed confirmation rows, above the final entries of the main-menu grid.
 * Keep the default selection on stay; a second explicit input opens the URL. */
export function worldSwitchRow(i: 0 | 1) {
  return { x: 96, y: 137 + i * 37, w: 288, h: 32 };
}
