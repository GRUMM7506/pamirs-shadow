import {FANN_GLASS_EXIT_GATE,FANN_GLASS_LAYOUT as G} from './glass-route';
import { build } from './expedition-build';
import { GLOW_CACHE,GLOW_ECHO_ONLY,GLOW_FRESCO,GLOW_MASK } from './glow-canonical';

export const GLOW_ROOM='k_glow';
export const GLOW_LAYOUT={
  mask:GLOW_MASK,
  west:[0,6,10], dark:[13,16,50],
  chasm:[133,136,0],chasmTreads:[2,5,8],
  floor:11, fresco:GLOW_FRESCO,
  wisps:[[34,7],[95,7]],
  cache:GLOW_CACHE,
} as const;

const g=GLOW_LAYOUT;
export function makeGlowGrotto(glassLink=false){
const room=build(GLOW_ROOM,'Светлячковый грот',-8,14,[...g.mask],{
  sealBoundaries:true,piers:[],
  blocks:[
    // Low shore, thick ribs, and three connected spans of the survey cut.
    [1,1,8,4],[9,1,26,3],[27,1,44,4],[45,1,67,3],[68,1,88,5],[89,1,101,3],
    [1,11,7,16],[19,11,97,16],[111,1,131,4],[138,1,149,10],[105,11,149,13],
    [1,17,4,49],[25,17,28,49],[5,17,8,21],[17,17,24,19],
    [5,24,17,32],[23,25,24,32],[20,36,24,49],[5,36,10,49],
    // The Glass roof remains stone. The old maintenance pocket had no way
    // in, yet read as a tunnel, so the eastern annex now rests on solid rock.
    [119,14,148,16],
    [90,17,97,49],[98,17,106,49],[107,17,108,20],
    [117,14,118,49],[107,26,116,49],
  ],
  steps:[
    [8,18,11],[9,16,14],[9,16,17],[9,16,20],[9,23,23],
    [18,22,26],[18,22,29],[18,22,32],[9,22,35],
    [11,18,38],[11,18,41],[11,18,44],[11,18,47],
    [98,104,11],[98,104,14],[108,115,20],[110,115,23],
    ...g.chasmTreads.map((y):[number,number,number]=>[132,137,y]),
  ],
  pockets:[[105,14,107,16]],
  openings:[...(glassLink?[[73,0,76,5] as [number,number,number,number]]:[]),[g.west[0],g.west[1],g.west[0],g.west[2]],[g.dark[0],g.dark[2],g.dark[1],g.dark[2]],[g.chasm[0],g.chasm[2],g.chasm[1],g.chasm[2]]],
},[
  {type:'start',x:4,y:10},
  {type:'gate',x:g.dark[0],y:g.dark[2]-1,w:4,h:1,flag:GLOW_ECHO_ONLY,style:'light'},
  ...(glassLink?[{type:'gate',x:G.glow[0],y:G.glow[2],w:4,h:1,flag:FANN_GLASS_EXIT_GATE,style:'stone'}]:[]),
  {type:'fresco',...g.fresco},
  {type:'coins',x:114,y:25,amount:5,key:'coins:k_glow:24,8',purse:true,concealed:true},
  ...g.wisps.map(([x,y])=>({type:'enemy',kind:'wisp',x,y})),
  {type:'sign',x:12,y:49,wall:true,
    text:'У решётки звук возвращается снизу. Здесь слышен только тот отзвук, на который ответили.',
    textTg:'Назди панҷара садо аз поён бармегардад. Ин ҷо танҳо акси садои ҷавобдода шунида мешавад.',
    textEn:'At the grille the sound comes back from below. Only an echo that has been answered carries here.'},
],{
  zone:'caves',indoor:true,dark:.5,sceneryDensity:.027,platformRating:4,puzzleRating:2,
  decorations:[
    {kind:'lantern',x:4,y:11},{kind:'lantern',x:45,y:11},{kind:'lantern',x:58,y:11},
    {kind:'lantern',x:75,y:11},{kind:'stalactite',x:30,y:4},{kind:'stalactite',x:71,y:5},
    {kind:'lantern',x:128,y:11},{kind:'lantern',x:15,y:20},{kind:'lantern',x:21,y:32},{kind:'lantern',x:15,y:44},
  ],
  note:'На сухом берегу у фрески видно мерцание грота. Левый шахтный ход откликается на уже услышанную песню.',
});

if(glassLink)for(const f of G.glowTreads)room.rows[f]=room.rows[f]!.slice(0,73)+'===='+room.rows[f]!.slice(77);
return room;
}
export const glowGrotto=makeGlowGrotto();
