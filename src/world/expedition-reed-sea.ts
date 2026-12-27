import {reworkTugai} from './tugai-rework';
import {TUGAI_WHISPER_ENTRY_GATE,TUGAI_WHISPER_LAYOUT as W} from './whisper-route';
import { build } from './expedition-build';
import { TUGAI_CAMP_ROOM } from './expedition-tugai-camp';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';
import { tugaiCampCheckpoint } from './survey-camp-seam';

export const REED_SEA_ROOM='t_reeds';
export const REED_SEA_MASK=['00100','11111','11001','01111'] as const;
export const REED_SEA_PURSE='coins:t_reeds:42,9';
export const REED_SEA_LAYOUT={
  camp:[149,23,27],edge:[0,23,27],foliage:[149,40,44],poplars:[103,106,67],city:[73,76,0],
  start:[146,27],hopper:[108,27],spitter:[85,27],crawler:[27,27],swarm:[45,42],lastCrawler:[12,27],
  listen:[133,28],dryNet:[117,129,32],quietDrop:[138,144,28],lowLookout:[125,145,43],purse:[127,51],
} as const;

export function isAuthoredReedSea(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===REED_SEA_ROOM&&r.w===5&&r.h===4&&r.footprint?.join('/')===REED_SEA_MASK.join('/');
}

export function reedSeaCheckpoint(s:Parameters<typeof tugaiCampCheckpoint>[0]):string {
  const prior=tugaiCampCheckpoint(s);
  return prior===TUGAI_CAMP_ROOM?REED_SEA_ROOM:prior;
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=REED_SEA_LAYOUT;
const air:readonly Box[]=[
  [7,20,147,27],[102,18,118,22],[24,17,47,23],
  [117,25,129,31],[118,29,133,32],
  [137,25,145,42],[124,37,146,42],[132,41,136,51],[124,48,137,51],
  [44,28,51,43],[40,41,53,45],
  [63,29,78,31],[65,31,76,32],
];
export const REED_SEA_TREADS:readonly Span[]=[
  [117,121,28],[124,129,28],[124,129,30],[...a.dryNet],
  [23,33,24],[33,46,25],
  [...a.quietDrop],[138,144,31],[138,144,34],[138,144,37],[138,144,40],
  [132,136,43],[132,136,46],[132,136,49],
  [46,51,31],[46,51,34],[46,51,37],[45,51,40],[42,51,43],
];
const floor:readonly Box[]=[
  [7,28,46,28],[51,28,116,28],[130,28,137,28],[145,28,148,28],
  [124,43,131,43],[137,43,146,43],[124,52,137,52],
];
function earth(extra:readonly Box[]):Box[]{
  const cut=[...air,...extra],out:Box[]=[];
  for(let y=1;y<CELL_H*4-1;y++){
    const row=REED_SEA_MASK[Math.floor(y/CELL_H)]!;
    const hard=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!cut.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<CELL_W*5-1;){
      if(!hard(x)){x++;continue;}
      const l=x++;
      while(x<CELL_W*5-1&&hard(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}

export const REED_POPLAR_TREADS:readonly Span[]=[
  [141,144,43],[141,144,46],[140,145,49],[140,145,52],[140,145,55],[140,145,58],[103,106,64],
];

export function makeReedSea(campLink=false,edgeLink=false,poplarLink=false,whisperLink=false):RoomDef {
  const cuts:Box[]=[],openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'enemy',kind:'hopper',x:a.hopper[0],y:a.hopper[1],patrol:3.5},
    {type:'enemy',kind:'spitter',x:a.spitter[0],y:a.spitter[1],patrol:1},
    {type:'enemy',kind:'crawler',x:a.crawler[0],y:a.crawler[1],patrol:4},
    {type:'enemy',kind:'swarm',x:a.swarm[0],y:a.swarm[1]},
    {type:'enemy',kind:'crawler',x:a.lastCrawler[0],y:a.lastCrawler[1],patrol:2},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:REED_SEA_PURSE,amount:5,purse:true},
    {type:'reedRustle',x:a.listen[0],y:a.listen[1]},
    {type:'sign',x:142,y:27,wall:true,
      text:'Кордон справа. Прислушайся: стебли шуршат раньше, чем кто-то покажется на тропе.',
      textTg:'Посгоҳ аз рост аст. Гӯш андоз: пеш аз он ки касе дар пайраҳа намоён шавад, пояҳо хиширрос мезананд.',
      textEn:'The camp is right. Listen: stems rustle before anything appears on the path.'},
    {type:'sign',x:126,y:27,wall:true,
      text:'Прыгни на сухой берег. Если промахнулся, нижние доски держат и ведут обратно.',
      textTg:'Ба соҳили хушк ҷаҳ. Агар нарасидӣ, тахтаҳои поён туро медоранд ва ба қафо мебаранд.',
      textEn:'Jump to the dry bank. If you miss, the boards below catch you and lead back.'},
    {type:'sign',x:18,y:27,wall:true,
      text:edgeLink?'Налево к краю тугаёв: пригодятся Крылья.':'Дальше порода. Кордон остаётся справа по сухим кромкам.',
      textTg:edgeLink?'Ба канори туғайҳо чап рав: Болҳо лозим мешаванд.':'Пеш санг аст. Посгоҳ аз кромкаҳои хушк ба рост аст.',
      textEn:edgeLink?'The Tugai edge is left. You will need Wings.':'Rock ahead. The dry banks lead right to the camp.'},
  ];
  if(campLink){const [x,t,b]=a.camp;openings.push([x,t,x,b]);cuts.push([147,21,148,27]);}
  if(edgeLink){
    const [x,t,b]=a.edge;openings.push([x,t,x,b]);cuts.push([1,21,9,27]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:'ab:double',style:'shutter'});
  }
  if(whisperLink){const [x,t,b]=W.reed;openings.push([x,t,x,b]);cuts.push([147,40,148,44]);ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:TUGAI_WHISPER_ENTRY_GATE,style:'stone'});}
  if(poplarLink){
    const [l,r,y]=a.poplars;
    openings.push([l,y,r,y]);
    cuts.push([141,43,144,60],[101,54,146,60],[101,60,109,66]);
  }
  return reworkTugai(build(REED_SEA_ROOM,'Камышовое море',9,5,[...REED_SEA_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...earth(cuts),...floor.filter(b=>!poplarLink||b[0]!==137||b[1]!==43),
      ...(poplarLink?[[137,43,140,43],[145,43,146,43],[101,61,102,66],[107,61,109,66]] as Box[]:[]),[119,19,121,23]],
    steps:[...REED_SEA_TREADS,...(poplarLink?REED_POPLAR_TREADS:[])].map(s=>[...s]),
    pockets:[[126,48,129,48],[125,49,131,49],[124,50,131,51]],
    water:[[64,29,77,32],[120,33,129,33]],
  },ents,{zone:'tugai',indoor:false,sceneryDensity:.014,platformRating:4,puzzleRating:2,
    note:'Сухие берега и тихая нижняя кромка. Шорох в тростнике предупреждает о живом прыгуне.'}));
}
