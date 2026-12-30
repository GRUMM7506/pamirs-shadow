import {SILL_LEDGER_NOTE,SILL_BOBO_NOTE} from '../story/expedition-watermark';
import {build} from './expedition-build';
import type {RoomDef} from './room';
import {SILL_ROOM,SILL_MASK,SILL_LAYOUT as S,SILL_ARCH_GATE,SILL_GALLERY_GATE,SILL_WATERMARK,SILL_PURSE} from './sill-route';

export function makeSill(archLink=false,galleryLink=false):RoomDef{
  const [ax,at,ab]=S.arch.sill,[gl,gr,gy]=S.gallery.sill,[sl,sr]=S.shaft,[pl,pr,pf]=S.spikes,[gx,gt,gb]=S.gate;
  const openings:[number,number,number,number][]=[];
  if(archLink)openings.push([ax,at,ax,ab]);
  if(galleryLink)openings.push([gl,gy,gr,gy]);
  return build(SILL_ROOM,'Порог водомера',-23,18,[...SILL_MASK],{
    piers:[[1,28,1]],sealBoundaries:true,openings,
    shafts:[
      [1,6,19,10],[gl,1,gr,5],[sl,11,sr,34],
      [1,35,20,36],
      // A single optional jump across a continuously supported spike bed.
      // The reward ledge has nothing above it that could provide a bypass.
      [9,30,20,34],[11,23,20,29],[pl,37,pr,pf-1],[21,26,28,31],
    ],
    steps:[
      ...S.gallery.treads.filter(f=>f<11).map((f):[number,number,number]=>[gl,gr,f]),
      ...S.treads.map((f):[number,number,number]=>[sl,sr,f]),
    ],
    // build fills pits before carving the air above; the spike foundation stays stone.
    pits:[[pl,pr,pf]],
  },[
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'sillEchoes',x:S.station[0],y:S.station[1]},
    {type:'sign',x:S.ledger[0],y:S.ledger[1],wall:true,...SILL_LEDGER_NOTE},
    {type:'sign',x:S.inscription[0],y:S.inscription[1],wall:true,...SILL_BOBO_NOTE},
    {type:'gate',x:gx,y:gt,w:1,h:gb-gt+1,flag:SILL_WATERMARK,style:'bars'},
    {type:'coins',x:S.cache[0],y:S.cache[1],key:SILL_PURSE,amount:32,purse:true,concealed:true},
    ...(archLink?[{type:'gate',x:ax,y:at,w:1,h:ab-at+1,flag:SILL_ARCH_GATE,style:'shutter'}]:[]),
    ...(galleryLink?[{type:'gate',x:gl,y:gy,w:gr-gl+1,h:1,flag:SILL_GALLERY_GATE,style:'shutter'}]:[]),
  ],{zone:'caves',indoor:true,dark:.41,sceneryDensity:0,platformRating:7,puzzleRating:3});
}
