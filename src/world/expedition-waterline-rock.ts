import { LAKE_DOOR_GATE, LAKE_DOOR_LAYOUT as D } from './lake-door';
import { build } from './expedition-build';
import { WATER_GAUGE_ROOM, WATER_GAUGE_WEST, waterGaugeCheckpoint } from './expedition-water-gauge';
import { WOOL_LAYOUT, WOOL_WEST_GATE } from './wool-route';
import { STEP_LAYOUT, STEP_ROCK_GATE } from './salt-step-route';
import type { RoomDef } from './room';

export const WATERLINE_ROCK_ROOM='l_rock';
export const WATERLINE_ROCK_MASK=['0001','1111','0001','0001','0001'] as const;
export const WATERLINE_ROCK_LAYOUT={
  gauge:[13,16,33],
  spur:[103,106,0],
  door:[103,106,84],
  step:[13,16,17],
  wool:[119,6,10],
  catch:[11,18,30],
  basin:[48,27,64,32],
  sill:[52,19,57,28],
  oldLine:[40,25,73],
  dryWest:[32,47,27],
  dryEast:[65,101,27],
} as const;

export function isAuthoredWaterlineRock(d:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return d.id===WATERLINE_ROCK_ROOM && d.w===4 && d.h===5 &&
    d.footprint?.join('/')===WATERLINE_ROCK_MASK.join('/');
}

export function waterlineRockCheckpoint(save:Parameters<typeof waterGaugeCheckpoint>[0]):string {
  const upstream=waterGaugeCheckpoint(save);
  return upstream===WATER_GAUGE_ROOM&&(save.flags[WATER_GAUGE_WEST]??0)>0 ? WATERLINE_ROCK_ROOM : upstream;
}

