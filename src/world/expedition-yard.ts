import { LINE_LAYOUT as L, LINE_YARD_GATE } from './line-route';
import type { EntDef,RoomDef } from './room';
import { build, cache } from './expedition-build';
import { THRESHOLD, YARD_BELL_GATE } from './panjakent-threshold';

export const YARD = { pedal: [75,21], keeper:[68,27], gateX:68, courtMouth:43, cache:'r_threshold_yard:under-ledger' } as const;

export function makeYard(lineLink=false):RoomDef {
  const [x,top,bottom]=L.yard.yard, {deck,stone,stop}=L.yardBypass;
  const extra:EntDef[]=lineLink?[{type:'gate',x,y:top,w:1,h:bottom-top+1,flag:LINE_YARD_GATE,style:'stone'}]:[];
  return build('r_threshold_yard', 'Двор порога', -23, -3, ['111','001','011'], {
  piers: [],
  blocks: [
    [0,16,59,16], [60,17,60,33], [30,34,59,34], [30,34,30,50],
    [67,28,89,33], [66,20,69,22], [1,14,62,15], [1,11,15,13],
    [42,1,42,4], [47,1,47,4],
    ...(lineLink ? [[stone[0],stone[2],stone[1],stone[2]],
      ...stop.map(k=>[k,9,k,10])] as [number,number,number,number][] : []),
    [31,45,42,49], [47,45,72,49], [77,45,89,49], [69,34,89,35],
  ],
  steps: [
    ...(lineLink?[[...deck] as [number,number,number]]:[]),
    [78,83,25], [71,77,22], [66,72,19], [63,68,16],
    [39,48,11], [43,46,8], [61,66,31], [64,68,34],
    [65,70,37], [69,75,40], [74,81,43], [73,76,45], [YARD.courtMouth,YARD.courtMouth+3,45],
  ],
  pockets: [[7,9,10,10]],
  water: [[43,0,46,4]],
  openings: [[89,23,89,27], [43,0,46,0], [73,50,76,50], [YARD.courtMouth,50,YARD.courtMouth+3,50],
    ...(lineLink?[[x,top,x,bottom] as [number,number,number,number]]:[])],
}, [
  ...extra,
  { type:'start', x:87, y:27 }, // dry recovery for imported Hall slots without testimony
  { type:'gate', x:YARD.gateX, y:23, h:5, flag:THRESHOLD.lifted, style:'bars' },
  { type:'gate', x:43, y:1, w:4, h:1, flag:YARD_BELL_GATE, style:'shutter' },
  { type:'gate', x:73, y:48, w:4, h:1, flag:THRESHOLD.witnessed, style:'shutter' },
  { type:'gate', x:YARD.courtMouth, y:48, w:4, h:1, flag:THRESHOLD.witnessed, style:'shutter' },
  { type:'sign', x:47, y:44, wall:true, afterFlag:THRESHOLD.witnessed,
    text:'В жилой двор — через доски слева. Колонный зал — через другой люк, восточнее.',
    textTg:'Ба ҳавлии хонаҳо аз тахтаҳои чап фуро. Даричаи Толори сутундор дар шарқ аст.',
    textEn:'Drop through these boards to the homes. The other hatch to the east leads to the Pillared Hall.' },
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
  { type:'sign', x:71, y:44, wall:true, unlessFlag:THRESHOLD.witnessed,
    text:'Колонный зал ниже. До разговора со смотрителем люк закрыт.',
    textTg:'Толори сутундор поён аст. Дарича то суҳбат бо посбон баста мемонад.',
    textEn:'The Pillared Hall lies below. This hatch stays shut until you speak with the watchkeeper.' },
  { type:'sign', x:71, y:44, wall:true, afterFlag:THRESHOLD.witnessed, dir:'down',
    text:'Вниз через короткий настил, к колоннам.',
    textTg:'Аз болои тахтаҳои кӯтоҳ ба поён, ба сӯи сутунҳо фуро.',
    textEn:'Drop through the short boardwalk to the pillars.' },
  ...cache(YARD.cache,7,10,4,26),
], { zone:'ruins', dark:0.16, sceneryDensity:0.06, platformRating:5,
  note:'Двор с двумя действиями: удержи медную педаль, затем выслушай смотрителя. Будущие внутренние проходы остаются за кладкой.' });
}

export const yard=makeYard();
