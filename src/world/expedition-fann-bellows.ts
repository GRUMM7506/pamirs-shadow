import { build } from './expedition-build';
import { FANN_BELLOWS_MASK,FANN_BELLOWS_ROOM } from './fann-bellows';
import { FANN_SIPHON_GATE } from './fann-siphon';

export const BELLOWS_LAYOUT = {
  seam: [239,23,27],
  entry: [228,239,28],
  leftLaunch: [193,202,26],
  returnRock: [220,227,30],
  net: [204,219,32],
  serviceFloor: [203,219,33],
  leftMembrane: [207,28],
  rightMembrane: [213,28],
  bucket: [0,6,10],
  futureSump: [73,76,50],
} as const;

const b=BELLOWS_LAYOUT;
export const fannBellows=build(FANN_BELLOWS_ROOM,'Меха водокачки',-31,24,[...FANN_BELLOWS_MASK],{
  piers:[],
  sealBoundaries:true,
  blocks:[
    [1,1,119,16],[90,17,189,33],[190,17,238,19],[190,20,192,33],
    [193,26,202,33],[203,33,219,33],[220,30,227,33],[228,28,239,33],
    [60,34,119,49],[210,34,238,49],
  ],
  steps:[[...b.net],[203,205,29]],
  openings:[[b.seam[0],b.seam[1],b.seam[0],b.seam[2]],
    [0,6,0,10],[1,6,28,10],[29,6,56,11],[57,5,89,9],
    [90,7,90,10],[91,7,100,25],[100,20,148,25],[149,21,193,25],
  ],
},[
  {type:'start',x:234,y:27},
  {type:'sign',x:230,y:27,wall:true,
    text:'Сифон справа. К мехам слева: на настил или по страховочной сетке. Обратный проход остаётся открыт.',
    textTg:'Сифон дар рост аст. Ба дам аз чап, аз тахта ё тӯри муҳофиз гузар. Роҳи бозгашт кушода мемонад.',
    textEn:'Siphon to the right. Bellows to the left, via the ledge or safety net. The way back stays open.'},
  {type:'sign',x:199,y:25,wall:true,
    text:'Падая на левую мембрану, нажми {down} и {attack}. Отскочив, нажми {jump} к правой и повтори удар.',
    textTg:'Ҳангоми фуромадан ба пардаи чап {down} ва {attack}-ро пахш кун. Аз ҷаҳиш бо {jump} ба рост раву боз бизан.',
    textEn:'As you fall onto the left membrane, press {down} and {attack}. Bounce, press {jump} toward the right, and strike down again.'},
  {type:'fannBellows',part:'left',x:206,y:28,w:3},
  {type:'fannBellows',part:'right',x:212,y:28,w:3},
  {type:'fannBellows',part:'tank',x:208,y:30,w:5},
  {type:'gate',x:0,y:6,w:1,h:5,style:'stone',flag:FANN_SIPHON_GATE},
  {type:'sign',x:186,y:25,wall:true,
    text:'Черпак — налево за сухой подъёмной шахтой. К мехам вернёшься тем же путём.',
    textTg:'Кафлез дар чап, паси чоҳи хушки болорав аст. Ба дам аз ҳамин роҳ бармегардӣ.',
    textEn:'The bucket is left, beyond the dry service shaft. Return to the bellows the same way.'},
  {type:'gate',x:b.seam[0],y:b.seam[1],w:1,h:b.seam[2]-b.seam[1]+1,style:'stone',flag:FANN_SIPHON_GATE},
],{zone:'caves',indoor:true,dark:.47,sceneryDensity:.018,platformRating:6,puzzleRating:2,
  note:'Две мембраны, страховочная сетка и сухая лестница назад в Сифон.'});

for(const y of [13,16,19,22,25]){
  const row=fannBellows.rows[y]!;
  fannBellows.rows[y]=row.slice(0,92)+'========='+row.slice(101);
}
