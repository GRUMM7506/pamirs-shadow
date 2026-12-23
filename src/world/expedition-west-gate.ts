import { CLAY_LAYOUT as C, CLAY_WEST_GATE } from './clay-route';
import type { EntDef, RoomDef } from './room';
import { build } from './expedition-build';
import { SOGD_GATE_TOP } from './sogd-evacuation';

export const WEST_GATE_LAYOUT={
  floor:28,
  seamTop:23,
  upperStart:73,
  notice:[42,27],
  bottomFloor:48,
  hatch:[13,16,50],
  treads:[[19,27,28],[16,24,31],[18,26,34],[14,22,37],[12,20,40],[12,19,43],[12,18,46]],
} as const;

const g=WEST_GATE_LAYOUT;
export function makeWestGate(clayLink=false): RoomDef {
  const [x,top,bottom]=C.gate.gate;
  const gate: EntDef[] = clayLink ? [{type:'gate',x,y:top,w:1,h:bottom-top+1,flag:CLAY_WEST_GATE,style:'stone'}] : [];
  return build(SOGD_GATE_TOP,'Западные ворота',-28,7,['110','111','100'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,28,18,28],[1,29,15,33],[28,28,88,33],
    [1,34,10,47],[1,48,12,49],[17,48,28,49],
  ],
  steps:[...g.treads.map(([l,r,f]):[number,number,number]=>[l,r,f]),[g.hatch[0],g.hatch[1],g.bottomFloor]],
  openings:[[89,g.seamTop,89,g.floor-1],[g.hatch[0],g.hatch[2],g.hatch[1],g.hatch[2]],
    ...(clayLink?[[x,top,x,bottom] as [number,number,number,number]]:[])],
},[
  {type:'start',x:g.upperStart,y:g.floor-1},
  {type:'sogdEvacuation',part:'outside',x:g.notice[0],y:g.notice[1]},
  {type:'sign',x:26,y:27,wall:true,
    text:'По настилам спускайся к нижней площадке. Там в полу ход под ворота.',
    textTg:'Аз тахтаҳо ба саҳни поён фуро. Дар фарш роҳи зери дарвоза ҳаст.',
    textEn:'Take the boards to the lower landing. The passage under the gate is in its floor.'},
  {type:'sign',x:11,y:47,wall:true,
    text:'Встань на средние доски и удерживай вниз, чтобы спуститься под ворота.',
    textTg:'Ба тахтаҳои миёна истода, «поён»-ро нигоҳ дор, то зери дарвоза фуроӣ.',
    textEn:'Stand on the middle boards and hold Down to go under the gate.'},
  ...gate,
  {type:'sign',x:6,y:27,wall:true,
    ...clayLink ? {
      text:'Глиняную пыль с порога сметают к концу рабочего дня.',
      textTg:'Чанги гилро аз остона дар поёни рӯзи кор мерӯбанд.',
      textEn:'At the end of the working day they sweep the clay dust off the threshold.',
    } : {
    text:'Лоток гончаров за западной кладкой. К Красильным сводам можно пройти направо.',
    textTg:'Растаи кулолон паси девори ғарбист. Тоқҳои рангрезӣ аз ростанд.',
    textEn:'The pottery stall is beyond the west masonry. The Dyeing Vaults are open to the right.'}},
],{
  zone:'ruins',dark:.22,sceneryDensity:.029,platformRating:5,
  note:clayLink?'Наружная площадка и нижний ход под воротами.':'Наружная надпись стоит у ворот над площадкой. Нижний настил ведёт под ворота и обратно. Запад к гончарам ещё за кладкой.',
});
}

// Existing unlinked fixture and callers retain the original closed masonry.
export const westGate=makeWestGate();
