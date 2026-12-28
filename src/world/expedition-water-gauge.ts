import { KILN_GATE,KILN_LAYOUT as K } from './kiln-route';
import { build } from './expedition-build';
import { FANN_SALT_LIFT_BRAKE } from './fann-salt-lift';
import { FANN_SCALE_ROOM, scaleCheckpoint } from './fann-scale';
import { CELL_H, CELL_W, type EntDef,type RoomDef } from './room';

export const WATER_GAUGE_ROOM = 'l_weight';
export const WATER_GAUGE_WEST = 'design:west';
export const WATER_GAUGE_LEGACY_MASK = ['011','110','100','110'] as const;
export const WATER_GAUGE_MASK = ['010','110','100','100'] as const;
export const WATER_GAUGE_LAYOUT = {
  scale: [13,16,67],
  rock: [43,46,0],
  kiln: K.gauge.gauge,
  catch: [10,18,65],
  dryFoot: [10,17,62],
  entry: [12,17,59],
  lowerBell: [11,39,19,44,15],
  upperBell: [11,25,19,30,15],
  bench: [41,55,15],
  rope: [50,14],
} as const;

export function isAuthoredWaterGauge(d: Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>): boolean {
  const mask=d.footprint?.join('/');
  return d.id===WATER_GAUGE_ROOM && d.zone==='lake' && d.x===-33 && d.y===-11 && d.w===3 && d.h===4 &&
    (mask===WATER_GAUGE_MASK.join('/')||mask===WATER_GAUGE_LEGACY_MASK.join('/'));
}

// A transferred slot at the gauge must be able to pass the real return
// shutter. Reuse the closest old safe checkpoint rather than inventing a key.
export function waterGaugeCheckpoint(save: Parameters<typeof scaleCheckpoint>[0]): string {
  const upstream=scaleCheckpoint(save);
  return upstream===FANN_SCALE_ROOM ? WATER_GAUGE_ROOM : upstream;
}

type Box = [number,number,number,number];
const a = WATER_GAUGE_LAYOUT;
const chambers: readonly Box[] = [
  [42,1,47,6], [9,52,20,55], [9,55,17,66], [13,65,16,66], [17,56,27,60],
  [21,19,27,60], [10,38,20,48], [15,46,25,48], [10,24,20,34], [15,32,25,34],
  [23,19,40,23], [34,12,40,23], [34,6,55,14],
];
const walls: Box[] = [];
// Place unloaded cells in bedrock. Chamber/cistern silhouettes, not empty
// footprint cells, are what the player sees between stations.
for (let y=1;y<WATER_GAUGE_MASK.length*CELL_H-1;y++) {
  const row=WATER_GAUGE_MASK[Math.floor(y/CELL_H)]!;
  const runs=(x: number) => row[Math.floor(x/CELL_W)]==='1' &&
    !chambers.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
  for (let x=1;x<3*CELL_W-1;) {
    if(!runs(x)){x++;continue;}
    const l=x++;
    while(x<3*CELL_W-1&&runs(x)) x++;
    walls.push([l,y,x-1,y]);
  }
}

