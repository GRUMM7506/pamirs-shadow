import { PAMIR_ICE_SIGNS } from '../story/expedition-pamir-ice';
import { build } from './expedition-build';
import {ICE_WOLF_LANES,PAMIR_ICE_MASK,PAMIR_ICE_ROOM} from './pamir-ice-lanes';
import type { RoomDef } from './room';

export {PAMIR_ICE_ROOM} from './pamir-ice-lanes';
export const PAMIR_ICE_LAYOUT={
  mask:PAMIR_ICE_MASK,
  road:[13,16,50],glacier:[133,136,17],ready:[24,35,45],catch:[36,39,49],
  returnFloor:48,
} as const;

const a=PAMIR_ICE_LAYOUT;
const room=build(PAMIR_ICE_ROOM,'Ледяной склон',7,0,[...a.mask],{
  sealBoundaries:true,
  piers:[
    [0,11,48],[19,35,45],
    [36,39,49],[40,59,45],[60,89,43],
  ],
  blocks:[
    // The notch below the lip is a real snow catch, not a lethal abyss.
    [1,35,19,39],[20,35,32,38],[33,35,42,37],[43,35,58,38],
    // Only the actual four-wide collar continues into the Road.
    [12,49,12,50],[17,49,18,50],
    // The old avalanche settled well beyond the inhabited shelves.
    [31,1,88,16],[60,17,75,23],[76,17,106,22],
    [107,17,132,23],[107,30,138,32],[137,17,138,23],[139,17,148,32],
    [110,24,116,24],[121,29,125,29],[128,24,131,27],
    [72,30,106,32],[79,33,89,42],[75,37,78,42],
    [0,40,4,47],
  ],
  steps:[
    [12,18,48],[36,39,47], // practice catch has two independent ways out
    [44,64,42],[61,71,39],[65,75,36],[65,71,33],
    [79,92,27], [132,138,27],[133,136,24],[133,136,21],[133,136,19],
  ],
  openings:[[a.road[0],a.road[2],a.road[1],a.road[2]],[a.glacier[0],a.glacier[2],a.glacier[1],a.glacier[2]]],
},[
  {type:'start',x:17,y:47},
  {type:'sign',x:8,y:47,...PAMIR_ICE_SIGNS.return},
  {type:'sign',x:21,y:44,...PAMIR_ICE_SIGNS.brake},
  ...ICE_WOLF_LANES.map(({tx,ty})=>({type:'enemy',kind:'wolf',x:tx,y:ty})),
],{
  zone:'pamir',sceneryDensity:.01,platformRating:6,puzzleRating:1,
  decorations:[
    {kind:'cairn',x:21,y:45},{kind:'cairn',x:42,y:45},{kind:'cairn',x:74,y:30},
    ...ICE_WOLF_LANES.flatMap(({left,right,ty})=>[
      {kind:'rock' as const,x:left,y:ty+1},{kind:'rock' as const,x:right,y:ty+1},
    ]),
  ],
  note:'Торможение перед кромкой, снежный подхват с сухим возвратом, две раздельные полки волков.',
});
const [iceLeft,iceRight,iceFloor]=a.ready;
export const pamirIce:RoomDef={
  ...room,
  rows:room.rows.map((row,y)=>y===iceFloor?
    row.slice(0,iceLeft)+'I'.repeat(iceRight-iceLeft+1)+row.slice(iceRight+1):row),
};
