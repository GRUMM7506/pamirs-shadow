import { EAGLE_NEST_WALL } from './expedition-eagle-nest';
import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import {GLACIER_LEDGE_GATE} from './pamir-glacier-route';
import { CAMP_LEDGE_SEAL_FLAG, LEDGE_CAMP_FACE } from './pamir-camp-route';
import { CLIFF as C } from './varzob-cliff';

// d088/d092 meet at the hatch over the Cliff. The western path and eastern
// shelves have real floors, but the other borders cannot join unfinished rooms.
const [cx,ct,cb]=LEDGE_CAMP_FACE;
const rooms: RoomDef[] = [
  build('v_ledge', 'Карниз', 7, -6, ['001', '111', '101'], {
    piers: [],
    blocks: [
      [0, 28, 8, 33], [0, 43, 7, 50], [20, 43, 29, 50],
      // Stop the new wall above the old f31-to-f28 Bridge jump.
      [10,18,10,24],[19,18,19,27],
      [25, 33, 29, 34], [37, 31, 46, 33], [54, 32, 59, 33],
      [60, 48, 89, 50], [61, 43, 64, 47], [69, 46, 77, 47],
      [78, 37, 89, 47], [88,11,89,14], [86,1,89,5],
    ],
    steps: [
      [11, 18, 46], [8, 14, 43], [13, 20, 40], [9, 15, 37], [12, 24, 34], [7, 14, 31],
      [12, 17, 28], [12, 17, 25], [12, 17, 19],
      [64, 70, 45], [65, 68, 42], [61, 68, 39], [64, 71, 36], [62, 68, 33],
      [61, 68, 30], [67, 74, 27], [63, 70, 24], [69, 76, 21], [73, 79, 18], [77,85,15], [76,81,13], [74,87,11], [75,89,28],
    ],
    pools: [[65, 68, 47]],
    pockets: [[78, 44, 82, 45]],
    openings: [[12,50,17,50],[0,23,0,27],[12,17,17,17],[89,23,89,27],[cx,ct,cx,cb]],
  }, [
    {type:'gate',x:cx,y:ct,h:cb-ct+1,flag:CAMP_LEDGE_SEAL_FLAG,style:'stone',concealedCampSeal:true},
    {type:'gate',x:89,y:23,h:5,flag:GLACIER_LEDGE_GATE,style:'shutter'},
    { type: 'gate', x:12,y:17,w:6,h:1,flag:EAGLE_NEST_WALL,style:'shutter' },
    { type: 'gate', x: 12, y: 50, w: 6, h: 1, flag: C.crossing, style: 'shutter' },
    { type: 'gate', x: 0, y: 23, h: 5, flag: C.crossing, style: 'bars' },
    { type:'sign',x:12,y:30,dir:'up',wall:true,
      text:'Над скобами люк к Гнезду. Между настилами — высокий уступ и насечки слева.',
      textTg:'Даричаи Лона болои чангакҳост. Байни тахтаҳо рафи баланду нишонаҳои чап ҳаст.',
      textEn:'The hatch to the Nest is above the braces. The tall gap has handholds on the left.' },
    { type: 'sign', x: 17, y: 45, dir: 'down',
      text: 'Обрыв: держи вниз на досках. К мосту — вверх и налево.',
      textTg: 'Ҷар: поёнро нигоҳ дор. Ба пул: боло ва чап.',
      textEn: 'Cliff: hold Down on the boards. Bridge: up, then left.' },
    { type: 'sign', x: 4, y: 27, dir: 'left', unlessBoss: 'dev',
      text: 'Мост налево. Дев перед рывком выставляет рога вперёд.',
      textTg: 'Пул дар чап. Дев пеш аз ҳамла шохҳояшро ба пеш мебарад.',
      textEn: 'Bridge left. Dev lowers its horns before a charge.' },
    { type: 'sign', x: 4, y: 27, dir: 'left', afterBoss: 'dev',
      text: 'Дев пал. К мосту — налево; к Обрыву — вниз.',
      textTg: 'Дев мағлуб шуд. Пул аз чап; Ҷар дар поён.',
      textEn: 'Dev is defeated. Bridge left; Cliff below.' },
    { type: 'enemy', kind: 'bat', x: 80, y: 29, patrol: 4 },
    { type: 'sign', x: 83, y: 10,
      text: 'Дежурные оставили фонарь у карниза. Дальше скала. Возвращайся по настилам и сворачивай налево.',
      textTg: 'Посбонҳо назди раф чароғ гузоштаанд. Роҳро санг мебандад. Аз тахтаҳо баргард ва ба чап гард.',
      textEn: 'The watch left a lamp on the ledge. Solid rock ahead. Return down the boards and turn left.' },
    // The old secret:v_ledge:28,13 describes a passage to Camp, not this purse.
    ...cache('v_ledge:drip-recess', 78, 45, 5, 24),
  ], {
    zone: 'varzob', sceneryDensity: 0, platformRating: 5,
    decorations: [
      { kind: 'rock', x: 6, y: 28 }, { kind: 'stalactite', x: 5, y: 17 },
      { kind: 'cairn', x: 43, y: 31 }, { kind: 'rock', x: 72, y: 46 },
      { kind: 'stalactite', x: 74, y: 0 },
    ],
    note: 'Закреплённый настил ведёт на Карниз. Обратно — вниз сквозь доски; мост Дева слева.',
  }),
];

export const ledge=rooms.map(room=>({...room,rows:room.rows.map((r,y)=>y>=ct&&y<=cb?r.slice(0,cx)+'?':r)}));
