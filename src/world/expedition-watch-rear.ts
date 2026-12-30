import {MOVE} from '../config';
import type {Tilemap} from '../engine/tilemap';
import {PAMIR_TRACK_GATE,PAMIR_TRACK_LAYOUT as T} from './pamir-track-route';
import {OBSERVATORY_BACK_GATE,observatoryBackReady} from './observatory-beacon-route';
import { build } from './expedition-build';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';
import { SNOW_BOWL_GATE, SNOW_BOWL_ROOM, snowBowlCheckpoint } from './expedition-snow-bowl';

export const WATCH_REAR_ROOM='p_back';
export const WATCH_REAR_GATE=SNOW_BOWL_GATE;
// Four solid eastern contour cells had no terrain path or reciprocal mouth.
// Keep the 4×10 coordinate envelope, the real Track/Beacon shaft and all
// existing local collision rows; only the owned silhouette changes.
export const WATCH_REAR_MASK=['1111','1001','1000','1100','0100','0100','0100','0110','0010','0010'] as const;
export const WATCH_REAR_LAYOUT={
  bowl:[0,6,10],start:[5,10],turn:[73,76,169],turnCatch:[73,76,167],
  futureTrack:[119,23,27],futureBeacon:[30,108,112],
  north:[16,22,28,34,40,46,52,58],northElbow:[32.5,65],
  middle:[70,76,82,88,94,100,106,112,118],middleElbow:[45,124],
  south:[132,138,144,150,156,161],base:[79.5,165],
} as const;

// Each late ring is bolted to the OLD one-way brace on the overlap line.
export const WATCH_REAR_ASCENT_RINGS=WATCH_REAR_LAYOUT.middle.map(f=>[47,f-1] as const).reverse();
export function isAuthoredWatchRear(d:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return d.id===WATCH_REAR_ROOM&&d.x===24&&d.y===-16&&d.w===4&&d.h===10&&d.footprint?.join('/')===WATCH_REAR_MASK.join('/');
}

const REAR_ANCHOR_TYPES=new Set(['anchor','rescueAnchor','returnVane','reliefReturnAnchor','postBasket']);
const rearAscentTag=(e:EntDef):boolean=>e.type==='anchor'&&Object.prototype.hasOwnProperty.call(e,'watchRearAscent');
const rearAscentPosition=(x:number,y:number):boolean=>WATCH_REAR_ASCENT_RINGS.some(([rx,ry])=>rx===x&&ry===y);
/** Reserve only the p_back namespace and its nine known mount positions.
 * Elsewhere the extension property is inert; original generic anchors retain
 * their behavior. A malformed p_back copy must never turn a reserved ring
 * into an unrestricted ordinary anchor. */
export function watchRearAscentReserved(r:Pick<RoomDef,'id'>|undefined,e:EntDef):boolean {
  return r?.id===WATCH_REAR_ROOM&&REAR_ANCHOR_TYPES.has(e.type)&&
    (rearAscentTag(e)||rearAscentPosition(e.x,e.y));
}

/** Install the optional assistance only on the exact, unmodified middle shaft.
 * Incomplete editor copies or displaced rings never expose an unsupported hook. */
export function watchRearAscentMounted(r:RoomDef):boolean {
  if(!isAuthoredWatchRear(r)||r.x!==24||r.y!==-16)return false;
  const rings=r.ents?.filter(rearAscentTag)??[];
  if(rings.length!==WATCH_REAR_ASCENT_RINGS.length||rings.some(e=>e.watchRearAscent!==true))return false;
  for(let y=63;y<=124;y++)for(let x=46;x<=48;x++){
    const tile=r.rows[y]?.[x];
    if(tile!=='.'&&tile!=='=')return false;
  }
  return WATCH_REAR_ASCENT_RINGS.every(([x,y])=>rings.filter(e=>e.x===x&&e.y===y).length===1&&
    r.ents?.filter(e=>REAR_ANCHOR_TYPES.has(e.type)&&e.x===x&&e.y===y).length===1&&
    r.rows[y]?.[x]==='.'&&r.rows[y+1]?.[x]==='=');
}
export function watchRearAscentRing(r:RoomDef,x:number,y:number):boolean{
  return rearAscentPosition(x,y)&&watchRearAscentMounted(r);
}

/** A bounded live clear ray for these upward-only rings, not a generic Hook
 * change. Tilemap.solidRect includes the live full-solid gate/platform list
 * and ignores one-way treads (the intended return route). */
export function watchRearAscentClear(map:Pick<Tilemap,'solidRect'>,x:number,y:number,tx:number,ty:number):boolean {
  const dx=tx-x,dy=ty-y,d=Math.hypot(dx,dy);
  if(!Number.isFinite(d)||d>=MOVE.grappleRange||dy>=-8)return false;
  const n=Math.ceil(d);
  for(let i=0;i<=n;i++)if(map.solidRect(x+dx*i/n,y+dy*i/n,1,1))return false;
  return true;
}

