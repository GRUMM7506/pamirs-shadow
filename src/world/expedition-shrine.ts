import {RUINS_PALM_ENTRY_GATE} from './palm-route';
import { build, cache } from './expedition-build';
import { THRESHOLD } from './panjakent-threshold';

export const SHRINE_MOUTH = 13;
export const SHRINE_RETURN = 'r_shrine_return';
export const SHRINE_CACHE = 'r_shrine:under-cooling-jar';

export function makeShrine(palmLink=false){return build('r_shrine','Святилище огня',-17,3,['11','01'], {
  sealBoundaries:true,
  piers:[
    [1,17,11], [18,24,12], [25,29,14],
    [30,32,17], [33,35,20], [36,37,23], [38,45,28], [47,48,32],
    [49,50,20], [51,53,17], [54,58,14],
  ],
  // The middle pier and lintel carry the door. The wide ash-run beneath
  // its narrow bridge is already passable in the dark, in both directions.
  blocks:[[12,1,12,1],[17,1,17,1],[39,1,41,9],[40,14,40,14]],
  steps:[
    [11,18,2],[10,18,5],[9,17,8],
    [30,39,14],[41,53,14], [46,48,20],[50,52,17], [38,45,23],[38,40,26],[46,48,23],[46,48,26],[46,48,29],
  ],
  pockets:[[42,26,45,27]],
  openings:[
    [SHRINE_MOUTH,0,SHRINE_MOUTH+3,0],
    ...(palmLink?[[0,6,0,10] as [number,number,number,number]]:[]),
    [43,30,46,33], // below (not through) the retained cooling jar recess
  ],
}, [
  {type:'start',x:7,y:10},
  {type:'sign',x:19,y:11,wall:true,
    text:'К чаше — вправо. Спустись сквозь доски и обойди решётку по нижнему ходу.',
    textTg:'Коса аз рост аст. Аз тахтаҳо фуро ва аз роҳи поён панҷараро давр зан.',
    textEn:'The bowl is to the right. Drop through the boards and go around the shutter below.' },
  {type:'gate',x:40,y:10,w:1,h:4,flag:SHRINE_RETURN+':open',style:'shutter'},
  {type:'lamp',x:47,y:13,flag:SHRINE_RETURN,need:1,requiresLight:true,persist:true},
  {type:'shrine',x:54,y:13,ability:'light',need:THRESHOLD.witnessed},
  {type:'sign',x:51,y:13,wall:true,
    text:'Коснись чаши. У лампы слева удерживай свет, чтобы поднять решётку.',
    textTg:'Ба коса даст расон. Назди лампаи чап рӯшноиро нигоҳ дор, то панҷара кушода шавад.',
    textEn:'Touch the bowl. Hold Light at the lamp to its left to raise the shutter.' },
  {type:'sign',x:4,y:10,wall:true,
    text:'В Колонный зал — через верхний проём. Свет для выхода не нужен.',
    textTg:'Ба Толори сутунҳо аз даричаи боло баргард. Барои баромадан рӯшноӣ лозим нест.',
    textEn:'Use the upper opening to return to the Hall. You do not need Light to leave.' },
  ...cache(SHRINE_CACHE,42,27,4,28),
  ...(palmLink?[{type:'gate',x:0,y:6,w:1,h:5,flag:RUINS_PALM_ENTRY_GATE,style:'stone'}]:[]),
], {
  zone:'ruins',dark:.43,indoor:true,sceneryDensity:.045,platformRating:6,
  note:'Дар света у чаши после свидетельства. Нижний обход всегда открыт; боковая лампа открывает прямую дорогу назад.',
});}
export const shrine=makeShrine();
