import { build } from './expedition-build';

export const EDICT_LAYOUT={
  floor:11,
  seamTop:6,
  upperStart:51,
  order:[11,19],
  stairLeft:17,
  stairRight:23,
  stairFloors:[11,14,17],
} as const;

const e=EDICT_LAYOUT;
export const edict=build('r_sogd_edict','Палата печатей',-22,8,['11','10'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,11,16,13],[24,11,58,16],[24,17,29,32],
    [1,20,2,24],[7,20,23,32],[1,25,6,32],
  ],
  steps:[
    ...e.stairFloors.map((f):[number,number,number]=>[e.stairLeft,e.stairRight,f]),
    [3,6,20],[3,6,22],
  ],
  openings:[[59,e.seamTop,59,e.floor-1],[0,e.seamTop,0,e.floor-1]],
},[
  {type:'start',x:e.upperStart,y:e.floor-1},
  {type:'sogdMemory',x:e.order[0],y:e.order[1],panel:'edict'},
  {type:'enemy',kind:'crawler',x:4,y:24,patrol:1},
  {type:'sign',x:25,y:10,wall:true,
    text:'Приказ в нижней палате. Спустись сквозь доски слева. К Провалу можно вернуться направо.',
    textTg:'Фармон дар толори поён аст. Аз тахтаҳои чап фуро. Ба Чуқурӣ аз рост баргард.',
    textEn:'The order is in the lower chamber. Drop through the boards to the left. Go right to return to the Drop.'},
  {type:'sign',x:2,y:10,wall:true,
    text:'Западная арка ведёт в Красильные своды. Приказ для прохода не нужен.',
    textTg:'Арки ғарбӣ ба Тоқҳои рангрезӣ мебарад. Барои гузаштан фармон лозим нест.',
    textEn:'The west arch leads to the Dyeing Vaults. You do not need the order to pass.'},
],{
  zone:'ruins',indoor:true,dark:.48,sceneryDensity:.012,platformRating:4,
  note:'В нижней палате сохранился официальный приказ. Спуск и возврат не требуют Света. Служебная западная ниша необязательна; проход к Красильным сводам пока закрыт.',
});
