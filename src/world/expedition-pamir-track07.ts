import {build} from './expedition-build';
import {PAMIR_TRACK07_GATE,PAMIR_TRACK07_LAYOUT as L,PAMIR_TRACK07_MASK,PAMIR_TRACK07_ROOM} from './pamir-track07-route';
import {PAMIR_TRACK08_GATE} from './pamir-track08-route';
import type {EntDef,RoomDef} from './room';
import {RIM_WIND_ROAD_GATE,RIM_WIND_ROAD_LAYOUT as W} from './wind-rim-road-route';

type Span=[number,number,number];
export function makePamirTrack07(priorLink=false,track08Link=false,windLink=false):RoomDef{
  const [l,r,y]=L.roof;
  const ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'anchor',x:L.ring[0],y:L.ring[1]},
    {type:'pamirTrackContinuous',x:L.facet[0],y:L.facet[2],w:L.facet[1]-L.facet[0]+1},
    {type:'sign',x:5,y:43,wall:true,text:'В укрытии не торопили тех, кто впервые брался за Нить.',textTg:'Дар паноҳгоҳ онҳоеро, ки бори аввал Нахро мегирифтанд, шитоб намедоданд.',textEn:'In the shelter, nobody hurried those taking up the Thread for the first time.'},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Здесь ветер ненадолго затихает. На снегу остаётся след только тех, кто пошёл дальше.',textTg:'Дар ин ҷо шамол муддати кӯтоҳ ором мешавад. Дар барф танҳо изи онҳое мемонад, ки пеш рафтанд.',textEn:'Here the wind quiets briefly. Only the tracks of those who went farther remain in the snow.'},
  ];
  if(priorLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:PAMIR_TRACK07_GATE,style:'stone'});
  if(track08Link)ents.push({type:'gate',x:0,y:40,w:1,h:5,flag:PAMIR_TRACK08_GATE,style:'stone'});
  if(windLink)ents.push({type:'gate',x:W.track[0],y:W.track[1],w:1,h:5,flag:RIM_WIND_ROAD_GATE,style:'stone'});
  const rDef=build(PAMIR_TRACK07_ROOM,'Без земли',34,-5,[...PAMIR_TRACK07_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings:[...(priorLink?[[l,y,r,y] as [number,number,number,number]]:[]),...(track08Link?[[0,40,0,44] as [number,number,number,number]]:[]),...(windLink?[[89,6,89,10] as [number,number,number,number]]:[])],
    shafts:[
      [4,4,9,10],[10,3,17,47],[18,4,29,10],[30,5,44,12],
      [45,3,59,9],[60,5,69,12],[70,4,88,10],[73,1,79,3],
      [3,38,9,43],...(track08Link?[[1,40,2,44] as [number,number,number,number]]:[]),[18,44,20,47],[21,35,25,47],
      [26,35,28,40],[26,45,28,47],[29,35,35,47],
      [36,35,40,40],[36,42,40,47],[41,36,43,47],
      [44,36,55,42],[56,38,65,45],[66,37,79,43],
    ],
    steps:[
      ...L.roofSteps.map((s):Span=>[...s]),
      ...L.shaft.treads.map((f):Span=>[10,17,f]),
      ...L.recovery.map((s):Span=>[...s]),
    ],
  },ents,{zone:'pamir',indoor:false,sceneryDensity:0,platformRating:9,puzzleRating:2,
    note:'Отскок от одной стены к другой, удар вниз по белой грани и Нить без единого касания земли.'});
  for(let x=L.facet[0];x<=L.facet[1];x++){const f=L.facet[2];rDef.rows[f]=rDef.rows[f]!.slice(0,x)+'I'+rDef.rows[f]!.slice(x+1);}
  return rDef;
}
