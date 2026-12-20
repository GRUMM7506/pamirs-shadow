import { TILE } from '../config';
import { build } from './expedition-build';
import { HISOR_HALL_OPEN } from './expedition-hisor-hall';
import { HISOR_WATCH_CHANGE_KEPT } from './expedition-hisor-watch-change';
import { HISOR_LEDGER } from './hisor-ledger';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_THRONE_ROOM='h_throne';
export const HISOR_THRONE_MASK=['0111','0100','1100'] as const;
export const HISOR_THRONE_DUNGEON_GATE=HISOR_WATCH_CHANGE_KEPT;
export const HISOR_THRONE_PROOF=[HISOR_WATCH_CHANGE_KEPT,HISOR_LEDGER.done,HISOR_HALL_OPEN] as const;
export const HISOR_THRONE_LAYOUT={
  dungeon:[0,40,44],gateRoof:[43,46,0],start:[5,44],
  galleryFloor:45,shaft:[43,46],rest:[50,11],
  arena:{
    floor:12,west:60,east:91,shutterTop:6,wakeWest:64,wakeEast:87,
    shadow:[76,11],focusX:76,
  },
  keeper:{entity:[103,11],standing:[98,108],floor:12},
} as const;
export const HISOR_THRONE_ARENA_X=[
  (HISOR_THRONE_LAYOUT.arena.west+1)*TILE,HISOR_THRONE_LAYOUT.arena.east*TILE,
] as const;

export function isAuthoredHisorThrone(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===HISOR_THRONE_ROOM&&r.x===-4&&r.y===7&&r.w===4&&r.h===3&&r.footprint?.join('/')===HISOR_THRONE_MASK.join('/');
}

type Box=[number,number,number,number];
type Tread=[number,number,number];
const air:readonly Box[]=[
  [1,40,48,44],[7,39,20,40],[22,38,32,40], // the dry lower landing and covered approach
  [39,9,49,44],[37,29,40,35],[47,19,51,25], // masonry-backed flights rise inside the L
  [35,7,59,11],[37,6,53,8], // protected upper retreat, not a second exit
  [60,6,91,11],[61,4,90,6],[67,3,85,5],[71,2,81,4], // clear high vault above a single fighting floor
  [92,7,109,11],[96,4,108,8],[101,3,106,5], // out of the fight, a high rounded recess on grounded stone
];
const treads:Tread[]=[
  [40,46,42],[43,49,39],[40,46,36],
  [41,48,33],[43,49,30],[40,46,27],
  [41,48,24],[43,49,21],[40,46,18],
  [41,48,15],[43,49,12],
];
const masses:Box[]=[
  [37,29,39,30],[49,19,51,20],
  [35,7,36,8],[56,7,59,8], // lintel between the stair landing and the fight
  [93,7,96,8],[108,4,109,7], // the quiet recess is solid backed, with no suggestion of a side passage
];

function stone(hatchLink:boolean):Box[] {
  const out:Box[]=[],cuts=hatchLink?[...air,[41,1,48,8] as Box]:air;
  for(let y=1;y<3*CELL_H-1;y++){
    const row=HISOR_THRONE_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const from=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

/** 090 collision body only: no Shadow, Keeper, hatch, ending or other transition installed here. */
export function makeHisorThrone(dungeonLink=false,hatchLink=false,post:readonly EntDef[]=[]):RoomDef {
  const a=HISOR_THRONE_LAYOUT,[x,t,b]=a.dungeon;
  const openings:Box[]=dungeonLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:36,y:44,dir:'up',wall:true,
      text:'К тронному настилу ведут каменные скобы. По ним можно вернуться на нижнюю полку.',
      textTg:'Зинаҳои сангин ба саҳни тахт мебаранд. Аз ҳамон зинаҳо ба рафи поён баргард.',
      textEn:'The stone treads climb to the throne floor. Use them to return to the lower landing.'},
    {type:'sign',x:52,y:11,dir:'left',wall:true,
      text:'Слева скобы на нижнюю полку. Впереди высокий свод Тронного зала.',
      textTg:'Дар чап зинаҳо ба рафи поёнанд. Пештар тоқҳои баланди толори тахтанд.',
      textEn:'The steps on the left lead down to the lower landing. The tall throne vault is ahead.'},
  ];
  if(dungeonLink)ents.push({
    type:'gate',x,y:t,w:1,h:b-t+1,flag:HISOR_THRONE_DUNGEON_GATE,style:'stone',
  },{type:'sign',x:5,y:44,dir:'left',wall:true,
    text:'Налево по сухому полу можно вернуться в Подземелье.',
    textTg:'Аз фарши хушк ба чап равӣ, ба Зиндон бармегардӣ.',
    textEn:'The dry floor to the left leads back to the Dungeon.'});
  if(hatchLink){
    const [l,r,y]=a.gateRoof;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:'h_hatch',style:'bars'});
  }
  if(post.length){
    const arena=a.arena;
    ents.push({type:'boss',boss:'shadow',x:arena.shadow[0],y:arena.shadow[1]});
    for(const sx of [arena.west,arena.east])ents.push({
      type:'gate',x:sx,y:arena.shutterTop,w:1,h:arena.floor-arena.shutterTop,flag:'boss:shadow',style:'bars',
    });
    ents.push(...post);
  }
  return build(HISOR_THRONE_ROOM,'Тронный зал',-4,7,[...HISOR_THRONE_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...stone(hatchLink),...masses],steps:[...treads,...(hatchLink?[[41,48,3],[41,48,6],[41,48,9]] as Tread[]:[])],
  },ents,{
    zone:'hisor',indoor:true,...(post.length?{boss:'shadow',music:'final' as const}:{}),dark:.56,sceneryDensity:.008,platformRating:3,puzzleRating:1,
    decorations:[
      {kind:'lantern',x:7,y:45},{kind:'lantern',x:33,y:45},
      {kind:'lantern',x:47,y:33},{kind:'lantern',x:48,y:21},
      {kind:'lantern',x:51,y:12},{kind:'lantern',x:94,y:12},{kind:'lantern',x:107,y:12},
    ],
    note:'Сухая лестница связывает нижнюю полку, укрытый привал и широкий тронный настил. Ниша за ним стоит на сплошном камне.',
  });
}
