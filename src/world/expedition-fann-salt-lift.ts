import { build } from './expedition-build';
import { CLAY_LAYOUT as C, CLAY_LIFT_GATE } from './clay-route';
import { OILER_LAYOUT as O } from './oiler-route';
import { FANN_SIPHON_GATE } from './fann-siphon';
import { FANN_SALT_LIFT_BRAKE, FANN_SALT_LIFT_MASK, FANN_SALT_LIFT_ROOM, SALT_LIFT_LAYOUT as l } from './fann-salt-lift';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

type Cut = [number, number, number, number];

// Keep all unused arms of the atlas footprint closed. The working shaft occupies
// its east spine; the west route in the fork is rock, not another inviting climb.
const cuts: readonly Cut[] = [
  [71, 35, 114, 41], [73, 36, 79, 44],
  [92, 42, 114, 161], [91, 100, 116, 106],
  [85, 151, 117, 158], [70, 155, 97, 161], [70, 162, 81, 168],
];
function rubbleFor(clear:readonly Cut[]): Cut[] {
  const rubble:Cut[]=[];
  for (let y = 1; y < FANN_SALT_LIFT_MASK.length * CELL_H - 1; y++) {
    const owned = FANN_SALT_LIFT_MASK[Math.floor(y / CELL_H)]!;
    for (let x = 1; x < owned.length * CELL_W - 1;) {
      const fill = (i: number): boolean => owned[Math.floor(i / CELL_W)] === '1' &&
        !clear.some(([a,t,b,d]) => i >= a && i <= b && y >= t && y <= d);
      if (!fill(x)) { x++; continue; }
      const left = x;
      while (x < owned.length * CELL_W - 1 && fill(x)) x++;
      rubble.push([left,y,x-1,y]);
    }
  }
  return rubble;
}
const rubble=rubbleFor(cuts);
const maintenanceCuts: Cut[] = [
  [67,36,70,40],[58,38,66,43],[49,40,57,46],[43,43,48,48],[O.liftReturn[0],O.liftReturn[2],O.liftReturn[1],O.liftReturn[2]],
];
const maintenance=rubbleFor([...cuts,...maintenanceCuts]);
const A = C.liftApproach;
const clayCuts: Cut[] = [
  [115,35,127,41], [A.west[0],7,A.west[1],41], [128,7,169,A.loft-1],
  [A.east[0],1,A.east[1],6],
];
const clayRubble=rubbleFor([...cuts,...clayCuts]);
const maintenanceAndClay=rubbleFor([...cuts,...maintenanceCuts,...clayCuts]);

export function makeFannSaltLift(scaleConnected: boolean,oilerLink=false,clayLink=false): RoomDef {
  const openings: Cut[] = [[l.bucket[0],l.bucket[2],l.bucket[1],l.bucket[2]]];
  const ents: EntDef[] = [
    {type:'start',x:75,y:165},
    {type:'gate',x:l.bucket[0],y:l.bucket[2],w:4,h:1,flag:FANN_SIPHON_GATE,style:'stone'},
    {type:'fannSaltCage',x:l.rail[0],y:l.docks[0],w:l.rail[1]},
    {type:'fannSaltCall',x:95,y:158,dock:0},
    {type:'fannSaltCall',x:108,y:106,dock:1},
    {type:'fannSaltCall',x:110,y:41,dock:2},
    {type:'fannSaltCall',x:114,y:106,dock:1,brake:true},
    {type:'sign',x:88,y:158,wall:true,
      text:'Люк к Черпаку внизу слева. Ударь по ручке у рельса, чтобы вызвать клеть. На клети стой спокойно, пока она не тронется.',
      textTg:'Люки Черпак поён, аз чап аст. Барои фарёд кардани қафас ба дастаи назди релс бизан. Дар қафас то ҳаракат ором биист.',
      textEn:'The bucket hatch is down to the left. Strike the handle by the rail to call the cage. Stand on its deck until it moves.'},
    {type:'sign',x:112,y:106,wall:true,
      text:'Стопор держит верхний ход. Ударь по правой рукояти, чтобы снять его. Клеть вернётся по вызову.',
      textTg:'Тормоз роҳи болоро бастааст. Барои кушодан ба дастаи рост бизан. Қафасро боз фарёд кардан мумкин.',
      textEn:'The brake holds the upper run. Strike the right handle to release it. Use the call handle to bring the cage back.'},
  ];
  if (scaleConnected) {
    openings.push([l.scale[0],l.scale[2],l.scale[1],l.scale[2]]);
    ents.push({type:'gate',x:l.scale[0],y:l.scale[2],w:4,h:1,flag:FANN_SALT_LIFT_BRAKE,style:'shutter'});
  }
  else ents.push({type:'sign',x:107,y:41,wall:true,
    text:'Верхняя площадка. Вызови клеть правой рукоятью или спустись на той же клети.',
    textTg:'Майдони боло. Бо дастаи рост қафасро ҷеғ зан ё бо ҳамон қафас поён рав.',
    textEn:'Upper dock. Use the right handle to call the cage, or ride it back down.'});
  if(oilerLink){
    const [ol,or,oy]=O.lift.lift;
    openings.push([ol,oy,or,oy]);
    ents.push({type:'fannOilerBell',x:O.bell[0],y:O.bell[1]});
    ents.push({type:'fannSaltCall',x:O.returnCall[0],y:O.returnCall[1],dock:2});
  }
  if (clayLink) {
    const [cl,cr,cy]=C.lift.lift;
    openings.push([cl,cy,cr,cy]);
    ents.push({type:'gate',x:cl,y:cy,w:cr-cl+1,h:1,flag:CLAY_LIFT_GATE,style:'stone'});
  }
  const claySteps: [number,number,number][] = clayLink ? [
    ...A.westTreads.map((f):[number,number,number]=>[A.west[0],A.west[1],f]),
    ...A.eastTreads.map((f):[number,number,number]=>[A.east[0],A.east[1],f]),
  ] : [];
  const nextSteps: [number,number,number][] = scaleConnected||oilerLink ? [[71,82,38],[83,91,40],[92,97,42]] : [];
  return build(FANN_SALT_LIFT_ROOM,'Шахта соляных вёдер',-36,8,[...FANN_SALT_LIFT_MASK],{
    sealBoundaries:true,piers:[],blocks:oilerLink ? (clayLink ? maintenanceAndClay : maintenance) :
      scaleConnected ? (clayLink ? clayRubble : rubble) : [...(clayLink ? clayRubble : rubble),[71,35,96,44]],
    steps:[[72,78,166],[76,82,163],[80,97,159],[106,116,107],[106,114,42],...nextSteps,...claySteps,...(oilerLink?[[...O.liftReturn] as [number,number,number]]:[])],
    openings,
  },ents,{zone:'caves',indoor:true,dark:.45,sceneryDensity:.009,platformRating:3,puzzleRating:1,
    note:'Рабочая клеть связывает причалы. Стопор снимается на средней полке.'});
}