/** Imports with an impossible historical address recover before the sealed chain. */
export function watchRearCheckpoint(save:Parameters<typeof snowBowlCheckpoint>[0]):string {
  const upstream=snowBowlCheckpoint(save);
  return upstream===SNOW_BOWL_ROOM||observatoryBackReady(save)?WATCH_REAR_ROOM:upstream;
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=WATCH_REAR_LAYOUT;
const rooms:readonly Box[]=[
  [1,5,21,10],[14,5,27,58],
  [14,55,34,61],[29,57,43,64],[39,63,55,124],
  [40,119,72,129],[68,123,84,164],[64,158,86,164],
];

function stoneFor(turn:boolean,beacon:boolean,track:boolean):Box[] {
  const air=[...rooms,...(turn?[[73,165,76,168]] as Box[]:[]),...(beacon?[[31,105,39,112]] as Box[]:[]),
    ...(track?[[28,10,44,15],[45,7,62,12],[63,10,82,15],[83,7,96,12],[97,5,118,10],[104,11,112,27],[104,23,118,27]] as Box[]:[])];
  const stone:Box[]=[];
  for(let y=1;y<10*CELL_H-1;y++){
    const fill=(x:number)=>WATCH_REAR_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      && !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!fill(x)){x++;continue;}
      const l=x++;
      while(x<4*CELL_W-1&&fill(x))x++;
      stone.push([l,y,x-1,y]);
    }
  }
  return stone;
}

function sides(floors:readonly number[],left:readonly [number,number],right:readonly [number,number]):Span[]{
  return floors.map((f,i)=>[...(i%2===0?left:right),f]);
}

export function makeWatchRear(bowlLink=false,turnLink=false,beaconLink=false,trackLink=false,lateAscent=false):RoomDef {
  const openings:Box[]=[], ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    // The two poles meet the upper deck at f11; no free-floating banner.
    {type:'cloth',kind:'kishlak',x:12,y:7,w:5},
    {type:'sign',x:11,y:10,wall:true,
      text:'За флажками — первая скоба. Спускайся по полкам; к Чаше — налево.',
      textTg:'Паси байрақчаҳо чангаки аввал аст. Аз рафҳо фуро; ба Коса — ба чап.',
      textEn:'The first brace is past the flags. Drop down the shelves; left returns to the Bowl.'},
    {type:'sign',x:33,y:64,wall:true,
      text:'Под навесом путь поворачивает вправо. На каждой скобе можно остановиться; по скобам наверх — два прыжка.',
      textTg:'Зери соябон роҳ ба рост мегардад. Дар ҳар чанга истодан мумкин; аз онҳо боло ду ҷаҳиш лозим аст.',
      textEn:'Turn right under the overhang. You can stop on each brace; climbing the braces takes two jumps.'},
    {type:'sign',x:46,y:123,wall:true,
      text:'За углом ещё один спуск. Внизу держись фонаря. Путь назад по тем же скобам.',
      textTg:'Паси кунҷ боз фуромад аст. Дар поён ба чароғ нигар. Бозгашт аз ҳамон чангаҳост.',
      textEn:'One more drop around the bend. Keep the lantern in view below. Use these same braces to return.'},
    {type:'sign',x:82,y:164,wall:true,
      text:turnLink?'Нижняя станция за люком. К флажкам можно вернуться по боковым скобам.':'Нижняя площадка под фонарём. Люк ещё в породе; возвращайся по боковым скобам.',
      textTg:turnLink?'Истгоҳи поён паси дарича аст. Ба байрақчаҳо аз чангаҳои паҳлӯ баргард.':'Суфаи поён зери чароғ аст. Дарича ҳоло дар санг аст; аз чангаҳои паҳлӯ баргард.',
      textEn:turnLink?'The lower station is below the hatch. The side braces return to the flags.':'Lower landing beneath the lantern. The hatch is still in the rock; return by the side braces.'},
  ];
  if(bowlLink){
    const [x,t,b]=a.bowl;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:WATCH_REAR_GATE,style:'shutter'});
  }
  if(turnLink){
    const [l,r,y]=a.turn;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:WATCH_REAR_GATE,style:'shutter'});
  }
  if(beaconLink){
    const [x,t,b]=a.futureBeacon;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,h:b-t+1,flag:OBSERVATORY_BACK_GATE,style:'shutter'},
      {type:'observatory',x:36,y:112,part:'marker'});
  }
  if(trackLink){
    const [x,t,b]=T.back;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:PAMIR_TRACK_GATE,style:'stone'});
  }
  if(lateAscent)for(const [x,y] of WATCH_REAR_ASCENT_RINGS)ents.push({type:'anchor',x,y,watchRearAscent:true});
  return build(WATCH_REAR_ROOM,'Тыл дозора',24,-16,[...WATCH_REAR_MASK],{
    piers:[],sealBoundaries:true,
    blocks:[...stoneFor(turnLink,beaconLink,trackLink),[14,11,17,15]],
    steps:[
      ...sides(a.north,[14,22],[20,27]),
      ...sides(a.middle,[39,48],[46,55]),
      [39,48,124],
      ...sides(a.south.slice(0,-1),[68,77],[75,84]),[75,86,161],
      ...(turnLink?[[...a.turnCatch]] as Span[]:[]),
      ...(beaconLink?[[40,44,113],[40,44,116]] as Span[]:[]),
      ...(trackLink?[[...T.backFirst] as Span,[...T.backReturn] as Span,...T.backShaft.treads.slice(0,-1).map((f):Span=>[T.backShaft.span[0],T.backShaft.span[1],f])]:[]),
    ],
    openings,
  },ents,{
    zone:'pamir',indoor:false,sceneryDensity:0,
    decorations:[{kind:'hut',x:33,y:65},{kind:'lantern',x:80,y:165}],
    platformRating:6,puzzleRating:2,note:'Флажки над лестницей дозора, сухие скобы и поворот под навесом.',
  });
}
