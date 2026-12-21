import { build } from './expedition-build';
import { WIND_LEDGE_SHRINE_GATE, windLedgeCheckpoint, windLedgeShrineReady } from './expedition-wind-ledge';
import { WATCH_ROUTE } from './pamir-watch-route';
import { CELL_H,CELL_W,type RoomDef,type EntDef } from './room';

export const HOOK_SHRINE_ROOM='p_shrine';
export const HOOK_SHRINE_MASK=['111','100','100'] as const;
export const HOOK_SHRINE_PROOFS=[WATCH_ROUTE.ready,'boss:dark'] as const;
export const HOOK_SHRINE_GATE=WIND_LEDGE_SHRINE_GATE;
export const HOOK_SHRINE_LAYOUT={
  wind:[13,16,50], catch:[13,16,48], start:[20,47], altar:[31,10], practice:[44,6],
  glacier:[0,6,10], relief:[89,6,10],
} as const;

type ShrineProgress={flags:Record<string,number>;bosses:readonly string[]};
export function isAuthoredHookShrine(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===HOOK_SHRINE_ROOM&&r.w===3&&r.h===3&&r.footprint?.join('/')===HOOK_SHRINE_MASK.join('/');
}
export function hookShrineUnlocked(save:ShrineProgress):boolean {
  return windLedgeShrineReady(save);
}
export function hookShrineCheckpoint(save:Parameters<typeof windLedgeCheckpoint>[0]):string {
  return hookShrineUnlocked(save)?HOOK_SHRINE_ROOM:windLedgeCheckpoint(save);
}
export function canTakeHook(save:ShrineProgress,feet:{bottom:number;cx:number;onGround:boolean;inWater:boolean;state:string},
  altar:{bottom:number;cx:number}):boolean {
  return hookShrineUnlocked(save)&&feet.onGround&&!feet.inWater&&feet.state==='normal'&&
    Math.abs(feet.bottom-altar.bottom)<3&&Math.abs(feet.cx-altar.cx)<14;
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=HOOK_SHRINE_LAYOUT;
const voids:readonly Box[]=[
  [8,6,23,49], [18,4,36,10], [30,5,53,10], [50,6,62,10],
];
const stairs=Array.from({length:12},(_,i):Span=>i%2===0?[8,17,12+i*3]:[14,23,12+i*3]);
function stone(relief:boolean,glacier:boolean):Box[]{
  const air:readonly Box[]=[...voids,...(relief?[[59,5,88,10] as Box]:[]),...(glacier?[[1,6,7,10] as Box]:[])];
  const b:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const row=HOOK_SHRINE_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,d])=>x>=l&&x<=r&&y>=t&&y<=d);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const start=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      b.push([start,y,x-1,y]);
    }
  }
  return b;
}

export function makeHookShrine(windLink=false,reliefLink=false,glacierLink=false):RoomDef {
  const [l,r,y]=a.wind,[right,t,b]=a.relief;
  const openings:Box[]=windLink?[[l,y,r,y]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'shrine',x:a.altar[0],y:a.altar[1],ability:'hook',need:WATCH_ROUTE.ready},
    {type:'anchor',x:a.practice[0],y:a.practice[1]},
    {type:'sign',x:20,y:47,wall:true,
      text:windLink?'Обычными прыжками по скобам вверх к алтарю. Внизу тот же люк обратно.':'Обычными прыжками по скобам вверх к алтарю. Нижняя грань пока в породе.',
      textTg:windLink?'Бо ҷаҳишҳои одӣ аз чангаҳо ба қурбонгоҳ баро. Ҳамон даричаи поён роҳи бозгашт аст.':'Бо ҷаҳишҳои одӣ аз чангаҳо ба қурбонгоҳ баро. Канори поён ҳоло дар санг аст.',
      textEn:windLink?'Jump up the braces to the altar. The same hatch at the bottom takes you back.':'Jump up the braces to the altar. Stone still seals the lower edge.'},
    {type:'hint',x:39,y:6,w:10,h:5,need:'hook',
      text:'Наведи взгляд на светлое кольцо и нажми {dash}. Для возврата Нить не нужна.',
      textTg:'Ба ҳалқаи равшан нигоҳ карда, {dash} зер кун. Барои бозгашт Ришта лозим нест.',
      textEn:'Face the bright ring and press {dash}. You do not need the Thread to return.'},
    {type:'sign',x:58,y:10,wall:true,
      text:reliefLink?'С Нитью можно идти направо к Карнизу страховки. К люку спускайся налево по скобам.':'Дальше скала. С кольца можно мягко сойти на пол; к люку спускайся налево по скобам.',
      textTg:reliefLink?'Бо Ришта ба рост, ба лабаи муҳофизатӣ рав. Ба дарича аз чангаҳои чап фуро.':'Пеш санг аст. Аз ҳалқа ба фарш фуромадан мумкин; ба дарича аз чангаҳои чап фуро.',
      textEn:'Rock ahead. You can let go of the ring and land safely. The braces on the left return to the hatch.'},
  ];
  if(windLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:HOOK_SHRINE_GATE,style:'shutter'});
  if(reliefLink){
    openings.push([right,t,right,b]);
    ents.push({type:'gate',x:right,y:t,w:1,h:b-t+1,flag:'ab:hook',style:'shutter'});
  }
  if(glacierLink){
    const [west,top,bottom]=a.glacier;
    openings.push([west,top,west,bottom]);
    ents.push({type:'gate',x:west,y:top,h:bottom-top+1,flag:HOOK_SHRINE_GATE,style:'shutter'});
  }
  return build(HOOK_SHRINE_ROOM,'Святилище крюка',12,-5,[...HOOK_SHRINE_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...stone(reliefLink,glacierLink),[20,11,23,11],[8,48,12,49],[17,48,23,49]],
    steps:[...stairs,[...a.catch]],
  },ents,{
    zone:'pamir',indoor:true,dark:.24,sceneryDensity:.016,platformRating:5,puzzleRating:1,
    decorations:[{kind:'stalactite',x:44,y:4}],
    note:'Обычный сухой подъём к Нити света и кольцо над безопасным полом.',
  });
}
