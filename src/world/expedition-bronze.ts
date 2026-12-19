import { build,cache } from './expedition-build';
import { BRONZE_WEST_ROUTE } from './bronze-route';

export const BRONZE_CRYPT_GATE=BRONZE_WEST_ROUTE;

export const BRONZE_LAYOUT={
  floor:12,
  // d206/d208 are centred in their atlas cell; the sill remains at y12.
  seamTop:5,
  seamHeight:7,
  left:14,
  right:45,
  gateTop:5,
  bossX:30,
  startX:7,
  // Unbuilt d209/d210 remain solid even after a persisted victory.
  futureWellX:239,
  futureDeepFloor:33,
  cache:'r_boss:below-the-vigil',
} as const;

const b=BRONZE_LAYOUT;
export const bronze=build('r_boss','Зал стража',-24,6,['11111111','00001000'], {
  sealBoundaries:true,piers:[],
  blocks:[
    [1,1,1,b.seamTop-1],[10,1,46,4],[46,1,61,5],
    [1,12,48,16],[53,12,61,16],[49,15,52,16],
    [62,1,238,16],[120,17,149,32],
  ],
  steps:[[49,52,12]],
  pockets:[[53,13,57,14]],
  openings:[[0,b.seamTop,0,b.floor-1]],
},[
  {type:'start',x:b.startX,y:b.floor-1},
  {type:'boss',boss:'bronze',x:b.bossX,y:b.floor-1},
  {type:'gate',x:1,y:b.seamTop,h:b.seamHeight,flag:BRONZE_CRYPT_GATE,style:'shutter'},
  {type:'gate',x:b.left,y:b.gateTop,h:b.floor-b.gateTop,flag:'boss:bronze',style:'shutter'},
  {type:'gate',x:b.right,y:b.gateTop,h:b.floor-b.gateTop,flag:'boss:bronze',style:'shutter'},
  {type:'sign',x:9,y:11,wall:true,unlessFlag:'boss:bronze',
    text:'Когда Страж проснётся, решётки опустятся. Держи Свет рядом и бей, когда откроется сердце.',
    textTg:'Вақте посбон бедор шавад, панҷараҳо мефароянд. Наздаш Нурро нигоҳ дору ба дили кушода бизан.',
    textEn:'The grilles fall when the Guardian wakes. Hold Light nearby and strike when its heart opens.'},
  {type:'sign',x:56,y:11,wall:true,afterFlag:'boss:bronze',
    text:'На скамье ждали сменщика. Если он не приходил, всё равно держали дверь, пока последний не выйдет.',
    textTg:'Дар ин ҷо навбатдори дигарро мунтазир мешуданд. Агар ӯ намеомад ҳам, то баромадани охирин кас дарро намебастанд.',
    textEn:'The watch waited here for relief. Even if nobody came, they held the door until the last person was out.'},
  ...cache(b.cache,53,14,5,30),
],{
  zone:'ruins',music:'boss4',boss:'bronze',indoor:true,dark:.49,sceneryDensity:.008,platformRating:5,
  note:'Бронзовый страж держит широкий средний зал. Преддверие и ниша караула вне лучей; восток и нижний выход в руины пока за кладкой.',
});
