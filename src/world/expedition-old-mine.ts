import { build } from './expedition-build';
import { MINE_CACHE, MINE_HATCH, MINE_HATCH_FLAG, MINE_YARD_RULE, MINE_COUNTERWEIGHT as W } from './mine-hatch';

export const OLD_MINE='k_exit';
export const MINE_LAYOUT={
  mask:['01','01','11','10','11'],
  depot:[43,46,0],pool:[0,74,78],yard:[59,23,27],
  lever:MINE_HATCH,
  cache:MINE_CACHE,
} as const;

type Box=[number,number,number,number];
type Span=[number,number,number];
const hollow:Box[]=[
  // Freight headframe and landing to the night-shift grille.
  [39,1,53,25],[43,23,58,27],[40,26,52,39],
  // Two offset galleries follow the worked vein, then turn to the lower winze.
  [35,34,40,35],[32,36,51,42],[25,39,44,45],[17,42,37,48],[17,48,28,75],
  // A straight, dry approach to the lake. The far rails terminate at a sill
  // rather than promising another exit; there is floor under the old recess.
  [1,74,39,78],[33,72,50,75],[36,76,51,80],[51,78,57,80],
];
function bedrock(counterweight:boolean):Box[] {
  const stone:Box[]=[],voids=[...hollow,...(counterweight?[[...W.shaft],[...W.upperMouth],[...W.lowerMouth]] as Box[]:[])];
  for(let y=1;y<84;y++){
    const seal=(x:number)=>MINE_LAYOUT.mask[Math.floor(y/17)]?.[Math.floor(x/30)]==='1'&&
      !voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<59;){
      if(!seal(x)){x++;continue;}
      const left=x++;
      while(x<59&&seal(x))x++;
      stone.push([left,y,x-1,y]);
    }
  }
  return stone;
}

const treads:Span[]=[
  [41,48,3],[39,48,6],[42,51,12],[41,48,15],[44,52,18],[40,47,21],[41,51,24],[40,44,26],
  [43,52,28],[42,49,31],[43,51,34],[39,47,37],[35,43,40],
  [30,38,43],[24,33,46],[17,26,49],
  [19,27,52],[17,25,55],[21,28,58],[17,25,61],[21,28,64],[17,25,67],
  [19,27,70],[17,25,73],[21,28,76],
  [35,50,76],
];

export function makeOldMine(counterweight=true){return build(OLD_MINE,'Старая шахта',0,7,[...MINE_LAYOUT.mask],{
  piers:[],sealBoundaries:true,blocks:bedrock(counterweight),steps:[...treads,...(counterweight?[[...W.upperDock],[...W.lowerDock]] as Span[]:[])],
  pockets:[[52,79,57,80]],
  openings:[[43,0,46,0],[59,23,59,27],[0,74,0,78]],
},[
  {type:'start',x:5,y:78},
  {type:'sign',x:9,y:78,wall:true,
    text:'Сухая колея ведёт к озеру. По скобам поднимались к шахтному люку.',
    textTg:'Роҳи хушки ароба ба кӯл мебарад. Аз зинаҳои оҳанӣ ба даричаи кон мебаромаданд.',
    textEn:'The dry railbed leads back to the lake. The iron treads climb to the mine hatch.'},
  {type:'gate',x:43,y:1,w:4,h:1,flag:MINE_HATCH_FLAG,style:'bars'},
  {type:'gate',x:59,y:23,w:1,h:5,flag:MINE_YARD_RULE,style:'bars'},
  {type:'lever',...MINE_LAYOUT.lever,flag:MINE_HATCH_FLAG,mineHatch:true},
  {type:'secret',...MINE_CACHE.zone,concealSense:true},
  {type:'qitem',...MINE_CACHE.letter,concealed:true},
  {type:'coins',...MINE_CACHE.purse,purse:true},
  ...(counterweight?[{...W.hatch},{...W.hoist}]:[]),
],{
  zone:'caves',indoor:true,dark:.43,sceneryDensity:.014,platformRating:6,puzzleRating:2,
  decorations:[
    {kind:'lantern',x:8,y:79},{kind:'lantern',x:20,y:67},{kind:'lantern',x:27,y:46},
    {kind:'lantern',x:44,y:37},{kind:'lantern',x:55,y:28},{kind:'lantern',x:42,y:12},{kind:'lantern',x:47,y:6},
  ],
  note:'Старый рудник: по раскосам к голове шахты и к тёплой боковой решётке. Низ ведёт обратно к Подземному озеру.',
});}
export const oldMine=makeOldMine();
