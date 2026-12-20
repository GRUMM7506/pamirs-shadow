import { RELIEF_DONE_FLAG, RELIEF_WINCH_ROOM, reliefWinchCheckpoint } from './expedition-relief-winch';
import { build } from './expedition-build';
import { CELL_H,CELL_W,type RoomDef,type EntDef } from './room';

export const RELIEF_SHELTER_ROOM='p_relief_shelter';
export const RELIEF_SHELTER_MASK=['11','01','01'] as const;
export const RELIEF_SHELTER_WINCH_GATE=RELIEF_DONE_FLAG;
export const RELIEF_SHELTER_LAYOUT={
  winch:[59,6,10], chasm:[0,6,10], start:[55,10], hatch:[34,40,11],
  stove:[45,25], crystal:[51,25],
} as const;

export function isAuthoredReliefShelter(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===RELIEF_SHELTER_ROOM&&r.w===2&&r.h===3&&r.footprint?.join('/')===RELIEF_SHELTER_MASK.join('/');
}

export function reliefShelterCheckpoint(save:Parameters<typeof reliefWinchCheckpoint>[0]):string {
  const upstream=reliefWinchCheckpoint(save);
  return upstream===RELIEF_WINCH_ROOM&&(save.flags[RELIEF_DONE_FLAG]??0)>0?RELIEF_SHELTER_ROOM:upstream;
}

type Box=[number,number,number,number];
const chambers:readonly Box[]=[
  [1,5,58,10],[34,11,40,24],[35,20,54,25],
];
function shelterStone():Box[] {
  const out:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const row=RELIEF_SHELTER_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!chambers.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<2*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<2*CELL_W-1&&solid(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}

export function makeReliefShelter(winchLink=false,chasmLink=false):RoomDef {
  const a=RELIEF_SHELTER_LAYOUT,openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'rescueShelter',x:a.stove[0],y:a.stove[1]},
    {type:'crystal',x:a.crystal[0],y:a.crystal[1]},
    {type:'sign',x:46,y:10,wall:true,
      text:'Печка под решётчатым настилом. Чтобы спуститься, задержи {down} или нажми {down} + {jump}. На верхнем настиле можно пройти мимо.',
      textTg:'Печка зери тахтаи панҷарадор аст. Барои фуромадан {down}-ро нигоҳ дор ё {down} + {jump} зер кун. Аз болои тахта гузаштан ҳам мумкин.',
      textEn:'The stove is below the grate. Hold {down} or press {down} + {jump} to descend. The upper deck goes straight past.'},
    {type:'sign',x:16,y:10,wall:true,
      text:chasmLink?'Налево к Пропасти. Справа настил к станции.':'Слева сплошная скала. Настил справа возвращает к входу.',
      textTg:chasmLink?'Ба чап, сӯи Ҷарӣ. Тахтаи рост ба истгоҳ мебарад.':'Дар чап санги яклухт аст. Аз тахтаи рост ба даромад баргард.',
      textEn:chasmLink?'The Chasm is left. The right deck returns to the station.':'Solid rock to the left. Take the right deck back to the entrance.'},
  ];
  if(winchLink){
    const [x,t,b]=a.winch;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:RELIEF_SHELTER_WINCH_GATE,style:'shutter'});
  }
  if(chasmLink){
    const [x,t,b]=a.chasm;
    openings.push([x,t,x,b]);
  }
  return build(RELIEF_SHELTER_ROOM,'Укрытие смены',15,-8,[...RELIEF_SHELTER_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:shelterStone(),
    steps:[[...a.hatch],[34,40,14],[34,40,17],[34,40,20],[34,40,23]],
  },ents,{
    zone:'pamir',indoor:true,dark:.1,sceneryDensity:.012,
    note:'Сухой верхний проход и необязательный спуск к печке, дозорному и кристаллу.',
  });
}
