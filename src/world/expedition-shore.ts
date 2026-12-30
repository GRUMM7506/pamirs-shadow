import { FLUME_LAYOUT, FLUME_SHORE_GATE } from './flume-route';
import { BEACH_OVERLOOK_CLIFF } from './expedition-beach-overlook';
import { build, cache } from './expedition-build';
import { UPPER_BEACON } from './varzob-cliff';
import type { RoomDef } from './room';
import { refitLake } from './expedition-lake-refit';

// Dry, traversable strand above the flooded lake. The switchbacks keep every
// ascent within an ordinary jump; the broken causeways reward a measured dash.
export const FLUME_SHORE_ROOF=FLUME_LAYOUT.shore.shore;
const shoreTreads: [number,number,number][]=[[43,46,11],[39,42,8],[43,46,5],[43,46,2]];
export function makeShoreStrand(flume=false):RoomDef {
 const [fl,fr,fy]=FLUME_SHORE_ROOF;
 return build('l_shore', 'Берег', -4, -10, ['110','011','001'], {
  piers: [[0,14,11],[23,42,11],[43,47,14],[48,52,17],[53,57,20],
    [58,63,23],[64,89,28],[60,89,50]],
  pits: [[15,22,15]],
  shafts: [[61,28,87,49]],
  steps: [[64,69,25],[61,87,28],[73,76,47],[62,67,31],[69,74,34],[78,84,37],[72,77,40],
    [64,69,43],[69,72,46],[78,85,48],...(flume?shoreTreads:[])],
  blocks: [[1,1,7,4],[28,1,36,4],[49,1,58,5],[85,18,89,22],
    [60,34,62,42],[85,42,89,46]],
  pockets: [[85,43,88,45]],
  openings: [[0,6,0,10],[73,48,76,50],[89,23,89,27],...(flume?[[fl,fy,fr,fy] as [number,number,number,number]]:[])],
}, [
  ...(flume?[{type:'gate', x:fl,y:fy,w:fr-fl+1,h:1,flag:FLUME_SHORE_GATE,style:'shutter'}]:[]),
  { type:'enemy', kind:'crawler', x:36,y:10 },
  // His scheduled lake stop has no samovar; wait on the dry western bank.
  { type:'npc', id:'rafik', x:8,y:10, expeditionLetterPlacement:true },
  { type:'enemy', kind:'bat', x:76,y:35 },
  { type:'sign', x:30,y:10, text:'Деревня — по сухим камням на запад. К водоводу — вниз по ступеням. Вода под настилом глубже, чем кажется.' },
  { type:'sign', x:80,y:27, text:'Верёвка сгнила. Возвращайся по каменным ступеням.' },
  { type:'gate', x:89,y:23,h:5,flag:UPPER_BEACON,style:'bars' },
  { type:'sign', x:86,y:27, unlessFlag:UPPER_BEACON,
    text:'Перевал ждёт сигнала верхнего фонаря. Назад — по ступеням к Отмелям.',
    textTg:'Ағба ишораи чароғи болоро интизор аст. Аз зинаҳо ба обҳои паст баргард.',
    textEn:'The Pass needs the upper beacon signal. Take the stairs back to the Shallows.' },
  { type:'sign', x:86,y:27, dir:'right', afterFlag:UPPER_BEACON,
    text:'Фонарь горит. Перевал — за решёткой справа.',
    textTg:'Чароғ фурӯзон аст. Ағба паси панҷараи рост аст.',
    textEn:'The beacon is lit. The right grille leads to the Pass.' },
  ...cache('l_shore:watermark',86,45,3,35),
], {zone:'lake',platformRating:7,sceneryDensity:0.25,
  note:'Сухой берег и спуск к отмелям.'});
}

