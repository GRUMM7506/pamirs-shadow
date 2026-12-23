import { build } from './expedition-build';
import type { EntDef,RoomDef } from './room';
import { REST_GATE,REST_LAYOUT as R,REST_MASK,REST_ROOM } from './rest-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeRest(vaultLink=false):RoomDef{
  const [l,r,y]=R.vault.rest;
  const openings:Box[]=vaultLink?[[l,y,r,y]]:[];
  const ents:EntDef[]=[
    {type:'start',x:R.start[0],y:R.start[1]},
    {type:'potterRest',x:R.bench[0],y:R.bench[1]},
  ];
  if(vaultLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:REST_GATE,style:'stone'});
  return build(REST_ROOM,'Беседка гончара',-32,-2,[...REST_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[[8,5,28,R.floor-1],...(vaultLink?[[l,1,r,4] as Box]:[])],
    steps:vaultLink?R.treads.map((f):Span=>[l,r,f]):[],
  },ents,{zone:'ruins',indoor:true,dark:.18,sceneryDensity:0,platformRating:2,puzzleRating:1});
}
