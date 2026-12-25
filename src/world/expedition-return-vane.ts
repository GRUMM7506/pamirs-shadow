import {PAMIR_COPPER_EXIT_GATE,PAMIR_COPPER_LAYOUT as C} from './copper-route';
import { build } from './expedition-build';
import { RELIEF_DONE_FLAG, RELIEF_WINCH_ROOM, reliefWinchCheckpoint } from './expedition-relief-winch';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';
import { isSolid, type Tilemap } from '../engine/tilemap';

export const RETURN_VANE_ROOM='p_return_vane';
export const RETURN_VANE_MASK=['1111','0001'] as const;
export const RETURN_VANE_WINCH_GATE=RELIEF_DONE_FLAG;
export const RETURN_VANE_LAYOUT={
  winch:[0,6,10], start:[4,10], launch:[17.7,11], ring:[23,7], window:[35,8],
  catch:[18,26,15], westBrace:[18,20,13], eastBrace:[26,28,12],
  saddle:[119,6,10], turn:[119,23,27], eaves:[13,16,0], copper:[43,46,0],
} as const;

export function isAuthoredReturnVane(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===RETURN_VANE_ROOM&&r.w===4&&r.h===2&&r.footprint?.join('/')===RETURN_VANE_MASK.join('/');
}

export function returnVaneCheckpoint(save:Parameters<typeof reliefWinchCheckpoint>[0]):string {
  const upstream=reliefWinchCheckpoint(save);
  return upstream===RELIEF_WINCH_ROOM&&(save.flags[RETURN_VANE_WINCH_GATE]??0)>0?RETURN_VANE_ROOM:upstream;
}

export function returnVaneHasClearPull(
  map:Pick<Tilemap,'at'>, x:number,y:number, tx:number,ty:number,
):boolean {
  const steps=Math.max(1,Math.ceil(Math.hypot(tx-x,ty-y)/4));
  for(let i=0;i<=steps;i++)if(isSolid(map.at(x+(tx-x)*i/steps,y+(ty-y)*i/steps)))return false;
  return true;
}

type Box=[number,number,number,number];
const chambers:readonly Box[]=[
  [1,5,17,10], [10,4,20,10], [18,2,28,14],
  [27,4,30,11], [29,4,42,8],
];
function stone(saddleLink:boolean,copperLink:boolean):Box[]{
  const air=[...chambers,...(saddleLink?[[43,5,118,10] as Box]:[]),...(copperLink?[[43,1,46,10] as Box]:[])];
  const blocks:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const row=RETURN_VANE_MASK[Math.floor(y/CELL_H)]!;
    const filled=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,d])=>x>=l&&x<=r&&y>=t&&y<=d);
    for(let x=1;x<4*CELL_W-1;){
      if(!filled(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&filled(x))x++;
      blocks.push([l,y,x-1,y]);
    }
  }
  return blocks;
}

const a=RETURN_VANE_LAYOUT;
export function makePamirReturnVane(winchLink=false,saddleLink=false,copperLink=false):RoomDef {
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'returnVane',x:a.ring[0],y:a.ring[1]},
    {type:'returnWindow',x:a.window[0],y:a.window[1]},
    {type:'sign',x:16,y:10,wall:true,
      text:'С кромки — Нитью к красному кольцу. Нижняя полка ловит промах. Ответ Хисора — в оконце справа.',
      textTg:'Аз лаба Риштаро ба ҳалқаи сурх парто. Агар нарасӣ, рафи поён туро медорад. Ҷавоби Ҳисор дар равзанаи рост аст.',
      textEn:'Use the Thread from the lip to reach the red ring. The lower shelf catches a miss. The right window receives Hisor’s reply.'},
    {type:'sign',x:40,y:8,wall:true,
      text:saddleLink?'За оконцем вправо к Дозорному седлу. На станцию — налево.':winchLink?'За оконцем скала. На станцию возвращайся налево через настил.':'За оконцем скала. Левый проход пока в породе.',
      textTg:saddleLink?'Паси равзана ба рост, сӯи Зини дидбонӣ. Ба истгоҳ ба чап.':winchLink?'Паси равзана санг аст. Ба истгоҳ аз рӯи тахтаи чап баргард.':'Паси равзана санг аст. Гузаргоҳи чап ҳоло баста аст.',
      textEn:saddleLink?'The Watch Saddle is right past the window. The station is left.':winchLink?'Only rock past the window. Take the deck left to return to the station.':'Only rock past the window. Stone still seals the left passage.'},
  ];
  if(copperLink)ents.push({type:'gate',x:C.vane[0],y:C.vane[2],w:4,h:1,flag:PAMIR_COPPER_EXIT_GATE,style:'stone'});
  if(winchLink)ents.push({type:'gate',x:0,y:6,w:1,h:5,flag:RETURN_VANE_WINCH_GATE,style:'shutter'});
  return build(RETURN_VANE_ROOM,'Сигнальный выступ',19,-7,[...RETURN_VANE_MASK],{
    piers:[],sealBoundaries:true,openings:[...(winchLink?[[0,6,0,10] as Box]:[]),...(saddleLink?[[119,6,119,10] as Box]:[]),...(copperLink?[[43,0,46,0] as Box]:[])],
    blocks:stone(saddleLink,copperLink),
    steps:[[...a.westBrace],[...a.eastBrace],...(copperLink?C.vaneTreads.map((f):[number,number,number]=>[43,46,f]):[])],
  },ents,{
    zone:'pamir',indoor:false,sceneryDensity:.016,platformRating:6,puzzleRating:2,
    note:'Подъём полотна Нитью и подтверждение времени в окне; сухая страховочная полка под кольцом.',
  });
}
