import {ASHT_WHEEL_GATE,ASHT_WHEEL_LAYOUT as W} from './asht-wheel-route';
import {build} from './expedition-build';
import {SHEARS_GATE,SHEARS_LAYOUT as S,SHEARS_MASK,SHEARS_ROOM} from './shears-route';
import {CLOUD_PASTURE_GATE,CLOUD_PASTURE_LAYOUT} from './cloud-pasture-route';
import type {EntDef,RoomDef} from './room';
export function makeShears(satchelLink=false,cloudLink=false,wheelLink=false):RoomDef{
  const [l,r,y]=S.shears;
  const ents:EntDef[]=[{type:'start',x:S.start[0],y:S.start[1]},
    {type:'shearsYard',x:S.station[0],y:S.station[1]}];
  if(satchelLink)ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:SHEARS_GATE,style:'stone'});
  const [cx,ct,cb]=CLOUD_PASTURE_LAYOUT.shears;
  if(cloudLink)ents.push({type:'gate',x:cx,y:ct,w:1,h:cb-ct+1,flag:CLOUD_PASTURE_GATE,style:'stone'});
  const [wl,wr,wy]=W.shears,[sl,sr]=W.shearsShaft.span;
  if(wheelLink){
    ents.push({type:'gate',x:wl,y:wy,w:wr-wl+1,h:1,flag:ASHT_WHEEL_GATE,style:'shutter'},
      {type:'sign',x:W.rackNote[0],y:W.rackNote[1],wall:true,
        text:'Здесь подпирали настил запасными жердями. Перед перегоном овец каждую проверяли на трещины.',
        textTg:'Тахтаҳоро дар ин ҷо бо чӯбҳои эҳтиётӣ такя медоданд. Пеш аз кӯчондани рама ҳар чӯбро барои тарқиш месанҷиданд.',
        textEn:'Spare poles braced the boards here. Before moving the flock, each pole was checked for cracks.'});
  }
  return build(SHEARS_ROOM,'Площадка стригаля',-32,-21,[...SHEARS_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,
    openings:[...(satchelLink?[[l,y,r,y]] as [number,number,number,number][]:[]),...(cloudLink?[[117,ct,cx,cb]] as [number,number,number,number][]:[]),
      ...(wheelLink?[[wl,wy,wr,wy]] as [number,number,number,number][]:[])],
    shafts:[[l,9,23,13],[24,7,27,11],[28,5,116,10],
      ...(satchelLink?[[l,14,r,15] as [number,number,number,number]]:[]),
      ...(wheelLink?[[sl,11,sr,49],[...W.shearsRack]] as [number,number,number,number][]:[])],
    steps:[...(satchelLink?[[l,r,14] as [number,number,number]]:[]),
      ...(wheelLink?[[...W.shearsShaft.mouth],...W.shearsShaft.treads.map((f):[number,number,number]=>
        f===29?[100,105,f]:f===41?[106,111,f]:f===47?[107,111,f]:f===48?[102,106,f]:f===44?[100,111,f]:f%6===2?[100,108,f]:[103,111,f])] as [number,number,number][]:[])],
    blocks:wheelLink?[[100,11,101,11],[109,11,111,11],[106,29,111,29],[100,41,105,41]]:[],
  },ents,{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