// The western and eastern landings are at the same height. Above them a
// sheltered survey trail reaches a cache; below lies a second optional nook.
const cliffs = build('l_cliffs', 'Скалистый берег', -7, -12, ['100','111','111','001'], {
  piers: [[0,18,45],[28,49,45],[59,89,45],[60,89,67]],
  pits: [[19,27,49],[50,58,49]],
  shafts: [[3,9,27,44],[65,45,84,66]],
  steps: [[65,84,45],[10,15,42],[18,23,39],[11,16,36],[4,9,33],
    [11,16,30],[18,23,27],[11,16,24],[4,9,21],[11,16,18],
    [18,23,15],[11,16,12],[4,9,9], [11,16,9],[11,16,6],[11,16,3],
    [66,71,48],[80,84,48],[74,79,51],[67,72,54],[76,82,57],[68,73,60],
    [76,82,63],[66,72,66]],
  blocks: [[3,6,9,9],[1,1,7,5],[21,1,29,7],[32,17,40,24],[51,17,58,27],
    [82,17,89,25],[30,29,38,34],[62,29,70,33],[85,54,89,60]],
  pockets: [[3,7,9,8],[84,57,88,59]],
  openings: [[0,40,0,44],[89,40,89,44],[13,0,16,0]],
}, [
  { type:'gate', x:13,y:0,w:4,h:1,flag:BEACH_OVERLOOK_CLIFF,style:'shutter' },
  { type:'sign', x:16,y:5,wall:true,
    text:'Верхний люк открывается страховочным канатом с Козырька.',
    textTg:'Даричаи боло бо таноби Соябон кушода мешавад.',
    textEn:'The upper hatch opens with the safety rope at the Overlook.' },
  { type:'enemy', kind:'crab', x:43,y:44 },
  { type:'enemy', kind:'bat', x:16,y:32 },
  { type:'sign', x:37,y:44, text:'За разломами — деревня. На узкой полке остановись и снова разбегись. Старый дозорный путь уходит вверх.' },
  ...cache('l_cliffs:survey',4,8,5,45),
  ...cache('l_cliffs:lower',86,59,3,30),
], {zone:'lake',platformRating:8,sceneryDensity:0.2,
  note:'Два разлома и следы старого дозора.'});

// The evacuation lantern is the end of this branch. Its cellar is a short
// optional loop, with closely spaced treads providing an unaided way back.
const village = build('l_village', 'Деревня', -10, -10, ['111','100'], {
  piers: [[0,20,11],[30,48,11],[58,89,11],[0,29,33]],
  pits: [[21,29,16],[49,57,15]],
  shafts: [[10,11,19,31]],
  steps: [[10,19,11],[10,14,14],[15,19,17],[10,14,20],[15,19,23],[10,14,26],
    [15,19,29],[10,19,32]],
  blocks: [[1,1,6,5],[34,1,42,4],[65,1,73,5],[82,1,88,4],
    [1,19,6,27],[23,19,29,27]],
  pockets: [[3,24,10,26]],
  openings: [[0,6,0,10],[89,6,89,10]],
}, [
  { type:'enemy', kind:'crawler', x:40,y:10 },
  { type:'npc', id:'kampir', x:62,y:10, expeditionLetterPlacement:true },
  // An existing false-stone cellar; the old purse and secret stay separate.
  { type:'qitem', id:'let_sogdian', x:7,y:26, concealed:true, expeditionLetterPlacement:true },
  { type:'gate', x:1,y:6,h:5,flag:'l_lantern_lit',style:'shutter' },
  { type:'save', id:'l_village', x:4,y:10 },
  { type:'lever', x:9,y:10, flag:'l_lantern_lit' },
  { type:'sign', x:17,y:10, text:'Журнал Манижи. Последняя лодка ушла до рассвета. Если кто-то придёт за нами, зажгите красный фонарь. Тогда с воды будет видно, куда возвращаться.' },
  { type:'sign', x:76,y:10, text:'Лодок больше нет. К дому смотрительницы — через два обвала. Ударь по пускателю, когда белая стрелка войдёт в зелёную полосу.' },
  ...cache('l_village:cellar',3,26,3,40),
], {zone:'lake',platformRating:7,puzzleRating:4,sceneryDensity:0.2,
  note:'Последняя лодка Манижи. Фонарь над пустой пристанью.'});

export const expeditionShore = (flume=false):RoomDef[] => [makeShoreStrand(flume), refitLake(cliffs), village];
