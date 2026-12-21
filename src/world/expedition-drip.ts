import { build } from './expedition-build';
import { CAVE_BRACE, CAVE_BRACE_W } from './cave-brace';

export const DRIP_ROOM='k_drip';
export const DRIP_PURSE='coins:k_drip:15,8';
export const DRIP_BRACE_LAYOUT={wedge:{x:54,y:11},deck:{x:57,y:12},rocks:{x:57,y:1,w:CAVE_BRACE_W}} as const;
export const DRIP_BUG_RACK=[29,39,9] as const;
export const DRIP_SERVICE_STEPS=[[90,95,12],[91,95,15],[91,95,18],[91,95,21],[91,95,24]] as const;
export const DRIP_CACHE={x:107,y:26,niche:[105,25,108,26]} as const;

export const drip=build(DRIP_ROOM,'Капель',-10,11,['1111','0001'],{
  sealBoundaries:true,
  piers:[[91,118,27]],
  pits:[[57,59,15]],
  blocks:[
    [1,1,12,4],[13,1,28,3],[29,1,42,3],[43,1,55,4],[56,1,56,1],[60,1,67,4],
    [68,1,76,3],[77,1,83,4],[84,1,94,3],[95,1,109,4],[110,1,118,6],
    // Sheltered dry approaches. The small central pitch remains jumpable
    // before the boards meet; the only falling stones are over that pitch.
    [1,11,29,16],[30,13,37,16],[38,12,43,16],[44,11,49,16],[50,12,56,16],
    [60,12,89,16],[96,12,113,19],
    // Preserve the buttress below the short new dry cut. Its footing still
    // supports the original service pocket and the ledge on this face.
    [116,6,118,26],[114,8,115,26],[112,10,113,12],
    [105,22,113,26],
  ],
  steps:[DRIP_BUG_RACK,...DRIP_SERVICE_STEPS].map(([l,r,y]):[number,number,number]=>[l,r,y]),
  pockets:[[...DRIP_CACHE.niche]],
  openings:[[0,6,0,10],[112,6,119,10]],
},[
  {type:'start',x:6,y:10},
  {type:'enemy',kind:'cbug',x:34,y:12},
  {type:'caveBrace',...DRIP_BRACE_LAYOUT.wedge,authored:true},
  {type:'caveBrace',...DRIP_BRACE_LAYOUT.deck,span:true,authored:true},
  {type:'rocks',...DRIP_BRACE_LAYOUT.rocks,every:95,stopFlag:CAVE_BRACE},
  // No SecretZone or Sense/map marker advertises this deliberately hidden
  // find. The original positional save key is explicit and never moves.
  {type:'coins',x:DRIP_CACHE.x,y:DRIP_CACHE.y,key:DRIP_PURSE,amount:5,purse:true},
],{
  zone:'caves',indoor:true,dark:.50,sceneryDensity:.022,platformRating:6,puzzleRating:2,
  note:'Опора стабилизирует настил и закрывает осыпь. Старая дорожка проходима обычным прыжком; назад ведёт западная полка.',
});
