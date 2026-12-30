import {build} from './expedition-build';
import {LAKE_DOOR_GATE,LAKE_DOOR_LAYOUT as D,LAKE_DOOR_MASK,LAKE_DOOR_ROOM} from './lake-door';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeLakeDoor(rockLink=false,stairsLink=false):RoomDef {
  const [l,r,y]=D.roof,[ex,et,eb]=D.east;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:D.start[0],y:D.start[1]},
    {type:'lakeDoorTrial',x:D.cord[0],y:D.cord[1]},
  ];
  if(rockLink){
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:LAKE_DOOR_GATE,style:'shutter'});
  }
  if(stairsLink){
    openings.push([ex,et,ex,eb]);
    ents.push({type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:LAKE_DOOR_GATE,style:'shutter'});
  }
  return build(LAKE_DOOR_ROOM,'Дверь со следом воды',-29,-8,[...LAKE_DOOR_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[[4,1,25,16],[7,17,25,27],[1,23,58,27],[30,18,53,24],[4,28,9,30],[10,28,10,29]],
    steps:D.shaft.treads.filter(f=>f!==25).map((f):Span=>[10,20,f]).concat([[21,25,25]]),
    blocks:[[33,25,35,25],[36,24,53,24],[54,18,54,24]],
    water:[[4,28,10,30]],
  },ents,{zone:'lake',indoor:true,dark:.37,sceneryDensity:0,platformRating:5,puzzleRating:2,
    note:'Сухой шнур, отражение рукояти в небольшом углублении и отдельная спальня над проходом. Вернуться можно, не открывая спальню.'});
}
