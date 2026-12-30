import { DYE_GATE, DYE_LAYOUT as D } from './dye-route';
import { build } from './expedition-build';
import { SOGD_GATE_INSIDE } from './sogd-evacuation';
import type { EntDef, RoomDef } from './room';

export const GATE_INSIDE_LAYOUT={
  mouth:13,
  catchTreads:[2,5,8],
  hallFloor:11,
  oldStart:21,
  witness:[42,10],
  lowerFloor:29,
  lowerTreads:[[70,79,11],[72,79,14],[70,77,17],[70,77,20],[69,76,23],[69,75,26]],
  futureDown:[73,76,33],
} as const;

const r=GATE_INSIDE_LAYOUT;
export function makeGateInside(dyeLink=false): RoomDef {
  const [x,top,bottom]=D.inside.inside;
  const dyeEnts: EntDef[]=dyeLink ? [
    {type:'gate',x,y:top,w:1,h:bottom-top+1,flag:DYE_GATE,style:'stone'},
    {type:'dyeRoute',x:D.insideNotice[0],y:D.insideNotice[1]},
  ] : [];
  return build(SOGD_GATE_INSIDE,'Под Западными воротами',-28,10,['111','001'],{
  sealBoundaries:true,piers:[],
  blocks:[
    [1,11,69,16],[80,11,88,16],
    [12,1,12,1],[17,1,17,1],[36,1,48,3],
    [61,17,68,28],[84,17,88,28],[61,29,88,32],
  ],
  steps:[
    ...r.catchTreads.map((y):[number,number,number]=>[12,18,y]),
    ...r.lowerTreads.map(([l,h,y]):[number,number,number]=>[l,h,y]),
  ],
  openings:[[r.mouth,0,r.mouth+3,0],[89,6,89,10],
    ...(dyeLink?[[x,top,x,bottom] as [number,number,number,number]]:[])],
},[
  {type:'start',x:r.oldStart,y:r.hallFloor-1},
  {type:'sogdEvacuation',part:'inside',x:r.witness[0],y:r.witness[1]},
  {type:'sign',x:19,y:10,wall:true,
    text:'Наружу — по настилам вверх. С верхнего прыгни в люк.',
    textTg:'Ба берун аз тахтаҳо боло баро. Аз тахтаи боло ба дарича ҷаҳ.',
    textEn:'Climb the boards to go outside. Jump through the hatch from the highest board.'},
  ...dyeEnts,
  ...(dyeLink?[]:[{type:'sign',x:5,y:10,wall:true,
    text:'Стол красильщика за западной кладкой. Сейчас этот ход закрыт.',
    textTg:'Мизи рангрез паси девори ғарбист. Ин роҳ ҳоло маҳкам аст.',
    textEn:'The dye table is beyond the west wall. The passage is still closed.'}]),
  {type:'sign',x:85,y:10,wall:true,
    text:'Восточный проход ведёт во Двор водоносов. К люку наверх иди налево.',
    textTg:'Роҳи шарқӣ ба Ҳавлии обкашон мебарад. Барои даричаи боло аз чап рав.',
    textEn:'The court of the water carriers is behind the east wall. Go left for the hatch to the surface.'},
  {type:'sign',x:77,y:28,wall:true,
    text:'Нижняя щель забита камнем. Возвращайся по настилам.',
    textTg:'Шикофи поёнро санг бастааст. Аз тахтаҳо баргард.',
    textEn:'The lower fissure is blocked with stone. Return by the boards.'},
],{
  zone:'ruins',indoor:true,dark:.44,sceneryDensity:.012,platformRating:5,
  note:dyeLink?'Изнутри видны створки без засова и отпечатки ладоней. Ход наружу и восточные ворота на месте.':'Изнутри видны створки без засова и отпечатки ладоней. Ход наружу всегда обратим; восток ведёт во Двор водоносов; запад и нижняя щель пока за камнем.',
});
}

export const gateInside=makeGateInside();
