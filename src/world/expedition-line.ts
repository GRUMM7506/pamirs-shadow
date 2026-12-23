import { LINE_HOME_GATE,LINE_LAYOUT as L,LINE_MASK,LINE_RAIL_GATE,LINE_ROOM,LINE_YARD_GATE } from './line-route';
import { build } from './expedition-build';
import type { EntDef,RoomDef } from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeLine(yardLink=false,railLink=false,homeLink=false):RoomDef{
  const [yx,yt,yb]=L.yard.line,[rl,rr,ry]=L.rail.line,[hl,hr,hy]=L.home.line;
  const openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'lineSighting',x:L.station[0],y:L.station[1]},
  ];
  if(yardLink){
    openings.push([yx,yt,yx,yb]);
    ents.push({type:'gate',x:yx,y:yt,w:1,h:yb-yt+1,flag:LINE_YARD_GATE,style:'stone'});
  }
  if(railLink){
    openings.push([rl,ry,rr,ry]);
    ents.push({type:'gate',x:rl,y:ry,w:rr-rl+1,h:1,flag:LINE_RAIL_GATE,style:'shutter'});
  }
  if(homeLink){
    openings.push([hl,hy,hr,hy]);
    ents.push({type:'gate',x:hl,y:hy,w:hr-hl+1,h:1,flag:LINE_HOME_GATE,style:'stone'});
  }
  return build(LINE_ROOM,'Прямая угольщика',-28,-4,[...LINE_MASK],{
    // The solid cutout and unused gallery arms stay rock; every working support is in an owned cell.
    piers:[[1,148,1]],sealBoundaries:true,openings,
    shafts:[
      ...L.banks.map(([a,z,f]):Box=>[a,20,z,f-1]),
      [rl,23,rr,ry-1],
      ...(homeLink?[[hl,1,hr,L.homeShaft.floor-1] as Box]:[]),
    ],
    steps:[
      [...L.railLip],
      ...(homeLink?L.homeShaft.treads.map((f):Span=>[hl,hr,f]):[]),
    ],
  },ents,{zone:'ruins',indoor:true,dark:.31,sceneryDensity:0,platformRating:4,puzzleRating:3});
}
