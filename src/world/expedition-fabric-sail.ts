import { TILE } from '../config';
import { build } from './expedition-build';
import { shelterSailUnlocked, stoneShelterCheckpoint, STONE_SHELTER_ROOM, STONE_SHELTER_SAIL_GATE } from './expedition-stone-shelter';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const FABRIC_SAIL_ROOM = 'p_sail';
export const FABRIC_SAIL_MASK = ['1111000', '0001000', '0001000', '0001111'] as const;
export const FABRIC_SAIL_LAYOUT = {
  shelter: [0, 6, 10], whistle: [193, 196, 67], bowl: [209, 57, 61],
  launch: [60, 10], catch: [61, 70, 16], landing: [71, 9], bend: [106, 63],
} as const;

export function isAuthoredFabricSail(r: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return r.id === FABRIC_SAIL_ROOM && r.w === 7 && r.h === 4 &&
    r.footprint?.join('/') === FABRIC_SAIL_MASK.join('/');
}

export function fabricSailCheckpoint(save: Parameters<typeof stoneShelterCheckpoint>[0]): string {
  const upstream = stoneShelterCheckpoint(save);
  return upstream === STONE_SHELTER_ROOM && shelterSailUnlocked(save) ? FABRIC_SAIL_ROOM : upstream;
}

export function fabricSailGust(time: number): number {
  return .48 * Math.sin(2 * Math.PI * time / 280);
}

export function fabricSailWind(x: number, y: number, time: number): number {
  // The mast's rock baffle shields the take-off shelf and the west recovery brace.
  return x >= 60*TILE && x < 72*TILE && y >= 3*TILE && y < (x<63*TILE ? 7 : 12)*TILE
    ? fabricSailGust(time) : 0;
}

type Box = [number, number, number, number];
type Span = [number, number, number];
const a = FABRIC_SAIL_LAYOUT;
const cuts: readonly Box[] = [
  [1,5,22,10], [19,4,42,11], [39,3,55,9], [52,4,61,9],
  [61,2,71,15], [70,3,97,8], [94,5,113,13],
  [101,6,114,56], [101,53,126,62], [121,55,149,65],
  [145,53,174,64], [170,54,193,63], [189,56,202,66],
];
const dryReturn: readonly Span[] = [
  [61,63,13],
  [105,111,17], [106,114,21], [105,111,25], [106,114,29],
  [105,111,33], [106,114,37], [105,111,41], [106,114,45],
  [105,111,49], [106,114,53], [105,111,57], [106,115,60],
];

function solidStone(): Box[] {
  const result: Box[] = [];
  for (let y = 1; y < FABRIC_SAIL_MASK.length * CELL_H - 1; y++) {
    const row = FABRIC_SAIL_MASK[Math.floor(y / CELL_H)]!;
    const stone = (x: number) => row[Math.floor(x / CELL_W)] === '1' &&
      !cuts.some(([l,t,r,b]) => x >= l && x <= r && y >= t && y <= b);
    for (let x = 1; x < FABRIC_SAIL_MASK[0].length * CELL_W - 1;) {
      if (!stone(x)) { x++; continue; }
      const start = x++;
      while (stone(x) && x < FABRIC_SAIL_MASK[0].length * CELL_W - 1) x++;
      result.push([start,y,x-1,y]);
    }
  }
  return result;
}

export function makeFabricSail(shelterLink = false, whistleLink = false): RoomDef {
  const openings: Box[] = [];
  const ents: EntDef[] = [
    {type:'start',x:4,y:10},
    {type:'sign',x:54,y:9,wall:true,
      text:'У мачты жди, пока кошма вытянется вправо. Прыгни, потом дай рывок к светлой кромке. Складка внизу ловит промах.',
      textTg:'Назди сутун мунтазир шав, ки намад ба рост кашида шавад. Ҷаҳ, баъд ба лабаи равшан ҷаст зан. Чини поён туро медорад.',
      textEn:'Wait by the mast until the felt streams right. Jump, then dash for the pale lip. The fold below catches a miss.'},
    {type:'fabricSail',x:a.launch[0]-1,y:a.launch[1],part:'mast'},
    {type:'fabricSail',x:a.catch[0],y:a.catch[2],part:'fold'},
    {type:'fabricSail',x:a.landing[0],y:a.landing[1],part:'lip'},
    {type:'sign',x:66,y:15,wall:true,
      text:'Здесь тихо. К мачте возвращайся по короткому подхвату слева.',
      textTg:'Ин ҷо ором аст. Ба сутун аз рафи кӯтоҳи чап баргард.',
      textEn:'No wind down here. Take the short left brace back to the mast.'},
    {type:'sign',x:105,y:62,wall:true,
      text:'По боковым скобам вверх к мачте. Для спуска держись свободной левой стороны. Под каменной дугой путь идёт вправо.',
      textTg:'Рафҳои канорӣ ба сутун мебаранд. Барои фуромадан аз тарафи холии чап рав. Зери камонаки сангин роҳ ба рост меравад.',
      textEn:'The side braces lead back to the mast; drop down on their open left. The path goes right under the arch.'},
    {type:'sign',x:189,y:63,wall:true,
      text:whistleLink?'Свисток смены под люком. На обратном пути подхвати боковую кромку.':'Люк пока закрыт породой. Назад можно по скобам вдоль стены.',
      textTg:whistleLink?'Ҳуштаки навбат зери дарича аст. Ҳангоми бозгашт аз лабаи паҳлӯ истифода бар.':'Даричаро ҳоло санг бастааст. Аз рафҳои канорӣ баргаштан мумкин.',
      textEn:whistleLink?'The Shift Whistle is under the hatch. Catch its side lip on the way back.':'The hatch is still sealed by rock. Return on the wall braces.'},
  ];
  if (shelterLink) {
    const [x,t,b] = a.shelter;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:STONE_SHELTER_SAIL_GATE,style:'shutter'});
  }
  if (whistleLink) {
    const [l,r,y] = a.whistle;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:STONE_SHELTER_SAIL_GATE,style:'shutter'});
  }
  return build(FABRIC_SAIL_ROOM,'Парус из кошмы',11,-22,[...FABRIC_SAIL_MASK],{
    piers:[], sealBoundaries:true, openings,
    blocks:[...solidStone(),[56,10,60,15],[71,9,96,15],[189,64,192,66],[197,64,202,66]],
    steps:dryReturn.map(s=>[...s]),
  },ents,{
    zone:'pamir',indoor:false,wind:.48,sceneryDensity:.018,platformRating:7,puzzleRating:2,
    note:'Кошма над сухой складкой; под настилом путь вниз и скобы для обратного подъёма.',
  });
}
