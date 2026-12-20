import { TILE } from '../config';
import { build } from './expedition-build';
import {
  PAMIR_CHASM_PEAK_GATE, PAMIR_CHASM_ROOM, pamirChasmCheckpoint, pamirChasmPeakUnlocked,
} from './expedition-pamir-chasm';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const PAMIR_PEAK_ROOM = 'p_peak';
export const PAMIR_PEAK_MASK = ['1111111', '0100010'] as const;
export const PAMIR_PEAK_GATE = PAMIR_CHASM_PEAK_GATE;
export const PAMIR_PEAK_VICTORY = 'all:boss:leopard';
export const PAMIR_PEAK_LAYOUT = {
  start: [174,13], chasm: [163,166,33], camp: [43,46,33], star: [209,6,10],
  entry: [167,181,14], launch: [163,166,31],
  floor: 14, westShutter: 105, eastShutter: 156, gateTop: 6,
  wakeLeft: 108, wakeRight: 153.5, boss: [129,13],
  highLeft: [112,118,10], highRight: [140,147,10],
} as const;

export function isAuthoredPamirPeak(d: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return d.id===PAMIR_PEAK_ROOM&&d.w===7&&d.h===2&&d.footprint?.join('/')===PAMIR_PEAK_MASK.join('/');
}

export function pamirLeopardWon(s: {flags: Record<string,number>; bosses: readonly string[]}): boolean {
  return (s.flags['boss:leopard']??0)>0 || s.bosses.includes('leopard');
}

export function pamirPeakCheckpoint(save: Parameters<typeof pamirChasmCheckpoint>[0]): string {
  const prior=pamirChasmCheckpoint(save);
  return prior===PAMIR_CHASM_ROOM&&pamirChasmPeakUnlocked(save) ? PAMIR_PEAK_ROOM : prior;
}

export function pamirPeakWake(p: {cx:number;bottom:number;onGround:boolean},
    save: Parameters<typeof pamirChasmPeakUnlocked>[0] & Parameters<typeof pamirLeopardWon>[0]): boolean {
  const a=PAMIR_PEAK_LAYOUT;
  return !pamirLeopardWon(save)&&pamirChasmPeakUnlocked(save)&&p.onGround&&
    p.cx>=a.wakeLeft*TILE&&p.cx<=a.wakeRight*TILE&&Math.abs(p.bottom-a.floor*TILE)<=1;
}

export const PAMIR_PEAK_SHOT_BOUNDS = [
  (PAMIR_PEAK_LAYOUT.westShutter+1)*TILE, PAMIR_PEAK_LAYOUT.eastShutter*TILE,
] as const;

export function pamirPeakShotX(x: number, r=3): number {
  const [left,right]=PAMIR_PEAK_SHOT_BOUNDS;
  return Math.max(left+r,Math.min(right-r,x));
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=PAMIR_PEAK_LAYOUT;
const air: readonly Box[] = [
  [106,4,118,13], [115,2,141,13], [139,4,155,13], [152,6,164,13], [163,8,181,13],
];
export const PAMIR_PEAK_TREADS: readonly Span[] = [
  [161,166,17],[162,166,20],[161,166,23],[162,166,26],[161,166,29],[163,166,31],
];
const chasmCut: Box[] = [[159,11,170,32]];
const campCut: Box[] = [[38,6,109,13],[40,11,49,32]];
const starCut: Box[] = [[177,7,196,13],[193,6,208,10]];
const campSteps: Span[] = [[40,49,14],[42,48,17],[41,48,20],[42,48,23],[41,48,26],[42,48,29],[43,46,31]];
const starSteps: Span[] = [[189,194,12]];

function stone(cuts: readonly Box[]): Box[] {
  const r:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>PAMIR_PEAK_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<7*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<7*CELL_W-1&&solid(x))x++;
      r.push([l,y,x-1,y]);
    }
  }
  return r;
}

export function makePamirPeak(chasmLink=false, campLink=false, starLink=false): RoomDef {
  const cuts=[...air,...(chasmLink?chasmCut:[]),...(campLink?campCut:[]),...(starLink?starCut:[])];
  const openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'boss',x:a.boss[0],y:a.boss[1],boss:'leopard'},
    // Plain boss flag denotes a transient arena lock. Durable wins use all:.
    {type:'gate',x:a.eastShutter,y:a.gateTop,h:a.floor-a.gateTop,flag:'boss:leopard',style:'shutter'},
    {type:'sign',x:174,y:13,wall:true,unlessBoss:'leopard',
      text:chasmLink?'За снежной меткой начинается бой. Перед ней можно повернуть назад через нижний люк.':'За снежной меткой начинается бой. Перед ней есть сухой привал.',
      textTg:chasmLink?'Набард паси нишонаи барф сар мешавад. Пеш аз нишона аз даричаи поён баргашта метавонӣ.':'Набард паси нишонаи барф сар мешавад. Пеш аз он ҷои хушки дамгирӣ ҳаст.',
      textEn:chasmLink?'The fight begins past the snow mark. Before crossing it, you can still take the lower hatch back.':'The fight begins past the snow mark. There is a dry rest before it.'},
    {type:'sign',x:173,y:13,wall:true,afterBoss:'leopard',
      text:starLink?'Обсерватория справа. Люк в Пропасть под правой полкой.':chasmLink?'Дух барса отпустил Пик. В Пропасть можно спуститься под правой полкой.':'Дух барса отпустил Пик. На правой полке можно передохнуть.',
      textTg:starLink?'Расадхона дар рост. Даричаи Ҷарӣ зери рафи рост аст.':chasmLink?'Рӯҳи паланг Қулларо раҳо кард. Аз зери рафи рост ба Ҷарӣ фуромадан мумкин аст.':'Рӯҳи паланг Қулларо раҳо кард. Дар рафи рост дам гир.',
      textEn:starLink?'The Observatory is right. The Chasm hatch is beneath the right shelf.':chasmLink?'The Snow Leopard has released the Peak. The right hatch goes back to the Chasm.':'The Snow Leopard has released the Peak. Rest on the right shelf.'},
  ];
  if(chasmLink){
    const [l,r,y]=a.chasm;openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_PEAK_GATE,style:'shutter'});
  }
  if(campLink){
    const [l,r,y]=a.camp;openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_PEAK_VICTORY,style:'bars'});
    ents.push({type:'gate',x:a.westShutter,y:a.gateTop,h:a.floor-a.gateTop,flag:'boss:leopard',style:'shutter'});
  }
  if(starLink){
    const [x,t,b]=a.star;openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_PEAK_VICTORY,style:'shutter'});
  }
  return build(PAMIR_PEAK_ROOM,'Пик',9,-10,[...PAMIR_PEAK_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...stone(cuts),[156,1,156,5],[106,14,158,14],[167,14,181,14]],
    steps:[[...a.highLeft],[...a.highRight],...(chasmLink?[[159,166,14] as Span,...PAMIR_PEAK_TREADS.map(s=>[...s] as Span)]:[]),
      ...(campLink?campSteps:[]),...(starLink?starSteps:[])],
  },ents,{
    zone:'pamir',wind:0,indoor:false,boss:'leopard',music:'boss6',sceneryDensity:.009,platformRating:5,puzzleRating:2,
    note:'Сухой привал отделён от арены; дух барса просыпается только на её снежном настиле.',
  });
}
