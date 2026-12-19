import { build } from './expedition-build';

export const TEMPLE = {
  lamp:[21,8],
  gate:15,
  heart:'heart:r_temple:5,14',
  fresco:'ruins_temple',
  secret:'secret:r_temple:3,8',
  purse:'coins:r_temple:4,9',
  treads:[[38,43,14],[39,45,17],[38,45,20],[39,46,23],[40,46,26]] as const,
} as const;

export const temple=build('r_temple','Храм огня',-26,-1,['11','11'], {
  sealBoundaries:true,
  piers:[[1,31,28],[32,58,29]],
  blocks:[
    [15,1,15,4], [1,9,28,11], [1,12,15,14],
    [29,11,36,13], [47,11,58,14],
    [50,22,58,24], [58,25,58,28],
  ],
  steps:[
    [37,46,11], ...TEMPLE.treads.map(([a,b,y]):[number,number,number]=>[a,b,y]),
    [16,26,14], [25,32,17], [30,37,20], [44,51,26],
  ],
  pockets:[[51,27,55,28]],
  openings:[[59,6,59,10]],
}, [
  {type:'start',x:55,y:10},
  {type:'lamp',x:TEMPLE.lamp[0],y:TEMPLE.lamp[1],flag:'temple',need:1,requiresLight:true,persist:true},
  {type:'gate',x:TEMPLE.gate,y:5,h:4,flag:'temple:open',style:'light'},
  {type:'heart',key:TEMPLE.heart,x:5,y:8},
  {type:'fresco',id:TEMPLE.fresco,x:9,y:8},
  {type:'crystal',x:47,y:10},
  {type:'sign',x:25,y:8,wall:true,unlessFlag:'temple:open',
    text:'У лампы слева удерживай свет чароға. Без него можно вернуться во Двор направо.',
    textTg:'Назди лампаи чап рӯшноии чароғро нигоҳ дор. Бе рӯшноӣ ҳам аз рост ба Ҳавлӣ бармегардӣ.',
    textEn:'Hold the charog’s Light by the lamp to the left. The Court is open to the right even without it.' },
  {type:'sign',x:25,y:8,wall:true,afterFlag:'temple:open',
    text:'Лампа подняла бронзовую решётку. Фреска слева, выход во Двор справа.',
    textTg:'Лампа панҷараи биринҷиро бардошт. Нақши деворӣ аз чап, роҳи Ҳавлӣ аз рост.',
    textEn:'The lamp lifted the bronze screen. The fresco is left; the Court is right.' },
  {type:'sign',x:44,y:28,wall:true,
    text:'К лампе и во Двор ведут лестницы наверх. Западный ход внизу за камнем.',
    textTg:'Зинаҳои боло ба лампа ва Ҳавлӣ мебаранд. Роҳи ғарбии поён пушти санг аст.',
    textEn:'Take the stairs up to the lamp and the Court. The lower west passage is still sealed.' },
  {type:'secret',key:TEMPLE.secret,x:51,y:27,w:5,h:2},
  {type:'coins',key:TEMPLE.purse,purse:true,x:53,y:28,amount:30},
], {
  zone:'ruins',indoor:true,dark:.39,sceneryDensity:.035,platformRating:6,
  note:'Храмовая лампа открывает внутреннюю решётку и роспись. Сухая дорога во Двор остаётся открытой; западная жила пока за кладкой.',
});
