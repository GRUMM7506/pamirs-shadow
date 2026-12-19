import { build, cache } from './expedition-build';
import { THRESHOLD, YARD_BELL_GATE } from './panjakent-threshold';

export const YARD = { pedal: [75,21], keeper:[68,27], gateX:68, cache:'r_threshold_yard:under-ledger' } as const;

export const yard = build('r_threshold_yard', 'Двор порога', -23, -3, ['111','001','011'], {
  piers: [],
  blocks: [
    [0,16,59,16], [60,17,60,33], [30,34,59,34], [30,34,30,50],
    [67,28,89,33], [66,20,69,22], [1,14,62,15], [1,11,15,13],
    [42,1,42,4], [47,1,47,4],
    [31,45,89,49], [69,34,89,35],
  ],
  steps: [
    [78,83,25], [71,77,22], [66,72,19], [63,68,16],
    [39,48,11], [43,46,8], [61,66,31], [64,68,34],
    [65,70,37], [69,75,40], [74,81,43],
  ],
  pockets: [[7,9,10,10]],
  water: [[43,0,46,4]],
  openings: [[89,23,89,27], [43,0,46,0]],
}, [
  { type:'gate', x:YARD.gateX, y:23, h:5, flag:THRESHOLD.lifted, style:'bars' },
  { type:'gate', x:43, y:1, w:4, h:1, flag:YARD_BELL_GATE, style:'shutter' },
  { type:'threshold', x:YARD.pedal[0], y:YARD.pedal[1], weight:true },
  { type:'threshold', x:YARD.keeper[0], y:YARD.keeper[1] },
  { type:'sign', x:85, y:27, unlessFlag:THRESHOLD.lifted, dir:'up',
    text:'Сначала запрыгни на настил, потом на медную педаль. Стой на ней, пока створка не поднимется.',
    textTg:'Аввал ба тахта, сипас ба педали мисин ҷаҳ. То боло рафтани дар дар он ҷо биист.',
    textEn:'Jump to the board and then onto the copper pedal. Stay there until the door rises.' },
  { type:'sign', x:41, y:13, afterFlag:THRESHOLD.witnessed, afterBoss:'nahang',
    text:'Затвор к колоколу открыт. С двух настилов поднимись к воде и плыви вверх.',
    textTg:'Затвори роҳ ба занг боз аст. Аз ду тахта ба об баро ва ба боло шино кун.',
    textEn:'The bell sluice is open. Climb the two boards to the water, then swim up.' },
  { type:'sign', x:73, y:44, wall:true,
    text:'Дорога к колоннам ещё за камнем. Обратно к смотрителю — по настилам.',
    textTg:'Роҳи сутунҳо ҳоло пушти санг аст. Аз тахтаҳо ба назди посбон баргард.',
    textEn:'The road to the pillars is still behind stone. Follow the boards back to the watchkeeper.' },
  ...cache(YARD.cache,7,10,4,26),
], { zone:'ruins', dark:0.16, sceneryDensity:0.06, platformRating:5,
  note:'Двор с двумя действиями: удержи медную педаль, затем выслушай смотрителя. Будущие внутренние проходы остаются за кладкой.' });
