import {LENS_GATE,LENS_LAYOUT} from './lens-route';
import { build } from './expedition-build';
import { PAMIR_PEAK_ROOM,PAMIR_PEAK_VICTORY,pamirPeakCheckpoint,pamirLeopardWon } from './expedition-pamir-peak';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const OBSERVATORY_ROOM='p_star';
export const OBSERVATORY_MASK=['0010','1111','0110','0110'] as const;
export const OBSERVATORY_PEAK_GATE=PAMIR_PEAK_VICTORY;
export const OBSERVATORY_HEART='heart:p_star:4,14';
export const OBSERVATORY_PURSE='coins:p_star:23,14';
export const OBSERVATORY_SECRET='secret:p_star:21,13';
// The original post-Leopard mover is shared with Classic. Keep her data
// and stage; this alternate stage has a different footprint and dry floor.
export const OBSERVATORY_MADINA={x:70,y:41} as const;
export const OBSERVATORY_LAYOUT={
  peak:[30,40,44], start:[34,44], deck:[43,48,43], dome:[56,41],
  marker:[61,41], fresco:[66,41], grate:[42,46,45],
  lookout:[51,53], cache:[68,53], vault:[66,52,69,53],
  eaves:[89,40,44], lens:[43,46,17], winch:[73,76,67],
} as const;

export function isAuthoredObservatory(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===OBSERVATORY_ROOM&&r.w===4&&r.h===4&&r.footprint?.join('/')===OBSERVATORY_MASK.join('/');
}
export function observatoryCheckpoint(save:Parameters<typeof pamirPeakCheckpoint>[0]):string {
  const prior=pamirPeakCheckpoint(save);
  return prior===PAMIR_PEAK_ROOM&&pamirLeopardWon(save)?OBSERVATORY_ROOM:prior;
}

export function observatoryEavesOpen(r:RoomDef):boolean{
  const [x,t,b]=OBSERVATORY_LAYOUT.eaves;
  return isAuthoredObservatory(r)&&Array.from({length:b-t+1},(_,i)=>r.rows[t+i]?.[x]).every(ch=>ch==='.');
}

type Box=[number,number,number,number];
const chambers:readonly Box[]=[
  [31,39,48,44], [40,35,53,41], [49,33,75,41],
  [42,45,46,53], [43,50,62,53],
];
const eavesSteps:[number,number,number][]=[[74,77,42],[78,81,43]];
export const STAR_LENS_TREADS=[20,23,26,29,32,35,38,40] as const;
function stone(eavesLink:boolean,lensLink:boolean):Box[]{
  const air:readonly Box[]=[...chambers,...(eavesLink?[[74,38,88,44] as Box]:[]),
    ...(lensLink?[[43,18,46,40] as Box]:[])];
  const blocks:Box[]=[];
  for(let y=1;y<4*CELL_H-1;y++){
    const row=OBSERVATORY_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      blocks.push([l,y,x-1,y]);
    }
  }
  return blocks;
}

export function makePamirObservatory(peakLink=false,eavesLink=false,lensLink=false):RoomDef {
  const a=OBSERVATORY_LAYOUT,openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'npc',x:a.dome[0],y:a.dome[1],id:'astronom'},
    {type:'observatory',x:a.marker[0],y:a.marker[1],part:'marker'},
    {type:'fresco',x:a.fresco[0],y:a.fresco[1],id:'pamir_star'},
    {type:'heart',x:a.lookout[0],y:a.lookout[1],key:OBSERVATORY_HEART},
    {type:'coins',x:a.cache[0],y:a.cache[1],amount:40,purse:true,key:OBSERVATORY_PURSE},
    {type:'secret',x:a.vault[0],y:a.vault[1],w:4,h:2,key:OBSERVATORY_SECRET},
    {type:'sign',x:38,y:44,wall:true,
      text:'Фарход у трубы под куполом. Пара скоб ведёт наверх; с решётки можно спуститься на смотровую полку.',
      textTg:'Фарҳод назди дурбин зери гунбаз аст. Бо ду чанга боло баро. Аз панҷара ба рафи тамошо фуромадан мумкин.',
      textEn:'Farhod is at the telescope under the dome. Two braces lead up; the grate leads down to the lookout.'},
    {type:'sign',x:72,y:41,wall:true,
      text:eavesLink?'К Карнизу — вниз по правым ступеням. На Пик — влево по нижнему настилу.':peakLink?'Карниз пока в породе. Возвращайся на Пик слева, по нижнему настилу.':'Карниз и проход на Пик пока закрыты породой.',
      textTg:eavesLink?'Ба лаба аз зинаҳои рост поён рав. Ба Қулла аз тахтафарши поён ба чап рав.':peakLink?'Лабаи гунбаз ҳоло дар санг аст. Аз тахтаи поёни чап ба Қулла баргард.':'Лабаи гунбаз ва гузаргоҳи Қулла ҳоло дар санганд.',
      textEn:eavesLink?'Take the right steps down to the eaves. The lower deck to the left returns to the Peak.':peakLink?'Stone still seals the eaves. The lower deck to the left returns to the Peak.':'Stone still seals the eaves and the passage to the Peak.'},
  ];
  if(peakLink){
    const [x,t,b]=a.peak;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:OBSERVATORY_PEAK_GATE,style:'shutter'});
  }
  if(eavesLink){const [x,t,b]=a.eaves;openings.push([x,t,x,b]);}
  if(lensLink){
    const [l,r,y]=LENS_LAYOUT.star.star;
    const [cx,cy]=LENS_LAYOUT.control;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:LENS_GATE,style:'shutter'},
      {type:'lensShutterControl',x:cx,y:cy});
  }
  return build(OBSERVATORY_ROOM,'Обсерватория',15,-12,[...OBSERVATORY_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:stone(eavesLink,lensLink),
    steps:[[...a.deck],[...a.grate],[42,46,48],[42,46,51],...(eavesLink?eavesSteps:[]),
      ...(lensLink?STAR_LENS_TREADS.map((f):[number,number,number]=>[43,46,f]):[])],
    pockets:[[63,52,69,53]],
  },ents,{
    zone:'pamir',indoor:true,dark:.12,sceneryDensity:.014,platformRating:4,puzzleRating:1,
    note:eavesLink?'Купол, Фарход и фреска. Направо к Карнизу, налево к Пику.':'Сухой подъём под купол, Фарход, фреска и необязательная нижняя полка. Только стык с Пиком.',
  });
}
