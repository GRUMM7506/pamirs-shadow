import {HEART_BANK_NOTE} from '../story/expedition-tugai-heart';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {TUGAI_HEART_COINS,TUGAI_HEART_LAYOUT as a,TUGAI_HEART_MASK as MASK,TUGAI_HEART_ROOM as ROOM,TUGAI_HEART_VESSEL} from './tugai-heart-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
export const TUGAI_HEART_TREADS:readonly Span[]=[
  [49,55,13],[69,76,14],[122,129,15],[122,130,18],[123,130,21],[124,131,24],[125,132,27],
  ...a.roots.map(([l,r,y]):Span=>[l,r,y]),
];
function earth(oxbowLink:boolean):Box[]{
  const air:readonly Box[]=[
    [oxbowLink?1:3,6,54,10],[48,8,55,14],[53,6,118,14],[69,15,76,15],
    [114,9,131,14],[121,11,135,28],[128,25,136,28],
  ];
  const rock:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<5*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<5*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeTugaiHeart(oxbowLink=false):RoomDef{
  const [x,t,b]=a.oxbow;
  return build(ROOM,'Сердце балки',15,13,[...MASK],{
    piers:[],sealBoundaries:true,openings:oxbowLink?[[x,t,x,b]]:[],
    blocks:[...earth(oxbowLink),[53,13,54,14],[119,15,121,15],[130,24,136,24]],
    steps:TUGAI_HEART_TREADS.map(s=>[...s]),water:[[...a.pool]],pockets:[[...a.blind]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:a.note[0],y:a.note[1],wall:true,...HEART_BANK_NOTE},
    {type:'boss',x:a.boss[0],y:a.boss[1],boss:'albasty'},
    {type:'gate',x:a.retreat[0],y:a.retreat[1],h:a.retreat[2]-a.retreat[1]+1,flag:'boss:albasty',style:'shutter'},
    {type:'gate',x:a.vaultGate[0],y:a.vaultGate[1],h:a.vaultGate[2]-a.vaultGate[1]+1,flag:'all:boss:albasty',style:'stone'},
    {type:'coins',x:a.coins[0],y:a.coins[1],key:TUGAI_HEART_COINS,amount:5,purse:true,concealed:true},
    {type:'vessel',x:a.vessel[0],y:a.vessel[1],key:TUGAI_HEART_VESSEL,concealed:true},
  ],{zone:'tugai',boss:'albasty',music:'boss8',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2,
    note:'Пережди выпад над старой заводью. После удара Албасты остаётся ненадолго на сухом берегу.'});
}
