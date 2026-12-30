import {build} from './expedition-build';
import type {RoomDef} from './room';
import {SHARIF_SHOP_LAYOUT as S,SHARIF_SHOP_MASK as MASK,SHARIF_SHOP_OPEN,SHARIF_SHOP_ROOM as ROOM} from './sharif-shop-route';

export function makeSharifShop(archLink=false):RoomDef{
  const [wx,wt,wb]=S.west.shop,[ex,et,eb]=S.east.shop;
  return build(ROOM,'Сапожная Шарифа',-27,18,[...MASK],{
    sealBoundaries:true,openings:archLink?[[wx,wt,wx,wb],[ex,et,ex,eb]]:[],
    piers:S.floor.map(([l,r,f])=>[l,r,f]),
    blocks:[[1,1,17,5],[18,1,32,4],[33,1,55,3],[56,1,71,4],[72,1,88,5]],
  },[
    {type:'start',x:S.start[0],y:S.start[1]},
    {type:'sharifWorkshop',x:S.workbench[0],y:S.workbench[1]},
    ...(archLink?[
      {type:'gate',x:wx,y:wt,w:1,h:wb-wt+1,flag:SHARIF_SHOP_OPEN,style:'shutter'},
      {type:'gate',x:ex,y:et,w:1,h:eb-et+1,flag:'ab:double',style:'shutter'},
    ]:[]),
  ],{zone:'caves',indoor:true,dark:.28,sceneryDensity:0,platformRating:1,puzzleRating:0});
}
