import { build } from './expedition-build';
import {FANN_ECHO_MASK} from './fann-echo';

export const ECHO_LAYOUT={
  hatch:[13,16,0],
  rise:[[13,16,2],[11,19,5],[11,19,8]],
  start:[18,10],
  hatchFloor:[1,11,20,13],
  baffle:[25,1,28,12],
  switchback:[21,23,14],
  launchFloor:[29,16,43,20],
  launch:[38,41,16],
  recharge:[33,15],
  balcony:[34,49,11],
  dial:[38,10],
  gate:[50,6,10],
  viewFloor:[50,11,58,20],
  wellMouth:[59,6,10],
  lowerTreads:[[44,49,19],[44,49,22],[44,51,25]],
  lowerBlindRock:[56,17,89,32],
  lowerFloor:[30,28,89,32],
} as const;

const e=ECHO_LAYOUT;
export const echo=build('k_fann_echo','Камера отзвука',-22,19,[...FANN_ECHO_MASK],{
  sealBoundaries:true,piers:[],
  blocks:[
    [...e.hatchFloor],[...e.baffle],[...e.launchFloor],[...e.viewFloor],
    [50,1,52,5],[32,1,48,3],
    [...e.lowerFloor],[...e.lowerBlindRock],
  ],
  steps:[
    ...e.rise.map(([l,r,f]):[number,number,number]=>[l,r,f]),
    [...e.switchback],[...e.balcony],
    ...e.lowerTreads.map(([l,r,f]):[number,number,number]=>[l,r,f]),
  ],
  openings:[[e.hatch[0],e.hatch[2],e.hatch[1],e.hatch[2]],
    [e.wellMouth[0],e.wellMouth[1],e.wellMouth[0],e.wellMouth[2]]],
},[
  {type:'start',x:e.start[0],y:e.start[1]},
  {type:'crystal',x:e.recharge[0],y:e.recharge[1]},
  {type:'echoDial',x:e.dial[0],y:e.dial[1]},
  {type:'gate',x:e.gate[0],y:e.gate[1],h:e.gate[2]-e.gate[1]+1,flag:'fann_echo_addressed',style:'light'},
  {type:'sign',x:18,y:10,wall:true,
    text:'К резонатору — направо, под каменным ребром. Люк обратно над досками.',
    textTg:'Ба аксадеҳ аз таги санг ба рост рав. Люки бозгашт болои тахтаҳост.',
    textEn:'The resonator is right, below the stone rib. The hatch above the boards leads back.'},
  {type:'hint',x:31,y:13,w:5,h:3,
    text:'Ударь по кристаллу: он вернёт Свет.',
    textTg:'Ба булӯр бизан: он Рӯшноиро бармегардонад.',
    textEn:'Strike the crystal to restore Light.'},
  {type:'sign',x:45,y:10,wall:true,
    text:'Поворот меняет адресата, а не силу Света. Вспомни песню у фонарей.',
    textTg:'Гардондан гирандаро дигар мекунад, на қувваи Рӯшноиро. Суруди назди фонусҳоро ба ёд ор.',
    textEn:'Turning changes the recipient, not the strength of the Light. Remember the lantern song.'},
  {type:'hint',x:37,y:13,w:5,h:3,need:'double',
    text:'Под полкой подпрыгни и у вершины нажми {jump} ещё раз.',
    textTg:'Зери раф ҷаҳ ва дар авҷ {jump}-ро боз пахш кун.',
    textEn:'Jump under the ledge and press {jump} again near the top.'},
  {type:'sign',x:55,y:10,wall:true,
    text:'Колодец ответа — направо. Обратная шахта ведёт к сломанному трапу.',
    textTg:'Чоҳи посух аз рост аст. Нақби бозгашт ба нардбони шикаста мебарад.',
    textEn:'The Answer Well is right. Its return shaft leads to the broken ladder.'},
],{
  zone:'caves',indoor:true,dark:.44,sceneryDensity:.019,platformRating:6,
  note:'Галерея вверху связана с сухим ходом под каменным ребром. Выбор адресата меняет отклик на стене, а не силу Света.',
});
