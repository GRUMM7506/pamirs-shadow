import type {EntDef,RoomDef} from './room';

/**
 * Необязательные испытания в прежних комнатах Тугая. Каждое занимает камень или тупик, который уже был
 * в силуэте комнаты: наружные стыки, старые опоры, предметы и ключи не сдвинуты.
 */
export type TugaiReworkPart='edge'|'reeds'|'poplars'|'nest'|'willow'|'lookout';
export type Tile4=readonly [left:number,top:number,right:number,bottom:number];
export type Tread=readonly [left:number,right:number,row:number];
type Cut={air?:readonly Tile4[];wet?:readonly Tile4[];rock?:readonly Tile4[];spikes?:readonly Tile4[];
  plug?:readonly Tile4[];treads?:readonly Tread[]};

export const TUGAI_REWORK_ROOMS:Readonly<Record<TugaiReworkPart,string>>={
  edge:'t_edge',reeds:'t_reeds',poplars:'t_poplars',nest:'t_nest',willow:'t_willow',lookout:'t_survey_lookout',
};
/** Обычные числовые отметки в прежнем save.flags: формат сохранения не меняется. */
export const tugaiFindFlag=(part:TugaiReworkPart):string=>'design:tugai_'+part+'_find';
export const TUGAI_STUMP_FLAG='design:tugai_nest_stump';
export const TUGAI_FIND_COINS:Readonly<Record<TugaiReworkPart,number>>={
  edge:50,reeds:45,poplars:60,nest:45,willow:60,lookout:50,
};

/** Подмытое логово под сухим берегом. */
export const EDGE_DEN={
  plug:[69,15,71,16],shaft:[69,71],landing:[61,72,24],pit:[73,84,29],lair:[85,88,24],
  find:[87,23],
  /** Гнилые корни: левый край и верх в тайлах, ширина в пикселях. */
  roots:[[75,23,24],[78.75,20,24],[82,23,20]],hold:24,regrow:110,
  rope:[73,84,24],
} as const;

/** Помост большой воды в верхней клетке камышового моря. */
export const REED_LOFT={
  throat:[72,17,78,19],hall:[62,3,85,16],platform:[74,78,6],
  find:[76,5],
  /** Пружинящие ветви: левый край, ширина, верх. */
  limbs:[[73,4,25],[66,4,14]],ripe:42,crack:68,rest:54,
} as const;

/** Ход под корнями туранги. */
export const POPLAR_ROOTWAY={
  mouth:[49,43,55,45],hall:[56,36,117,47],bank:[49,56,46],snags:48,
  isles:[[72,75,45],[90,95,45]],shelf:[111,117,40],shelfFoot:[114,117],
  find:[115,39],
  rings:[[61,41],[67,40],[100,41],[106,39]],
  /** Качающиеся корни: ось, верх, длина и полуразмах в тайлах, сдвиг фазы. */
  swings:[[80.5,36,5,2.6,0],[87,36,5,2.6,.5]],period:210,
  bridge:[57,110,45],
} as const;

/** Подпол под нижней ямой с кабаном. */
export const NEST_CELLAR={
  stump:[63,64,44,46],tunnel:[61,47,88,49],step:[63,64,48],find:[86,49],blows:2,
} as const;

/** Омут под ивой. */
export const WILLOW_POOL={
  plug:[14,25,16,26],lip:[14,16,28],well:[14,29,16,34],hall:[3,35,47,48],
  curtain:[23,35,24,42],sill:[33,41,34,48],bell:[48,35,49,43],
  domes:[[18,35,21,36],[27,35,30,36],[38,35,41,36]],
  chamber:[50,35,57,48],shelf:[54,57,39],surface:39,
  find:[56,38],
  flow:[17,36,49,48],lee:[[19.4,35,23,43],[29.4,41,33,49],[43.6,35,48,44]],
  /** Затишье, предупреждение, напор. */
  slack:150,warn:34,surge:100,pull:2.7,
} as const;

