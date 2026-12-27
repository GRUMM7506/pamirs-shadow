import {build} from './expedition-build';
import {UNDER_CUT_GATE,UNDER_CUT_LAYOUT as C,UNDER_CUT_MASK,UNDER_CUT_ROOM} from './under-cut-route';
import type {EntDef,RoomDef} from './room';
import {UNDER_LAMP_GATE,UNDER_LAMP_LAYOUT as L} from './under-lamp-route';
import {RIM_ECHO_ROAD_GATE,RIM_ECHO_ROAD_LAYOUT as E} from './echo-rim-road-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeUnderCut(wavesLink=false,chalkLink=false,lampLink=false,echoLink=false):RoomDef{
  const [x,t,b]=C.east,[l,r,y]=C.roof,[s,z]=C.lower.span,[g,h,f]=C.recess;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:C.start[0],y:C.start[1]},
    {type:'underCutRecords',x:C.choice[0],y:C.choice[1]},
  ];
  if(wavesLink){
    openings.push([x,t,x,b]);ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:UNDER_CUT_GATE,style:'stone'});
  }
  if(chalkLink){
    openings.push([l,y,r,y]);ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:UNDER_CUT_GATE,style:'stone'});
  }
  const [lx,lt,lb]=L.cut;
  if(lampLink){
    openings.push([lx,lt,lx,lb]);
    ents.push({type:'gate',x:lx,y:lt,w:1,h:lb-lt+1,flag:UNDER_LAMP_GATE,style:'stone'});
  }
  if(echoLink){const [el,er,ey]=E.cut;openings.push([el,ey,er,ey]);ents.push({type:'gate',x:el,y:ey,w:er-el+1,h:1,flag:RIM_ECHO_ROAD_GATE,style:'bars'});}
  return build(UNDER_CUT_ROOM,'Монтажная',-9,25,[...UNDER_CUT_MASK],{
    piers:[[1,148,1]],sealBoundaries:true,openings,
    shafts:[
      [1,5,148,10],
      [l,1,r,10],
      [g,11,h,f-1],
      [s,11,z,46],[s,39,58,46],
      ...(echoLink?[[73,11,76,15] as Box]:[]),
    ],
    steps:[
      ...C.entry.treads.slice(0,-1).map((f):Span=>[l,r,f]),
      ...C.lower.treads.slice(0,-1).map((f):Span=>[s,z,f]),
      ...(echoLink?E.cutTreads.map((f):Span=>[73,76,f]):[]),
    ],
  },ents,{zone:'under',secret:true,indoor:true,sceneryDensity:0,platformRating:4,puzzleRating:1,
    note:'Три записи в одном коридоре. Под поворотом — сухая ниша с отметкой; два обратных маршрута не требуют её решения.'});
}
