import {build} from './expedition-build';
import {FLUME_LAYOUT as F,FLUME_MASK,FLUME_ROOM,FLUME_SHORE_GATE,FLUME_SLUICE_GATE,FLUME_STORE_GATE,FLUME_WHEEL_GATE} from './flume-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
const cut=([l,r,f]:readonly [number,number,number],t:number):Box=>[l,t,r,f-1];

export function makeFlume(wheelLink=false,storeLink=false,sluiceLink=false,shoreLink=false):RoomDef{
  const [wl,wr,wy]=F.wheel.flume,[tl,tr,ty]=F.shore.flume;
  const [sx,st,sb]=F.store.flume,[lx,lt,lb]=F.sluice.flume;
  const [al,ar]=F.branchSpan;
  const openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:F.start[0],y:F.start[1]},
    {type:'flumeLowerShaft',x:F.shaft[0],y:F.shaft[1]},
    {type:'platform',...F.upper,suspended:true},
    {type:'platform',...F.lower,suspended:true},
  ];
  if(wheelLink){
    openings.push([wl,wy,wr,wy]);
    ents.push({type:'gate',x:wl,y:wy,w:wr-wl+1,h:1,flag:FLUME_WHEEL_GATE,style:'shutter'});
  }
  if(storeLink){
    openings.push([sx,st,sx,sb]);
    ents.push({type:'gate',x:sx,y:st,w:1,h:sb-st+1,flag:FLUME_STORE_GATE,style:'shutter'});
  }
  if(sluiceLink){
    openings.push([lx,lt,lx,lb]);
    ents.push({type:'gate',x:lx,y:lt,w:1,h:lb-lt+1,flag:FLUME_SLUICE_GATE,style:'shutter'});
  }
  if(shoreLink){
    openings.push([tl,ty,tr,ty]);
    ents.push({type:'gate',x:tl,y:ty,w:tr-tl+1,h:1,flag:FLUME_SHORE_GATE,style:'shutter'});
  }
  return build(FLUME_ROOM,'Холостой лоток',-4,-17,[...FLUME_MASK],{
    sealBoundaries:true,piers:[[1,118,1]],openings,
    shafts:[
      // Let each real cage pass the entire span without brushing the rim.
      [9,3,16,F.upperCatch-1],[13,1,16,2],[66,59,73,F.lowerCatch-1],
      ...F.middleBanks.map((bank,i)=>cut(bank,i===0?49:52)),
      ...F.lowerBanks.map((bank,i)=>cut(bank,i===0?109:104)),
      // The separate old-sluice wing has a rooted static return. No
      // intermediate cage timing or grip is needed to reach its threshold.
      [80,56,85,78],[76,74,88,78],[42,111,46,117],
    ],
    steps:[
      [...F.topTread],[...F.bridge],...F.branchTreads.map((f):[number,number,number]=>[al,ar,f]),
      ...(shoreLink?[[...F.shoreTread] as [number,number,number]]:[]),
    ],
  },ents,{zone:'varzob',indoor:true,dark:.39,sceneryDensity:0,platformRating:4,puzzleRating:1});
}
