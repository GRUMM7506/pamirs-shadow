import {TILE} from '../config';
import {T,type Tilemap} from '../engine/tilemap';
import {ASHT_WHEEL_GATE,ASHT_WHEEL_LAYOUT as W} from './asht-wheel-route';
import {build} from './expedition-build';
import {SHEARS_GATE,SHEARS_LAYOUT as S,SHEARS_MASK,SHEARS_ROOM,isAuthoredShears} from './shears-route';
import {CLOUD_PASTURE_GATE,CLOUD_PASTURE_LAYOUT} from './cloud-pasture-route';
import type {EntDef,RoomDef} from './room';
/** An abandoned tally shelf above the spare-pole rack. Only the existing
 * lower optional spur gets the extra alcove; no new atlas cell or story key. */
export const SHEARS_TALLY={left:75,right:80,top:38,bottom:40,wall:81,floor:41,
  purse:[76,40],note:[79,40],amount:30,key:'coins:a_shears:old-tally'} as const;
export function hasShearsTally(r:RoomDef):boolean{
  const a=SHEARS_TALLY;
  return isAuthoredShears(r)&&r.rows.slice(a.top,a.bottom+1).every(row=>
    row.slice(a.left,a.right+1)==='??????'&&row[a.wall]==='%')&&r.rows[a.floor]?.slice(a.left,a.wall+1)==='#######';
}
export function shearsTallyMounted(r:RoomDef):boolean{
  const a=SHEARS_TALLY;
  if(!hasShearsTally(r))return false;
  // Validate unique actual mounted components before creating any entity.
  // Duplicate keys can otherwise produce two live CoinCache instances.
  const coins=r.ents?.filter(e=>e.type==='coins'&&e.key===a.key)??[];
  const notes=r.ents?.filter(e=>e.type==='sign'&&e.shearsTallyInside===true)??[];
  return coins.length===1&&coins[0]?.x===a.purse[0]&&coins[0]?.y===a.purse[1]&&coins[0]?.amount===a.amount&&
    coins[0]?.purse===true&&coins[0]?.concealed===true&&notes.length===1&&notes[0]?.x===a.note[0]&&notes[0]?.y===a.note[1]&&notes[0]?.wall===true;
}
type TallyStance={onGround:boolean;inWater:boolean;bottom:number;x:number;y:number;body:{w:number}};
export function shearsTallyEntered(r:RoomDef,map:Tilemap,q:TallyStance):boolean{
  const a=SHEARS_TALLY;
  return shearsTallyMounted(r)&&q.onGround&&!q.inWater&&q.bottom===a.floor*TILE&&q.y>=a.top*TILE&&
    q.x>=a.left*TILE&&q.x+q.body.w<=(a.right+1)*TILE&&
    Array.from({length:a.bottom-a.top+1},(_,i)=>map.raw(a.wall,a.top+i)).every(t=>t===T.EMPTY);
}
export function shearsTallyWall(r:RoomDef,x:number,y:number):boolean{
  const a=SHEARS_TALLY;return x===a.wall&&y>=a.top&&y<=a.bottom&&hasShearsTally(r);
}
export function shearsTallyRestoreAllowed(r:RoomDef,key:string,x:number,y:number):boolean{
  return !shearsTallyWall(r,x,y)||key===`wall:a_shears:${x},${y}`;
}
function tallyShelf(r:RoomDef):RoomDef{
  const a=SHEARS_TALLY,rows=r.rows.map(row=>[...row]);
  for(let y=a.top;y<=a.bottom;y++){rows[y].fill('?',a.left,a.right+1);rows[y][a.wall]='%';}
  return {...r,rows:rows.map(row=>row.join('')),ents:[...(r.ents??[]),
    {type:'sign',x:a.note[0],y:a.note[1],wall:true,shearsTallyInside:true,text:'За каждую овцу — зарубка. Последнюю оставил для ягнёнка, которого вынес за пазухой.',
      textTg:'Барои ҳар гӯсфанд як нишона. Охиринаш барои барраест, ки дар бағал баровардам.',
      textEn:'A notch for each sheep. The last is for the lamb I carried out against my chest.'},
    {type:'coins',x:a.purse[0],y:a.purse[1],purse:true,concealed:true,key:a.key,amount:a.amount},
  ]};
}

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
  const room=build(SHEARS_ROOM,'Площадка стригаля',-32,-21,[...SHEARS_MASK],{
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
  return wheelLink?tallyShelf(room):room;
}
