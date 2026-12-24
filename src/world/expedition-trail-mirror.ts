import { build } from './expedition-build';
import { FANN_TRAIL as F } from './fann-trail';
import { TRAIL_MIRROR } from './trail-mirror-ray';
export { isAuthoredTrailMirror } from './trail-mirror-ray';

export const TRAIL_MIRROR_ROOM='k_trail_mirror';
export const TRAIL_MIRROR_LAYOUT={
  mask:['111','001'], start:[69,10],
  hatch:[73,76,0], rope:[89,6,10], resonance:[0,6,10], optics:TRAIL_MIRROR, refill:{x:65,y:26},
  headTreads:[3,6,9,11], serviceTreads:[14,17,20,23,26],
  benchFloor:11, serviceFloor:27,
} as const;

const m=TRAIL_MIRROR_LAYOUT;
export function makeTrailMirror(resonanceLink=false) {
const [west,wt,wb]=m.resonance;
return build(TRAIL_MIRROR_ROOM,'Камера отражений',-28,15,[...m.mask],{
  piers:[],sealBoundaries:true,
  blocks:[
    // Keep all three reflected rays clear while retaining the stone
    // shoulder and the ordinary approach to the east bars.
    ...(resonanceLink?[[1,1,28,5],[1,11,28,16]] as [number,number,number,number][]:[[1,1,28,16] as [number,number,number,number]]),[29,1,39,4],[40,1,54,3],[55,1,68,4],[80,1,88,5],
    [29,11,69,16],[79,11,88,16],
    // A separate grounded service bay has the only native refill crystal.
    [61,17,67,22],[81,16,88,32],[61,27,80,32],
  ],
  steps:[
    ...m.headTreads.map((y):[number,number,number]=>[y===11?70:71,78,y]),
    ...m.serviceTreads.map((y):[number,number,number]=>[70,78,y]),
  ],
  openings:[...(resonanceLink?[[west,wt,west,wb] as [number,number,number,number]]:[]),[m.hatch[0],m.hatch[2],m.hatch[1],m.hatch[2]],[m.rope[0],m.rope[1],m.rope[0],m.rope[2]]],
},[
  {type:'start',x:m.start[0],y:m.start[1]},
  {type:'gate',x:m.hatch[0],y:1,w:4,h:1,flag:F.rim,style:'bars'},
  {type:'gate',x:m.rope[0],y:m.rope[1],h:5,flag:F.aligned,style:'bars'},
  {type:'fannTrail',...m.optics,part:'mirror'},
  {type:'crystal',...m.refill},
  {type:'sign',x:65,y:10,wall:true,
    text:'Наверху Обвал. Под настилами кристалл, если чароғ остыл.',
    textTg:'Боло Обвал аст. Агар чароғ хомӯш шавад, булӯр зери тахтаҳост.',
    textEn:'The Rockfall is above. If the lamp is out, there is a crystal beneath the boards.'},
  {type:'sign',x:37,y:10,wall:true,
    text:'Ось ещё ходит. На стене остались старые насечки.',
    textTg:'Меҳвар ҳанӯз мегардад. Дар девор нишонаҳои кӯҳна мондаанд.',
    textEn:'The axle still turns. The old marks are still on the wall.'},
],{
  zone:'caves',indoor:true,dark:.61,sceneryDensity:.016,platformRating:3,puzzleRating:4,
  decorations:[
    {kind:'lantern',x:61,y:11},{kind:'lantern',x:33,y:11},
    {kind:'lantern',x:68,y:27},{kind:'lantern',x:79,y:27},
    {kind:'stalactite',x:58,y:4},
  ],
  note:'Три отражения в сухой камере. Вниз ведёт обслуживающий настил к кристаллу, та же шахта возвращает в Обвал.',
});

}
export const trailMirror=makeTrailMirror();
