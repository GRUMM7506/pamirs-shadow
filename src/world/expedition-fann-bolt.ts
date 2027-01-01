import { FANN_BOLT_SIGNS } from '../story/expedition-fann-bolt';
import { airCheckpoint,FANN_AIR_ROOM } from './expedition-fann-air';
import { build } from './expedition-build';
import { FANN_BOLT_LEVER,FANN_BOLT_ROOM } from './fann-bolt';
import { FANN_DRAIN_LATCH } from './fann-drain';

export { FANN_BOLT_ROOM } from './fann-bolt';
export const FANN_BOLT_LAYOUT={
  mask:['0111','1101','0001','0001'],
  air:[103,106,67],roots:[43,46,0],well:[0,23,27],
  lower:[65,62,59,56],mid:[50,47,44,41],upper:[35,32,29,26],head:[20,17,14],
  workFloor:14,lever:FANN_BOLT_LEVER,west:[17,20,23,26],rootTreads:[2,5,8,11],
} as const;

/** The open Air door accepts real older shaft slots without granting the latch. */
export function boltCheckpoint(flags:Record<string,number>,bosses:readonly string[]):string {
  const prior=airCheckpoint(flags,bosses);
  return prior===FANN_AIR_ROOM?FANN_BOLT_ROOM:prior;
}

const w=FANN_BOLT_LAYOUT;
export const fannBolt=build(FANN_BOLT_ROOM,'Шахта старого засова',-17,19,[...w.mask],{
  sealBoundaries:true,piers:[],
  blocks:[
    // A dry cap over the forge; its two branches share the same work deck.
    [31,1,41,16],[48,1,63,5],[64,1,77,3],[78,1,96,5],[97,1,118,4],
    [53,14,89,16],[109,14,118,16],
    [1,17,38,22],[53,17,58,27],[0,28,58,32],
    // Weighted stone ribs separate the stair runs. Open transfer floors
    // between them show an entire landing rather than a false crack.
    [91,17,96,20],[105,17,118,21],
    [91,24,102,35],[111,24,118,37],
    [91,39,93,52],[101,39,118,50],
    [109,52,118,66],[91,54,102,66],
    // One-tile slits between the ribs: too low for the hero, so closed.
    [111,38,118,38],[109,51,118,51],[91,53,93,53],
  ],
  steps:[
    ...w.lower.map((y):[number,number,number]=>[103,108,y]),[94,108,53],
    ...w.mid.map((y):[number,number,number]=>[94,100,y]),[94,110,38],
    ...w.upper.map((y):[number,number,number]=>[103,110,y]),[96,109,23],
    ...w.head.map((y):[number,number,number]=>[y===14?90:97,y===14?108:104,y]),
    [42,52,w.workFloor],
    ...w.west.map((y):[number,number,number]=>[45,52,y]),
    ...w.rootTreads.map((y):[number,number,number]=>[42,47,y]),
  ],
  openings:[
    [w.air[0],w.air[2],w.air[1],w.air[2]],
    [w.roots[0],w.roots[2],w.roots[1],w.roots[2]],
    [w.well[0],w.well[1],w.well[0],w.well[2]],
  ],
},[
  {type:'start',x:104,y:64},
  {type:'gate',x:w.roots[0],y:1,w:4,h:1,flag:FANN_DRAIN_LATCH,style:'bars'},
  {type:'gate',x:w.well[0],y:w.well[1],h:5,flag:FANN_DRAIN_LATCH,style:'bars'},
  {type:'lever',...w.lever,flag:FANN_DRAIN_LATCH},
  {type:'sign',x:8,y:27,wall:true,unlessFlag:FANN_DRAIN_LATCH,...FANN_BOLT_SIGNS.closed},
  {type:'sign',x:8,y:27,wall:true,afterFlag:FANN_DRAIN_LATCH,...FANN_BOLT_SIGNS.open},
  {type:'sign',x:96,y:13,wall:true,...FANN_BOLT_SIGNS.toAir},
],{
  zone:'caves',indoor:true,dark:.46,sceneryDensity:.014,platformRating:6,puzzleRating:2,
  decorations:[
    {kind:'lantern',x:11,y:28},{kind:'lantern',x:57,y:14},{kind:'lantern',x:79,y:14},
    {kind:'lantern',x:94,y:14},{kind:'lantern',x:98,y:23},{kind:'lantern',x:107,y:38},
    {kind:'lantern',x:95,y:53},{kind:'lantern',x:107,y:65},{kind:'stalactite',x:67,y:3},
  ],
  note:'Подъём из Воздушного кармана ведёт на сухую площадку старого засова. Нижние настилы остаются открытыми.',
});
