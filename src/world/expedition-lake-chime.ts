import {build} from './expedition-build';
import {LAKE_CHIME_GATE,LAKE_CHIME_LAYOUT as L,LAKE_CHIME_MASK,LAKE_CHIME_ROOM} from './lake-chime-route';
import {RIM_MIRROR_ROAD_GATE,RIM_MIRROR_ROAD_LAYOUT as M} from './mirror-road-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];
export function makeLakeChime(birdLink=false,hornLink=false,mirrorLink=false):RoomDef{
  const [bl,br,by]=L.birdFloor,[hl,hr,hy]=L.hornFloor,[sl,sr]=L.shaft.span;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:L.start[0],y:L.start[1]},
    {type:'lakeChimeTrial',x:L.receiver[0],y:L.receiver[1]},
    {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,
      text:'С дальнего берега отзывались вечером. Пока приходил ответ, знали, что лодка не потерялась.',
      textTg:'Бегоҳ аз соҳили дур ҷавоб медоданд. То ҷавоб мерасид, медонистанд, ки қаиқ гум нашудааст.',
      textEn:'The far bank answered at dusk. As long as the answer came, they knew the boat had not been lost.'},
  ];
  if(birdLink){
    openings.push([bl,by,br,by]);
    ents.push({type:'gate',x:bl,y:by,w:br-bl+1,h:1,flag:LAKE_CHIME_GATE,style:'stone'});
  }
  if(hornLink){
    openings.push([hl,hy,hr,hy]);
    ents.push({type:'gate',x:hl,y:hy,w:hr-hl+1,h:1,flag:LAKE_CHIME_GATE,style:'stone'});
  }
  if(mirrorLink){openings.push([13,0,16,0]);ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:RIM_MIRROR_ROAD_GATE,style:'stone'});}
  return build(LAKE_CHIME_ROOM,'Отзыв с воды',-17,-23,[...LAKE_CHIME_MASK],{
    piers:[[1,178,1]],sealBoundaries:true,openings,
    shafts:[[4,4,118,10],[36,11,79,14],[sl,11,sr,46],[91,38,178,46],
      ...(mirrorLink?[[13,1,16,3]] as Box[]:[]),...(birdLink?[[bl,47,br,49]] as Box[]:[]),...(hornLink?[[hl,47,hr,49]] as Box[]:[])],
    steps:[
      ...L.shaft.treads.map((f):Span=>f===11?[98,111,f]:f===23?[98,104,f]:f===35?[105,111,f]:f%6===2?[98,109,f]:[102,111,f]),
      ...L.piers.map((s):Span=>[...s]),...L.recovery.map((s):Span=>[...s]),
      ...(mirrorLink?M.chimeTreads.map((f):Span=>[13,16,f]):[]),
      ...(birdLink?[[bl,br,47] as Span]:[]),...(hornLink?[[hl,hr,47] as Span]:[]),
    ],
    blocks:[[36,13,39,14],[54,11,61,14],[76,13,79,14],[105,23,111,23],[98,35,104,35]],
    water:L.water.map((r):Box=>[...r]),
  },ents,{zone:'lake',indoor:true,dark:.29,sceneryDensity:0,platformRating:4,puzzleRating:2,
    note:'Две трубки на сухих берегах и один отражатель над настоящей водой. Нижний проход между гнездом и рупором остаётся свободным.'});
}
