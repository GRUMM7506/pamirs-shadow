import {DEN_BANK_NOTE} from '../story/expedition-tugai-den';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type EntDef,type RoomDef} from './room';
import {TUGAI_DEN_HEART,TUGAI_DEN_LAYOUT as a,TUGAI_DEN_MASK as MASK,TUGAI_DEN_ROOM as ROOM} from './tugai-den-route';
type Box=[number,number,number,number];
type Span=[number,number,number];
export const TUGAI_DEN_TREADS:readonly Span[]=[
  [71,77,13],[76,82,11],[78,83,14],[79,85,17],[77,86,20],[76,85,23],[75,84,26],
  ...a.roots.map(([l,r,y]):Span=>[l,r,y]),
];
function earth(groveLink:boolean):Box[]{
  const air:readonly Box[]=[
    [12,11,30,14],[25,6,73,14], [71,6,88-(groveLink?0:3),10],
    [71,9,79,14], [76,8,87,29],[83,10,87,26],
  ];
  const rock:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeTugaiDen(groveLink=false):RoomDef{
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:84,y:10,wall:true,...DEN_BANK_NOTE},
    {type:'boss',x:a.boar[0],y:a.boar[1],boss:'boar'},
    {type:'gate',x:a.retreat[0],y:a.retreat[1],h:a.retreat[2]-a.retreat[1]+1,flag:'boss:boar',style:'shutter'},
    {type:'gate',x:a.cacheGate[0],y:a.cacheGate[1],h:a.cacheGate[2]-a.cacheGate[1]+1,flag:'all:boss:boar',style:'stone'},
    {type:'heart',x:a.heart[0],y:a.heart[1],key:TUGAI_DEN_HEART,concealed:true},
  ];
  if(groveLink)openings.push([a.grove[0],a.grove[1],a.grove[0],a.grove[2]]);
  return build(ROOM,'Кабанья лёжка',7,10,[...MASK],{
    piers:[],sealBoundaries:true,openings,
    // The shelter bed is solid, and its last climb to f26 is only three tiles.
    // Cover the full dry bay so dropping at either edge cannot go below f29.
    blocks:[...earth(groveLink),[83,11,88,11],[74,13,75,16],[76,29,87,30]],
    steps:TUGAI_DEN_TREADS.map(t=>[...t]),pockets:[[...a.blind]],
  },ents,{zone:'tugai',boss:'boar',music:'boss7',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:1,
    note:'Приют перед боем; после первого удара копыта высокие корни держат путь над линией тарана.'});
}
