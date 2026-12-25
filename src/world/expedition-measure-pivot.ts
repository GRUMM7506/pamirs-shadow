import {RUINS_COIN_ENTRY_GATE,RUINS_COIN_LAYOUT as C} from './coin-route';
import { build } from './expedition-build';
import { MEASURE, MEASURE_PIVOT } from './market-measure';

export const MEASURE_PIVOT_GATE='all:'+MEASURE.left+','+MEASURE.right;
export const MEASURE_PIVOT_PIN={x:13,y:43} as const;
export const MEASURE_PIVOT_STAIRS=[[16,20,41],[21,24,38],[25,29,35],[30,37,33],[38,44,31],[45,58,28]] as const;

export function makeMeasurePivot(coinLink=false){
 const room=build(MEASURE_PIVOT,'Колодец противовеса',-32,0,['10','11','10'],{
  sealBoundaries:true,
  piers:[[9,15,44],...MEASURE_PIVOT_STAIRS.map(([l,r,y]):[number,number,number]=>[l,r,y])],
  blocks:[
    // Retaining rock above the gallery carries the load; the upper west
    // wall is solid all the way through, not a portrait of another exit.
    [1,1,28,16],[1,17,8,49],[9,17,18,22],[19,17,25,21],[26,17,29,20],
    [30,18,41,21],[42,18,58,20],[9,23,10,30],
  ],
  openings:[[59,23,59,27]],
},[
  {type:'start',x:56,y:27},
  {type:'gate',x:59,y:23,h:5,flag:MEASURE_PIVOT_GATE,style:'shutter'},
  {type:'marketMeasure',...MEASURE_PIVOT_PIN,part:'pin'},
],{
  zone:'ruins',indoor:true,dark:.54,sceneryDensity:.014,platformRating:4,puzzleRating:2,
  note:'После обеих проб здесь доступен клин. Сухие ступени дают безопасный повтор и свободный возврат без удара вниз.',
});
 if(coinLink){
   for(let y=6;y<=37;y++){
     const row=room.rows[y]!,l=y<=10?1:21,r=24;
     const ch=Array.from({length:r-l+1},(_,i)=>C.pivotShaft.treads.some(f=>f===y)&&(y!==35||l+i<=22)?'=':'.').join('');
     room.rows[y]=row.slice(0,l)+ch+row.slice(r+1);
   }
   for(let y=6;y<=10;y++)room.rows[y]='.'+room.rows[y]!.slice(1);
   room.ents!.push({type:'gate',x:0,y:6,w:1,h:5,flag:RUINS_COIN_ENTRY_GATE,style:'stone'});
 }
 return room;
}
export const measurePivotRoom=makeMeasurePivot();
