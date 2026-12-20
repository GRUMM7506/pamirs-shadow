import { build } from './expedition-build';
import { WATCH_BOARD_ROOM,watchBoardCheckpoint } from './expedition-watch-board';
import { WATCH_ROUTE } from './pamir-watch-route';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const ICE_GULLY_ROOM='p_watch_gully';
export const ICE_GULLY_MASK=['0111','0101','1100','1000'] as const;
export const ICE_GULLY_LAYOUT={
  board:[119,6,10],wind:[0,57,61],relief:[73,76,0],
  start:[114,10],pin:[107,10],upperShelf:[101,109,11],
  low:[2,62],
} as const;

export function isAuthoredIceGully(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean{
  return r.id===ICE_GULLY_ROOM&&r.w===4&&r.h===4&&r.footprint?.join('/')===ICE_GULLY_MASK.join('/');
}

export function iceGullyCheckpoint(save:Parameters<typeof watchBoardCheckpoint>[0]):string {
  const upstream=watchBoardCheckpoint(save);
  return upstream===WATCH_BOARD_ROOM ? ICE_GULLY_ROOM : upstream;
}

type Box=[number,number,number,number];
const a=ICE_GULLY_LAYOUT;
const cavities:readonly Box[]=[
  [93,4,118,10],[65,4,97,10],[42,3,69,14],[34,5,52,29],
  [34,26,55,40],[27,37,44,46],[16,43,35,50],[10,47,27,55],[2,54,20,61],
];
function stoneFor(wind:boolean):Box[]{
  const air:readonly Box[]=wind?[...cavities,[1,55,7,61]]:cavities;
  const stone:Box[]=[];
  for(let y=1;y<4*CELL_H-1;y++){
    const filled=(x:number)=>ICE_GULLY_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      &&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!filled(x)){x++;continue;}
      const left=x++;
      while(x<4*CELL_W-1&&filled(x))x++;
      stone.push([left,y,x-1,y]);
    }
  }
  return stone;
}

export function makeIceGully(boardLink=false,windLink=false):RoomDef {
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'pamirWatchRoute',x:a.pin[0],y:a.pin[1],part:'pin'},
    {type:'hint',x:102,y:6,w:10,h:5,need:'pogo',unlessFlag:WATCH_ROUTE.clear,
      text:'Замёрзшая чека. Прыгни над ней и нажми {down} + {attack}.',
      textTg:'Бандак ях бастааст. Аз болояш ҷаҳ ва {down} + {attack} зер кун.',
      textEn:'The pin is frozen. Jump above it and press {down} + {attack}.'},
    {type:'sign',x:113,y:10,wall:true,
      text:'Чека слева под снежной меткой. Освободи её ударом сверху, чтобы открыть возврат на пост.',
      textTg:'Бандак дар чап, зери нишони барф аст. Аз боло зарба зан, то роҳи бозгашт ба посгоҳ кушода шавад.',
      textEn:'The pin is left beneath the snow mark. Strike it from above to open the way back to the watch.'},
    {type:'sign',x:5,y:61,wall:true,
      text:windLink?'К Ветреному уступу — налево. На пост возвращайся вверх по сухим ступеням.':'Выход к Ветреному уступу пока в породе. Обратно к чеке — вверх по сухим ступеням.',
      textTg:windLink?'Ба лабаи бодхӯр ба чап рав. Ба посгоҳ аз зинаҳои хушк боло баргард.':'Роҳи лабаи бодхӯр ҳоло дар санг аст. Ба бандак аз зинаҳои хушк баргард.',
      textEn:windLink?'The Windy Ledge is left. The dry stairs climb back to the watch.':'Rock still blocks the Windy Ledge. The dry stairs climb back to the pin.'},
  ];
  if(boardLink){
    const [x,t,b]=a.board;
    openings.push([x,t,x,b]);
    ents.push({type:'watchGullyFlap',x,y:t});
  }
  if(windLink){const [x,t,b]=a.wind;openings.push([x,t,x,b]);}
  return build(ICE_GULLY_ROOM,'Ледяной желоб',15,-3,[...ICE_GULLY_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[
      ...stoneFor(windLink),
      [52,11,93,15],[34,17,43,20],
      [45,31,55,36],[35,39,44,46],
      [28,46,35,50],[17,50,28,53],[12,54,20,57],[7,58,13,61],
    ],
    steps:[[44,51,14],[43,50,20],[38,45,23],[44,51,26],[38,45,29],[38,45,34],[44,51,36],[31,38,42],[26,33,48],[18,24,53],[13,19,57]],
  },ents,{
    zone:'pamir',indoor:false,wind:0,sceneryDensity:.016,platformRating:5,puzzleRating:2,
    note:'Замёрзшая чека над сухими ступенями. На запад — к Ветреному уступу.',
  });
}
