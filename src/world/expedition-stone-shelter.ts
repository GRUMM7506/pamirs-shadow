import { TILE } from '../config';
import { AVALANCHE_RIBS_ROOM,avalancheRibsCheckpoint } from './expedition-avalanche-ribs';
import { build } from './expedition-build';
import { darkWon } from './fann-dark';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const STONE_SHELTER_ROOM='p_shelter';
export const STONE_SHELTER_RIBS_GATE='ab:swim';
export const STONE_SHELTER_SAIL_GATE='all:boss:dark,ab:double';
export const STONE_SHELTER_LEGACY_MASK=['111','100','110'] as const;
// The thick overhead rock is visual shelter, not a traversable atlas cell.
// Retain its solid raw tiles and old backdrop, but do not claim its top row.
export const STONE_SHELTER_MASK=['000','100','110'] as const;
export const STONE_SHELTER_LAYOUT={
  ribs:[0,23,27], start:[5,27], save:[12,27], ribbon:[18,27], sail:[59,40,44],
} as const;

export function isAuthoredStoneShelter(d:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  const shape=d.footprint?.join('/');
  return d.id===STONE_SHELTER_ROOM&&d.w===3&&d.h===3&&
    (shape===STONE_SHELTER_MASK.join('/')||shape===STONE_SHELTER_LEGACY_MASK.join('/'));
}

export function stoneShelterCheckpoint(save:Parameters<typeof avalancheRibsCheckpoint>[0]):string {
  // Native doorway only needs Swim; a direct historical address would otherwise
  // put an incomplete save behind the much earlier Wheel/Roof shutters.
  const upstream=avalancheRibsCheckpoint(save);
  return upstream===AVALANCHE_RIBS_ROOM ? STONE_SHELTER_ROOM : upstream;
}

/** For both future shutters: older valid boss arrays are still a victory. */
export function shelterSailUnlocked(save:{flags:Record<string,number>;bosses:readonly string[];abilities:readonly string[]}):boolean {
  return darkWon(save.flags,save.bosses)&&save.abilities.includes('double');
}

/** The ribbon shadows and the lower lip sample one phase. The dry nook
 * and all landing corners are still, even when the slope beyond is not. */
export function shelterGust(time:number):number {
  return .20*Math.sin(2*Math.PI*time/320);
}
export function stoneShelterWind(px:number,py:number,time:number):number {
  return px>=42*TILE&&px<59*TILE&&py>=36*TILE&&py<45*TILE ? shelterGust(time):0;
}

type Box=[number,number,number,number];
const a=STONE_SHELTER_LAYOUT;
const chambers:readonly Box[]=[
  [1,20,14,27],[12,18,23,27],[20,20,25,30],
  [24,22,28,33],[27,28,34,36],[30,35,43,39],
  [38,35,50,42],[46,37,56,44],
];

// Three tiles high inside, two at its mouth: the original staircase f37
// above x27..29 is not removed. The old dry floor f40 continues into the nook.
export const SHELTER_REPAIR_NOOK={
  chambers:[[20,37,26,39],[27,38,29,39]] as const,
  art:[20,37],note:[22,39],
} as const;
export function shelterRepairNookMounted(d:RoomDef):boolean{
  return isAuthoredStoneShelter(d)&&
    SHELTER_REPAIR_NOOK.chambers.every(([l,t,r,b])=>Array.from({length:b-t+1},(_,i)=>t+i)
      .every(y=>d.rows[y]?.slice(l,r+1)==='.'.repeat(r-l+1)))&&
    d.rows[40]?.slice(20,30)==='##########'&&
    d.ents?.filter(e=>e.type==='shelterRibbons'&&e.part==='repair-marks').length===1;
}
function stoneFor(sail:boolean,repair:boolean):Box[] {
  const air:readonly (readonly number[])[]=[
    ...chambers,...(sail?[[53,38,58,44]]:[]),
    ...(repair?SHELTER_REPAIR_NOOK.chambers:[]),
  ];
  const stone:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>STONE_SHELTER_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      &&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      stone.push([l,y,x-1,y]);
    }
  }
  return stone;
}

export function makeStoneShelter(ribsLink=false,sailLink=false,repairNook=true):RoomDef {
  const openings:Box[]=[], ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'save',id:STONE_SHELTER_ROOM,x:a.save[0],y:a.save[1]},
    {type:'shelterRibbons',x:a.ribbon[0],y:a.ribbon[1]},
    {type:'sign',x:24,y:33,wall:true,
      text:'Над нишей тихо. Справа, за изломом камня, ленты уже показывают порыв. Обратно поднимайся по уступам слева.',
      textTg:'Дар паноҳгоҳ ором аст. Аз гардиши санг ба рост наворҳо вазиши бодро нишон медиҳанд. Ба қафо аз зинаҳои чап баро.',
      textEn:'The nook is still. Beyond the bend to the right, the ribbons show the gust. Climb the left steps to return.'},
    {type:'sign',x:53,y:44,wall:true,
      text:sailLink?'За щелью — кошма. Когда ветер переменится, её край поднимется.':'Дальше камень. Два снежных уступа видны отсюда, но прямо к ним не пройти.',
      textTg:sailLink?'Паси шикоф намад аст. Бо гардиши бод канораш боло меравад.':'Пеш санг аст. Ду зинаи барфӣ аз ин ҷо намоёнанд, вале роҳи рост нест.',
      textEn:sailLink?'The felt is beyond the crack. Its edge lifts when the wind turns.':'Rock ahead. Both snow ledges are visible, but there is no direct way onto them.'},
  ];
  if(repairNook)ents.push(
    {type:'shelterRibbons',part:'repair-marks',x:SHELTER_REPAIR_NOOK.art[0],y:SHELTER_REPAIR_NOOK.art[1]},
    {type:'sign',x:SHELTER_REPAIR_NOOK.note[0],y:SHELTER_REPAIR_NOOK.note[1],wall:true,
      text:'Красная зарубка — ночь, когда снег запер нас здесь. Выход чистили по очереди. Рукавицы оставили следующей смене.',
      textTg:'Хати сурх ёди шабест, ки барф моро ин ҷо банд кард. Роҳро бо навбат тоза кардем. Дастпӯшакҳоро барои навбати дигар гузоштем.',
      textEn:'The red notch marks the night snow trapped us here. We took turns clearing the way. The mittens are for the next shift.'},
  );
  for(const [connected,[x,t,b],flag] of [
    [ribsLink,a.ribs,STONE_SHELTER_RIBS_GATE],[sailLink,a.sail,STONE_SHELTER_SAIL_GATE],
  ] as const){
    if(!connected)continue;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag,style:'shutter'});
  }
  return build(STONE_SHELTER_ROOM,'Каменный навес',9,-24,[...STONE_SHELTER_MASK],{
    piers:[],sealBoundaries:true,blocks:stoneFor(sailLink,repairNook),openings,
  },ents,{
    zone:'pamir',indoor:false,sceneryDensity:.014,platformRating:3,puzzleRating:1,
    note:'Дорожный самовар и ленты под камнем. На нижней снежной полке слышно ветер.',
  });
}
