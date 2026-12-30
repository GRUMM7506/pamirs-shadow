import { build } from './expedition-build';
import { FANN_TRAIL as F } from './fann-trail';
import { TRAIL_ROPE } from './trail-rope-fixture';

export const TRAIL_ROPE_ROOM='k_trail_rope';
export const TRAIL_ROPE_LAYOUT={
  mask:['10','11','10'],
  west:[0,23,27], hatch:[43,46,17], winch:TRAIL_ROPE,
  arrivalFloor:28, anchorFloor:25,
} as const;

const r=TRAIL_ROPE_LAYOUT;
export const trailRope=build(TRAIL_ROPE_ROOM,'Шахта обратной верёвки',-25,14,[...r.mask],{
  piers:[],sealBoundaries:true,
  blocks:[
    // A broken abutment spans the approach. Follow the lower inspection
    // gallery, then climb its far footing rather than walking through it.
    [1,1,17,22],[18,1,28,10],[1,28,7,37],[8,35,24,37],
    [1,38,28,49],[25,33,28,37],[8,20,12,23],[13,11,19,30],
    [20,11,21,25],[27,11,28,16],[29,1,29,16],
    // Dry winch bay, stone right shoulder and blocked lower continuation.
    [29,26,58,32],[48,18,58,25],[29,20,32,25],[33,25,42,25],
    [43,28,47,33],[29,33,58,33],
  ],
  steps:[
    [8,12,31],[8,12,33],[20,24,32],[21,26,29],[22,26,26],[22,27,23],[22,28,20],
    [22,26,17],[22,26,14],
    [33,36,23],[43,47,25],[43,47,22],[43,46,19],
  ],
  openings:[[r.west[0],r.west[1],r.west[0],r.west[2]],[r.hatch[0],r.hatch[2],r.hatch[1],r.hatch[2]]],
},[
  {type:'start',x:3,y:27},
  {type:'gate',x:r.west[0],y:r.west[1],h:5,flag:F.aligned,style:'bars'},
  {type:'gate',x:r.hatch[0],y:18,w:4,h:1,flag:F.rope,style:'bars'},
  {type:'fannTrail',...r.winch,part:'rope'},
  {type:'sign',x:24,y:13,wall:true,
    text:'На запасных скобах по две насечки. «Нам хватило одной. Вторую оставили тем, кто пойдёт следом».',
    textTg:'Дар ҳар ҳалқаи эҳтиётӣ ду хат ҳаст. «Ба мо якто кофӣ буд. Дуюмашро барои касоне гузоштем, ки аз паси мо меоянд».',
    textEn:'Two notches on every spare bracket. “One was enough for us. We left the second for whoever comes after.”'},
],{
  zone:'caves',indoor:true,dark:.52,sceneryDensity:.013,platformRating:4,puzzleRating:3,
  decorations:[
    {kind:'lantern',x:3,y:28},{kind:'lantern',x:12,y:35},
    {kind:'lantern',x:24,y:14},{kind:'lantern',x:24,y:23},{kind:'lantern',x:36,y:25},
    {kind:'stalactite',x:25,y:10},
  ],
  note:'Нижний обход под обвалившейся опорой ведёт к площадке лебёдки. Закреплённая верёвка открывает ход к меловым насечкам.',
});
