import { build } from './expedition-build';
import { LAKE_THREADS_ROOM, threadsCheckpoint } from './expedition-lake-threads';
import { WATER_GAUGE_WEST } from './expedition-water-gauge';
import { CELL_H, CELL_W, type RoomDef } from './room';

export const UPPER_PIER_ROOM='l_crown';
export const UPPER_PIER_NET='design:net';
export const UPPER_PIER_MASK=['11100000','11111110','10010011','10000010'] as const;

export const UPPER_PIER_LAYOUT={
  threads:[0,23,27], start:[5,27], crane:[70,32], launch:[82,23],
  catch:[89,95,33], bridge:[96,111,21], winch:[187,31], hatch:[191,194,32],
  outlook:[189,201,40],
  futureRigger:[73,76,33],futureLadder:[193,205,67],
  futureBeach:[209,23,27],futureBird:[163,166,17],futureOrchard:[0,57,61],
} as const;

export function isAuthoredUpperPier(d: Pick<RoomDef,'id'|'w'|'h'|'footprint'>): boolean {
  return d.id===UPPER_PIER_ROOM&&d.w===8&&d.h===4&&d.footprint?.join('/')===UPPER_PIER_MASK.join('/');
}

export function upperPierCheckpoint(save:Parameters<typeof threadsCheckpoint>[0]):string {
  const upstream=threadsCheckpoint(save);
  return upstream===LAKE_THREADS_ROOM ? UPPER_PIER_ROOM : upstream;
}

type Box=[number,number,number,number];
const a=UPPER_PIER_LAYOUT;
// Chamber clearances, over a cutout left at the crane cabin. Facets not
// listed here are rock/roof, not nondescript air behind the playable deck.
const chambers:readonly Box[]=[
  [1,20,18,27],[18,17,37,27],[28,15,44,27],[39,19,49,27],
  [47,20,59,29],[55,21,64,31],[62,19,76,32],[70,17,97,32],
  [78,14,89,22],[87,17,123,20],[112,17,130,22],[125,17,141,24],
  [135,19,151,26],[145,20,166,28],[159,23,173,30],[169,22,200,31],
  [189,33,201,39],[191,32,194,32],
];
const stone:Box[]=[];
for(let y=1;y<4*CELL_H-1;y++){
  const own=(x:number)=>UPPER_PIER_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1';
  const solid=(x:number)=>own(x)&&!chambers.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
  for(let x=1;x<8*CELL_W-1;){
    if(!solid(x)){x++;continue;}
    const l=x++;
    while(x<8*CELL_W-1&&solid(x))x++;
    stone.push([l,y,x-1,y]);
  }
}

export function makeUpperPierRoom(threadsLink=false): RoomDef {
  const [x,t,b]=a.threads;
  const [hx,hr,hy]=a.hatch;
  return build(UPPER_PIER_ROOM,'Верхняя пристань',-19,-17,[...UPPER_PIER_MASK],{
    piers:[],sealBoundaries:true,
    blocks:[...stone,[78,23,88,23],[96,21,97,32]],
    steps:[
      [58,63,29],[50,55,27], // marked return treads to winch approach
      [73,76,30],[77,81,27],[74,77,25], // crane's anchored west braces
      [193,195,37],[191,194,35],
    ],
    openings:threadsLink?[[x,t,x,b]]:[],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...(threadsLink?[{type:'gate',x,y:t,w:1,h:b-t+1,flag:WATER_GAUGE_WEST,style:'shutter'}]:[]),
    {type:'gate',x:hx,y:hy,w:hr-hx+1,h:1,flag:UPPER_PIER_NET,style:'shutter'},
    {type:'sign',x:22,y:27,wall:true,
      text:'Внизу остался старый пирс. Верхний настил ведёт к крану. К Нитям — налево.',
      textTg:'Пирси кӯҳна дар поён монд. Тахтаҳои боло ба кран мебаранд. Ба Риштаҳо — чап.',
      textEn:'The old pier is below. The upper deck leads to the crane. Left returns to the Threads.'},
    {type:'upperPierCrane',x:a.crane[0],y:a.crane[1]},
    {type:'sign',x:83,y:22,wall:true,
      text:'Прыгай к правой опоре. Если не дотянешься, настил внизу выведет назад к крану.',
      textTg:'Ба такягоҳи рост ҷаҳ. Агар нарасӣ, тахтаҳои поён ба кран бармегардонанд.',
      textEn:'Jump for the right support. Miss it and the boards below lead back to the crane.'},
    {type:'upperPierWinch',x:a.winch[0],y:a.winch[1],flag:UPPER_PIER_NET,need:WATER_GAUGE_WEST},
    {type:'sign',x:198,y:39,wall:true,
      text:'Нижняя площадка. К старому пирсу отсюда пока не спуститься. Возврат по ступеням слева.',
      textTg:'Суфаи поён. Аз ин ҷо ҳоло ба пирси кӯҳна фуромада намешавад. Аз зинаҳои чап баргард.',
      textEn:'Lower landing. There is no way down to the old pier yet. Return using the steps on the left.'},
  ],{
    zone:'lake',indoor:false,sceneryDensity:.012,platformRating:4,puzzleRating:3,
    note:'Сухой верхний настил над старым пирсом: стук крана, сухая страховка и спуск на нижнюю площадку.',
  });
}

export const upperPier=makeUpperPierRoom();