type Box=[number,number,number,number];
const r=WATERLINE_ROCK_LAYOUT;
export function makeWaterlineRock(woolLink=false,stepLink=false,doorLink=false):RoomDef{
  const [x,t,b]=WOOL_LAYOUT.rock.rock;
  const [stLeft,stRight,stRoof]=STEP_LAYOUT.rock.rock,[jl,jr,jt,jb]=STEP_LAYOUT.rock.jambs;
  const shoulder:Box[]=stepLink?[[8,21,12,21],[17,21,39,21]]:[[8,21,39,21]];
  const room=build(WATERLINE_ROCK_ROOM,'Камень с ватерлинией',-32,-13,[...WATERLINE_ROCK_MASK],{
    sealBoundaries:true,piers:[],
    blocks:[
      [90,1,118,17],[1,18,7,32],[8,18,39,20],
      ...shoulder,[40,18,101,19],[102,18,118,32],
      [8,30,10,32],[19,30,24,32],[25,29,31,32],[32,27,47,32],[65,27,101,32],
      [...r.sill],[90,33,118,83],
      ...(stepLink?[[jl,jt,jl,jb],[jr,jt,jr,jb]] as Box[]:[]),
    ],
    steps:[[...r.catch],...(stepLink?STEP_LAYOUT.rock.catchTreads.map((f):[number,number,number]=>[stLeft,stRight,f]):[])],
    openings:[[r.gauge[0],r.gauge[2],r.gauge[1],r.gauge[2]],
      [r.spur[0],r.spur[2],r.spur[1],r.spur[2]],[102,1,109,26],
      ...(woolLink?[[x,t,x,b],[...WOOL_LAYOUT.rock.collar]] as Box[]:[]),
      ...(stepLink?[[stLeft,stRoof,stRight,stRoof],[...STEP_LAYOUT.rock.shaft]] as Box[]:[]),
      ...(doorLink?[[102,27,111,83],[D.rock[0],84,D.rock[1],84]] as Box[]:[])],
    water:[[...r.basin]],
  },[
    {type:'start',x:15,y:29},
    ...(doorLink?[{type:'gate',x:D.rock[0],y:D.rock[2],w:4,h:1,flag:LAKE_DOOR_GATE,style:'shutter'}]:[]),
    ...(stepLink?[{type:'gate',x:stLeft,y:stRoof,w:stRight-stLeft+1,h:1,flag:STEP_ROCK_GATE,style:'stone'}]:[]),
    ...(woolLink?[{type:'gate',x,y:t,w:1,h:b-t+1,flag:WOOL_WEST_GATE,style:'shutter'}]:[]),
    {type:'gate',x:r.spur[0],y:r.spur[2],w:4,h:1,flag:WATER_GAUGE_WEST,style:'shutter'},
    {type:'sign',x:97,y:26,wall:true,
      text:'К Гребню поднимайся по правым доскам. За камнем ветер; вниз к Водомеру возвращайся под оконным сводом.',
      textTg:'Ба Теға аз тахтаҳои рост боло рав. Паси санг шамол аст; ба Обсанҷ аз зери тоқ баргард.',
      textEn:'Climb the boards on the right for the Spur. The wind is beyond the rock; return to the Gauge under the window arch.'},
    {type:'gate',x:r.gauge[0],y:r.gauge[2],w:4,h:1,flag:WATER_GAUGE_WEST,style:'shutter'},
    {type:'sign',x:38,y:26,wall:true,
      text:'Ситора отметила прежний уровень на дощечке. Смотри выше нынешней воды: тёмная полоса идёт к оконному своду. Под сводом нырни, за ним — сухой камень.',
      textTg:'Ситора сатҳи пешинаро рӯйи тахтача қайд кардааст. Хати тира аз оби имрӯза боло, то тоқ меравад. Зери тоқ ғӯта зан, он тараф санг хушк аст.',
      textEn:'Sitora marked the old level on a board. Look above today’s water: the dark line reaches the window arch. Dive under it; the far bank is dry.'},
    {type:'waterlineMark',part:'west',x:43,y:26},
    {type:'waterlineMark',part:'east',x:68,y:26},
    {type:'current',x:50,y:30,w:12,h:3,flow:.45,readable:true},
    {type:'sign',x:72,y:26,wall:true,
      text:'Тёмная полоса выше нижнего окна. Вода стояла у подоконника: этот дом затопило ещё до обвала. Назад плыви под тем же камнем; к Водомеру — через доски в конце берега.',
      textTg:'Хати тира аз равзанаи поён баландтар аст. Об то лаби равзана мерасид: хона пеш аз фурӯравӣ зери об мондааст. Аз зери ҳамон санг баргард.',
      textEn:'The dark line sits above the lower window. Water reached the sill before the fall. Swim back under the same arch; the boards at the shore lead to the Gauge.'},
  ],{zone:'lake',indoor:true,dark:.37,sceneryDensity:.015,platformRating:4,puzzleRating:1,
    note:'Тёмная ватерлиния над коротким подводным сводом. Сухие берега по обе стороны.'});

  // These short treads are fixed to the cut rock, not detached steps in a void.
  for(const y of [24,21,18,15,12,9,6,3]){
    const row=room.rows[y]!;
    const tread=y===12&&woolLink?'=======':'======';
    room.rows[y]=row.slice(0,103)+tread+row.slice(103+tread.length);
  }
  if(doorLink){
    const put=(l:number,r:number,y:number,ch:string)=>{const row=room.rows[y]!;room.rows[y]=row.slice(0,l)+ch.repeat(r-l+1)+row.slice(r+1);};
    put(102,111,27,'#');put(...D.rockShaft.mouth,'=');
    for(const f of D.rockShaft.treads){
      if(f===45){put(102,106,f,'=');put(107,111,f,'#');}
      else if(f===63){put(102,106,f,'#');put(107,111,f,'=');}
      else if(f===81)put(107,111,f,'=');
      else if(f===82)put(102,106,f,'=');
      else if(f%6===0)put(102,109,f,'=');
      else put(104,111,f,'=');
    }
  }
  return room;
}
export const waterlineRock=makeWaterlineRock();
