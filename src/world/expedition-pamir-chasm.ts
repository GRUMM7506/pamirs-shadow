import { build } from './expedition-build';
import { RELIEF_DONE_FLAG } from './expedition-relief-winch';
import { RELIEF_SHELTER_ROOM, reliefShelterCheckpoint } from './expedition-relief-shelter';
import { PAMIR_RETURN } from './pamir-return';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const PAMIR_CHASM_ROOM = 'p_bridge';
export const PAMIR_CHASM_MASK = ['001', '111'] as const;
export const PAMIR_CHASM_PEAK_GATE = `all:${RELIEF_DONE_FLAG},${PAMIR_RETURN.sent},ab:hook`;
export const PAMIR_CHASM_LAYOUT = {
  start: [87, 10],
  shelter: [89, 6, 10],
  camp: [0, 23, 27],
  peak: [73, 76, 0],
  floor: [64, 84, 31],
  launch: [66.5, 24],
  lookout: [72.5, 9],
  rings: [[68,18],[71,12],[74,6]],
  returnRings: [[80,13],[83,8]],
} as const;

export function isAuthoredPamirChasm(r: Pick<RoomDef, 'id' | 'w' | 'h' | 'footprint'>): boolean {
  return r.id === PAMIR_CHASM_ROOM && r.w === 3 && r.h === 2 &&
    r.footprint?.join('/') === PAMIR_CHASM_MASK.join('/');
}

export function pamirChasmPeakUnlocked(save: { flags: Record<string,number>; abilities: readonly string[] }): boolean {
  return (save.flags[RELIEF_DONE_FLAG] ?? 0)>0 && (save.flags[PAMIR_RETURN.sent] ?? 0)>0 && save.abilities.includes('hook');
}

export function pamirChasmCheckpoint(save: Parameters<typeof reliefShelterCheckpoint>[0]): string {
  const prior=reliefShelterCheckpoint(save);
  return prior===RELIEF_SHELTER_ROOM ? PAMIR_CHASM_ROOM : prior;
}

type Box = [number, number, number, number];
type Span = [number, number, number];
const a = PAMIR_CHASM_LAYOUT;
export const PAMIR_CHASM_TREADS: readonly Span[] = [
  [63,69,27], [64,73,24], [69,76,9],
  [79,84,28], [79,82,25], [79,82,22], [79,82,19], [79,82,15],
];
const chambers: readonly Box[] = [
  [62,10,76,30],[68,5,76,12],[65,7,71,9],
  [79,6,88,10],[79,7,81,27],[74,16,88,30],[64,18,76,30],
  [55,23,66,30],
];

function stone(camp: boolean, peak: boolean): Box[] {
  const air = [
    ...chambers, ...(camp ? [[1,21,59,27] as Box, [53,23,62,28] as Box] : []),
    ...(peak ? [[71,1,76,5] as Box] : []),
  ];
  const out: Box[] = [];
  for (let y=1; y<2*CELL_H-1; y++) {
    const solid=(x:number)=>PAMIR_CHASM_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1' &&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for (let x=1; x<3*CELL_W-1;) {
      if (!solid(x)) { x++; continue; }
      const l=x++;
      while (x<3*CELL_W-1&&solid(x)) x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}

export function makePamirChasm(shelterLink=false, peakLink=false, campLink=false): RoomDef {
  const openings: Box[] = [];
  const ents: EntDef[] = [
    {type:'start',x:a.start[0],y:a.start[1]},
    ...a.rings.map(([x,y])=>({type:'anchor',x,y})),
    ...a.returnRings.map(([x,y])=>({type:'reliefReturnAnchor',x,y})),
    {type:'sign',x:84,y:10,wall:true,
      text:'Спустись по правым скобам. Подъём по трём кольцам начинается снизу у белой метки.',
      textTg:'Аз чангаҳои рост фуро. Баромад бо се ҳалқа аз нишонаи сафеди поён сар мешавад.',
      textEn:'Take the right braces down. The three-ring climb starts at the pale mark below.'},
    {type:'hint',x:64,y:20,w:5,h:4,need:'hook',
      text:'Поведи Нить вверх-вправо: следующее кольцо видно до первого рывка. Промах ловит сухая полка.',
      textTg:'Риштаро ба боло ва рост бар. Ҳалқаи навбатӣ пеш аз ҷаст намоён аст. Ҳангоми хато рафи хушк туро медорад.',
      textEn:'Aim the Thread up and right. You can see the next ring before the first dash. The dry ledge catches misses.'},
    {type:'sign',x:71,y:8,wall:true,
      text:peakLink?'К Пику нужны две отметки: дозорный спасён, донесение отправлено.':'Верхний настил сухой. Для возврата спустись вниз, затем поднимись по правым скобам.',
      textTg:peakLink?'Барои Қулла ду нишона лозим: посбон наҷот ёфт, гузориш фиристода шуд.':'Тахтафарши боло хушк аст. Барои бозгашт фуро, баъд аз чангаҳои рост боло баро.',
      textEn:peakLink?'Two proofs for the Peak: the watchman rescued and the report sent.':'The upper deck is dry. Drop back down, then climb the braces on the right.'},
  ];
  if(shelterLink){const [x,t,b]=a.shelter;openings.push([x,t,x,b]);}
  if(campLink){
    const [x,t,b]=a.camp;openings.push([x,t,x,b]);
    // The optional early camp must not lead behind the watch's relief and report gates.
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_CHASM_PEAK_GATE,style:'shutter'});
  }
  if(peakLink){
    const [l,r,y]=a.peak;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_CHASM_PEAK_GATE,style:'shutter'});
  }
  return build(PAMIR_CHASM_ROOM,'Пропасть',12,-8,[...PAMIR_CHASM_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...stone(campLink,peakLink),[83,11,88,15]],
    steps:[...PAMIR_CHASM_TREADS.map(t=>[...t] as Span),...(peakLink?[[73,76,4]] as Span[]:[])],
  },ents,{
    zone:'pamir',wind:0,sceneryDensity:.015,platformRating:7,puzzleRating:2,
    note:'Три кольца над сухой нижней полкой. Обратный подъём ведёт по правым скобам.',
  });
}