export function makeWaterGauge(kilnLink=false):RoomDef{
  const [x,t,b]=K.gauge.gauge;
  const locks:EntDef[]=kilnLink?[{type:'gate',x,y:t,w:1,h:b-t+1,flag:KILN_GATE,style:'light'}]:[];
  const room=build(WATER_GAUGE_ROOM,'Окна водомера',-33,-11,[...WATER_GAUGE_MASK],{
  sealBoundaries:true,piers:[],
  blocks:[...walls,[17,56,17,60],[21,52,21,55]],
  steps:[[...a.catch],[...a.dryFoot],[...a.entry],[43,46,12],[43,46,9],[43,46,6],[43,46,3]],
  openings:[[a.scale[0],a.scale[2],a.scale[1],a.scale[2]], [a.rock[0],a.rock[2],a.rock[1],a.rock[2]]],
  water:[
    [17,56,27,60], [21,19,27,60],
    [10,38,25,48], [10,24,25,34],
    [23,19,40,23], [34,15,40,23],
  ],
  bells:[[...a.lowerBell],[...a.upperBell]],
},[
  ...locks,
  {type:'start',x:15,y:64},
  {type:'gate',x:a.scale[0],y:a.scale[2],w:4,h:1,flag:FANN_SALT_LIFT_BRAKE,style:'shutter'},
  {type:'sign',x:15,y:64,wall:true,
    text:'К Весам — через нижние доски. К водомеру поднимись по настилам и нырни вправо.',
    textTg:'Ба Тарозу аз тахтаҳои поён баргард. Ба обсанҷ аз тахтаҳо боло баро ва ба рост ғӯта зан.',
    textEn:'The lower boards lead back to the Scales. Climb these boards and dive right for the gauge.'},
  {type:'sign',x:14,y:58,wall:true,
    text:'Прыгни вправо через каменный порог. У пузырей сворачивай в тёплые карманы слева.',
    textTg:'Ба рост аз остонаи сангин ҷаҳ. Назди ҳубобҳо ба паноҳгоҳҳои гарми чап гард.',
    textEn:'Jump right over the stone sill. Turn left at the bubbles into the warm air pockets.'},
  {type:'current',x:21,y:51,w:7,h:5,flow:1.35,readable:true},
  {type:'current',x:21,y:35,w:7,h:5,flow:-1.35,readable:true},
  {type:'bubbles',x:15,y:46,w:4},
  {type:'bubbles',x:15,y:32,w:4},
  {type:'sign',x:13,y:44,wall:true,
    text:'Первый колокол держит воздух. Следующий выше, тоже слева.',
    textTg:'Занги аввал ҳаворо нигоҳ медорад. Дуюмаш болотар, боз аз чап аст.',
    textEn:'The first bell still holds air. The next is above, also on the left.'},
  {type:'sign',x:13,y:30,wall:true,
    text:'Вверх и вправо — к сухому стеклу. Обратно держись левых карманов.',
    textTg:'Ба шишаи хушк ба боло ва рост шино кун. Дар бозгашт паноҳгоҳҳои чапро гир.',
    textEn:'Swim up and right to the dry window. Use the left-hand pockets on the way back.'},
  {type:'gate',x:a.rock[0],y:a.rock[2],w:4,h:1,flag:WATER_GAUGE_WEST,style:'shutter'},
  {type:'sign',x:42,y:14,wall:true,
    text:'Когда скоба справа поднята, сухие доски слева ведут к Камню. К Весам возвращайся с нижнего берега.',
    textTg:'Пас аз боло рафтани қапсаки рост, аз тахтаҳои хушки чап ба Санг баро. Ба Тарозу аз соҳили поён баргард.',
    textEn:'Once the bracket on the right is raised, the dry boards on the left lead to the Stone. Return to the Scales from the lower bank.'},
  {type:'waterGaugeRope',x:a.rope[0],y:a.rope[1],flag:WATER_GAUGE_WEST,need:FANN_SALT_LIFT_BRAKE},
],{
  zone:'lake',indoor:true,dark:.4,sceneryDensity:.022,platformRating:4,puzzleRating:2,
  note:'Два потока, два воздушных колокола и сухое окно на нижний настил Пирса.',
});
  if(kilnLink){
    const {collar,throat:neck,perch,returnTread}=K.upperApproach;
    const [start,end,top,bottom]=collar,[throat,innerTop,innerBottom]=neck,[l,r,f]=perch;
    const [tl,tr]=returnTread;
    for(let y:number=top;y<=bottom;y++){
      // The bell builder lays its rim after ordinary openings.
      // Cut only its left upper cheek, leaving the lower bell and wet keel exactly as before.
      const row=room.rows[y]!, last=y>=innerTop&&y<=innerBottom?throat:end;
      room.rows[y]='.'.repeat(last-start+2)+row.slice(last+1);
    }
    const row=room.rows[f]!;
    room.rows[f]=row.slice(0,l)+'#'.repeat(r-l+1)+row.slice(r+1);
    // Stop over the old dry bell tile before a deliberate drop; going blind
    // past the hard lip previously overshot that tile into the wet keel.
    const rim=room.rows[f]!;
    room.rows[f]=rim.slice(0,tl)+'='.repeat(tr-tl+1)+rim.slice(tr+1);
  }
  return room;
}

export const waterGauge=makeWaterGauge();
