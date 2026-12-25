import {PAMIR_MAILBAG_EXIT_GATE,PAMIR_MAILBAG_LAYOUT as M} from './mailbag-route';
import { TILE } from '../config';
import { build } from './expedition-build';
import { pamirLeopardWon } from './expedition-pamir-peak';
import { PAMIR_SCREE_GATE, TURN_PLATFORM_ROOM, turnPlatformCheckpoint } from './expedition-turn-platform';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const PAMIR_SCREE_ROOM='p_scree';
export const PAMIR_SCREE_MASK=['11','10','10','11','01','01','01'] as const;
export { PAMIR_SCREE_GATE } from './expedition-turn-platform';
export const PAMIR_SCREE_LAYOUT={
  turn:[43,46,0], turnDrop:[52,54,0], basket:[43,46,118], mailbag:[13,16,0],
  start:[44,3], upperDock:[43,46,4], net:[6,23,39], shield:[17,38,6,0,-5,180],
  ring:[22,24], farLip:[21,28,28],
} as const;

export function isAuthoredPamirScree(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===PAMIR_SCREE_ROOM&&r.w===2&&r.h===7&&r.footprint?.join('/')===PAMIR_SCREE_MASK.join('/');
}

/** Frame the ring before the top of the lift, not only after the jump. */
export function pamirScreeShieldInView(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>,cx:number,bottom:number):boolean {
  const [x,y,w,,dy]=PAMIR_SCREE_LAYOUT.shield;
  return isAuthoredPamirScree(r)&&cx>(x-.5)*TILE&&cx<(x+w+.5)*TILE&&bottom>(y+dy-3)*TILE&&bottom<(y-1)*TILE;
}

/** Directional lip for optional atlas drop d639, never the real return d555. */
export function pamirScreeDropOnly(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>,x:number):boolean {
  return isAuthoredPamirScree(r)&&x>=PAMIR_SCREE_LAYOUT.turnDrop[0]&&x<=PAMIR_SCREE_LAYOUT.turnDrop[1];
}

export function pamirScreeUnlocked(save:{flags:Record<string,number>;bosses:readonly string[];abilities:readonly string[]}):boolean {
  return save.abilities.includes('hook')&&pamirLeopardWon(save);
}

export function pamirScreeCheckpoint(save:Parameters<typeof turnPlatformCheckpoint>[0]):string {
  const prior=turnPlatformCheckpoint(save);
  return prior===TURN_PLATFORM_ROOM&&pamirScreeUnlocked(save)?PAMIR_SCREE_ROOM:prior;
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=PAMIR_SCREE_LAYOUT;
const chambers:readonly Box[]=[
  [6,8,52,12],[41,2,49,12],[11,9,18,12],
  [6,10,14,39],[8,31,23,39],
  [21,23,28,29],[21,27,23,36],[26,25,28,57],
  [23,51,47,59],[41,56,48,115],[42,111,49,117],
];
const left:readonly Span[]=[
  [6,10,16],[6,10,19],[6,10,22],[6,10,25],
  [6,10,28],[6,10,31],[6,10,34],[6,10,37],
];
const threadWay:readonly Span[]=[
  [26,28,31],[26,28,34],[26,28,37],[26,28,40],[26,28,43],
  [26,28,46],[26,28,49],[24,29,52],[24,30,55],[24,44,58],
  ...Array.from({length:18},(_,i):Span=>[i%2?43:44,i%2?46:47,61+3*i]),
];
const dock:readonly Span[]=[[12,52,13],[42,48,10],[42,47,7],[...a.upperDock]];
const main:readonly Span[]=[...dock,...left,...threadWay,[...a.farLip],[...a.net],[43,47,115]];

function stone(extra:readonly Box[]):Box[]{
  const air=[...chambers,...extra], rock:Box[]=[];
  for(let y=1;y<CELL_H*7-1;y++){
    const row=PAMIR_SCREE_MASK[Math.floor(y/CELL_H)]!;
    const wall=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<CELL_W*2-1;){
      if(!wall(x)){x++;continue;}
      const l=x++;
      while(x<CELL_W*2-1&&wall(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}

/** The open return is reciprocal; the offset slide is deliberately one-way in topology. */
export function makePamirScree(turnLink=false,dropLink=false,basketLink=false,mailbagLink=false):RoomDef {
  const openings:Box[]=[],extra:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'platform',x:a.shield[0],y:a.shield[1],w:a.shield[2],dx:a.shield[3],dy:a.shield[4],period:a.shield[5]},
    {type:'anchor',x:a.ring[0],y:a.ring[1]},
    {type:'sign',x:43,y:3,wall:true,
      text:'Кольцо впереди, за каменным зубом. Спускайся слева вдоль скоб. Для возврата поднимись к верхнему люку.',
      textTg:'Ҳалқа пеш, паси дандони санг аст. Аз чап қад-қади чангаҳо фуро. Барои бозгашт ба даричаи боло баро.',
      textEn:'The ring is beyond the stone tooth. Follow the left braces down; climb to the roof hatch to return.'},
    {type:'sign',x:12,y:38,wall:true,
      text:'Сетка ловит срыв. Поднимись на щит: у верхней метки толкнись и наведи Нить вверх к кольцу.',
      textTg:'Тӯр туро медорад. Ба сипар баро: назди нишонаи боло ҷаҳида, Риштаро ба ҳалқаи боло равона кун.',
      textEn:'The net catches a miss. Board the shield; at its high mark, jump and aim the Thread up at the ring.'},
    {type:'sign',x:27,y:27,wall:true,
      text:'Справа скобы ведут вниз. Назад — с левого края на страховочную сетку.',
      textTg:'Чангаҳои рост ба поён мебаранд. Барои бозгашт аз канори чап ба тӯр фуро.',
      textEn:'The right braces lead down. Take the left edge down to the safety net to go back.'},
    {type:'sign',x:44,y:114,wall:true,
      text:basketLink?'Нижний люк ведёт к плетёной почте.':'Дальше порода. Скобы ведут обратно наверх.',
      textTg:basketLink?'Даричаи поён ба почтаи бофта мебарад.':'Пеш санг аст. Чангаҳо ба боло мебаранд.',
      textEn:basketLink?'The lower hatch leads to the basket post.':'Rock ahead. The braces lead back up.'},
  ];
  const gate=([l,r,y]:readonly [number,number,number])=>{
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_SCREE_GATE,style:'shutter'});
  };
  if(turnLink){gate(a.turn);extra.push([42,1,49,4]);}
  if(turnLink&&dropLink){gate(a.turnDrop);extra.push([50,1,55,8]);}
  if(basketLink){gate(a.basket);}
  if(mailbagLink){openings.push([13,0,16,0]);extra.push([13,1,16,7]);ents.push({type:'gate',x:M.scree[0],y:M.scree[2],w:4,h:1,flag:PAMIR_MAILBAG_EXIT_GATE,style:'stone'});}
  return build(PAMIR_SCREE_ROOM,'Подвижная осыпь',22,0,[...PAMIR_SCREE_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:stone(extra),
    steps:[...main.map(s=>[...s] as Span),...(turnLink&&dropLink?[[50,55,9] as Span]:[]),...(mailbagLink?M.screeTreads.map((f):Span=>[13,16,f]):[])],
  },ents,{zone:'pamir',sceneryDensity:.013,platformRating:6,puzzleRating:1,indoor:false,
    note:'Щит осыпи поднимает к видимому кольцу; сухая ловчая сетка и скобы ведут обратно.'});
}
