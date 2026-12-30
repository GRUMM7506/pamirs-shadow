import {SHARIF_ARCH_NOTE} from '../story/expedition-sharif-arch';
import {build} from './expedition-build';
import type {RoomDef} from './room';
import {SILL_ARCH_GATE,SILL_LAYOUT} from './sill-route';
import {SHARIF_SHOP_LAYOUT as S,SHARIF_SHOP_OPEN} from './sharif-shop-route';
import {SHARIF_ARCH_LAYOUT as A,SHARIF_ARCH_MASK as MASK,SHARIF_ARCH_ROOM as ROOM} from './sharif-arch-route';

export function makeSharifArch(resonanceLink=false,shopLink=false,sillLink=false):RoomDef{
  const [x,t,b]=A.resonance;
  const [l,r,f]=A.board;
  const [sx,st,sb]=SILL_LAYOUT.arch.arch;
  const [wlSill,wrSill,fSill]=SILL_LAYOUT.arch.apron;
  const [wx,wt,wb]=S.west.arch,[ex,et,eb]=S.east.arch;
  const [wl,wr]=S.arch.westShaft,[el,er]=S.arch.eastShaft,F=S.arch.dockFloor;
  const steps:[number,number,number][]=[[l,r-1,f]];
  const blocks:[number,number,number,number][]=[
    [1,1,10,5],[11,1,18,4],[19,1,24,5],[25,1,37,6],
  ];
  const piers:[number,number,number][]=[
    [1,l-1,f],[l,r-1,A.catchFloor],[r,19,f],...A.steps.map(([l,r,f]):[number,number,number]=>[l,r,f]),
  ];
  const openings:[number,number,number,number][]=resonanceLink?[[x,t,x,b]]:[];
  if(shopLink){
    // The shortcut drops from behind the waiting bench. Its one-way treads
    // allow walking across the upper level and ordinary climbing both ways.
    piers.pop();piers.push([29,37,15]);
    blocks.push([25,F,29,49]);
    for(const h of S.arch.westTreads)steps.push([wl,wr,h]);
    // The first ledge rises five tiles. The rest follows the rock roof;
    // the east approach turns down onto a safe stone landing at the inset.
    for(const [l,r,f] of S.arch.crown)blocks.push([l,f,r,Math.min(r<120?16:22,F-1)]);
    blocks.push(
      [38,1,49,4],[50,1,74,5],[75,1,96,6],[97,1,111,5],[112,1,128,5],[129,1,148,6],
      [38,17,58,49],[59,17,88,49],[89,17,119,49],
      [120,17,128,22],[120,F,148,49],[wlSill,7,148,sillLink?st-1:27],
    );
    for(const h of S.arch.eastTreads)steps.push([el,er,h]);
    openings.push([wx,wt,wx,wb],[ex,et,ex,eb]);
    if(sillLink){
      // The right arm terminates on the same stone foundation, not the Shop.
      blocks.push([wlSill,fSill,wrSill,fSill]);
      openings.push([sx,st,sx,sb]);
    }
  }else{
    // In archived fixture mode the unbuilt runs remain genuine stone.
    blocks.push([A.wall,1,148,49]);
  }
  return build(ROOM,'Над сапожной',-28,17,[...MASK],{
    sealBoundaries:true,openings,piers,steps,blocks,
  },[
    {type:'start',x:A.start[0],y:A.start[1]},
    {type:'save',x:A.save[0],y:A.save[1]},
    {type:'sign',x:A.note[0],y:A.note[1],wall:true,...SHARIF_ARCH_NOTE},
    ...(shopLink&&sillLink?[{type:'gate',x:sx,y:st,w:1,h:sb-st+1,flag:SILL_ARCH_GATE,style:'shutter'}]:[]),
    ...(shopLink?[
      {type:'gate',x:wx,y:wt,w:1,h:wb-wt+1,flag:SHARIF_SHOP_OPEN,style:'shutter'},
      {type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:'ab:double',style:'shutter'},
    ]:[]),
  ],{zone:'caves',indoor:true,dark:.39,sceneryDensity:0,platformRating:2,puzzleRating:1});
}
