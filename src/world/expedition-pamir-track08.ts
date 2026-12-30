import {build} from './expedition-build';
import {PAMIR_TRACK08_GATE,PAMIR_TRACK08_LAYOUT as L,PAMIR_TRACK08_MASK,PAMIR_TRACK08_ROOM} from './pamir-track08-route';
import {PAMIR_TRACK09_GATE} from './pamir-track09-route';
import type {EntDef,RoomDef} from './room';

type Span=[number,number,number];
export function makePamirTrack08(priorLink=false,track09Link=false):RoomDef{
  const [x,t,b]=L.east;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'platform',...L.platform},
    {type:'pamirTrackShadow',x:L.control[0],y:L.control[1]},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'На тенте оставляли отметку, чтобы ночью определить положение настила.',textTg:'Дар рӯйи хайма нишона мегузоштанд, то шаб ҷойи тахтафаршро ёбанд.',textEn:'A mark was left on the canvas to locate the deck at night.'},
  ];
  if(priorLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_TRACK08_GATE,style:'stone'});
  if(track09Link)ents.push({type:'gate',x:0,y:6,w:1,h:5,flag:PAMIR_TRACK09_GATE,style:'stone'});
  return build(PAMIR_TRACK08_ROOM,'Теневой мост',30,-4,[...PAMIR_TRACK08_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,openings:[...(priorLink?[[x,t,x,b] as [number,number,number,number]]:[]),...(track09Link?[[0,6,0,10] as [number,number,number,number]]:[])],
    shafts:[
      [3,4,11,10],...(track09Link?[[1,6,2,10] as [number,number,number,number]]:[]),[12,3,19,27],[20,4,27,10],
      [20,21,29,27],[30,21,41,24],[42,21,56,27],
      [57,21,61,24],[62,21,77,31],
      [78,21,88,27],[89,22,98,27],[99,20,108,24],[109,21,118,27],
    ],
    steps:[
      ...L.shaft.treads.map((f):Span=>[12,19,f]),
      [...L.rightRecovery],...L.leftRecovery.map((s):Span=>[...s]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:9,puzzleRating:3,
    note:'Под скальным навесом движется настоящая доска. Положение выдаёт её тень на полотне; падение ловит нижний настил.'});
}
