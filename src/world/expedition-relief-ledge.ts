import { build } from './expedition-build';
import { HOOK_SHRINE_ROOM,hookShrineCheckpoint } from './expedition-hook-shrine';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const RELIEF_LEDGE_ROOM='p_relief_ledge';
export const RELIEF_LEDGE_MASK=['001','111','001'] as const;
export const RELIEF_LEDGE_GATE='ab:hook';
export const RELIEF_ROPE_FLAG='pamir_rope_set';
export const RELIEF_LEDGE_LAYOUT={
  shrine:[0,23,27],windlass:[73,76,0],futureGully:[73,76,50],
  start:[4,27],launch:[47,28],ring:[51,22],
  basin:[47,55,32],westTie:[47,49,30],eastTie:[53,55,30],outlook:[65,27],
} as const;

export function isAuthoredReliefLedge(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===RELIEF_LEDGE_ROOM&&r.w===3&&r.h===3&&r.footprint?.join('/')===RELIEF_LEDGE_MASK.join('/');
}

export function reliefLedgeCheckpoint(save:Parameters<typeof hookShrineCheckpoint>[0]):string {
  const upstream=hookShrineCheckpoint(save);
  return upstream===HOOK_SHRINE_ROOM&&save.abilities.includes('hook')?RELIEF_LEDGE_ROOM:upstream;
}

type Box=[number,number,number,number];
const a=RELIEF_LEDGE_LAYOUT;
const chambers:readonly Box[]=[
  [1,22,21,27],[18,21,36,27],[32,20,49,27],
  [46,18,57,31],[53,18,70,26],[65,17,82,32],
  [69,5,81,25],
];
function reliefStone(winch:boolean):Box[]{
  const voids:readonly Box[]=winch?[...chambers,[71,1,78,7]]:chambers;
  const stone:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>RELIEF_LEDGE_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      &&!voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const left=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      stone.push([left,y,x-1,y]);
    }
  }
  return stone;
}

export function makeReliefLedge(shrineLink=false,winchLink=false):RoomDef {
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'rescueAnchor',x:a.ring[0],y:a.ring[1]},
    {type:'sign',x:13,y:27,wall:true,
      text:'Страховочный канат провис над разломом. Справа — опора с белой меткой; внизу сухая полка для повтора.',
      textTg:'Таноби муҳофизатӣ болои шикоф овезон аст. Дар рост такягоҳи нишони сафед, дар поён рафи хушк барои кӯшиши нав ҳаст.',
      textEn:'The safety line hangs slack over the gap. The pale mark is your launch point; the dry ledge below lets you try again.'},
    {type:'hint',x:44,y:23,w:5,h:5,need:'hook',unlessFlag:RELIEF_ROPE_FLAG,
      text:'Посмотри на кольцо и нажми {dash}. Линия натянется, когда зацеп дойдёт до кольца.',
      textTg:'Ба ҳалқа нигар ва {dash} зер кун. Вақте чангак ба ҳалқа мерасад, таноб кашида мешавад.',
      textEn:'Face the ring and press {dash}. The line tightens when the hook reaches it.'},
    {type:'sign',x:62,y:26,wall:true,
      text:winchLink?'Справа скобы к верхнему люку. Лебёдка за ним; люк открывает натянутый канат. Святилище слева.':'Здесь видно, куда уходит канат. Верхний люк пока в породе; налево можно вернуться к святилищу.',
      textTg:winchLink?'Чангаҳои рост ба даричаи боло мебаранд. Таноби кашида онро мекушояд. Зиёратгоҳ дар чап аст.':'Аз ин ҷо самти таноб аён аст. Даричаи боло ҳоло дар санг аст; аз чап ба зиёратгоҳ баргард.',
      textEn:winchLink?'The right braces lead up to the winch hatch. The taut line opens it. The shrine is to the left.':'You can see where the line leads. The roof hatch is still sealed; the shrine is back to the left.'},
  ];
  if(shrineLink){
    const [x,t,b]=a.shrine;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:RELIEF_LEDGE_GATE,style:'shutter'});
  }
  if(winchLink){
    const [l,r,y]=a.windlass;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:RELIEF_ROPE_FLAG,style:'shutter'});
  }
  return build(RELIEF_LEDGE_ROOM,'Карниз страховки',15,-6,[...RELIEF_LEDGE_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...reliefStone(winchLink),[50,18,50,19],[58,18,59,20],[41,28,47,32],[55,27,68,32],[48,32,54,33],[67,27,82,32]],
    steps:[[...a.westTie],[...a.eastTie],[70,78,24],[71,79,21],[70,78,18],
      [71,79,15],[70,78,12],[71,79,9],[70,78,6],...(winchLink?[[73,76,3]] as [number,number,number][]:[])],
  },ents,{
    zone:'pamir',wind:0,indoor:false,sceneryDensity:.018,platformRating:5,puzzleRating:2,
    note:'Провисший канат и сухая страховочная полка под кольцом.',
  });
}
