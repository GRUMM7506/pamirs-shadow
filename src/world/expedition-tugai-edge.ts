import { TUGAI_CITY_RETURN_GATE } from './tugai-city-return';
import {reworkTugai} from './tugai-rework';
import { REED_SEA_ROOM,reedSeaCheckpoint } from './expedition-reed-sea';
import { build } from './expedition-build';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const TUGAI_EDGE_ROOM='t_edge';
export const TUGAI_EDGE_MASK=['111','001'] as const;
export const TUGAI_EDGE_GATE='ab:double';
export const TUGAI_EDGE_LAYOUT={
  reeds:[89,6,10],underpass:[0,11,14],
  start:[84,10],hopper:[27,14],launch:[66.5,15],
  high:[64,75,9],eastFloor:[76,88,11],dryBank:[4,75,15],
} as const;
const a=TUGAI_EDGE_LAYOUT;
type Box=[number,number,number,number];

export function isAuthoredTugaiEdge(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean{
  return r.id===TUGAI_EDGE_ROOM&&r.w===3&&r.h===2&&r.footprint?.join('/')===TUGAI_EDGE_MASK.join('/');
}

export function tugaiEdgeCheckpoint(save:Parameters<typeof reedSeaCheckpoint>[0]):string{
  const prior=reedSeaCheckpoint(save);
  return prior===REED_SEA_ROOM&&save.abilities.includes('double')?TUGAI_EDGE_ROOM:prior;
}

function rock(reedsLink:boolean,cityLink:boolean):Box[]{
  const air:readonly Box[]=[
    [4,9,58,14],...(cityLink?[[1,11,3,14] as Box]:[]),[58,5,63,14],[64,2,75,14],
    [76,4,reedsLink?88:86,10],
    [20,7,39,9],
  ];
  const out:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const line=TUGAI_EDGE_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>line[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const left=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      out.push([left,y,x-1,y]);
    }
  }
  return out;
}

export function makeTugaiEdge(reedsLink=false,cityLink=false):RoomDef{
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'enemy',kind:'hopper',x:a.hopper[0],y:a.hopper[1],patrol:2},
    {type:'sign',x:8,y:14,wall:true,text:'Тигровая балка. Тигров нет. Остальное на месте.',
      textTg:'Дараи бабрҳо. Бабр нест. Дигар ҳама чиз дар ҷояш.',
      textEn:'Tiger Hollow. No tigers. Everything else is as it was.'},
    {type:'sign',x:38,y:14,wall:true,text:'Прыгун приседает перед броском. Пережди и пройди за ним.',
      textTg:'Ҷаҳанда пеш аз ҳамла хам мешавад. Сабр кун ва аз пушташ гузар.',
      textEn:'The hopper crouches before it lunges. Wait, then pass behind it.'},
    {type:'sign',x:63,y:14,wall:true,
      text:'С сухого берега допрыгни до верхних жердей. Крылья расправь на вершине прыжка.',
      textTg:'Аз соҳили хушк ба чӯбҳои боло ҷаҳ. Болҳоро дар авҷи ҷаҳиш кушо.',
      textEn:'Jump from the dry bank to the high poles. Open the Wings at the top of the jump.'},
    {type:'sign',x:83,y:10,wall:true,
      text:reedsLink?'Через высокую кромку — к Камышовому морю. Вниз можно спуститься под жердями.':'Наружный ход пока закрыт. Под жердями сухой берег.',
      textTg:reedsLink?'Аз канори боло ба Баҳри қамиш рав. Аз зери чӯбҳо ба поён фуромадан мумкин.':'Роҳи берун ҳоло баста аст. Зери чӯбҳо соҳили хушк аст.',
      textEn:reedsLink?'The high bank leads into the Reed Sea. You can drop below the poles.':'Rock still seals the outer path. A dry bank lies below the poles.'},
  ];
  if(reedsLink){
    const [x,t,b]=a.reeds;openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:TUGAI_EDGE_GATE,style:'shutter'});
  }
  if(cityLink){
    const [x,t,b]=a.underpass;openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:TUGAI_CITY_RETURN_GATE,style:'shutter'},
      {type:'sign',x:5,y:14,wall:true,text:'Старый служебный ход. На задвижке печати смены и горной почты.',
       textTg:'Роҳи куҳнаи хидматӣ. Дар дарича муҳрҳои навбат ва почтаи кӯҳӣ ҳастанд.',
       textEn:'An old service passage. Shift and mountain-post seals mark the shutter.'});
  }
  return reworkTugai(build(TUGAI_EDGE_ROOM,'Край тугаёв',6,6,[...TUGAI_EDGE_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:rock(reedsLink,cityLink),steps:[[...a.high]],
  },ents,{zone:'tugai',indoor:false,sceneryDensity:.012,platformRating:4,puzzleRating:1,
    note:'Низкая сухая кромка с предупреждением прыгуна; верхняя жердь требует настоящего второго прыжка.'}));
}
