import { FLUME_LAYOUT, FLUME_STORE_GATE } from './flume-route';
import { MILL_SLUICE_GATE } from './expedition-mill-sluice';
import { build } from './expedition-build';
import type { RoomDef } from './room';

export const MILL_STORE_ROOM = 'v_mill_store';
export const MILL_STORE_PURSE = 'coins:v_mill_store:26,10';
export const MILL_STORE_MASK = ['1','1'] as const;
export const MILL_STORE_LAYOUT = {
  pass: [13,16,33], passRoof: [43,46,0],
  flume:FLUME_LAYOUT.store.store, entry:[14,31], counter:[7,22], sack:[4,22], crystal:[10,22],
  purse:[27,16], sluice:[13,16,0], hoist:{x:12,y:20,w:5,dy:-14,period:240},
} as const;

export function isAuthoredMillStore(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===MILL_STORE_ROOM && r.x===0 && r.y===-11 && r.w===1 && r.h===2
    && r.footprint?.join('/')===MILL_STORE_MASK.join('/');
}

type Box = [number,number,number,number];
const cuts:Box[] = [
  [2,17,12,22],               // dry counter shed, backed by rock
  [11,17,18,32],              // rope hoist and the lower boarded landings
  [7,21,12,26],               // exposed foundation under the counter
  [17,23,21,29],              // shoulder opens towards the chamber rather than another straight tube
  [17,16,25,22],              // repair bench and approach to the high shelf
  [21,12,25,19],              // optional stepped inspection bay
  [24,13,28,16],              // blind retaining-wall recess (no further doorway)
];
function stone(sluice:boolean,flume:boolean):Box[] {
  const active=[...cuts,...(sluice?[[11,1,18,17] as Box]:[]),...(flume?[[1,6,10,10] as Box]:[])];
  const blocks:Box[]=[];
  for(let y=1;y<33;y++){
    const solid=(x:number)=>!active.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<29;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<29&&solid(x))x++;
      blocks.push([l,y,x-1,y]);
    }
  }
  return blocks;
}

export function makeMillStore(sluice=false,flume=false):RoomDef {
  const a=MILL_STORE_LAYOUT,[fx,ft,fb]=a.flume;
  return build(MILL_STORE_ROOM,'Мельничный склад',0,-11,[...MILL_STORE_MASK],{
    piers:[],sealBoundaries:true,blocks:stone(sluice,flume),
    openings:[[a.pass[0],a.pass[2],a.pass[1],a.pass[2]],...(sluice?[[13,0,16,0] as Box]:[]),...(flume?[[fx,ft,fx,fb] as Box]:[])],
    steps:[[7,21,23],[9,17,26],[13,20,29],[12,17,32],[21,25,20],[22,25,17],...(sluice?[[12,18,4],[11,18,20]] as [number,number,number][]:[])],
    pockets:[[25,13,28,16]],
  },[
    ...(sluice?[
      {type:'gate',x:13,y:0,w:4,h:1,flag:MILL_SLUICE_GATE,style:'shutter'},
      {type:'platform',...a.hoist,millHoist:true},
      {type:'sign',x:12,y:19,dir:'up',wall:true,
        text:'Подъёмник к Зубчатому лотку. С верхней доски прыгай в люк. Решётка откроется только с двойным прыжком.',
        textTg:'Бардорак ба новаи дандонадор мебарад. Аз тахтаи боло ба дарича ҷаҳ. Панҷара танҳо бо ҷаҳиши дугона мекушояд.',
        textEn:'The hoist leads to the Toothed Sluice. Jump from the top board into the hatch. The grille requires Double Jump.'},
    ]:[]),
    ...(flume?[{type:'gate',x:fx,y:ft,h:fb-ft+1,w:1,style:'shutter',flag:FLUME_STORE_GATE}]:[]),
    {type:'start',x:a.entry[0],y:a.entry[1]},
    {type:'npc',id:'halim',x:a.counter[0],y:a.counter[1]},
    {type:'millCargo',x:a.sack[0],y:a.sack[1],display:true},
    {type:'crystal',x:a.crystal[0],y:a.crystal[1]},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:MILL_STORE_PURSE,amount:35,purse:true},
    {type:'sign',x:13,y:25,dir:'up',wall:true,
      text:'Халим наверху, за стойкой слева. По этим же доскам можно спуститься обратно на Перевал.',
      textTg:'Ҳалим боло, паси пештахтаи чап аст. Аз ҳамин тахтаҳо ба Ағба баргаштан мумкин.',
      textEn:'Halim is upstairs, at the counter on the left. The same boards lead back down to the Pass.'},
    {type:'sign',x:16,y:22,dir:'down',wall:true,
      text:'На Перевал — через средние доски. Держи вниз, чтобы спуститься.',
      textTg:'Роҳи Ағба аз тахтаҳои миёна аст. Барои фуромадан поёнро нигоҳ дор.',
      textEn:'The middle boards lead down to the Pass. Hold Down to drop.'},
    {type:'sign',x:22,y:19,wall:true,
      text:sluice?'Здесь чистили решёта. К лотку — на подъёмнике в средней шахте; на Перевал — вниз.':'Здесь чистили решёта. Верхний лоток завален; наружу только вниз через настил.',
      textTg:sluice?'Ин ҷо ғалберҳоро тоза мекарданд. Ба нова бо бардораки миёна; ба Ағба аз поён рав.':'Ин ҷо ғалберҳоро тоза мекарданд. Новаи боло сангпӯш аст; роҳи берун аз тахтаҳо ба поён аст.',
      textEn:sluice?'The sieves were cleaned here. Take the central hoist to the sluice, or go down to the Pass.':'The sieves were cleaned here. The upper chute is blocked; the boards down are the way out.'},
    {type:'hint',x:7,y:18,w:5,h:5,need:'pogo',
      text:'На кристалле можно потренировать удар вниз: {down} + {attack}.',
      textTg:'Зарбаи поёнро дар булӯр машқ кун: {down} + {attack}.',
      textEn:'Practise a downward strike on the crystal: {down} + {attack}.'},
  ],{
    zone:'varzob',indoor:true,dark:.24,sceneryDensity:0,platformRating:2,puzzleRating:0,
    decorations:[{kind:'lantern',x:3,y:23},{kind:'lantern',x:19,y:23}],
    note:'Халим работает у стойки. Средний настил ведёт обратно на Перевал.',
  });
}
