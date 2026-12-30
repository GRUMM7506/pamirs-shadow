import { CHASM_NOTES } from '../story/expedition-chasm';
import { CHASM_ROOM,CHASM_SENTRY } from './chasm-route';
import { build } from './expedition-build';

export { CHASM_ROOM } from './chasm-route';
export const CHASM_LAYOUT={
  mask:['1111','0001'],
  pool:[103,106,0],glow:[13,16,16],
  poolTreads:[2,5,8,11,14,17],lowFloor:20,spanFloor:14,
  beetle:CHASM_SENTRY,glowFloor:13,
} as const;

const c=CHASM_LAYOUT;
export const chasmPass=build(CHASM_ROOM,'Расщелина',-4,13,[...c.mask],{
  sealBoundaries:true,piers:[],
  blocks:[
    // Ceiling ribs widen toward the mineral ledge. The next support
    // stays visible below each protrusion, not behind one-tile cracks.
    [1,1,10,12],[11,1,27,5],[28,1,53,4],[54,1,74,5],[75,1,96,5],
    [1,13,11,15],[19,13,22,15],[23,12,26,13],[23,14,89,15],
    [54,12,59,13],[73,13,77,13],
    // This solid rib makes the right-hand route bend beneath it.
    [97,1,101,16],[109,1,118,19],[90,20,118,32],
  ],
  steps:[
    [12,18,c.glowFloor],
    [27,36,11],[37,47,9],[48,53,11],
    [84,96,14],[91,96,17],
    ...c.poolTreads.map((y):[number,number,number]=>[102,108,y]),
  ],
  openings:[[c.pool[0],c.pool[2],c.pool[1],c.pool[2]],[c.glow[0],c.glow[2],c.glow[1],c.glow[2]]],
},[
  {type:'start',x:55,y:11},
  {type:'enemy',kind:'cbug',...c.beetle},
  {type:'sign',x:20,y:12,wall:true,...CHASM_NOTES.west},
  {type:'sign',x:89,y:13,wall:true,...CHASM_NOTES.east},
],{
  zone:'caves',indoor:true,dark:.44,sceneryDensity:.021,platformRating:5,
  decorations:[
    {kind:'lantern',x:20,y:13},{kind:'lantern',x:32,y:11},{kind:'stalactite',x:41,y:4},
    {kind:'lantern',x:56,y:12},{kind:'lantern',x:74,y:13},{kind:'lantern',x:89,y:14},
    {kind:'lantern',x:95,y:20},{kind:'lantern',x:107,y:17},
  ],
  note:'Сухой обход под озером огибает старый каменный устой. С верхней полки над жуком видно спуск к Гроту.',
});
