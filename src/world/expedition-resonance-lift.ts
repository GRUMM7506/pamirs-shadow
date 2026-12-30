import {RESONANCE_LIFT_TOP_NOTE,RESONANCE_LIFT_BOTTOM_NOTE} from '../story/expedition-resonance-lift';
import {build} from './expedition-build';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {RESONANCE_LIFT_LAYOUT as a,RESONANCE_LIFT_MASK as MASK,RESONANCE_LIFT_ROOM as ROOM} from './resonance-lift-route';

type Box=[number,number,number,number];
const air:readonly Box[]=[
  [...a.shaft],
  [51,21,88,27],
  [51,56,73,61],
];
function earth(archLink:boolean):Box[]{
  const [l,r,f]=a.archApron;
  const clear:readonly Box[]=archLink?[...air,[l,f-6,r,f-1]]:air;
  const rock:Box[]=[];
  for(let y=1;y<4*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !clear.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeResonanceLift(mirrorLink=false,archLink=false):RoomDef{
  const [x,t,b]=a.mirror;
  const [archX,archTop,archBottom]=a.arch;
  const openings:Box[]=[];
  if(mirrorLink)openings.push([x,t,x,b]);
  if(archLink)openings.push([archX,archTop,archX,archBottom]);
  return build(ROOM,'Каблук проводника',-31,14,[...MASK],{
    piers:[],sealBoundaries:true,openings,
    // Platform and rider have one uninterrupted empty column. At the
    // lower end, a missed transfer lands on rock one tile below the cabin.
    blocks:earth(archLink),
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'platform',...a.lift,liftResonance:true},
    {type:'sign',x:a.upperSign[0],y:a.upperSign[1],wall:true,...RESONANCE_LIFT_TOP_NOTE},
    {type:'sign',x:a.lowerSign[0],y:a.lowerSign[1],wall:true,...RESONANCE_LIFT_BOTTOM_NOTE},
  ],{zone:'caves',indoor:true,dark:.53,sceneryDensity:0,platformRating:3,puzzleRating:1,
    note:'Над одними и теми же камнями шаги звучат иначе, чем на кабине. Подъёмник возвращается сам.'});
}
