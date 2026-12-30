import {ASHT_CLOSET_EXIT_GATE,ASHT_CLOSET_LAYOUT as C} from './asht-closet-route';
import {build} from './expedition-build';
import {WOOL_LAYOUT,WOOL_WEST_GATE} from './wool-route';
import {CELL_H,CELL_W,type RoomDef} from './room';
import {ASHT_SALT_LAYOUT as a,ASHT_SALT_MASK as MASK,ASHT_SALT_PURSE,ASHT_SALT_ROOM as ROOM,ASHT_SALT_VESSEL} from './asht-salt-route';

type Box=[number,number,number,number];
type Span=[number,number,number];
const air:readonly Box[]=[
  // Pale upper bank and a raised return; the brine begins below the boards.
  [65,22,88,27],[23,22,68,30],[7,24,29,30],
  [...a.water],
  // Dry lower excavation descending separately at the western terrace.
  [19,29,27,45],[14,41,27,45],
];
export const ASHT_SALT_TREADS:readonly Span[]=[
  [31,38,28],[43,49,28],[54,61,28],
  [21,27,31],[20,27,34],[20,27,37],[19,27,40],[19,27,43],
];
function earth(woolLink:boolean,closetLink:boolean):Box[]{
  const rock:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const solid=(x:number)=>MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'&&
      !(woolLink&&y<=21&&x>=WOOL_LAYOUT.salt.salt[0]&&x<=WOOL_LAYOUT.salt.salt[1])&&
      !(closetLink&&(y>=47&&y<=48&&x>=3&&x<=20||y===49&&x>=13&&x<=16||y>=28&&y<=48&&x>=3&&x<=6))&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      rock.push([l,y,x-1,y]);
    }
  }
  return rock;
}
export function makeAshtSalt(campLink=false,woolLink=false,closetLink=false):RoomDef{
  const [x,t,b]=a.camp,[wl,wr,wy]=WOOL_LAYOUT.salt.salt;
  const openings:Box[]=campLink?[[x,t,x,b]]:[];
  if(woolLink)openings.push([wl,wy,wr,wy]);
  if(closetLink)openings.push([13,50,16,50]);
  return build(ROOM,'Оқсукон',-28,-12,[...MASK],{
    piers:[],sealBoundaries:true,openings,
    // A broken salt lip over the bell gives a short hop back from its
    // shallow roof. It rests on the bell cap; the air cavity stays clear.
    blocks:[...earth(woolLink,closetLink),[65,28,88,30],[23,28,28,28],[28,31,28,43],[48,30,50,31],[62,31,64,43],[39,42,39,42],[8,42,18,42]],
    steps:[...ASHT_SALT_TREADS.map((s):Span=>[...s]),
      ...(woolLink?WOOL_LAYOUT.salt.chimney.map((y):Span=>[wl,wr,y]):[]),...(closetLink?C.saltSteps.map((s):Span=>[...s]):[])],water:[[...a.water]],bells:[[...a.air,a.keel]],pockets:[[...a.blind]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...(closetLink?[{type:'gate',x:13,y:50,w:4,h:1,flag:ASHT_CLOSET_EXIT_GATE,style:'stone'}]:[]),
    ...(woolLink?[{type:'gate',x:wl,y:wy,w:wr-wl+1,h:1,flag:WOOL_WEST_GATE,style:'shutter'}]:[]),
    {type:'sign',x:a.note[0],y:a.note[1],wall:true,
      text:'Рассол внизу. По камню и доскам можно идти посуху.',
      textTg:'Намакоб дар поён аст. Аз болои сангу тахта хушк мегузарӣ.',
      textEn:'The brine is below. Stone and boards make a dry crossing.'},
    {type:'ashtWater',part:'valve',x:a.valve[0],y:a.valve[1]},
    {type:'ashtWater',part:'pin',x:a.pin[0],y:a.pin[1]},
    {type:'enemy',kind:'wolf',x:a.wolf[0],y:a.wolf[1]},
    {type:'sheep',x:a.sheep[0],y:a.sheep[1]},
    {type:'lamb',id:'salt',x:a.lamb[0],y:a.lamb[1]},
    {type:'vessel',x:a.vessel[0],y:a.vessel[1],key:ASHT_SALT_VESSEL},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:ASHT_SALT_PURSE,amount:5,purse:true,concealed:true},
  ],{zone:'asht',secret:true,indoor:false,sceneryDensity:0,platformRating:4,puzzleRating:2,
    note:'Соляная кромка идёт вдоль сухих опор. Пресная цистерна стоит выше рассола.'});
}
