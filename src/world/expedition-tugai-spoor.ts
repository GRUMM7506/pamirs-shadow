import {SPOOR_DEN_NOTE,SPOOR_TRACK_NOTE} from '../story/expedition-spoor';
import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {TUGAI_NET_GATE,TUGAI_NET_LAYOUT as N} from './net-route';
import {WAVES_GATE,WAVES_LAYOUT as W} from './waves-route';
import {SPOOR_GATE,SPOOR_LAYOUT as S,SPOOR_MASK,SPOOR_ROOM} from './spoor-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeTugaiSpoor(willowLink=false,wavesLink=false,netLink=false):RoomDef{
  const [x,t,b]=S.willow.spoor,[l,r]=S.shaft.span;
  const openings:Box[]=willowLink?[[x,t,x,b]]:[];
  const [wx,wt,wb]=W.spoor.spoor;
  const [wl,wr,wf]=W.spoorBank.landing;
  if(wavesLink)openings.push([wx,wt,wx,wb]);
  const [nx,nt,nb]=N.spoor;
  if(netLink)openings.push([nx,nt,nx,nb]);
  const ents:EntDef[]=[
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'sign',x:S.track[0],y:S.track[1],wall:true,...SPOOR_TRACK_NOTE},
    {type:'sign',x:S.sketch[0],y:S.sketch[1],wall:true,spoorInside:true,...SPOOR_DEN_NOTE},
    {type:'tugaiSpoorBoar',x:S.boar[0],y:S.boar[1]},
  ];
  if(willowLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,style:'shutter',flag:SPOOR_GATE});
  if(wavesLink)ents.push({type:'gate',x:wx,y:wt,w:1,h:wb-wt+1,style:'shutter',flag:WAVES_GATE});
  if(netLink)ents.push({type:'gate',x:nx,y:nt,w:1,h:nb-nt+1,style:'shutter',flag:TUGAI_NET_GATE});
  const room=build(SPOOR_ROOM,'Затоптанный след',11,16,[...SPOOR_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[...S.bank.map(([a,z,f]):Box=>[a,f-7,z,f-1]),
      [l,11,r,S.shaft.floor-1],[6,24,28,27],[5,40,28,45],
      ...(wavesLink?[[wl,wt,wr,wf-1] as Box]:[]),
      ...(netLink?[[1,4,15,10] as Box]:[])],
    steps:[...S.shaft.treads.map((f):Span=>[l,r,f]),[...S.westRefuge],...(wavesLink?[[...W.spoorBank.board] as Span,[...W.spoorBank.catwalk] as Span]:[])],
    blocks:[[12,24,12,25]],water:[[...S.shallows]],
  },ents,{zone:'tugai',indoor:true,dark:.15,sceneryDensity:0,platformRating:4,puzzleRating:1});
  // This is an interior two-block silt plug, never a room boundary.
  const [left,top,,bottom]=S.plug;
  for(let y=top;y<=bottom;y++){
    const row=room.rows[y]!;
    room.rows[y]=row.slice(0,left)+'%'+row.slice(left+1);
  }
  return room;
}
