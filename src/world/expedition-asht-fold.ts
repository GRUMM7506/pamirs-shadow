import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {ASHT_FOLD_HEART,ASHT_FOLD_LAYOUT as a,ASHT_FOLD_MASK as MASK,ASHT_FOLD_ROOM as ROOM} from './asht-fold-route';

import {WOOL_FOLD_GATE} from './wool-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  [100,5,118,10],[94,7,103,14],
  [30,4,95,14],[14,4,30,14],
];
export const ASHT_FOLD_TREADS:readonly Span[]=[[96,99,13],[21,28,12]];
function earth():Box[]{
  const rock:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeAshtFold(orchardLink=false,woolLink=false):RoomDef{
  const [x,t,b]=a.orchard, [left,right,roof]=a.wool;
  const {cap:[cl,cr,cy],deck,jambs}=a.woolCollar;
  return build(ROOM,'Кошара Хуршеда',-26,-14,[...MASK],{
    piers:[],sealBoundaries:true,openings:[
      ...(orchardLink?[[x,t,x,b] as Box]:[]),
      ...(woolLink?[[left,roof-1,right,roof] as Box]:[]),
    ],
    // The gate runs from the real roof to the stone arena deck. Its far
    // side is a high dry receiving porch, not part of any attack lane.
    blocks:[...earth(),[100,11,118,14],[7,11,13,11],...(woolLink?[[cl,cy,cr,cy] as Box]:[])],
    steps:[...ASHT_FOLD_TREADS,...(woolLink?[deck]:[])].map(s=>[...s]),
    pockets:[[...a.blind]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'boss',boss:'khurshed',x:a.boss[0],y:a.boss[1]},
    {type:'gate',flag:'boss:khurshed',style:'shutter',x:a.retreat[0],y:a.retreat[1],h:a.retreat[2]-a.retreat[1]+1},
    {type:'gate',flag:'all:boss:khurshed',style:'stone',x:a.vaultGate[0],y:a.vaultGate[1],h:a.vaultGate[2]-a.vaultGate[1]+1},
    ...(woolLink?[
      {type:'gate',flag:WOOL_FOLD_GATE,style:'bars',x:left,y:roof,w:right-left+1,h:1},
      // The water hatch leads only into the collar. These are internal shutters
      // with the original Fold win proof, including the old faux corner behind one.
      ...jambs.map(([x,y,w,h])=>({type:'gate',flag:'all:boss:khurshed',style:'stone',x,y,w,h})),
    ]:[]),
    {type:'npc',id:'khurshed',x:a.tea[0],y:a.tea[1]},
    {type:'lamb',id:'fold',x:a.lamb[0],y:a.lamb[1]},
    {type:'heart',x:a.heart[0],y:a.heart[1],key:ASHT_FOLD_HEART,concealed:true},
  ],{zone:'asht',boss:'khurshed',music:'boss9',secret:true,indoor:true,sceneryDensity:0,platformRating:3,puzzleRating:1,
    note:'Входная терраса отделена от настила для поединка. Вернуться в сад можно, не вступая в бой.'});
}
