import { build } from './expedition-build';
import { FANN_TRAIL as F } from './fann-trail';
import { FAULT_RIM } from './trail-fault-rim';
export { isAuthoredTrailFault } from './trail-fault-rim';

export const TRAIL_FAULT_ROOM='k_trail_fault';
export const TRAIL_FAULT_LAYOUT={
  mask:['110','011','010'],
  seam:[89,23,27], mirror:[43,46,50], dryShaft:[31,34], dryTreads:[40,43,46], dryLip:49,
  rim:FAULT_RIM, refill:{x:45,y:15}, proof:[38,39,16],
  ascent:[25,22,19,16],
  banks:[36.5,56,38], pool:[38,39,53,44], landings:[28,31,34,37],
} as const;

const f=TRAIL_FAULT_LAYOUT;
export const trailFault=build(TRAIL_FAULT_ROOM,'Обвал у штольни',-27,12,[...f.mask],{
  piers:[],sealBoundaries:true,
  blocks:[
    // The upper bedrock is continuous, including the dormant face below
    // the Sogdian gate. The rock sample is well below that stone.
    [1,1,17,16],[18,1,27,7],[28,1,38,4],[39,1,54,6],[55,1,58,19],
    [18,16,45,17],[31,18,41,22],
    [60,18,88,21],[72,26,76,27],
    // Solid inspection footing and a real dry way past the side sump.
    [43,28,54,33],[59,28,88,33],
    // Preserve the old basin's entire watertight floor at y45. The shaft
    // on its LEFT reaches the dry gallery below it, not the pool itself.
    [35,38,37,45],[54,38,58,49],[35,45,53,45],[47,46,53,49],[35,49,42,49],
  ],
  steps:[
    ...f.ascent.map((y):[number,number,number]=>[46,54,y]),
    ...f.landings.map((y):[number,number,number]=>[31,42,y]),
    ...f.dryTreads.map((y):[number,number,number]=>[...f.dryShaft,y]),[31,46,f.dryLip],
    ...f.landings.map((y):[number,number,number]=>[55,58,y]),
  ],
  water:[[...f.pool]],
  openings:[[f.seam[0],f.seam[1],f.seam[0],f.seam[2]],[f.mirror[0],f.mirror[2],f.mirror[1],f.mirror[2]]],
},[
  {type:'start',x:83,y:27},
  {type:'gate',x:f.mirror[0],y:f.mirror[2],w:4,h:1,flag:F.rim,style:'bars'},
  {type:'gate',x:f.seam[0],y:f.seam[1],h:5,flag:F.chalk,style:'bars'},
  {type:'fannTrail',...f.rim,part:'rim'},
  {type:'crystal',...f.refill},
  {type:'sign',x:65,y:27,wall:true,
    text:'Обвал отрезал мокрый ход. Сухие доски поднимаются к сколу; назад по уступу направо.',
    textTg:'Фурӯрезӣ роҳи тарро бурид. Тахтаҳои хушк ба ҷои шикаста мебаранд; бозгашт аз рост аст.',
    textEn:'The fall cut off the flooded drift. Dry boards climb to the break; the ledge leads back right.'},
  {type:'sign',x:23,y:15,wall:true,
    text:'Трещина не свежая. Свет выявляет мел; вес держит только цельная плита.',
    textTg:'Тарқиш нав нест. Нур борро нишон медиҳад; вазнро танҳо санги яклухт мебардорад.',
    textEn:'This crack is old. Light shows the chalk, but only the intact slab bears weight.'},
  {type:'sign',x:36,y:27,wall:true,
    text:'Вода под правыми досками. Левый спуск идёт по сухому камню под чашу.',
    textTg:'Об зери тахтаҳои рост аст. Роҳи поёни чап аз санги хушк зери ҳавз мебарад.',
    textEn:'Water is under the right boards. The left stair follows dry stone beneath the pool.'},
  {type:'sign',x:54,y:37,wall:true,
    text:'Вода здесь не тянет. На обеих полках есть воздух.',
    textTg:'Об ин ҷо намекашад. Дар ҳар ду раф ҳаво ҳаст.',
    textEn:'There is no pull here. Both banks have air.'},
],{
  zone:'caves',indoor:true,dark:.57,sceneryDensity:.021,platformRating:4,puzzleRating:3,
  decorations:[
    {kind:'lantern',x:82,y:28},{kind:'lantern',x:61,y:28},
    {kind:'lantern',x:38,y:16},{kind:'lantern',x:25,y:16},
    {kind:'lantern',x:34,y:37},{kind:'lantern',x:54,y:38},{kind:'lantern',x:40,y:49},
    {kind:'stalactite',x:37,y:4},{kind:'stalactite',x:67,y:21},
  ],
  note:'Следы старого обвала на верхнем сухом уступе. Тихий отстойник обратим между двумя полками, сухой спуск к зеркалу проходит слева под чашей.',
});
