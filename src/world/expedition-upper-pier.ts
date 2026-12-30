import { BIRD_GATE, BIRD_LAYOUT as B } from './bird-route';
import { build } from './expedition-build';
import { RIGGER_LAYOUT as R } from './rigger-route';
import { LAKE_THREADS_ROOM, threadsCheckpoint } from './expedition-lake-threads';
import { WATER_GAUGE_WEST } from './expedition-water-gauge';
import { CELL_H, CELL_W, type RoomDef } from './room';

export const UPPER_PIER_ROOM='l_crown';
export const UPPER_PIER_NET='design:net';
// Retire four fully solid ownership cells; their opaque collision remains.
export const UPPER_PIER_LEGACY_MASK=['11100000','11111110','10010011','10000010'] as const;
export const UPPER_PIER_MASK=['11100000','11111110','00000010','00000010'] as const;

export const UPPER_PIER_LAYOUT={
  threads:[0,23,27], start:[5,27], crane:[70,32], launch:[82,23],
  catch:[89,95,33], bridge:[96,111,21], winch:[187,31], hatch:[191,194,32],
  outlook:[189,201,40],
  futureRigger:[73,76,33],futureLadder:[193,205,67],
  ladder:[193,196,67], chute:[202,204,67],
  futureBeach:[209,23,27],futureBird:[163,166,17],
} as const;

