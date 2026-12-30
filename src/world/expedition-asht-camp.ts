import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {ASHT_CAMP_LAYOUT as a,ASHT_CAMP_MASK as MASK,ASHT_CAMP_ROOM as ROOM} from './asht-camp-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  [45,5,58,10],[24,4,47,10],[4,5,26,10],[1,6,5,10],
  [18,10,25,19],[6,15,21,19],
];
export const ASHT_CAMP_TREADS:readonly Span[]=[[22,25,14],[17,25,17]];

function earth():Box[]{
  const rock:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<2*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<2*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeAshtCamp(pastureLink=false,saltLink=false):RoomDef{
  const [x,t,b]=a.pasture,[west,wt,wb]=a.salt;
  return build(ROOM,'Кош',-25,-11,[...MASK],{
    piers:[],sealBoundaries:true,openings:[...(pastureLink?[[x,t,x,b] as Box]:[]),...(saltLink?[[west,wt,west,wb] as Box]:[])],
    blocks:[...earth(),[1,11,21,11]],steps:ASHT_CAMP_TREADS.map(s=>[...s]),
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'save',x:a.save[0],y:a.save[1]},
    {type:'npc',id:'umed',x:a.umed[0],y:a.umed[1]},
    {type:'pen',x:a.pen[0],y:a.pen[1],w:a.pen[2]},
    {type:'ashtWater',part:'trough',x:a.trough[0],y:a.trough[1]},
  ],{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:2,puzzleRating:1,
    note:'Умед сидит у чайника. Под сухой террасой закреплён плетень загона; справа тропа на пастбище.'});
}
