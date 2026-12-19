import { build } from './expedition-build';
import { NAHANG_ROUTE } from './expedition-nahang';

export const WATCH_CACHE = 'secret:r_watch:1,4';
export const WATCH_PURSE = 'coins:r_watch:1,5';
export const WATCH_VESSEL = 'vessel:r_watch:14,2';

export const watch = build('r_watch', 'Дозорная башня', -20, -4, ['11','10','10','10'], {
  piers: [],
  blocks: [
    [30, 16, 59, 16], [29, 17, 29, 67],
    [18, 11, 59, 12], [30, 13, 59, 15],
    [12, 1, 12, 4], [17, 1, 17, 4],
    [12, 14, 18, 15], [6, 17, 12, 17], [11, 18, 12, 18], [1, 20, 7, 22],
    [16, 23, 17, 26], [16, 26, 21, 27],
    [1, 28, 10, 30], [10, 29, 15, 29],
    [10, 35, 19, 36], [20, 38, 29, 39],
    [5, 38, 10, 41], [1, 41, 5, 44], [1, 45, 28, 66],
  ],
  steps: [
    [13, 17, 8], [49, 55, 8], [8, 10, 20], [11, 15, 23],
    [22, 28, 29], [16, 22, 32],
  ],
  pockets: [[25, 36, 28, 37]],
  water: [[13, 0, 16, 4]],
  openings: [[59, 6, 59, 10], [13, 0, 16, 0]],
}, [
  { type: 'gate', x: 13, y: 1, w: 4, h: 1, flag: NAHANG_ROUTE, style: 'shutter' },
  { type: 'fresco', x: 46, y: 10, id: 'ruins_watch' },
  { type: 'vessel', x: 53, y: 7, key: WATCH_VESSEL },
  { type: 'enemy', kind: 'bat', x: 14, y: 31 },
  { type: 'sign', x: 21, y: 10, wall: true,
    text: 'К Потоку: с верхних досок прыгни и плыви вверх. Нижние ступени ведут к заложенному порогу двора.',
    textTg: 'Ба Ҷараён: аз тахтаҳои боло ҷаҳ ва ба боло шино кун. Зинаҳои поён то остонаи хиштбастаи ҳавлӣ мебаранд.',
    textEn: 'For the Current, jump from the high boards, then swim up. The lower stairs lead to the court’s bricked-up threshold.' },
  { type: 'sign', x: 3, y: 40, wall: true,
    text: 'Во дворе порога у противовеса нужны руки. Сейчас между ним и башней ещё стоит кладка.',
    textTg: 'Дар ҳавлӣ барои ҷунбондани санги тарозу ёрӣ лозим. Роҳи байни ҳавлӣ ва бурҷ ҳоло бо хишт баста аст.',
    textEn: 'The threshold court needs a hand with its counterweight. The way from here is still bricked up.' },
  { type: 'secret', key: WATCH_CACHE, x: 25, y: 36, w: 4, h: 2 },
  { type: 'coins', key: WATCH_PURSE, purse: true, x: 27, y: 37, amount: 20 },
], { zone:'ruins', dark:0.2, sceneryDensity:0.07, platformRating:6,
  note:'На безопасной галерее — фреска; ниже — старый дозорный двор. Верхний водосброс ведёт обратно к Потоку после Наҳанга.' });
