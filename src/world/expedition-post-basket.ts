import {REED_GATE,REED_LAYOUT} from './reed-bundles-route';
import { build } from './expedition-build';
import { PAMIR_SCREE_GATE,PAMIR_SCREE_ROOM,pamirScreeCheckpoint,pamirScreeUnlocked } from './expedition-pamir-scree';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const POST_BASKET_ROOM='t_basket';
export const POST_BASKET_MASK=['111','100','100'] as const;
export const POST_BASKET_FLAG='design:post';
export const POST_BASKET_LAYOUT={
  scree:[73,76,0], survey:[0,6,10], reeds:[13,16,50],
  start:[75,3], entry:[73,76,4], hatchSteps:[[73,76,7],[73,76,10],[73,76,13]],
  east:[60,86,11], west:[3,36,11], pool:[37,59,15],
  catch:[37,59,14], basket:[50,38,9,8], pull:[56,6], lever:[33,10],
} as const;

export function isAuthoredPostBasket(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean{
  return r.id===POST_BASKET_ROOM&&r.w===3&&r.h===3&&r.footprint?.join('/')===POST_BASKET_MASK.join('/');
}
export { pamirScreeUnlocked as postBasketUnlocked };

export function postBasketCheckpoint(save:Parameters<typeof pamirScreeCheckpoint>[0]):string{
  const prior=pamirScreeCheckpoint(save);
  return prior===PAMIR_SCREE_ROOM?POST_BASKET_ROOM:prior;
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=POST_BASKET_LAYOUT;

export const POST_BASKET_REED_TREADS=[[13,16,11],[13,16,48]] as const;
function rocks(screeLink:boolean,surveyLink:boolean,reedLink:boolean):Box[]{
  const air:Box[]=[
    [surveyLink?1:3,6,36,10],[31,4,36,10],[37,4,59,13],
    [60,7,86,10],[70,screeLink?1:2,79,13],
    [37,14,59,15],
    ...(reedLink?[[13,11,16,49] as Box,[17,12,20,47] as Box]:[]),
  ];
  const rocks:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const row=POST_BASKET_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      rocks.push([l,y,x-1,y]);
    }
  }
  return rocks;
}

export function makePostBasket(screeLink=false,surveyLink=false,reedLink=false):RoomDef{
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'postBasket',x:a.pull[0],y:a.pull[1]},
    {type:'postBasketLever',x:a.lever[0],y:a.lever[1],linked:surveyLink},
    {type:'sign',x:63,y:10,wall:true,
      text:'Кольцо на ближней корзине. Потяни Нитью, приземлись в корзину и дождись другого берега.',
      textTg:'Ҳалқа дар сабади наздик аст. Бо Ришта бикаш, ба сабад фуро ва то соҳили дигар мунтазир шав.',
      textEn:'Pull the near basket by its ring. Land in it and ride to the opposite bank.'},
    {type:'sign',x:29,y:10,wall:true,
      text:surveyLink?'Створка у почты. Обратно — по нижней страховочной полке.':'У почты задвижка, но дальше пока камень. Обратно — по нижней полке.',
      textTg:surveyLink?'Дарича назди почта аст. Аз рафи поён баргард.':'Назди почта дарича ҳаст, аммо роҳро санг бастааст. Аз рафи поён баргард.',
      textEn:surveyLink?'The shutter is at the post. Return along the lower catch deck.':'The latch is here, but rock still seals the far door. Return along the lower deck.'},
  ];
  const add=([l,t,r,b]:Box,flag:string)=>{
    openings.push([l,t,r,b]);ents.push({type:'gate',x:l,y:t,w:r-l+1,h:b-t+1,flag,style:'shutter'});
  };
  if(screeLink){const [l,r,y]=a.scree;add([l,y,r,y],PAMIR_SCREE_GATE);}
  if(surveyLink){const [x,t,b]=a.survey;add([x,t,x,b],POST_BASKET_FLAG);}
  if(reedLink){
    const [l,r,y]=a.reeds;
    add([l,y,r,y],REED_GATE);
    ents.push({type:'platform',...REED_LAYOUT.basketCabin,suspended:true});
  }
  return build(POST_BASKET_ROOM,'Плетёная почта',21,7,[...POST_BASKET_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:rocks(screeLink,surveyLink,reedLink),
    steps:[[...a.entry],...a.hatchSteps.map(t=>[...t] as Span),[70,79,11],[57,60,12],[...a.catch],
      ...(reedLink?POST_BASKET_REED_TREADS.map(x=>[...x] as Span):[])],
    water:[[a.pool[0],a.pool[2],a.pool[1],a.pool[2]]],
  },ents,{zone:'tugai',platformRating:4,puzzleRating:2,sceneryDensity:.014,
    note:'Крюк приводит корзину в движение только после посадки. Под ней сухая страховочная полка; нижняя грань в породе.'});
}
