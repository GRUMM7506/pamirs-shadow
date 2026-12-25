import {build} from './expedition-build';
import {PAMIR_COPPER_ENTRY_GATE,PAMIR_COPPER_EXIT_GATE,PAMIR_COPPER_LAYOUT as L,PAMIR_COPPER_MASK,PAMIR_COPPER_ROOM} from './copper-route';
import type {EntDef,RoomDef} from './room';
type Box=[number,number,number,number];
type Span=[number,number,number];
export function makePamirCopper(shutterLink=false,vaneLink=false):RoomDef{
 const ents:EntDef[]=[
  {type:'start',x:L.start[0],y:L.start[1]},
  {type:'anchor',x:L.ring[0],y:L.ring[1]},
  {type:'pamirCopperTrial',x:L.control[0],y:L.control[1]},
  {type:'sign',x:8,y:27,wall:true,text:'Раму поднимали с северной стороны: так она не билась о камень.',
   textTg:'Рамаро аз тарафи шимол мебардоштанд, то ба санг назанад.',
   textEn:'They lifted the frame from the north, where it would not strike the rock.'},
 ];
 if(shutterLink)ents.push({type:'gate',x:L.roof[0],y:L.roof[2],w:4,h:1,flag:PAMIR_COPPER_ENTRY_GATE,style:'stone'});
 if(vaneLink)ents.push({type:'gate',x:L.bottom[0],y:L.bottom[2],w:4,h:1,flag:PAMIR_COPPER_EXIT_GATE,style:'stone'});
 return build(PAMIR_COPPER_ROOM,'Северное стекло',20,-9,[...PAMIR_COPPER_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  shafts:[[4,5,12,10],[13,1,16,32],[17,5,24,10],[5,23,12,27],[17,22,26,27],
    [27,19,41,31],[42,20,55,26]],
  blocks:[[34,19,34,21]],
  steps:[...L.shaft.treads.map((f):Span=>[13,16,f]),[...L.leftRecovery],[...L.rightRecovery]],
  openings:[...(shutterLink?[[13,0,16,0] as Box]:[]),...(vaneLink?[[13,33,16,33] as Box]:[])],
 },ents,{zone:'pamir',secret:true,indoor:false,sceneryDensity:0,platformRating:9,puzzleRating:3,
 note:'Дождаться обратного ветра у северной рамы, поймать настоящее нижнее кольцо и выйти к наружному стеклу.'});
}
