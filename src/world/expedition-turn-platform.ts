import {SNOW_BOWL_ROOM,snowBowlCheckpoint} from './expedition-snow-bowl';
import {WATCH_SADDLE_BAG_GATE,watchSaddleReturnReady} from './watch-saddle-route';
import { WATCH_REAR_ROOM, watchRearCheckpoint } from './expedition-watch-rear';
import { build } from './expedition-build';
import { darkWon } from './fann-dark';
import { STONE_SHELTER_SAIL_GATE } from './expedition-stone-shelter';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const TURN_PLATFORM_ROOM='p_turn';
export const TURN_REAR_FLAG='design:rear';
export const PAMIR_SCREE_GATE='all:boss:leopard,ab:hook';
// The sealed east crown remains sentinel rock rather than allocated map space.
export const TURN_PLATFORM_MASK=['0011110','0010000','0010000','1110000','0010000','0010000'] as const;
export const TURN_PLATFORM_LAYOUT={
  back:[163,166,0], board:[0,57,61],
  saddle:[73,76,0], vane:[60,6,10], scree:[73,76,101], screeDrop:[82,84,101],
  entry:[165,4], pedal:[36,61], deck:[18,25,54,62], westStop:[15,56,61],
} as const;

export function isAuthoredTurnPlatform(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===TURN_PLATFORM_ROOM&&r.x===21&&r.y===-6&&r.w===7&&r.h===6&&r.footprint?.join('/')===TURN_PLATFORM_MASK.join('/');
}
export function turnPlatformCheckpoint(save:Parameters<typeof watchRearCheckpoint>[0]):string {
  const upstream=watchRearCheckpoint(save);
  return watchSaddleReturnReady(save)||upstream===WATCH_REAR_ROOM&&snowBowlCheckpoint(save)===SNOW_BOWL_ROOM?TURN_PLATFORM_ROOM:upstream;
}
export function rearPlatformReady(save:{flags:Record<string,number>}):boolean {
  return (save.flags[TURN_REAR_FLAG]??0)>0;
}
export function rearPedalUnlocked(save:{flags:Record<string,number>;bosses:readonly string[]}):boolean {
  return darkWon(save.flags,save.bosses);
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=TURN_PLATFORM_LAYOUT;
const cuts:readonly Box[]=[
  [156,1,174,4],[140,3,160,7],[107,4,146,10],[81,6,113,12],
  [67,7,86,14],[69,8,85,59],
  [57,51,87,61],[24,52,63,61],[9,53,30,61],[18,61,25,65],
];
const braces:readonly Span[]=[
  [157,171,5],
  [76,85,17],[78,85,21],[76,85,25],[78,85,29],
  [76,85,33],[78,85,37],[76,85,41],[78,85,45],[76,85,49],[78,85,53],[76,85,57],
];

const postalCut:readonly Box[]=[
  [86,59,88,70],[82,63,88,74],[77,69,86,85],[74,79,85,95],[71,92,87,100],
];
const postalTreads:readonly Span[]=[
  [84,88,65],[83,88,68],[81,86,71],[79,85,74],[77,84,77],[76,84,80],
  [74,82,83],[74,83,86],[75,84,89],[76,86,92],[74,86,95],[72,87,98],
  [73,76,100],[82,84,100],
];

function stone(board:boolean,scree:boolean,saddle:boolean):Box[] {
  const air=[...cuts,...(board?[[1,55,12,61] as Box]:[]),...(scree?postalCut:[]),...(saddle?[[71,1,78,9] as Box]:[])];
  const boxes:Box[]=[];
  for(let y=1;y<TURN_PLATFORM_MASK.length*CELL_H-1;y++){
    const row=TURN_PLATFORM_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<TURN_PLATFORM_MASK[0].length*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<TURN_PLATFORM_MASK[0].length*CELL_W-1&&solid(x))x++;
      boxes.push([l,y,x-1,y]);
    }
  }
  return boxes;
}

