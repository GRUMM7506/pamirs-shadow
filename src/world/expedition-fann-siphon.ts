import { build } from './expedition-build';
import { FANN_SIPHON_MASK, FANN_SIPHON_ROOM, SIPHON_PHASE, FANN_SIPHON_GATE } from './fann-siphon';
import {FANN_PIPE_GATE,FANN_PIPE_LAYOUT as P} from './fann-pipe';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];

export const SIPHON_LAYOUT = {
  roof: [133, 136, 0],
  catch: [131, 138, 5],
  east: { water: [104, 10, 120, 14], roof: [108, 3, 116, 11], jet: [106, 12, 13, 3] },
  west: { water: [65, 10, 79, 14], roof: [69, 3, 75, 11], jet: [67, 12, 11, 3] },
  beak: [80, 103, 10],
  bellows: [0, 6, 10],
  stonePipe: [13, 16, 50],
} as const;
const s = SIPHON_LAYOUT;
export function makeFannSiphon(pipeLink=false):RoomDef{
  const [l,r,y]=P.siphon,[a,z,g]=P.intake,[,,deck]=P.intakeDeck;
  const pipeOpenings:Box[]=pipeLink?[[...P.siphonShaft],[...P.siphonElbow],[...P.siphonThroat],[...P.siphonAirPassage]]:[];
  const pipeWater:Box[]=pipeLink?[[a,g+1,z,26],[...P.siphonElbow],[...P.siphonThroat],[...P.siphonAirPassage]]:[];
  const pipeGates:EntDef[]=pipeLink?[
    {type:'gate',x:a,y:g,w:z-a+1,h:1,style:'stone',flag:FANN_PIPE_GATE},
    {type:'gate',x:l,y,w:r-l+1,h:1,style:'stone',flag:FANN_PIPE_GATE},
  ]:[];
  const room=build(FANN_SIPHON_ROOM, 'Сифон с двумя горлами', -23, 25, [...FANN_SIPHON_MASK], {
  sealBoundaries: true,
  piers: [],
  blocks: [
    [1, 1, 132, 2], [137, 1, 178, 2],
    [139, 3, 178, 16],
    [1, 3, 11, 6], [12, 3, 24, 5], [25, 3, 36, 6], [37, 3, 48, 5],
    [1, 11, 18, 16], [19, 12, 34, 16], [35, 11, 47, 16], [48, 10, 48, 16],
    [49, 10, 64, 16],
    [80, 10, 103, 16], [121, 11, 138, 16], [5, 15, 138, 16],
    [...s.east.roof], [...s.west.roof], [91, 3, 96, 5],
    [1, 17, 29, 49], [150, 17, 178, 33], [30, 34, 58, 49],
  ],
  steps: [[...s.catch], [127, 132, 8]],
  openings: [[s.roof[0], 0, s.roof[1], 0], [s.bellows[0],s.bellows[1],s.bellows[0],s.bellows[2]],...pipeOpenings],
  water: [[...s.east.water], [...s.west.water],...pipeWater],
  bells:pipeLink?[[...P.siphonAir]]:[],
}, [
  { type: 'start', x: 134, y: 4 },
  { type: 'gate', x: s.roof[0], y: 0, w: 4, h: 1, flag: FANN_SIPHON_GATE, style: 'stone' },
  { type: 'gate', x: s.bellows[0], y: s.bellows[1], w: 1, h: s.bellows[2] - s.bellows[1] + 1, flag: FANN_SIPHON_GATE, style: 'stone' },
  { type: 'sign', x: 26, y: 11, wall: true,
    text: 'Труба слева идёт к мехам. Не трогай запор водослива: при полном баке сначала спусти воздух.',
    textTg: 'Қубури чап ба дам меравад. Ҳангоми пур будани бак аввал ҳаворо барор, баъд обпартоиро кушо.',
    textEn: 'The pipe on the left leads to the bellows. When the tank is full, bleed the air before opening the drain.' },
  { type: 'sign', x: 123, y: 10, wall: true,
    text: 'Пузыри идут налево — ныряй под камень. Пошли обратно — всплыви у этой полки. Сухой клюв между горлами — передышка.',
    textTg: 'Ҳубобҳо ба чап раванд, зери санг ғӯта зан. Баргарданд, назди ин раф ба рӯйи об баро. Минқори хушки байни ду гулӯ ҷойи дамгирист.',
    textEn: 'Bubbles going left? Dive beneath the rock. If they turn back, surface at this bank. Catch your breath on the dry beak between the throats.' },
  { type: 'current', x: s.east.jet[0], y: s.east.jet[1], w: s.east.jet[2], h: s.east.jet[3], flow: -4.6, readable: true, period: SIPHON_PHASE },
  { type: 'sign', x: 91, y: 9, wall: true,
    text: 'Здесь можно отдышаться. Посмотри на следующее горло: оно работает вразнобой с первым. Жди, пока пузыри потянет к нужному берегу.',
    textTg: 'Дар ин ҷо дам гирифтан мумкин. Ба гулӯи дуюм нигоҳ кун: бо якум ҳамзамон намегардад. Интизор шав, ки ҳубобҳо ба соҳили даркорӣ раванд.',
    textEn: 'You can breathe here. Look at the next throat: it runs opposite the first. Wait for the bubbles to point towards the bank you want.' },
  { type: 'current', x: s.west.jet[0], y: s.west.jet[1], w: s.west.jet[2], h: s.west.jet[3], flow: 4.6, readable: true, period: SIPHON_PHASE },
  { type: 'sign', x: 52, y: 9, wall: true,
    text: 'Щуп цел: вода достаёт только до нижней черты. Надпись мастера: «Не поднимайте общий затвор, пока люди ещё внизу». К мехам иди вдоль трубы налево. Назад — через сухой клюв.',
    textTg: 'Мила солим аст: об фақат то хатти поён мерасад. Навиштаи усто: «То одамон дар поёнанд, даричаи асосиро накушоед». Аз назди қубур ба чап ба сӯи дам рав. Бозгашт аз минқори хушк аст.',
    textEn: 'The gauge is intact; water only reaches the lower mark. A mason wrote: “Do not raise the main sluice with people still below.” Follow the pipe left to the bellows. Return via the dry beak.' },
  ...pipeGates,
], { zone: 'caves', indoor: true, dark: .50, sceneryDensity: .012, platformRating: 5,
  note: 'Под двумя каменными горлами меняется струя. Между ними сухая полка; на дальней стенке старая отметка воды.',
});

if(pipeLink){
  // Keep the old dry walkway. Only a deliberate fresh drop opens the spur.
  const row=room.rows[deck]!;
  room.rows[deck]=row.slice(0,a)+'='.repeat(z-a+1)+row.slice(z+1);
  // At the true water surface a native Swim jump peaks just below f12.
  // The extra one-way f13 catches that leap, allowing a simple hop home.
  const catchRow=room.rows[P.intakeCatch[2]]!;
  room.rows[P.intakeCatch[2]]=catchRow.slice(0,a)+'='.repeat(z-a+1)+catchRow.slice(z+1);
  // The bell's shell must leave a genuine two-tile underwater approach.
  const lip=room.rows[47]!;
  room.rows[47]=lip.slice(0,17)+'~'+lip.slice(18);
}
return room;
}

export const fannSiphon=makeFannSiphon();
