import { build } from './expedition-build';
import { SOGD_GATE_TOP } from './sogd-evacuation';

export const WEST_GATE_LAYOUT={
  floor:28,
  seamTop:23,
  upperStart:73,
  notice:[42,27],
  bottomFloor:48,
  treads:[[19,27,28],[16,24,31],[18,26,34],[14,22,37],[12,20,40],[12,19,43],[12,18,46]],
  futureDown:[13,16,50],
} as const;

const g=WEST_GATE_LAYOUT;
export const westGate=build(SOGD_GATE_TOP,'Западные ворота',-28,7,['110','111','100'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,28,18,28],[1,29,15,33],[28,28,88,33],
    [1,34,10,47],[1,48,28,49],
  ],
  steps:g.treads.map(([l,r,f])=>[l,r,f]),
  openings:[[89,g.seamTop,89,g.floor-1]],
},[
  {type:'start',x:g.upperStart,y:g.floor-1},
  {type:'sogdEvacuation',part:'outside',x:g.notice[0],y:g.notice[1]},
  {type:'sign',x:26,y:27,wall:true,
    text:'По настилам можно спуститься на нижнюю площадку. Проход под воротами пока заложен.',
    textTg:'Аз тахтаҳо ба саҳни поён фуромадан мумкин. Роҳи зери дарвоза ҳоло маҳкам аст.',
    textEn:'The boards lead to the lower landing. The passage beneath the gate is still bricked up.'},
  {type:'sign',x:11,y:47,wall:true,
    text:'Ход водоносов за кладкой. Поднимись обратно по настилам.',
    textTg:'Роҳи обкашон паси девор аст. Аз тахтаҳо боло баргард.',
    textEn:'The passage for water carriers is behind the wall. Climb the boards to go back.'},
  {type:'sign',x:6,y:27,wall:true,
    text:'Лоток гончаров за западной кладкой. К Красильным сводам можно пройти направо.',
    textTg:'Растаи кулолон паси девори ғарбист. Тоқҳои рангрезӣ аз ростанд.',
    textEn:'The pottery stall is beyond the west masonry. The Dyeing Vaults are open to the right.'},
],{
  zone:'ruins',dark:.22,sceneryDensity:.029,platformRating:5,
  note:'Наружная надпись стоит у ворот над площадкой. По настилам доступен обратимый осмотр нижней площадки; оба дальнейших проёма ещё заложены.',
});
