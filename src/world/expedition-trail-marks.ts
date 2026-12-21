import { build } from './expedition-build';
import { FANN_TRAIL } from './fann-trail';
import { MARKS_CHALK } from './marks-chalk';
export { isAuthoredTrailMarks } from './marks-chalk';

export const TRAIL_MARKS_ROOM='k_trail_marks';
export const TRAIL_MARKS_LAYOUT={
  mask:['111','100'],
  entrance:[89,6,10], fault:[0,6,10], chalk:{x:MARKS_CHALK.x,y:MARKS_CHALK.y}, crystal:{x:16,y:26},
  rope:[13,16,33], ropeTreads:[27,30], shelterFloor:27, stairs:[11,14,17,20,23,26],
} as const;

const m=TRAIL_MARKS_LAYOUT;
export const trailMarks=build(TRAIL_MARKS_ROOM,'Камни с мелом',-24,13,[...m.mask],{
  piers:[],sealBoundaries:true,
  blocks:[
    // Leave the chalk wall and crystal intact; the old decking spans
    // the return bore without exposing it to an ordinary walking approach.
    [1,1,17,16],[18,1,31,4],[32,1,50,5],[51,1,67,4],[68,1,88,5],
    [27,11,88,16],[58,9,65,10],
    [1,17,6,32],[7,17,17,22],[27,17,28,26],[7,27,12,32],[16,27,28,32],
  ],
  // The small ledge at f26 makes the near edge of the reading floor a
  // practical ordinary-jump return, even with an empty lamp.
  steps:[...m.stairs.map((floor):[number,number,number]=>[floor===26?20:18,26,floor]),
    ...m.ropeTreads.map((floor):[number,number,number]=>[m.rope[0],m.rope[1]-1,floor])],
  openings:[[m.entrance[0],m.entrance[1],m.entrance[0],m.entrance[2]],[m.fault[0],m.fault[1],17,m.fault[2]],[m.rope[0],m.rope[2],m.rope[1],m.rope[2]]],
},[
  {type:'start',x:82,y:10},
  {type:'gate',x:m.fault[0],y:m.fault[1],h:5,flag:FANN_TRAIL.chalk,style:'bars'},
  {type:'gate',x:m.entrance[0],y:m.entrance[1],h:5,flag:FANN_TRAIL.quest,style:'bars'},
  {type:'gate',x:m.rope[0],y:m.rope[2]-1,w:3,h:1,flag:FANN_TRAIL.rope,style:'bars'},
  {type:'fannTrail',...m.chalk,part:'chalk'},
  {type:'crystal',...m.crystal},
  {type:'sign',x:44,y:10,wall:true,
    text:'Свет ищет белый край на сухой стороне. Старые доски уходят под свод.',
    textTg:'Нур лаби сафедро аз тарафи хушк меҷӯяд. Тахтаҳои кӯҳна зери сақф мефароянд.',
    textEn:'Look for the pale edge on the dry side. The old boards descend under the vault.'},
  {type:'sign',x:19,y:26,wall:true,
    text:'Здесь мел не смыло. Справа настилы ведут обратно к Вадиму.',
    textTg:'Ин ҷо бор шуста нашудааст. Тахтаҳои тарафи рост ба назди Вадим мебаранд.',
    textEn:'The chalk stayed dry here. The boards on the right lead back to Vadim.'},
],{
  zone:'caves',indoor:true,dark:.53,sceneryDensity:.018,platformRating:3,puzzleRating:2,
  decorations:[
    {kind:'lantern',x:79,y:11},{kind:'lantern',x:49,y:11},
    {kind:'lantern',x:18,y:27},{kind:'lantern',x:9,y:27},
    {kind:'stalactite',x:37,y:5},{kind:'stalactite',x:72,y:5},
  ],
  note:'Под закреплёнными досками сухая полка с двойной меловой насечкой. Настилы возвращают к Вадиму.',
});
