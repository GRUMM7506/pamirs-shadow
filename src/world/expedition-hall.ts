import { build, cache } from './expedition-build';
import { THRESHOLD } from './panjakent-threshold';

export const HALL_MOUTHS = [13,43,133] as const;
export const HALL_CACHE = 'r_hall1:behind-pilaster';

function hatch(x:number) {
  return { type:'gate', x,y:1,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter' };
}

export const hall = build('r_hall1','Колонный зал',-21,0,['111111','100011','110010'], {
  sealBoundaries:true,
  piers:[],
  blocks:[
    [12,1,12,1], [17,1,17,1], [42,1,42,1], [47,1,47,1], [132,1,132,1], [137,1,137,1],
    [1,11,18,16], [28,11,29,16], [30,9,49,16], [50,11,76,16], [77,9,101,16], [102,12,122,16],
    [123,10,128,16], [142,10,149,16], [150,11,178,15],
    [24,14,28,15], [1,46,59,49], [1,45,9,45], [121,17,178,49], [151,12,177,15],
  ],
  steps:[
    [11,17,2], [11,18,5], [11,18,8],
    [41,47,2], [40,48,5], [40,48,7],
    [131,137,2], [131,137,5], [130,137,8],
    [19,27,11], [19,24,17], [21,27,20], [17,24,23], [17,23,26],
    [12,19,29], [8,15,32], [4,12,35], [1,9,38], [8,15,41], [11,14,43],
    [129,141,10], [129,141,13],
  ],
  pockets:[[6,43,9,44]],
  openings:HALL_MOUTHS.map(x=>[x,0,x+3,0]),
}, [
  ...HALL_MOUTHS.map(hatch),
  {type:'start',x:7,y:10},
  {type:'enemy',kind:'crawler',x:36,y:8,patrol:2},
  {type:'enemy',kind:'guardian',x:83,y:8},
  {type:'sign',x:9,y:10,wall:true,
    text:'Слева двор, над второй лестницей башня. Чтобы вернуться, прыгни в проём с верхних досок.',
    textTg:'Ҳавлӣ аз чап, бурҷ болои зинаи дуюм. Барои бозгашт аз тахтаи боло ба дарича ҷаҳ.',
    textEn:'The court is on the left; the tower is over the second stairs. Jump from the top boards to return.' },
  {type:'sign',x:145,y:9,wall:true,
    text:'Знак огня на восточной шахте. Спуск ещё за камнем; к Ступеням — вверх через решётку.',
    textTg:'Нишони оташ дар чоҳи шарқӣ. Фуромад ҳоло пушти санг аст; ба Зинаҳо аз даричаи боло баргард.',
    textEn:'The fire mark stands over the east shaft. The descent is still bricked up; the upper hatch returns to the Steps.' },
  ...cache(HALL_CACHE,6,44,4,30),
], {zone:'ruins',dark:0.32,indoor:true,sceneryDensity:0.06,platformRating:6,
  note:'Свидетельство открывает три обратных люка. Восточная шахта и нижний карман пока закрыты кладкой.'});
