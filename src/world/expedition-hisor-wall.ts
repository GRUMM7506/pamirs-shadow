import { build } from './expedition-build';
import { HISOR_WATCH_CHANGE_KEPT } from './expedition-hisor-watch-change';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_WALL_ROOM='h_wall';
export const HISOR_WALL_MASK=['1111','1000'] as const;
export const HISOR_WALL_WATCH_GATE=HISOR_WATCH_CHANGE_KEPT;
export const HISOR_WALL_LAYOUT={
  watch:[13,16,0],gate:[119,6,10],tower:[0,6,10],
  start:[15,11],flagspot:[86,10],eagle:[66,5],anchors:[[18,3],[50,6]],
  catch:[52,55,14],watchTreads:[[13,17,3],[13,17,6],[13,17,9]],
} as const;

export function isAuthoredHisorWall(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===HISOR_WALL_ROOM&&r.x===-7&&r.y===5&&r.w===4&&r.h===2&&r.footprint?.join('/')===HISOR_WALL_MASK.join('/');
}

type Box=[number,number,number,number];
const chambers:readonly Box[]=[
  [10,1,20,11],[8,7,30,11], // dry hatch room: neither a required anchor nor a blind fall
  [28,5,47,11],[47,4,51,11], // thick shelter on the west approach
  [52,4,55,15],[56,4,80,10],[76,6,89,10],
];
const lintels:readonly Box[]=[
  [8,7,10,8],[20,1,20,5],[20,6,24,7],[28,5,34,6],[35,5,36,5],
  [39,5,45,7],[46,5,46,6],[49,4,51,4],[51,5,51,6],[74,4,77,8],[78,4,80,5],[88,6,89,7],
];
function wallStone(towerLink:boolean):Box[] {
  const out:Box[]=[],voids=towerLink?[...chambers,[1,6,10,10] as Box]:chambers;
  for(let y=1;y<2*CELL_H-1;y++){
    const row=HISOR_WALL_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const from=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

/** Only the Watch Post’s paired roof may open in card 085. */
export function makeHisorWall(watchLink=false,towerLink=false):RoomDef {
  const a=HISOR_WALL_LAYOUT,[l,r,y]=a.watch;
  const openings:Box[]=watchLink?[[l,y,r,y]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'enemy',kind:'eagle',x:a.eagle[0],y:a.eagle[1]},
    {type:'flagspot',id:'wall',x:a.flagspot[0],y:a.flagspot[1]},
    ...a.anchors.map(([x,y])=>({type:'anchor',x,y})),
    {type:'sign',x:43,y:11,wall:true,
      text:'Беркут кричит перед броском. Если он завис над галереей, пережди под каменным сводом. Под проломом сухая подпорка.',
      textTg:'Уқоб пеш аз ҳамла фарёд мезанад. Агар болои долон овезон монад, зери тоқчаи сангин мунтазир шав. Зери рахна такягоҳи хушк ҳаст.',
      textEn:'The eagle cries before it dives. If it hangs above the gallery, wait beneath the stone overhang. A dry brace lies below the gap.'},
    {type:'sign',x:88,y:10,wall:true,
      text:towerLink?'Сменщик насёк две черты: «увидел» и «дождался». Здесь ставили флажки. Восток закрыт; к Башне через галерею налево.':'Сменщик насёк две черты: «увидел» и «дождался». Здесь ставили флажки. Дальше по стене камень, обратный путь налево.',
      textTg:'Ивазкунандаи навбат ду хат канд: «дидам» ва «интизор шудам». Ин ҷо байрақчаҳо мегузоштанд. Пеш санг аст, роҳи бозгашт аз чап.',
      textEn:'The relief carved two marks: “saw” and “waited.” This is the flag cairn. It is solid stone ahead; return to the left.'},
  ];
  if(watchLink){
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:HISOR_WALL_WATCH_GATE,style:'shutter'});
    ents.push({type:'sign',x:20,y:11,wall:true,dir:'up',
      text:'К Посту сменщика — по скобам наверх. Кольцо сбоку, но для подъёма хватит обычных прыжков.',
      textTg:'Ба Посгоҳи навбат аз чангаҳо боло рав. Ҳалқа дар паҳлӯст, вале ҷаҳишҳои одӣ басандаанд.',
      textEn:'Climb the braces to the Watch Post. The ring is to the side, but ordinary jumps are enough.'});
  }
  if(towerLink){
    const [x,t,b]=a.tower;
    openings.push([x,t,x,b]);
    ents.push({type:'sign',x:4,y:10,wall:true,dir:'left',
      text:'Башня слева. К Посту сменщика — назад по скобам наверх.',
      textTg:'Бурҷ аз чап аст. Ба посгоҳи навбат аз чангакҳо боз ба боло рав.',
      textEn:'Tower to the left. The Watch Post is back up the treads.'});
  }
  return build(HISOR_WALL_ROOM,'Крепостная стена',-7,5,[...HISOR_WALL_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...wallStone(towerLink),...lintels,...(towerLink?[[1,11,9,11]] as Box[]:[])],
    steps:[...a.watchTreads.map(t=>[...t] as [number,number,number]),[...a.catch]],
  },ents,{
    zone:'hisor',indoor:false,dark:.15,sceneryDensity:.016,platformRating:4,puzzleRating:1,
    decorations:[{kind:'lantern',x:37,y:12},{kind:'lantern',x:84,y:11}],
    note:'След сменщика у каменного тура. Беркут объявляет бросок криком; сухая подпорка ловит промах.',
  });
}
