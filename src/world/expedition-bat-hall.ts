import { build } from './expedition-build';
import { FANN_ECHO_FLAG } from './fann-echo';
import { FANN_TRAIL } from './fann-trail';
import type { RoomDef } from './room';

export const BAT_HALL='k_bats';
export const BAT_CRYSTAL_GATE='all:ab:double,'+FANN_ECHO_FLAG;
export const BAT_PURSE='coins:k_bats:12,11';
export const BAT_HALL_LAYOUT={
  mask:['001111','111001'],
  mouth:[163,166,0],maze:[179,23,27],crystal:[179,6,10],marks:[0,23,27],
  vadim:{x:31,y:27},purse:{x:8,y:30},cache:[5,29,11,30],
  roosts:[[126,4],[105,6],[84,6]],
} as const;

export function isAuthoredBatHall(room:RoomDef):boolean {
  return room.id===BAT_HALL&&room.x===-21&&room.y===12&&room.footprint?.join('/')===BAT_HALL_LAYOUT.mask.join('/');
}
export function isBatCrystalFace(room:RoomDef):boolean {
  return isAuthoredBatHall(room)||room.id==='k_crystal'&&room.x===-15&&room.y===10&&
    room.footprint?.join('/')==='01110/11011/10001/00001';
}

const b=BAT_HALL_LAYOUT;
export const batHall=build(BAT_HALL,'Мышиный зал',-21,12,[...b.mask],{
  piers:[],sealBoundaries:true,
  blocks:[
    [61,1,74,4],[75,1,79,2],[80,1,93,5],[94,1,111,4],[112,1,129,3],
    [130,1,151,4],[152,1,159,3],[169,1,178,4],
    [104,5,106,5],
    // The lower right-hand stair is its own gallery, separated from the
    // main cavern by the thick stone above and below the bearing ledges.
    [160,11,178,16],[151,11,153,21],[162,17,165,22],[170,18,178,19],
    [151,28,178,32],
    // Both sides of the central gap have foundations; the lower apron and
    // its intermediate stone step let a missed jump return either way.
    [129,11,150,16],[96,11,119,16],[120,15,128,16],[120,13,121,14],[127,13,128,14],
    // Tie the western abutment into the low ceiling: a one-tile chase
    // between this pier and the cutout wall was a real drop with no return.
    [80,11,95,16],[61,11,67,17],[61,18,65,19],[83,17,89,19],
    [19,28,88,32],[5,31,18,32],[1,18,4,32],[5,20,11,28],
    [12,18,24,21],[25,18,39,21],[40,18,54,20],[55,18,59,22],[79,18,82,20],
    // No hollow may look like a passage the hero can never enter.
    [5,18,11,19],[80,17,82,17],[170,17,178,17],
  ],
  steps:[
    [162,167,3],[162,166,6],[164,169,9],
    [154,159,11],[154,160,14],[154,160,17],[155,161,20],[155,161,23],[155,163,26],
    [105,112,8],[116,124,11],
    [68,79,11],[69,77,14],[69,77,17],[69,77,20],[68,78,23],[68,78,26],
    [12,18,28],
  ],
  pockets:[[...b.cache]],
  // Dry collar directly above the old cache; y28 remains a stone ceiling.
  openings:[[163,0,166,0],[179,23,179,27],[179,6,179,10],[0,23,11,27]],
},[
  {type:'start',x:166,y:8},
  {type:'gate',x:b.marks[0],y:b.marks[1],h:5,flag:FANN_TRAIL.quest,style:'bars'},
  {type:'gate',x:179,y:6,h:5,flag:BAT_CRYSTAL_GATE,style:'bars'},
  {type:'npc',id:'spelunker',...b.vadim},
  {type:'coins',...b.purse,key:BAT_PURSE,purse:true,amount:5},
  ...b.roosts.map(([x,y])=>({type:'enemy',kind:'bat',x,y,hallRoost:true})),
  {type:'sign',x:75,y:27,wall:true,
    text:'К убежищу Вадима — влево. Верхние настилы выводят обратно в зал.',
    textTg:'Паноҳгоҳи Вадим аз чап аст. Тахтаҳои боло боз ба толор мебаранд.',
    textEn:'Vadim’s shelter is left. The upper boards lead back into the hall.'},
  {type:'sign',x:173,y:27,wall:true,
    text:'Развилка — справа. К Устью поднимись по доскам у каменного ребра.',
    textTg:'Дуроҳа аз рост аст. Ба Даҳана аз тахтаҳои назди теғаи санг боло баро.',
    textEn:'The Fork is right. Climb the boards by the rock rib to the Cave Mouth.'},
  {type:'sign',x:167,y:10,wall:true,
    text:'Обратный люк в Устье над подвесными досками.',
    textTg:'Даричаи бозгашт ба Даҳана болои тахтаҳои овезон аст.',
    textEn:'The Cave Mouth hatch is above the hanging treads.'},
],{
  zone:'caves',indoor:true,dark:.49,sceneryDensity:.019,platformRating:6,puzzleRating:2,
  decorations:[
    {kind:'lantern',x:167,y:11},{kind:'lantern',x:173,y:28},{kind:'lantern',x:137,y:11},
    {kind:'lantern',x:118,y:11},{kind:'lantern',x:92,y:11},{kind:'lantern',x:69,y:28},
    {kind:'lantern',x:32,y:28},{kind:'lantern',x:21,y:28},
    {kind:'stalactite',x:124,y:3},{kind:'stalactite',x:101,y:4},{kind:'stalactite',x:83,y:5},
  ],
  note:'Мыши на своде, нижнее сухое укрытие Вадима. В Устье ведёт верхний люк, в Развилку — восточная полка.',
});
