import type { SaveData } from './save';

// Each checkpoint uses an existing save fact. Loading a save never advances the story.
// The route bar is independent of optional caches and full-game achievements.
const route = [
  ['c_market', 'У торговцев сложен навес. Найди его рычаг.', (s) => !!s.flags.market_awning],
  ['c_shrine', 'Над Базаром горит знак ветра. Поднимись к нему.', (s) => s.abilities.includes('dash')],
  ['c_teahouse', 'За провалом в Базаре виден свет чайханы «Сомон».', (s) => s.visited.includes('c_teahouse')],
  [
    'c_dispatch_room',
    'За чайханой дежурит Седа. На табло пропал вызов.',
    (s) => s.visited.includes('c_dispatch_room'),
  ],
  [
    'c_dispatch_practice',
    'У заслонки на полу мерцает рамка. Нужен разгон.',
    (s) => !!s.flags.c_dispatch_dash,
  ],
  [
    'c_dispatch_yard',
    'Во дворе оборвалась связь. Проследи за огоньком реле.',
    (s) => !!s.flags.c_dispatch_signal,
  ],
  [
    'c_dispatch_switch',
    'Над шахтой звонит коммутатор. Найди живой контакт.',
    (s) => !!s.flags.c_dispatch_called,
  ],
  [
    'c_dispatch_window',
    'Из нижнего прохода слышен голос Седы. Ищи люльку.',
    (s) => !!s.flags.c_dispatch_done,
  ],
  ['c_last_call', 'Мастер за ставней. Тяга находится над его будкой.', (s) => !!s.flags.c_caller_shutter],
  ['c_last_call', 'Спустись под балку и выслушай мастера вывесок.', (s) => !!s.flags.c_caller_met],
] satisfies [string, string, (s: SaveData) => boolean][];

export function cityRoute(s: SaveData) {
  // Older saves and test starts can lack intermediate flags.
  let step = route.length;
  while (step > 0 && !route[step - 1][2](s)) step--;
  const next = route[step];
  return {
    step,
    total: route.length,
    room: next?.[0] ?? null,
    text: next?.[1] ?? 'Мастер на связи. Через коммутатор можно вернуться в город.',
  };
}
