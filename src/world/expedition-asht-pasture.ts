import {ASHT_PASTURE_FIELD_NOTE} from '../story/expedition-asht-pasture';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {ASHT_PASTURE_LAYOUT as a,ASHT_PASTURE_MASK as MASK,ASHT_PASTURE_PURSE,ASHT_PASTURE_ROOM as ROOM} from './asht-pasture-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
// Three connected uses: eastern receiving stone, the grazed bench across the
// ram lane, and a narrow service drop. The orchard continues up from a separate branch.
const air:readonly Box[]=[
  [106,22,118,27],[74,23,111,30],
  [48,21,76,27],[34,25,48,30],
  [35,20,57,24],
  [100,30,109,45],
];
export const ASHT_PASTURE_TREADS:readonly Span[]=[
  [89,95,28],
  [37,47,25],
  [103,108,31],[102,108,34],[101,108,37],[101,108,40],[101,108,43],
];
// Backtrack from the flock's existing upper shelf. Intermediate treads are
// short and staggered; above them the actual bedrock bench leads to the fold.
export const ASHT_PASTURE_CAMP_TREADS:readonly Span[]=[[38,46,22],[44,52,19],[39,47,16],[43,51,13]];
const campAir:readonly Box[]=[[1,6,43,10],[36,5,54,24]];
export const ASHT_PASTURE_ORCHARD_TREADS:readonly Span[]=[[42,48,10],[42,48,7],[43,47,4],[43,46,2]];
const orchardAir:readonly Box[]=[[39,1,49,12]];
function earth(campLink:boolean,orchardLink:boolean):Box[]{
  const rock:Box[]=[],cuts=[...air,...(campLink?campAir:[]),...(orchardLink?orchardAir:[])];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeAshtPasture(trailLink=false,campLink=false,orchardLink=false):RoomDef{
  const [x,t,b]=a.trail,[west,wt,wb]=a.camp,[ol,or,oy]=a.orchard;
  return build(ROOM,'Джайляу',-23,-11,[...MASK],{
    piers:[],sealBoundaries:true,openings:[...(trailLink?[[x,t,x,b] as Box]:[]),...(campLink?[[west,wt,west,wb] as Box]:[]),...(orchardLink?[[ol,oy,or,oy] as Box]:[])],
    // Intact cap over the inherited purse means it cannot be seen from above.
    blocks:[...earth(campLink,orchardLink),...(campLink?[[1,11,42,11] as Box]:[]),[109,28,118,28],[48,28,76,28],[74,31,102,31],[94,42,100,42]],
    steps:[...ASHT_PASTURE_TREADS,...(campLink?ASHT_PASTURE_CAMP_TREADS:[]),...(orchardLink?ASHT_PASTURE_ORCHARD_TREADS:[])].map(s=>[...s]),pockets:[[...a.blind]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:a.note[0],y:a.note[1],wall:true,...ASHT_PASTURE_FIELD_NOTE},
    ...a.sheep.map(([x,y])=>({type:'sheep',x,y})),
    {type:'enemy',kind:'ram',x:a.ram[0],y:a.ram[1]},
    {type:'lamb',id:'pasture',x:a.lamb[0],y:a.lamb[1]},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:ASHT_PASTURE_PURSE,amount:5,purse:true,concealed:true},
  ],{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:1,
    note:'За каменной ложбиной лежит тихая полка отары. С края пастбища можно вернуться к Овечьей тропе.'});
}
