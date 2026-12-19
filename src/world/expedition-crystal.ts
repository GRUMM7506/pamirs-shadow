import { build } from './expedition-build';

export const CRYSTAL_LAYOUT={
  seam:[23,27,28],
  start:[6,27],
  west:[11,17],
  westTreads:[28,31,34,37,40],
  stair:[34,42],
  stairTreads:[25,22,19,16,13],
  span:[58,99,12],
  westAbutment:[43,17,59,32],
  east:[103,112],
  eastTreads:[14,17,20,23,26],
  trench:[
    [125,143,28],[125,132,31],[125,132,34],[125,132,37],
    [129,138,40],[129,139,43],[129,140,46],[136,145,49],
    [136,145,52],[136,145,55],[136,145,58],
  ],
  trenchReturn:[134,139,61],
  crystals:[[24,27],[69,11],[135,42]],
  cbugs:[[14,42],[142,61]],
  bat:[127,45],
  future:[[13,50,16,50],[149,23,149,27],[133,67,136,67],[0,40,0,44],[43,0,46,0]],
} as const;

const c=CRYSTAL_LAYOUT;

export const crystalWalk=build('k_crystal','Кристальный ход',-15,10,['01110','11011','10001','00001'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [0,28,10,42],[18,28,26,42],[27,28,42,33],
    [1,43,28,49],
    [33,1,42,9],[43,13,57,16],[58,12,99,16],[...c.westAbutment],[100,1,118,7],
    [90,28,102,32],[103,28,124,32],[144,28,148,35],
    [121,43,128,43],
    // A shallow bedrock toe lets ordinary jumps regain the last boards.
    [c.trenchReturn[0],c.trenchReturn[2],c.trenchReturn[1],62],[121,62,148,66],
  ],
  steps:[
    ...c.westTreads.map((y):[number,number,number]=>[...c.west,y]),
    ...c.stairTreads.map((y):[number,number,number]=>[...c.stair,y]),
    ...c.eastTreads.map((y):[number,number,number]=>[...c.east,y]),
    ...c.trench.map(([l,r,y]):[number,number,number]=>[l,r,y]),
  ],
  openings:[[0,c.seam[0],0,c.seam[1]]],
},[
  {type:'start',x:c.start[0],y:c.start[1]},
  ...c.crystals.map(([x,y],i)=>({type:'crystal',x,y,...(i===1?{reflect:'fann-upper'}:{})})),
  ...c.cbugs.map(([x,y])=>({type:'enemy',kind:'cbug',x,y})),
  {type:'enemy',kind:'bat',x:c.bat[0],y:c.bat[1]},
  {type:'sign',x:6,y:27,wall:true,
    text:'Устье — слева. Впереди старый мост над разломом.',
    textTg:'Даҳана аз чап аст. Дар пеш пули кӯҳна болои шикоф аст.',
    textEn:'The Cave Mouth is left. An old bridge spans the rift ahead.'},
  {type:'sign',x:31,y:27,wall:true,
    text:'Ударь кристалл, если мало света. К мосту — вверх по настилам.',
    textTg:'Агар нур кам бошад, ба булӯр бизан. Аз тахтаҳо ба пул баро.',
    textEn:'Strike a crystal if light runs low. Climb the boards to the bridge.'},
  {type:'sign',x:74,y:11,wall:true,
    text:'Удар или Свет вернут отблеск. Он покажет верхнюю опору.',
    textTg:'Зарба ё Нур ҷилоро бармегардонад. Он такягоҳи болоиро нишон медиҳад.',
    textEn:'A strike or Light restores the glint. It picks out the upper support.'},
  {type:'sign',x:115,y:27,wall:true,
    text:'Справа глухая стена. Нижняя штольня опасна; выйти можно по тем же настилам.',
    textTg:'Аз рост девори баста аст. Нақби поён хатарнок аст; аз ҳамон тахтаҳо бозгард.',
    textEn:'Stone seals the east wall. The lower drift is dangerous; the boards lead back up.'},
  {type:'sign',x:13,y:30,wall:true,
    text:'Старый забой. Под досками шуршат жуки.',
    textTg:'Конкории кӯҳна. Зери тахтаҳо гамбускҳо садо мекунанд.',
    textEn:'An old working. Beetles rustle below the boards.'},
],{
  zone:'caves',indoor:true,dark:.52,sceneryDensity:.019,platformRating:7,
  note:'Два берега соединяет верхний каменный мост; пустота под ним настоящая. Кристаллы восстанавливают свет, в боковых забоях живут жуки и мышь.',
});