/** Птичий ход над верхним створом. */
export const LOOKOUT_CHIMNEY={
  shaft:[52,3,58,18],nest:[44,3,51,7],
  /** Пары веток снизу вверх: левая и правая. */
  pairs:[[[51,22],[58,22]],[[53,19],[57,19]],[[52,16],[57,16]],[[52,13],[57,13]],[[52,10],[57,10]]],
  firm:[1,0,1,1,0],width:2,quietBelow:23,
  find:[46,7],perch:[49,7],
} as const;

const CUTS:Readonly<Record<TugaiReworkPart,Cut>>={
  edge:{
    air:[[69,17,71,20],[61,21,88,23],[72,17,88,23],[73,24,84,28]],
    spikes:[[73,29,84,29]],plug:[EDGE_DEN.plug],treads:[[69,71,18],[69,71,21]],
  },
  reeds:{air:[REED_LOFT.throat,REED_LOFT.hall],rock:[[74,6,78,7]]},
  poplars:{
    air:[POPLAR_ROOTWAY.mouth,POPLAR_ROOTWAY.hall],
    rock:[[56,46,56,48],[72,45,75,48],[90,45,95,48],[111,40,117,41],[114,42,117,48]],
    spikes:[[57,48,71,48],[76,48,89,48],[96,48,113,48]],
  },
  nest:{air:[[63,46,64,46],NEST_CELLAR.tunnel],treads:[NEST_CELLAR.step]},
  willow:{
    plug:[WILLOW_POOL.plug],air:[[14,27,16,27],...WILLOW_POOL.domes,[50,35,57,38]],treads:[WILLOW_POOL.lip],
    wet:[WILLOW_POOL.well,WILLOW_POOL.hall,[48,44,49,48],[50,39,57,48]],
    rock:[WILLOW_POOL.curtain,WILLOW_POOL.sill,[54,39,57,48]],
  },
  lookout:{air:[LOOKOUT_CHIMNEY.shaft,LOOKOUT_CHIMNEY.nest]},
};

export function tugaiReworkPart(room:Pick<RoomDef,'id'>):TugaiReworkPart|undefined{
  return (Object.keys(TUGAI_REWORK_ROOMS) as TugaiReworkPart[]).find(k=>TUGAI_REWORK_ROOMS[k]===room.id);
}
const findAt=(part:TugaiReworkPart):readonly [number,number]=>({
  edge:EDGE_DEN,reeds:REED_LOFT,poplars:POPLAR_ROOTWAY,nest:NEST_CELLAR,willow:WILLOW_POOL,lookout:LOOKOUT_CHIMNEY,
}[part].find);

/** Вырезает испытание в уже построенной комнате. Вызывается самим построителем, поэтому все варианты стыков совпадают. */
export function reworkTugai(room:RoomDef):RoomDef{
  const part=tugaiReworkPart(room);
  if(!part)return room;
  const grid=room.rows.map(r=>[...r]),cut=CUTS[part];
  const fill=([l,t,r,b]:Tile4,ch:string)=>{for(let y=t;y<=b;y++)grid[y]!.fill(ch,l,r+1);};
  // ':' и 'w' — те же воздух и вода, но с задней стенкой: в подземелье не видно неба.
  for(const b of cut.wet??[])fill(b,'w');
  for(const b of cut.air??[])fill(b,':');
  for(const b of cut.rock??[])fill(b,'#');
  for(const b of cut.spikes??[])fill(b,'^');
  for(const b of cut.plug??[])fill(b,'%');
  for(const [l,r,y] of cut.treads??[])fill([l,y,r,y],'=');
  const [x,y]=findAt(part),ents:EntDef[]=[...(room.ents??[]),{type:'tugaiRework',x,y,part}];
  if(part==='poplars'){
    for(const [ax,ay] of POPLAR_ROOTWAY.rings)ents.push({type:'anchor',x:ax,y:ay});
    POPLAR_ROOTWAY.swings.forEach(([sx,sy],index)=>ents.push({type:'tugaiSwingRoot',x:Math.floor(sx),y:sy,index}));
  }
  return {...room,rows:grid.map(r=>r.join('')),ents};
}
