import {build} from './expedition-build';
import {LOW_VANE_GATE} from './low-route';
import type {EntDef,RoomDef} from './room';
import {VANE_LAYOUT as V,VANE_MASK,VANE_RIBS_GATE,VANE_ROOM} from './vane-route';

type Box=[number,number,number,number];

export function makeShepherdVane(ribsLink=false,lowLink=false):RoomDef{
  const [l,r,y]=V.ribs.vane,[nl,nr]=V.north.span;
  const [wl,wr,wf]=V.west,[el,er,ef]=V.east,[cl,cr,cf]=V.catch;
  const openings:Box[]=ribsLink?[[l,y,r,y]]:[];
  const [vl,vr,vy]=V.low.vane;
  const [se,sr]=V.service.east,[sl,sw]=V.service.west;
  const turn=V.service.turn;
  if(lowLink)openings.push([vl,vy,vr,vy]);
  const ents:EntDef[]=[
    {type:'start',x:V.start[0],y:V.start[1]},
    {type:'vaneMeasure',x:V.vane[0],y:V.vane[1]},
    {type:'vaneWeight',x:V.weight[0],y:V.weight[1]},
    {type:'vaneCounterweight',x:V.deposit[0],y:V.deposit[1]},
  ];
  if(ribsLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:VANE_RIBS_GATE,style:'shutter'});
  if(lowLink)ents.push({type:'gate',x:vl,y:vy,w:vr-vl+1,h:1,flag:LOW_VANE_GATE,style:'shutter'});
  return build(VANE_ROOM,'Флюгер пастуха',8,-22,[...VANE_MASK],{
    piers:[[1,58,1]],sealBoundaries:true,openings,
    shafts:[
      [nl,1,nr,wf-1],
      [wl,14,wr,wf-1],
      [el,18,er,ef-1],
      // The two stone lips frame one three-tile gap. A missed leap cannot
      // enter the service shaft from this safety catch.
      [cl,19,cr,cf-1],
      [27,14,29,20],
      // Reach the low route from the far bank's deliberate one-way drop,
      // not from the missed-jump catch. Cross between atlas columns only
      // in the tall shared cell, before the right column ends at row 85.
      ...(lowLink?[[se,ef,sr,turn-1],[sl,turn-4,sr,turn-1],[sl,turn,sw,vy-1]] as Box[]:[]),
    ],
    steps:[
      ...V.north.treads.map((f):[number,number,number]=>[nl,nr,f]),
      ...V.recovery.map(([x0,x1,f]):[number,number,number]=>[x0,x1,f]),
      ...(lowLink?V.service.eastTreads.map((f):[number,number,number]=>[se,sr,f]):[]),
      ...(lowLink?V.service.westTreads.map((f):[number,number,number]=>[sl,sw,f]):[]),
    ],
  },ents,{zone:'varzob',indoor:true,dark:.29,sceneryDensity:0,platformRating:5,puzzleRating:2});
}
