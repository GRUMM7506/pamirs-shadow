import { SPLIT_GATE,SPLIT_LAYOUT } from './split-route';
import {REED_BINDINGS_NOTE,REED_RIVER_DRAWING} from '../story/expedition-reed-bundles';
import {build} from './expedition-build';
import {REED_GATE,REED_LAYOUT as R,REED_MASK,REED_ROOM} from './reed-bundles-route';
import type {EntDef,RoomDef} from './room';

type Box=[number,number,number,number];
type Span=[number,number,number];

export const REED_SPLIT_HATCHES=[[63,66,8],[43,46,59],[43,46,82]] as const;

export function makeReedBundles(basketLink=false,splitLink=false):RoomDef{
  const [l,r,y]=R.basket.reed,[wl,wr,wf]=R.west,[el,er,ef]=R.east;
  const [nil,nir]=R.north.span,[dl,dr,df]=R.drawingFloor,[tl,tr,tf]=R.drawingDeck;
  const {left,right,surface,bed}=R.pool;
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:R.start[0],y:R.start[1]},
    {type:'sign',x:R.bindingNote[0],y:R.bindingNote[1],wall:true,...REED_BINDINGS_NOTE},
    {type:'sign',x:R.drawing[0],y:R.drawing[1],wall:true,...REED_RIVER_DRAWING},
    {type:'reedHeavyBundle',...R.heavy},
    {type:'reedLightBundle',...R.light},
  ];
  if(basketLink){
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:REED_GATE,style:'shutter'});
  }
  if(splitLink){
    const [l,r,y]=SPLIT_LAYOUT.reed.reed;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:SPLIT_GATE,style:'shutter'},
      {type:'platform',...SPLIT_LAYOUT.reedUpper,suspended:true},
      {type:'platform',...SPLIT_LAYOUT.reedLower,suspended:true});
  }
  return build(REED_ROOM,'Связки камыша',21,10,[...REED_MASK],{
    piers:[[1,88,1]],sealBoundaries:true,openings,
    shafts:[
      [nil,1,nir,wf-1],[wl,3,wr,wf-1],[el,2,er,ef-1],
      [wr+1,3,el-1,bed-1],
      [dl,10,dr,df-1],[tl,tf,tr,df-1],
      ...(splitLink?[
        [58,4,70,7],[63,8,66,58],[67,9,70,58],
        [43,54,62,58],[43,59,46,83],[47,60,50,81],
      ] as Box[]:[]),
    ],
    // Natural dry banks flank a single shallow bed. The far landing has
    // an intentional inspection board to the drawing; a miss reaches it
    // through the shallow directly, without a new item or a second puzzle.
    water:[[left,surface,right,surface]],
    steps:[
      ...R.north.treads.map((f):Span=>[nil,nir,f]),
      ...R.recovery.map((s):Span=>[...s]),
      [...R.drawingDeck],
      ...(splitLink?REED_SPLIT_HATCHES.map(x=>[...x] as Span):[]),
    ],
  },ents,{zone:'tugai',indoor:true,dark:.19,sceneryDensity:0,platformRating:4,puzzleRating:2});
}