export function makeTurnPlatform(backLink=false,boardLink=false,screeLink=false,saddleLink=false):RoomDef {
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.entry[0],y:a.entry[1]},
    {type:'sign',x:152,y:7,wall:true,
      text:'Люк сверху ведёт обратно в Тыл дозора. Здесь спускайся влево по каменным уступам.',
      textTg:'Даричаи боло ба Паси посгоҳ мебарад. Аз зинаҳои сангин ба чап фуро.',
      textEn:'The roof hatch returns to the Rear Watch. Take the stone ledges down to the left.'},
    {type:'sign',x:83,y:12,wall:true,
      text:'За каменным изгибом видно жёлоб. Слева от скоб можно спускаться, по скобам подниматься.',
      textTg:'Паси гардиши санг нова намоён аст. Аз чапи чангаҳо фуро; бо худи чангаҳо боло баро.',
      textEn:'The gully comes into view around the bend. Drop down left of the braces and climb back on them.'},
    {type:'turnPedal',x:a.pedal[0],y:a.pedal[1],boardLink},
    {type:'turnDeck',x:a.deck[0],y:a.deck[2],w:a.deck[1]-a.deck[0]+1},
    {type:'gate',x:a.westStop[0],y:a.westStop[1],w:1,h:a.westStop[2]-a.westStop[1]+1,flag:TURN_REAR_FLAG,style:'shutter'},
    {type:'sign',x:12,y:61,wall:true,
      text:boardLink?'За настилом налево — Пост дежурных. С этой стороны поручень ведёт обратно.':'Видна верхняя полка жёлоба. Дальше порода; вернись по настилу и вверх по скобам.',
      textTg:boardLink?'Паси тахтафарш ба чап — Посгоҳи навбатдорон. Аз ин тараф дастқапак ба қафо мебарад.':'Рафи болои нова намоён аст. Пеш санг; аз тахтафарш баргард ва аз чангаҳо боло баро.',
      textEn:boardLink?'Cross the deck and go left to the Watch Board. Follow this rail back.':'The upper gully ledge is visible. Rock ahead; cross the deck back and climb the braces.'},
  ];
  if(backLink){
    const [l,r,y]=a.back;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:STONE_SHELTER_SAIL_GATE,style:'shutter'});
  }
  if(boardLink){
    const [x,t,b]=a.board;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:TURN_REAR_FLAG,style:'shutter'});
  }
  if(screeLink){
    for(const [l,r,y] of [a.scree,a.screeDrop]){
      openings.push([l,y,r,y]);
      ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_SCREE_GATE,style:'shutter'});
    }
    ents.push({type:'sign',x:83,y:61,wall:true,
      text:'Справа вниз новый почтовый спуск. Нужны победа над Барсом и Нить; верхний настил ведёт к дозорным как прежде.',
      textTg:'Аз рост роҳи нави почта ба поён меравад. Ғалаба бар Паланг ва Ришта лозиманд; тахтафарши боло ҳамоно ба посбонон мебарад.',
      textEn:'The new mail descent is down on the right. You need the Leopard victory and the Thread; the upper deck still leads to the watch.'});
    ents.push({type:'sign',x:75,y:97,wall:true,
      text:'Левый люк двусторонний. Правый спуск промоиной вниз, назад только через левый люк.',
      textTg:'Даричаи чап дутарафа аст. Ҷӯяки рост фақат ба поён мебарад; аз даричаи чап баргард.',
      textEn:'The left hatch goes both ways. The right chute only drops down; take the left hatch back.'});
  }
  if(saddleLink){
    const [l,r,y]=a.saddle;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:WATCH_SADDLE_BAG_GATE,style:'shutter'});
  }
  return build(TURN_PLATFORM_ROOM,'Оборотная площадка',21,-6,[...TURN_PLATFORM_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...stone(boardLink,screeLink,saddleLink),[156,5,171,7],[82,13,86,14],[15,53,15,55]],
    steps:[...braces,...(screeLink?postalTreads:[]),...(saddleLink?[[73,76,2],[73,77,5],[73,77,8]] as Span[]:[])].map(s=>[...s]),
  },ents,{zone:'pamir',indoor:false,sceneryDensity:.017,platformRating:6,puzzleRating:2,
    note:'Оборотный настил над верхней полкой жёлоба, сухой возврат по скобам.',
  });
}
