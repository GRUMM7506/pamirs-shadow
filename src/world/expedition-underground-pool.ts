import { POOL_READINGS } from '../story/expedition-underground-pool';
import { build } from './expedition-build';
import { POOL_HEART, POOL_HEART_KEY } from './pool-heart';
import {FANN_GLASS_ENTRY_GATE,FANN_GLASS_LAYOUT as G} from './glass-route';
import type { RoomDef } from './room';

export const POOL_ROOM='k_pool';
export const POOL_LAYOUT={
  westBell:[20,17,26,21,22],
  eastBell:[161,19,171,25,164],
  homeShelf:[1,9,11],
  boardwalk:[[10,20,11],[24,28,11],[53,62,10],[65,73,10],[150,176,11]],
  survey:[21,21],
  face:[168,171,24,25],
  fish:[17,28],
  beetle:[63,13],
  jelly:[174,19],
  chasm:[163,166,33],
  chasmTreads:[14,17,20,23,26,29,31],
} as const;

export function makeUndergroundPool(glassLink=false):RoomDef{
const raw=build(POOL_ROOM,'Подземное озеро',-6,11,['111111','100001'],{
  sealBoundaries:true,
  piers:[[1,9,11],[10,28,32],[168,178,32]],
  blocks:[
    [1,1,11,4],[12,1,28,3],[29,1,47,5],[48,1,72,3],[73,1,85,5],[86,1,103,4],
    [104,1,120,5],[121,1,141,4],[142,1,155,3],[156,1,173,4],[174,1,178,5],
    [21,12,23,14],
    // The limestone lip separates the fish's deeper water from the short
    // air exercise. A real eastern chute keeps the lower pool connected.
    [10,26,25,26],[29,11,54,16],[55,14,71,16],[72,11,90,16],[91,12,93,16],
    [94,11,96,16],[97,10,103,16],[104,12,119,16],[120,11,141,16],[142,10,149,16],
    // The service cut is isolated from the wet basin. Its low turn
    // passes under the new limestone slab while the original swim route
    // keeps its open y28–29 lane and the complete air bell above.
    [177,6,178,31],[175,28,176,31],[154,12,154,30],
    [155,30,167,30],[167,31,168,32],
  ],
  steps:[...POOL_LAYOUT.boardwalk.map(([l,r,y]):[number,number,number]=>[l,r,y]),
    ...POOL_LAYOUT.chasmTreads.map((y):[number,number,number]=>[151,153,y])],
  water:[[10,12,28,31],[91,11,93,11],[155,12,167,29],[168,12,176,31]],
  bells:[[...POOL_LAYOUT.westBell],[...POOL_LAYOUT.eastBell]],
  openings:[...(glassLink?[[43,11,46,16] as [number,number,number,number]]:[]),[0,6,0,10],[177,6,179,10],[POOL_LAYOUT.chasm[0],33,POOL_LAYOUT.chasm[1],33]],
},[
  {type:'start',x:5,y:10},
  {type:'sign',x:6,y:10,wall:true,...POOL_READINGS.shore},
  {type:'sign',x:POOL_LAYOUT.survey[0],y:POOL_LAYOUT.survey[1],wall:true,...POOL_READINGS.survey},
  {type:'sign',x:153,y:10,wall:true,...POOL_READINGS.return},
  ...(glassLink?[{type:'gate',x:G.pool[0],y:G.pool[2],w:4,h:1,flag:FANN_GLASS_ENTRY_GATE,style:'stone'}]:[]),
  {type:'heart',...POOL_HEART,key:POOL_HEART_KEY,concealed:true},
  {type:'enemy',kind:'cbug',x:POOL_LAYOUT.beetle[0],y:POOL_LAYOUT.beetle[1]},
  {type:'enemy',kind:'fish',x:POOL_LAYOUT.fish[0],y:POOL_LAYOUT.fish[1]},
  {type:'enemy',kind:'jelly',x:POOL_LAYOUT.jelly[0],y:POOL_LAYOUT.jelly[1]},
],{
  zone:'caves',indoor:true,dark:.48,sceneryDensity:.018,platformRating:5,puzzleRating:2,
  note:'Сухие уступы ведут в обе стороны. Под водой старую отметку можно проверить с воздушной полки.',
});

const [west,east,top,bottom]=POOL_LAYOUT.face;
// The builder hollows the air bell last. Its innermost niche uses the same
// floor and genuine stone backing, then gets a two-tile false plaster face.
if(glassLink)for(const f of G.poolTreads)raw.rows[f]=raw.rows[f]!.slice(0,43)+'===='+raw.rows[f]!.slice(47);
return {
  ...raw,rows:raw.rows.map((row,y)=>y<top||y>bottom?row:row.slice(0,west)+'?'.repeat(east-west+1)+row.slice(east+1)),
};

}
export const undergroundPool=makeUndergroundPool();