export function isAuthoredUpperPier(d: Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>): boolean {
  const mask=d.footprint?.join('/');
  return d.id===UPPER_PIER_ROOM&&d.zone==='lake'&&d.x===-19&&d.y===-17&&d.w===8&&d.h===4&&
    (mask===UPPER_PIER_MASK.join('/')||mask===UPPER_PIER_LEGACY_MASK.join('/'));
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
function stoneFor(beach:boolean):Box[] {
 const cut=beach?[...chambers,[198,22,208,27] as Box]:chambers;
 const stone:Box[]=[];
 for(let y=1;y<4*CELL_H-1;y++){
  const own=(x:number)=>UPPER_PIER_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1';
  const solid=(x:number)=>own(x)&&!cut.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
  for(let x=1;x<8*CELL_W-1;){
    if(!solid(x)){x++;continue;}
    const l=x++;
    while(x<8*CELL_W-1&&solid(x))x++;
    stone.push([l,y,x-1,y]);
  }
 }
 return stone;
}

export function makeUpperPierRoom(threadsLink=false,ladderLink=false,beachLink=false,riggerLink=false,birdLink=false): RoomDef {
  const [x,t,b]=a.threads;
  const [hx,hr,hy]=a.hatch,[bx,bt,bb]=a.futureBeach;
  const [bl,br,by]=B.crown;
  const room=build(UPPER_PIER_ROOM,'Верхняя пристань',-19,-17,[...UPPER_PIER_MASK],{
    piers:[],sealBoundaries:true,
    blocks:[...stoneFor(beachLink),[78,23,88,23],[96,21,97,32],...(beachLink?[[199,28,208,28] as Box]:[])],
    steps:[
      [58,63,29],[50,55,27], // marked return treads to winch approach
      [73,76,30],[77,81,27],[74,77,25], // crane's anchored west braces
      [193,195,37],[191,194,35],
      ...(beachLink?[[196,198,30]] as [number,number,number][]:[]),
    ],
    openings:[
      ...(birdLink?[[bl,by,br,by+2] as Box]:[]),
      ...(threadsLink?[[x,t,x,b] as Box]:[]),
      ...(beachLink?[[bx,bt,bx,bb] as Box]:[]),
      ...(ladderLink?[[195,35,206,39],[192,40,196,66],[202,40,204,66],[193,67,196,67],[202,67,204,67]] as Box[]:[]),
    ],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...(birdLink?[{type:'gate',x:bl,y:by,w:br-bl+1,h:1,flag:BIRD_GATE,style:'shutter'}]:[]),
    ...(threadsLink?[{type:'gate',x,y:t,w:1,h:b-t+1,flag:WATER_GAUGE_WEST,style:'shutter'}]:[]),
    {type:'gate',x:hx,y:hy,w:hr-hx+1,h:1,flag:UPPER_PIER_NET,style:'shutter'},
    ...(beachLink?[
      {type:'gate',x:bx,y:bt,w:1,h:bb-bt+1,flag:UPPER_PIER_NET,style:'shutter'},
      {type:'sign',x:203,y:27,
        text:'К Козырьку берега — направо. Вниз к старому Пирсу — через лебёдку слева.',
        textTg:'Ба Соябони соҳил рост рав. Ба Пирси кӯҳна аз ғарғараи чап фуро.',
        textEn:'Right leads to the Shore Overlook. The winch on the left leads down to the old Pier.'},
    ]:[]),
    {type:'sign',x:22,y:27,wall:true,
      text:'Внизу остался старый пирс. Верхний настил ведёт к крану. К Нитям — налево.',
      textTg:'Пирси кӯҳна дар поён монд. Тахтаҳои боло ба кран мебаранд. Ба Риштаҳо — чап.',
      textEn:'The old pier is below. The upper deck leads to the crane. Left returns to the Threads.'},
    {type:'upperPierCrane',x:a.crane[0],y:a.crane[1]},
    ...(riggerLink?[{type:'riggerFloatPost',x:R.float[0],y:R.float[1]}]:[]),
    {type:'sign',x:83,y:22,wall:true,
      text:'Прыгай к правой опоре. Если не дотянешься, настил внизу выведет назад к крану.',
      textTg:'Ба такягоҳи рост ҷаҳ. Агар нарасӣ, тахтаҳои поён ба кран бармегардонанд.',
      textEn:'Jump for the right support. Miss it and the boards below lead back to the crane.'},
    {type:'upperPierWinch',x:a.winch[0],y:a.winch[1],flag:UPPER_PIER_NET,need:WATER_GAUGE_WEST},
    ...(ladderLink?[
      {type:'gate',x:193,y:67,w:4,h:1,flag:UPPER_PIER_NET,style:'shutter'},
      {type:'gate',x:202,y:67,w:3,h:1,flag:UPPER_PIER_NET,style:'shutter'},
      {type:'sign',x:198,y:39,wall:true,
        text:'Левый спуск по доскам годится и для возврата. Справа сброс на страховочный настил: обратно только левой лестницей.',
        textTg:'Аз тахтаҳои чап ҳам фуромадан ва ҳам баргаштан мумкин. Аз рост танҳо ба суфаи муҳофиз мефароянд.',
        textEn:'The left boards work both ways. The right chute drops to the safety deck; return by the left ladder.'},
    ]:[{type:'sign',x:198,y:39,wall:true,
      text:'Нижняя площадка. К старому пирсу отсюда пока не спуститься. Возврат по ступеням слева.',
      textTg:'Суфаи поён. Аз ин ҷо ҳоло ба пирси кӯҳна фуромада намешавад. Аз зинаҳои чап баргард.',
      textEn:'Lower landing. There is no way down to the old pier yet. Return using the steps on the left.'}]),
  ],{
    zone:'lake',indoor:false,sceneryDensity:.012,platformRating:4,puzzleRating:3,
    note:'Сухой верхний настил над старым пирсом: стук крана, сухая страховка и спуск на нижнюю площадку.',
  });
  if(ladderLink)for(const fy of [40,43,46,49,52,55,58,61,64,66]){
    const row=room.rows[fy]!;
    room.rows[fy]=row.slice(0,192)+'====='+row.slice(197);
  }
  if(birdLink)for(const f of B.crownTreads){
    const row=room.rows[f]!;
    room.rows[f]=row.slice(0,bl)+'='.repeat(br-bl+1)+row.slice(br+1);
  }
  if(riggerLink){
    // This is the crane's existing ground-level retry deck. Keep its
    // weight-bearing surface: only a deliberate drop passes this tread.
    const [left,right,y]=R.crown.crown,row=room.rows[y]!;
    room.rows[y]=row.slice(0,left)+'='.repeat(right-left+1)+row.slice(right+1);
  }
  return room;
}

export const upperPier=makeUpperPierRoom();
