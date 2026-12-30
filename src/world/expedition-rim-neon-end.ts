import {build} from './expedition-build';
import type {EntDef,RoomDef} from './room';
import {RIM_NEON_END_ROOM,RIM_NEON_END_MASK,RIM_NEON_END_LAYOUT as L} from './neon-rim-end-route';
type Span=[number,number,number];
export function makeRimNeonEnd(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'save',x:L.samovar[0],y:L.samovar[1]},
  {type:'rimNeonEndKeeper',x:L.host[0],y:L.host[1]},
  {type:'sign',x:L.landing1Mark[0],y:L.landing1Mark[1],wall:true,text:'Здесь когда-то сращивали провода. Лестница ведёт к крыше.',textTg:'Замоне дар ин ҷо симҳоро мепайвастанд. Зина ба бом мебарад.',textEn:'Wires used to be joined here. The stairs lead to the roof.'},
  {type:'sign',x:L.landing2Mark[0],y:L.landing2Mark[1],wall:true,text:'Старые вывески ещё видны за крышами.',textTg:'Лавҳаҳои куҳна аз паси бомҳо ҳанӯз намоёнанд.',textEn:'The old signs are still visible beyond the roofs.'},
  {type:'sign',x:L.vista[0],y:L.vista[1],wall:true,text:'Вдали светятся окна Душанбе. Здесь можно просто отдохнуть.',textTg:'Аз дур тирезаҳои Душанбе медурахшанд. Дар ин ҷо метавон дам гирифт.',textEn:'Dushanbe windows gleam in the distance. Here you can simply rest.'},
 ];
 return build(RIM_NEON_END_ROOM,'Чайхана над проводами',16,1,[...RIM_NEON_END_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[1,55,57,61],[37,38,40,61],[37,38,52,43],[49,25,52,43],[33,20,52,25],[34,11,37,25],[31,3,57,10]],
  steps:[...L.treadsA.map((f):Span=>[...L.shaftA,f]),...L.treadsB.map((f):Span=>[...L.shaftB,f]),...L.treadsC.map((f):Span=>[...L.shaftC,f])],
  openings:roadLink?[[0,57,0,61]]:[],
 },ents,{zone:'city',indoor:false,dark:.10,sceneryDensity:0,platformRating:3,puzzleRating:1,note:'Три лестницы ведут к тихой чайхане над проводами, с видом на старые крыши.'});
}
