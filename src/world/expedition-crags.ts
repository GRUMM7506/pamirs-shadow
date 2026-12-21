import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import { UPPER_BEACON } from './varzob-cliff';

// Two independent links: the dry Spring gallery is open, but the upper
// passage is a real two-sided signal shutter, not an alternate way to
// reach or light the Beacon before its durable flag is set.
export const crags: RoomDef[] = [
  build('v_top', 'Орлиные скалы', 5, -9, ['11','10','11','01'], {
    piers: [[0,15,11], [16,25,11], [26,59,11], [0,59,45]],
    shafts: [[16,11,25,44], [1,34,58,44], [36,45,40,62], [41,46,58,62]],
    blocks: [
      [1,1,8,3], [22,1,28,3], [35,1,45,5], [51,1,58,7],
      // Solid rib beside the braces; a 16px slit above the buttress is not a path.
      [3,36,12,41], [26,34,29,34], [26,35,30,37], [33,34,39,35], [32,39,38,40], [49,34,58,35],
      // Fill below the cache floor, leaving its actual two-tile recess above it.
      [30,46,34,59], [52,56,58,58], [52,61,58,62],
      [30,63,58,67],
    ],
    steps: [
      [12,17,2], [12,18,5], [14,19,8], [16,25,11],
      [20,25,14], [21,25,17], [19,25,20], [21,25,23], [20,25,26],
      [18,25,29], [21,25,32], [19,25,35], [21,25,38], [17,24,41], [17,23,44],
      [36,40,45], [39,46,48], [36,42,51], [39,46,54], [37,43,57], [39,46,60], [48,51,62],
    ],
    pockets: [[52,59,57,60]],
    openings: [[0,6,0,10],[12,0,17,0],[59,40,59,44]],
  }, [
    { type:'gate', x:12, y:0, w:6, h:1, flag:UPPER_BEACON, style:'shutter' },
    { type:'sign', x:4, y:10, dir:'left',
      text:'Горячий ключ — по сухой тропе налево.',
      textTg:'Ба Чашмаи гарм аз пайроҳаи хушки чап рав.',
      textEn:'Follow the dry path left to the Hot Spring.' },
    { type:'sign', x:11, y:10, unlessFlag:UPPER_BEACON,
      text:'Верхний люк ждёт огня. К фонарю иди через Ключ и Канал.',
      textTg:'Даричаи боло мунтазири чароғ аст. Ба чароғ аз Чашма ва Нова рав.',
      textEn:'The upper hatch needs the beacon. Reach it through the Spring and Channel.' },
    { type:'sign', x:11, y:10, dir:'up', afterFlag:UPPER_BEACON,
      text:'К фонарю — вверх через люк. К Ключу — налево.',
      textTg:'Ба чароғ аз дарича боло рав. Ба Чашма ба чап рав.',
      textEn:'Climb through the hatch for the beacon. The Spring is left.' },
    { type:'hint', x:12, y:0, w:6, h:3,
      text:'Для спуска с верхних досок удерживай вниз.',
      textTg:'Барои фуромадан аз тахтаҳои боло поёнро нигоҳ дор.',
      textEn:'Hold Down to descend from the upper boards.' },
    { type:'sign', x:27, y:10, dir:'down',
      text:'К скалам беркута — вниз через деревянный настил.',
      textTg:'Ба сангҳои уқоб аз тахтаҳо фуро.',
      textEn:'Drop through the boards for the eagle terraces.' },
    { type:'sign', x:25, y:44,
      text:'Ключ — вверх по скобам. Услышишь крик беркута — отойди от края.',
      textTg:'Ба Чашма аз чангакҳо баро. Овози уқобро шунавӣ, аз канор дур шав.',
      textEn:'Climb the braces for the Spring. Step back when the eagle cries.' },
    { type:'enemy', kind:'eagle', x:51, y:37 },
    { type:'heart', key:'heart:v_top:13,7', x:55, y:44 },
    { type:'sign', x:57, y:44,
      text:'Восточный проход к Гнезду. Назад к Горячему ключу — по скобам.',
      textTg:'Роҳи шарқӣ ба Лона мебарад. Ба Чашмаи гарм аз чангакҳо баргард.',
      textEn:'East to the Nest. Take the braces back toward the Hot Spring.' },
    { type:'enemy', kind:'hopper', x:40, y:10, patrol:3 },
    ...cache('v_top:watch_sill',52,60,6,26),
  ], {
    zone:'varzob', sceneryDensity:0, platformRating:6,
    decorations:[{kind:'rock',x:9,y:11},{kind:'cairn',x:28,y:45}],
    note:'Фонарь наверху, Горячий ключ на западе. Дальний выступ беркута скрыт за нижними полками.',
  }),
];
