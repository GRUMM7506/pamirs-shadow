import { build } from './expedition-build';
import { SOGD_PUBLIC } from './sogd-evacuation';

export const CISTERN_LAYOUT={
  floor:11,
  seamTop:6,
  start:21,
  mouth:13,
  launch:[2,5,8],
  tank:[29,38,13,14],
  tankBoard:[28,39,11],
  serviceTreads:[[72,80,11],[72,80,14],[72,80,17],[72,80,20],[72,80,23],[72,80,26]],
  serviceFloor:29,
  hopper:[69,28],
  heart:[83,28],
  heartKey:'heart:r_sogd_cistern:24,11',
} as const;

const c=CISTERN_LAYOUT;
export const cistern=build('r_sogd_cistern','Двор водоносов',-25,10,['111','001'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,11,27,16],[40,11,71,16],[81,11,88,16],
    [12,1,12,1],[17,1,17,1],
    [28,12,28,15],[39,12,39,15],[28,15,39,16],
    [61,17,68,28],[85,17,88,24],[61,29,88,32],
  ],
  steps:[
    ...c.launch.map((y):[number,number,number]=>[12,18,y]),
    [...c.tankBoard],[29,32,13],
    ...c.serviceTreads.map(([l,r,y]):[number,number,number]=>[l,r,y]),
  ],
  openings:[[0,c.seamTop,0,c.floor-1],[89,c.seamTop,89,c.floor-1],[c.mouth,0,c.mouth+3,0]],
},[
  {type:'start',x:c.start,y:c.floor-1},
  {type:'gate',x:c.mouth,y:1,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'},
  {type:'enemy',kind:'hopper',x:c.hopper[0],y:c.hopper[1]},
  {type:'heart',x:c.heart[0],y:c.heart[1],key:c.heartKey},
  {type:'sign',x:6,y:10,wall:true,
    text:'Под ворота можно вернуться налево по сухой дорожке.',
    textTg:'Ба зери дарвоза аз роҳи хушки чап баргард.',
    textEn:'Take the dry path on the left to return beneath the gate.'},
  {type:'sign',x:19,y:10,wall:true,unlessFlag:SOGD_PUBLIC,
    text:'Люк к красильне закрыт до оглашения имён. Сухая дорога назад слева.',
    textTg:'Даричаи рангрезӣ то эълони номҳо баста аст. Роҳи хушки бозгашт аз чап.',
    textEn:'The dyehouse hatch stays shut until the names are read aloud. The dry return is on the left.'},
  {type:'sign',x:19,y:10,wall:true,afterFlag:SOGD_PUBLIC,
    text:'Люк к красильне открыт. Поднимись по настилам и прыгни в проём.',
    textTg:'Даричаи рангрезӣ боз аст. Аз тахтаҳо боло баро ва ба дарича ҷаҳ.',
    textEn:'The dyehouse hatch is open. Climb the boards and jump through it.'},
  {type:'sign',x:44,y:10,wall:true,
    text:'Белый налёт остался от воды. Теперь водосбор сухой, как и доски над ним.',
    textTg:'Аз об қабати сафед мондааст. Ҳоло обгиргоҳ ва тахтаҳои болояш хушканд.',
    textEn:'White deposits mark the old water. The basin and the boards above it are dry now.'},
  {type:'hint',x:73,y:12,w:7,h:2,
    text:'На настиле удерживай {down}, чтобы спуститься ниже.',
    textTg:'Дар тахта {down}-ро нигоҳ дор, то поёнтар фуроӣ.',
    textEn:'On the boards, hold {down} to descend.'},
  {type:'sign',x:86,y:10,wall:true,
    text:'Зал имён — через восточную дверь. Нижние настилы ведут только к старому водосбору.',
    textTg:'Толори номҳо аз дари шарқист. Тахтаҳои поён фақат ба обгиргоҳи кӯҳна мебаранд.',
    textEn:'The east door leads to the Hall of Names. The lower boards lead only to the old catch basin.'},
],{
  zone:'ruins',indoor:true,dark:.34,sceneryDensity:.020,platformRating:5,
  note:'По верхним настилам можно пройти по сухому. Люк к красильне требует оглашённых имён; нижний водосбор и осколок отдельны от прохода.',
});
