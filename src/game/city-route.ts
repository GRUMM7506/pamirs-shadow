import type { SaveData } from './save';
import { getLang } from '../ui/i18n';

// Each checkpoint uses an existing save fact. Loading a save never advances the story.
// The route bar is independent of optional caches and full-game achievements.
const route = [
  ['c_market', 'У торговцев сложен навес. Найди его рычаг.', (s) => !!s.flags.market_awning],
  ['c_shrine', 'Над Базаром горит знак ветра. Поднимись к нему.', (s) => s.abilities.includes('dash')],
  ['c_teahouse', 'За провалом в Базаре виден свет чайханы «Сомон».', (s) => s.visited.includes('c_teahouse')],
  [
    'c_dispatch_room',
    'Кто-то заперт. Седа за чайханой может найти его дом.',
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
    'Спустись к люльке. За ней звучит терминал 04.',
    (s) => !!s.flags.c_dispatch_done,
  ],
  ['c_last_call', 'Мастер за ставней. Включи привод над мастерской.', (s) => !!s.flags.c_caller_shutter],
  ['c_last_call', 'Спустись под балку и выслушай мастера вывесок.', (s) => !!s.flags.c_caller_met],
  ['c_boss', 'Из Сомона спустись под Площадь. Останови Аждаҳо.', (s) => !!s.flags['boss:serpent']],
  ['c_boss', 'После боя ударь рычаг в западной нише Площади.', (s) => !!s.flags.c_depot_gate],
  ['c_metro', 'Поднимись по лестнице с Площади в заброшенное метро.', (s) => s.visited.includes('c_metro')],
  ['c_depot', 'В метро иди налево. В Депо найди письмо на верхней полке.', (s) => !!s.flags['qi:let_bobo']],
  ['c_teahouse', 'Верни письмо Сафару в Сомон через метро и Базар.', (s) => !!s.flags['talk:q_let_bobo']],
] satisfies [string, string, (s: SaveData) => boolean][];

const translations: [string, string][] = [
  ['Соябони бозорро бо фишанг кушо.', 'Open the market awning with its lever.'],
  ['Нишони бод болои Бозор аст. Ба он баро.', 'Climb to the wind sign above the Bazaar.'],
  ['Бо ҷаҳишу рахна ба чойхонаи «Сомон» гузар.', 'Jump and dash across the Bazaar gap to Somon.'],
  ['Касе дармондааст. Седа паси чойхона хонаашро ёфта метавонад.', 'Someone is trapped. Seda behind the teahouse can trace the call.'],
  ['Дар чорчӯбаи рӯи фарш рахна кун.', 'Dash through the frame on the floor.'],
  ['Релеро фаъол кун ва ба қабулкунак бирас.', 'Start the relay and dash to its receiver.'],
  ['Аз чоҳ боло рав ва занги коммутаторро қабул кун.', 'Climb the shaft and answer the switchboard.'],
  ['Ба поён фаро. Терминали 04 паси гаҳвора занг мезанад.', 'Go down. Terminal 04 is calling across the cradle.'],
  ['Тугмаи болои устохонаро пахш кун.', 'Activate the shutter drive above the workshop.'],
  ['Зери болор фаро ва сухани усторо гӯш кун.', 'Drop below the beam and hear the sign maker.'],
  ['Аз Сомон зери Майдон фаро. Аждаҳоро мағлуб кун.', 'Descend from Somon to the Square. Defeat Azhdaho.'],
  ['Пас аз ҷанг фишанги ғарбии Майдонро бизан.', 'After the fight, strike the western Square lever.'],
  ['Бо зина аз Майдон ба метро баро.', 'Climb the stairs from the Square to the metro.'],
  ['Дар метро ба чап рав. Нома дар рафи Депо аст.', 'Go left through the metro. Find the Depot letter.'],
  ['Номаро аз метрою Бозор ба Сафар баргардон.', 'Return via the metro and Bazaar to Safar.'],
  ['Нома ба Сафар расид. Қисмат анҷом ёфт.', 'Safar has the letter. This section is complete.'],
];

export function cityRoute(s: SaveData) {
  // Older saves and test starts can lack intermediate flags.
  // The metro is also reachable from the bazaar before the call. Early
  // exploration and delivery must never skip the shutter or the fight.
  let step = s.flags.c_depot_gate && s.flags['boss:serpent'] ? route.length : 11;
  while (step > 0 && !route[step - 1][2](s)) step--;
  const next = route[step];
  return {
    step,
    total: route.length,
    room: next?.[0] ?? null,
    text:
      getLang() === 'tg'
        ? translations[step][0]
        : getLang() === 'en'
          ? translations[step][1]
          : (next?.[1] ?? 'Письмо у Сафара. Участок пройден. Можно искать тайники.'),
  };
}
