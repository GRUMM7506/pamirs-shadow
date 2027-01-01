import { build, cache } from './expedition-build';
import { NAHANG_ROUTE } from './expedition-nahang';
import { THRESHOLD } from './panjakent-threshold';

export const STAIR_CACHE = 'r_stair:under-eave';

export const stair = build(
  'r_stair', 'Ступени', -18, -4, ['10', '11', '01', '01'], {
    piers: [],
    // The main rise is built into fired brick and rammed earth. The small
    // inspection well below the walkway has a short escape stair of its own.
    blocks: [
      [29, 0, 29, 16], [30, 17, 59, 17], [30, 34, 30, 67], [31, 34, 33, 66],
      [1, 11, 14, 33], [14, 14, 20, 33], [20, 17, 25, 33],
      [25, 20, 33, 33], [34,28,39,66], [50,28,59,66], [40,63,42,66], [47,63,49,66],
      [40, 22, 46, 25], [46, 25, 52, 27],
      [55, 22, 59, 22], [56, 23, 57, 24], [59, 19, 59, 22], [53, 18, 58, 18],
    ],
    steps: [[34, 39, 20], [34, 38, 25], [38, 39, 22], [47, 54, 22], [40,45,28], [43,46,62]],
    pockets: [[55, 20, 58, 21]], // coincides with the secret curtain, not the entry pool
    water: [[53, 25, 59, 27], [58, 23, 59, 24]],
    openings: [[59, 23, 59, 27], [0, 6, 0, 10], [43,67,46,67]],
  },
  [
    { type: 'gate', x: 59, y: 23, h: 5, flag: NAHANG_ROUTE, style: 'bars' },
    { type:'gate', x:43, y:65, w:4, h:1, flag:THRESHOLD.witnessed, style:'shutter' },
    { type:'platform', x:41, y:61, w:4, dy:-31, period:480, suspended:true },
    { type: 'sign', x: 50, y: 24, dir: 'left',
      text: 'Вынырни и прыгни к кирпичному уступу. К западной башне ведёт лестница.',
      textTg: 'Ба рӯи об баро ва ба рафи хиштин ҷаҳ. Зина ба бурҷи ғарбӣ мебарад.',
      textEn: 'Surface, then jump onto the brick ledge. The stairs lead to the west tower.' },
    { type: 'sign', x: 36, y: 27, wall: true,
      text: 'Под настилом спуск к залу. У нижнего люка нужно свидетельство смотрителя. Обратно поднимет люлька.',
      textTg: 'Аз зери тахтаҳо ба толор фуро. Даричаи поён шаҳодати посбон мехоҳад. Бо сабад баргард.',
      textEn: 'Drop through the boards for the Hall. The lower hatch needs the watchkeeper’s testimony. Ride the cradle back up.' },
    { type: 'enemy', kind: 'crawler', x: 7, y: 10, patrol: 2.5 },
    { type: 'sign', x: 3, y: 10,
      text: '«Покинут без потерь». Под табличкой видны следы соскобленных имён. За проёмом — Дозорная башня.',
      textTg: '«Бе талафот тарк шуд». Зери лавҳа осори номҳои тарошида мондааст. Аз паси даромадгоҳ Бурҷи дидбонӣ аст.',
      textEn: '“Abandoned without loss.” Scraped-out names still mark the clay. The Watchtower is through the opening.' },
    ...cache(STAIR_CACHE, 55, 21, 4, 28),
  ],
  {
    zone: 'ruins', dark: 0.18, sceneryDensity: 0.07, platformRating: 5,
    note: 'Нижний шов с Подводным ходом требует победы над Наҳангом. Под башней осталась стёртая вратная надпись.',
  },
);
