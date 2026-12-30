import { ASHT_WHEEL_GATE,ASHT_WHEEL_LAYOUT as W } from './asht-wheel-route';
import { TILE } from '../config';
import { windGust } from '../game/player';
import { build } from './expedition-build';
import { WATER_GAUGE_WEST } from './expedition-water-gauge';
import { WATERLINE_ROCK_ROOM,waterlineRockCheckpoint } from './expedition-waterline-rock';
import { STEP_LAYOUT, STEP_SPUR_GATE } from './salt-step-route';
import { CELL_H,CELL_W,type RoomDef } from './room';

export const BROKEN_SPUR_ROOM='l_spur';
export const BROKEN_SPUR_LEGACY_MASK=['00111','00100','11100','11000'] as const;
export const BROKEN_SPUR_MASK=['00111','00100','01100','11000'] as const;
export const BROKEN_SPUR_LAYOUT={
  rock:[43,46,67],
  threads:[149,6,10],
  wheel:[73,76,0],
  step:[0,57,61],
  caught:[41,48,65],
  nose:[86,2,90,5],
  launch:[77,86,11],
  lookout:[94,105,10],
  bowl:[87,95,16],
  gust:[86,6,94,12],
} as const;

export function isAuthoredBrokenSpur(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  const mask=r.footprint?.join('/');
  return r.id===BROKEN_SPUR_ROOM && r.zone==='lake' && r.x===-30 && r.y===-17 && r.w===5 && r.h===4 &&
    (mask===BROKEN_SPUR_MASK.join('/')||mask===BROKEN_SPUR_LEGACY_MASK.join('/'));
}

export function brokenSpurCheckpoint(save:Parameters<typeof waterlineRockCheckpoint>[0]):string{
  const upstream=waterlineRockCheckpoint(save);
  return upstream===WATERLINE_ROCK_ROOM ? BROKEN_SPUR_ROOM : upstream;
}

/** Wind is sheltered in the approach and in the dry catch; only the ridge
 * aperture carries it. Play can call this branch without a shared physics change. */
export function spurGust(px:number,py:number,time:number):number{
  const [l,t,r,b]=BROKEN_SPUR_LAYOUT.gust;
  return px>=l*TILE&&px<r*TILE&&py>=t*TILE&&py<b*TILE ? -.48*windGust(time) : 0;
}

type Box=[number,number,number,number];
const s=BROKEN_SPUR_LAYOUT;
const cuts:readonly Box[]=[
  [40,47,50,66], [44,43,62,52], [55,40,69,46],
  [60,36,78,49], [69,5,80,43], [73,4,105,15], [105,6,148,10],
];
const stone:Box[]=[];
for(let y=1;y<BROKEN_SPUR_MASK.length*CELL_H-1;y++){
  const row=BROKEN_SPUR_MASK[Math.floor(y/CELL_H)]!;
  const filled=(x:number)=>row[Math.floor(x/CELL_W)]==='1' && !cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
  for(let x=1;x<5*CELL_W-1;){
    if(!filled(x)){x++;continue;}
    const a=x++;while(x<5*CELL_W-1&&filled(x))x++;
    stone.push([a,y,x-1,y]);
  }
}

