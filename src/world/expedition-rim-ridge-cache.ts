import {build} from './expedition-build';
import {RIM_RIDGE_CACHE_LAYOUT as L,RIM_RIDGE_CACHE_MASK,RIM_RIDGE_CACHE_ROOM} from './ridge-cache-route';
import type {RoomDef,EntDef} from './room';
type Span=[number,number,number];
export function makeRimRidgeCache(roadLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'rimRidgeCacheClaim',x:L.claim[0],y:L.claim[1]},
 ];
 return build(RIM_RIDGE_CACHE_ROOM,'Щель с овечьей меткой',4,-26,[...RIM_RIDGE_CACHE_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[6,6,19,10],[20,6,24,23],[17,18,30,23],[31,20,40,25],[41,22,58,27]],
  steps:L.shaftTreads.map((f):Span=>[20,24,f]),
  openings:roadLink?[[59,23,59,27]]:[],
 },ents,{zone:'varzob',secret:true,indoor:true,dark:.28,sceneryDensity:0,platformRating:6,puzzleRating:2,
 note:'Шерсть на скобе ведёт к сухому укрытию пастуха.'});
}
