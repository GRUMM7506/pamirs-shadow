import { build,cache } from './expedition-build';
import { BRONZE_CRYPT_GATE, BRONZE_LAYOUT } from './expedition-bronze';

export const CRYPT_MOUTH = 13;
const BRONZE_SILL=29, BRONZE_HEAD=BRONZE_SILL-BRONZE_LAYOUT.seamHeight;
export const CRYPT_LAYOUT = {
  lamps:[[24,10,'lamp:r_crypt:4,13'],[47,31,'lamp:r_crypt:25,6']],
  upperStart:[20,10],
  chamberGate:[52,27],
  cache:'r_crypt:behind-ossuary-stone',
} as const;

export const crypt=build('r_crypt','Склеп',-26,5,['11','01','01'], {
  sealBoundaries:true,piers:[],
  blocks:[
    [1,11,37,16],[45,14,58,18],[30,17,36,35],
    [52,22,52,26],[58,20,58,BRONZE_HEAD-1],[45,32,58,38],[55,29,58,31],
    [31,36,37,39],[31,44,44,49],[45,47,58,49],[31,39,33,43],[56,40,58,46],
  ],
  steps:[
    [12,17,2],[13,19,5],[13,19,8],
    [38,44,11],[37,43,14],[37,43,17],[38,44,20],[38,44,23],[38,44,26],[38,44,29],
    [37,44,32],[37,44,35],[40,44,38],[37,42,41],
  ],
  pockets:[[51,45,55,46]],
  openings:[[CRYPT_MOUTH,0,CRYPT_MOUTH+3,0],[59,BRONZE_HEAD,59,BRONZE_SILL-1]],
}, [
  {type:'start',x:CRYPT_LAYOUT.upperStart[0],y:CRYPT_LAYOUT.upperStart[1]},
  ...CRYPT_LAYOUT.lamps.map(([x,y,legacyKey])=>({
    type:'lamp' as const,flag:'crypt',need:2,requiresLight:true,persist:true,x,y,legacyKey,
  })),
  {type:'gate',x:CRYPT_LAYOUT.chamberGate[0],y:CRYPT_LAYOUT.chamberGate[1],h:5,flag:'crypt:open',style:'light'},
  {type:'gate',x:58,y:BRONZE_HEAD,h:BRONZE_LAYOUT.seamHeight,flag:BRONZE_CRYPT_GATE,style:'shutter'},
  {type:'enemy',kind:'wisp',x:49,y:45},
  {type:'crystal',x:31,y:10},
  {type:'sign',x:18,y:10,wall:true,
    text:'К Рынку — по доскам вверх. У каждой из двух чаш держи Свет отдельно.',
    textTg:'Ба Бозор аз тахтаҳо боло баро. Назди ҳар ду коса Нурро ҷудогона нигоҳ дор.',
    textEn:'Climb the boards to the Market. Hold Light beside each of the two bowls in turn.'},
  {type:'sign',x:34,y:10,wall:true,
    text:'Вторая чаша ниже, после поворота. По этим же настилам можно вернуться.',
    textTg:'Косаи дуюм пас аз гардиш, поёнтар аст. Аз ҳамин тахтаҳо баргаштан мумкин.',
    textEn:'The second bowl is downstairs around the bend. The same boards bring you back.'},
  {type:'sign',x:49,y:31,wall:true,unlessFlag:'crypt:open',
    text:'Обе чаши поднимают решётку к нише. Для возврата они не нужны.',
    textTg:'Ҳар ду коса панҷараи токчаро мебардоранд. Барои бозгашт онҳо лозим нестанд.',
    textEn:'Both bowls lift the alcove grille. Neither is needed to go back.'},
  {type:'sign',x:49,y:31,wall:true,afterFlag:'crypt:open',
    text:'Ниша открыта. К Рынку — налево, вверх по настилам.',
    textTg:'Токча боз аст. Ба Бозор аз чап, бо тахтаҳо боло баро.',
    textEn:'The alcove is open. For the Market, climb the boards to the left.'},
  {type:'sign',x:56,y:28,wall:true,
    text:'Здесь оставляли чашу и воду для тех, кто не донёс их до дома.',
    textTg:'Ин ҷо ба ёди касоне косаву об мегузоштанд, ки онҳоро ба хона нарасонданд.',
    textEn:'People left a bowl and water here for those who never carried theirs home.'},
  ...cache(CRYPT_LAYOUT.cache,51,46,5,28),
], {
  zone:'ruins',indoor:true,dark:.63,sceneryDensity:.012,platformRating:5,
  note:'Две лампы в разных ярусах склепа поднимают местную решётку. Настилы к Рынку доступны без Света; к Стражу ведёт восточная решётка после двух ламп и дневных ставней.',
});