export function makeBrokenSpur(stepLink=false,wheelLink=false):RoomDef {
  const [x,t,b]=STEP_LAYOUT.spur.spur,[jl,jr,jf]=STEP_LAYOUT.spur.join;
  const [wl,wr,wy]=W.spur;
  const room=build(BROKEN_SPUR_ROOM,'Сломанный гребень',-30,-17,[...BROKEN_SPUR_MASK],{
    sealBoundaries:true,piers:[],
    blocks:[
      ...stone,[...s.nose],[77,11,86,12],[94,10,105,15],[93,11,93,13],
      ...(stepLink?[[jl,jf,jr,jf]] as Box[]:[]),
    ],
    steps:[
      [...s.caught],[41,48,62],[41,48,59],[41,48,56],[42,48,53],[43,50,50],[44,60,47],
      [57,67,44],[64,75,41],[69,78,38],[71,78,35],[69,78,32],
      [71,78,27],[69,78,22],[71,78,17],[72,79,14],[74,78,11],
      [87,90,14],
    ],
    openings:[[s.rock[0],s.rock[2],s.rock[1],s.rock[2]], [s.threads[0],s.threads[1],s.threads[0],s.threads[2]],
      ...(stepLink?[[x,t,x,b],[...STEP_LAYOUT.spur.collar]] as Box[]:[]),
      ...(wheelLink?[[wl,wy,wr,3]] as Box[]:[])],
  },[
    {type:'start',x:45,y:64},
    ...(wheelLink?[{type:'gate',x:wl,y:wy,w:wr-wl+1,h:1,flag:ASHT_WHEEL_GATE,style:'shutter'}]:[]),
    ...(stepLink?[{type:'gate',x,y:t,w:1,h:b-t+1,flag:STEP_SPUR_GATE,style:'stone'}]:[]),
    {type:'gate',x:s.rock[0],y:s.rock[2],w:4,h:1,flag:WATER_GAUGE_WEST,style:'shutter'},
    {type:'gate',x:s.threads[0],y:s.threads[1],w:1,h:5,flag:WATER_GAUGE_WEST,style:'shutter'},
    {type:'sign',x:45,y:64,wall:true,
      text:'К ватерлинии — через нижние доски. К гребню поднимайся направо.',
      textTg:'Ба сатҳи об аз тахтаҳои поён баргард. Ба теға ба боло ва рост рав.',
      textEn:'The lower boards return to the waterline. Climb up and right to the spur.'},
    {type:'sign',x:74,y:31,wall:true,
      text:'Выше расстояние между уступами больше. Второй толчок делай ближе к вершине первого.',
      textTg:'Болотар фосилаи рафҳо зиёд аст. Ҷаҳиши дуюмро наздики қуллаи якум зан.',
      textEn:'The ledges above are farther apart. Use the second jump near the crest of the first.'},
    {type:'sign',x:82,y:10,wall:true,
      text:'Пережди порыв за камнем. Второй прыжок — за носом, не под ним. Сухой ковш внизу ловит срыв.',
      textTg:'Паси санг ором шудани шамолро интизор шав. Ҷаҳиши дуюмро баъди нӯги санг зан, на зери он. Фурӯафтӣ, косаи хушк медорад.',
      textEn:'Wait behind the stone for the gust to ease. Jump again past the nose, not beneath it. The dry bowl catches a fall.'},
    {type:'sign',x:88,y:15,wall:true,
      text:'Порыв сюда не достаёт. Назад к разбегу — на короткий уступ, затем вверх и налево.',
      textTg:'Шамол ба ин ҷо намерасад. Барои бозгашт ба ҷои давиш аввал ба рафи кӯтоҳ, баъд ба боло ва чап ҷаҳ.',
      textEn:'The gust cannot reach this bowl. Jump onto the short ledge, then up and left to the run-up.'},
    {type:'sign',x:100,y:9,wall:true,
      text:'Справа — Расстеленные сети. Нижний Пирс виден внизу. К Ватерлинии возвращайся через ковш слева.',
      textTg:'Тӯрҳои паҳншуда дар ростанд. Бандарчаи поёнӣ дар поён намудор аст. Ба сатҳи об аз косаи чап баргард.',
      textEn:'The Spread Nets are right. The lower Pier is visible below. Return to the waterline through the bowl on the left.'},
  ],{
    zone:'lake',indoor:false,dark:.18,wind:-.48,sceneryDensity:.014,platformRating:6,puzzleRating:1,
    note:'Нижний Пирс виден далеко справа. Каменный нос гасит порыв над сухим ковшом.',
  });
  if(wheelLink)for(const f of W.spurShaft.treads){
    const row=room.rows[f]!;room.rows[f]=row.slice(0,wl)+'='.repeat(wr-wl+1)+row.slice(wr+1);
  }
  return room;
}
export const brokenSpur=makeBrokenSpur();
