import {PAMIR_GLACIER_SIGNS} from '../story/expedition-pamir-glacier';
import {GLACIER_HEART} from './expedition-glacier-heart';
import {build} from './expedition-build';
import {GLACIER_LEDGE_GATE,GLACIER_SHRINE_GATE,PAMIR_GLACIER_MASK,PAMIR_GLACIER_ROOM} from './pamir-glacier-route';
import {CELL_H,CELL_W} from './room';

export const GLACIER_LAYOUT={
  ice:[43,46,101],ledge:[0,6,10],shrine:[59,6,10],heart:[GLACIER_HEART.x,GLACIER_HEART.y],camp:[13,16,0],
  bottomFloor:99,
} as const;
const a=GLACIER_LAYOUT;
type Box=[number,number,number,number];
type Tread=[number,number,number];
const air:readonly Box[]=[
  [1,4,58,10],[19,2,47,4],[13,1,18,4],
  [32,11,42,14],[9,11,27,36],
  [18,34,54,48],[33,47,54,63],[34,61,53,100],
];
function stone():Box[]{
  const out:Box[]=[];
  for(let y=1;y<CELL_H*PAMIR_GLACIER_MASK.length-1;y++){
    const mask=PAMIR_GLACIER_MASK[Math.floor(y/CELL_H)]!;
    const closed=(x:number)=>mask[Math.floor(x/CELL_W)]==='1'&&!air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<CELL_W*2-1;){
      if(!closed(x)){x++;continue;}
      const l=x++;
      while(x<CELL_W*2-1&&closed(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}

export const GLACIER_TREADS:readonly Tread[]=[
  [43,46,99],[38,48,96],[38,46,93],[36,44,90],[38,47,87],
  [41,50,84],[42,51,81],[44,53,78],[44,53,75],[42,50,72],
  [39,48,69],[38,46,66],[35,44,63],[35,44,60],[38,47,57],
  [41,52,54],[42,51,51],[43,50,48],[43,52,45],[39,49,42],
  [32,44,39],[22,34,37],[21,26,34],[18,25,31],[16,23,28],
  [15,22,25],[11,20,22],[12,21,19],[12,21,17],[14,22,14],
  [9,27,11],[13,18,8],[13,18,5],[13,17,2],[32,42,11],[32,34,13],
  [30,37,43],[32,39,40],
];
const [l,r,b]=a.ice;
export const pamirGlacier=build(PAMIR_GLACIER_ROOM,'Ледник',10,-5,[...PAMIR_GLACIER_MASK],{
  piers:[],sealBoundaries:true,
  blocks:[
    ...stone(),
    [1,11,8,16],[28,11,31,15],[43,11,58,16],
    [33,15,42,16],[18,46,35,48], // wolf's optional covered bank
    [34,63,37,65], // stone foot under the outer third of the narrow rib
    [34,99,42,100],[47,99,53,100], // keep the four-wide return honest
  ],
  steps:GLACIER_TREADS.map(t=>[...t]),
  openings:[
    [l,b,r,b],[a.camp[0],a.camp[2],a.camp[1],a.camp[2]],
    [a.ledge[0],a.ledge[1],a.ledge[0],a.ledge[2]],
    [a.shrine[0],a.shrine[1],a.shrine[0],a.shrine[2]],
  ],
},[
  {type:'start',x:48,y:98},
  {type:'enemy',kind:'wolf',x:24,y:45,patrol:5},
  {type:'enemy',kind:'eagle',x:49,y:6},
  {type:'heart',...GLACIER_HEART},
  {type:'sign',x:48,y:98,...PAMIR_GLACIER_SIGNS.return},
  {type:'sign',x:7,y:10,...PAMIR_GLACIER_SIGNS.lookout},
  {type:'sign',x:55,y:10,...PAMIR_GLACIER_SIGNS.shrine},
  {type:'anchor',x:40,y:86},{type:'anchor',x:47,y:70},{type:'anchor',x:21,y:29},
  {type:'gate',x:a.ledge[0],y:a.ledge[1],h:5,flag:GLACIER_LEDGE_GATE,style:'shutter'},
  {type:'gate',x:a.shrine[0],y:a.shrine[1],h:5,flag:GLACIER_SHRINE_GATE,style:'shutter'},
],{
  zone:'pamir',indoor:true,dark:.18,sceneryDensity:.013,platformRating:7,puzzleRating:1,
  decorations:[
    {kind:'lantern',x:49,y:99},{kind:'lantern',x:48,y:75},{kind:'lantern',x:45,y:54},
    {kind:'lantern',x:30,y:37},{kind:'lantern',x:17,y:14},{kind:'cairn',x:39,y:15},
  ],
  note:'Сухой подхват со склона, ледниковая смена ярусов и верхняя обходная полка.',
});
