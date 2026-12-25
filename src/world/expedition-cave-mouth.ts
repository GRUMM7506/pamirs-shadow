import {FANN_PAPER_ENTRY_GATE,FANN_PAPER_LAYOUT as P} from './paper-route';
import { build } from './expedition-build';
import { SOGD_PUBLIC } from './sogd-evacuation';

export const CAVE_MOUTH_LAYOUT={
  floor:11,
  seamTop:6,
  save:[24,10],
  roofMouth:43,
  roofTreads:[2,5,8],
  rise:[63,70,9],
  descent:[[91,100,11],[92,100,14],[92,100,17],[92,100,20],[92,100,23],[92,100,26]],
  lowerFloor:28,
  pitDeck:[102,108,28],
  batMouth:[103,106,33],
} as const;

const m=CAVE_MOUTH_LAYOUT;
export function makeCaveMouth(paperLink=false){return build('k_entry','Устье пещер',-19,10,['1111','0001'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,11,62,16],[63,9,70,16],[71,11,90,16],[101,1,118,16],
    [1,1,1,5],[42,1,42,1],[47,1,47,1],
    [91,28,101,32],[109,28,118,32],[102,29,102,32],[107,29,108,32],
  ],
  steps:[
    ...(paperLink?P.caveTreads.map((y):[number,number,number]=>[73,76,y]):[]),
    ...m.roofTreads.map((y):[number,number,number]=>[42,47,y]),
    ...m.descent.map(([l,r,y]):[number,number,number]=>[l,r,y]),[...m.pitDeck],
  ],
  openings:[...(paperLink?[[73,0,76,0] as [number,number,number,number]]:[]),[0,m.seamTop,0,m.floor-1],[m.roofMouth,0,m.roofMouth+3,0],[119,23,119,27],[m.batMouth[0],29,m.batMouth[1],m.batMouth[2]]],
},[
  ...(paperLink?[{type:'gate',x:73,y:0,w:4,h:1,flag:FANN_PAPER_ENTRY_GATE,style:'stone'}]:[]),
  {type:'start',x:m.save[0],y:m.save[1]},
  {type:'save',x:m.save[0],y:m.save[1]},
  {type:'gate',x:1,y:m.seamTop,h:5,flag:SOGD_PUBLIC,style:'shutter'},
  {type:'gate',x:m.roofMouth,y:1,w:4,h:1,flag:SOGD_PUBLIC,style:'shutter'},
  {type:'sign',x:18,y:10,wall:true,
    text:'Фанские пещеры. Береги свет. Здесь можно отдохнуть у самовара.',
    textTg:'Ғорҳои Фон. Нурро эҳтиёт кун. Ин ҷо назди самовор дам гир.',
    textEn:'The Fann Caves. Save your light. Rest here at the samovar.'},
  {type:'sign',x:49,y:10,wall:true,
    text:'К Провалу можно подняться через верхний люк после оглашения имён.',
    textTg:'Пас аз эълони номҳо аз даричаи боло ба Чуқурӣ баромадан мумкин.',
    textEn:'Once the names are read, the upper hatch leads back to the Ruin Drop.'},
  {type:'sign',x:88,y:10,wall:true,
    text:'Внизу пещеры расходятся. На настилах удерживай вниз; назад можно подняться по ним же.',
    textTg:'Ғорҳо поён ба ду роҳ ҷудо мешаванд. Дар тахтаҳо «поён»-ро нигоҳ дор. Боз аз ҳамин ҷо боло баро.',
    textEn:'The caves branch below. Hold Down on the boards. The same boards lead back up.'},
  {type:'sign',x:97,y:27,wall:true,
    text:'Мышиный зал под короткими досками. К Кристальному ходу иди через них прямо.',
    textTg:'Толори кӯршапаракҳо зери тахтаҳои кӯтоҳ аст. Ба Гузаргоҳи булӯр аз болояшон рост рав.',
    textEn:'The Bat Hall is below the short boards. Walk straight across them for the Crystal Passage.'},
  {type:'sign',x:116,y:27,wall:true,
    text:'Справа — Кристальный ход. К самовару — вверх по настилам.',
    textTg:'Аз рост Гузаргоҳи булӯр аст. Ба самовор аз тахтаҳо боло баро.',
    textEn:'The Crystal Passage is right. Climb the boards to return to the samovar.'},
],{
  zone:'caves',indoor:true,dark:.42,sceneryDensity:.024,platformRating:6,
  note:'Укрытие с самоваром на сухом верхнем ходе. Кристальный ход открыт справа, лаз к мышам под нижними досками; обратные проходы в руины требуют оглашённых имён.',
});}
export const caveMouth=makeCaveMouth();
