import {build} from './expedition-build';
import {CELL_H,CELL_W,type EntDef,type RoomDef} from './room';
import {SURVEY as Q} from './tugai-survey';
import {SURVEY_FORK_LAYOUT as a,SURVEY_FORK_MASK as MASK,SURVEY_FORK_NORTH_GATE,SURVEY_FORK_ROOM as ROOM,SURVEY_FORK_TREADS} from './tugai-survey-fork-route';

type Box=[number,number,number,number];
function earth(swampLink:boolean):Box[]{
  const air:readonly Box[]=[
    [swampLink?1:4,6,48,10],[11,1,18,12],
    [39,8,51,22],[38,18,50,40],[31,34,49,43],[19,39,40,43],
  ];
  const rock:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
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

export function makeTugaiSurveyFork(lookoutLink=false,swampLink=false):RoomDef{
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...(['ford','brush','bank'] as const).map(part=>({type:'tugaiSurvey',x:a[part][0],y:a[part][1],part})),
  ];
  if(lookoutLink){
    const [l,r,y]=a.lookout;
    openings.push([l,y,r,y]);ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:SURVEY_FORK_NORTH_GATE,style:'shutter'});
  }
  if(swampLink){
    const [x,t,b]=a.swamp;
    openings.push([x,t,x,b]);ents.push({type:'gate',x,y:t,h:b-t+1,flag:Q.route,style:'shutter'});
  }
  return build(ROOM,'Иловая развилка',18,9,[...MASK],{
    piers:[],openings,sealBoundaries:true,blocks:[...earth(swampLink),[39,11,40,11],[39,23,39,23]],
    steps:SURVEY_FORK_TREADS.map(t=>[...t]),water:[[...a.fordWater]],
  },ents,{zone:'tugai',indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2,
    note:'Три следа разной давности: пролёт дороги, гнездовой камыш и сухая кромка.'});
}
