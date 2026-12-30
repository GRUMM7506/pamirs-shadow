import { build } from './expedition-build';
import { WATER_GAUGE_ROOM, WATER_GAUGE_WEST, waterGaugeCheckpoint } from './expedition-water-gauge';
import { HORN_LAYOUT,HORN_THREADS_GATE } from './horn-route';
import type { EntDef, RoomDef } from './room';
import { refitLake } from './expedition-lake-refit';

export const LAKE_THREADS_ROOM = 'l_threads';
export const LAKE_THREADS_MASK = ['111100','000111'] as const;
export const LAKE_THREADS_LAYOUT = {
  west:[0,6,10],
  east:[179,23,27],
  futureHorn:[103,106,0],
  entry:[8,10],
  floats:[[23,29,10],[34,43,10],[58,64,10],[68,75,10],[80,85,10]],
  loftTreads:[[104,110,13],[105,111,16],[104,110,19],[105,111,22],[106,112,25]],
} as const;

export function threadsCheckpoint(save: Parameters<typeof waterGaugeCheckpoint>[0]): string {
  const upstream = waterGaugeCheckpoint(save);
  return upstream === WATER_GAUGE_ROOM && (save.flags[WATER_GAUGE_WEST] ?? 0) > 0
    ? LAKE_THREADS_ROOM : upstream;
}

type Rect = [number,number,number,number];
const t = LAKE_THREADS_LAYOUT;

export function makeLakeThreads(westConnected: boolean, eastConnected: boolean,hornLink=false): RoomDef {
  const mouths: Rect[] = [];
  const ents: EntDef[] = [
    {type:'start',x:t.entry[0],y:t.entry[1]},
    {type:'sign',x:19,y:10,wall:true,
      text:'Держись низких поплавков. Верхние верёвки держат сеть, а не человека. Между пролётами есть сухой камень.',
      textTg:'Аз рӯйи шинокҳои паст гузар. Танобҳои боло тӯрро медоранд, на одамро. Миёни фосилаҳо санги хушк ҳаст.',
      textEn:'Use the low floats. The high lines hold the net, not a person. There is a dry rock between the spans.'},
    {type:'sign',x:51,y:10,wall:true,
      text:'Сухая привязь посередине. В воду можно спрыгнуть и снова забраться на поплавки.',
      textTg:'Миёна санги хушк аст. Ба об фуромада, боз ба шинокҳо баромадан мумкин.',
      textEn:'The mooring here is dry. If you drop into the water, climb back onto the floats.'},
    {type:'sign',x:99,y:10,wall:true,
      text:'Спускайся по скобам. На каждой нажми {down} снова. Назад — по тем же скобам.',
      textTg:'Аз чангаҳо фуро. Дар ҳар кадом {down}-ро аз нав пахш кун. Аз ҳамон чангаҳо баргард.',
      textEn:'Drop down the rungs. Press {down} again on each one. Use these same rungs to return.'},
    {type:'sign',x:eastConnected?145:119,y:27,wall:true,
      text:eastConnected?'К Верхней пристани — направо. К поплавкам возвращайся по скобам слева.':'Дальний настил заканчивается у стены. К поплавкам возвращайся по скобам слева.',
      textTg:eastConnected?'Ба Бандари боло ба рост рав. Ба шинокҳо аз чангаҳои чап баргард.':'Чӯбфарш назди девор тамом мешавад. Ба шинокҳо аз чангаҳои чап баргард.',
      textEn:eastConnected?'The Upper Pier is right. The rungs on the left lead back to the floats.':'The deck ends at the wall. The rungs on the left lead back to the floats.'},
  ];
  for (const [connected,[x,a,b]] of [[westConnected,t.west],[eastConnected,t.east]] as const) {
    if (!connected) continue;
    mouths.push([x,a,x,b]);
    ents.push({type:'gate',x,y:a,w:1,h:b-a+1,style:'shutter',flag:WATER_GAUGE_WEST});
  }

  const [hl,hr,hy]=HORN_LAYOUT.threads.threads;
  if(hornLink){
    mouths.push([hl,hy,hr,hy],[hl,1,hr,4]);
    ents.push({type:'gate',x:hl,y:hy,w:hr-hl+1,h:1,flag:HORN_THREADS_GATE,style:'stone'});
  }

  // One visible working row: the upper lines are backing, never collision.
  // In water a missed jump can be retried from the mooring or the nearest float.
  const room = build(LAKE_THREADS_ROOM,'Расстеленные сети',-25,-17,[...LAKE_THREADS_MASK],{
    sealBoundaries:true,
    piers:[[1,178,1]],
    openings:[
      [1,5,23,10],[24,5,47,15],[48,5,55,10],[56,5,89,15],[86,5,110,10],
      [102,10,113,27],[108,22,eastConnected?178:125,27],
      ...mouths,
    ],
    water:[[24,10,47,15],[56,10,89,15]],
  },ents,{zone:'lake',indoor:true,dark:.35,sceneryDensity:.012,platformRating:4,
    note:'Низкие поплавки ведут через воду к сухому настилу. По скобам можно вернуться в обе стороны.'});

  // Place the free-standing floats after cutting the space out of the rock.
  for (const [l,r,y] of [...t.floats,...t.loftTreads,...(hornLink?HORN_LAYOUT.threadsRoofTreads.map(f=>[hl,hr,f] as const):[])]) {
    const row = room.rows[y]!;
    room.rows[y] = row.slice(0,l) + '='.repeat(r-l+1) + row.slice(r+1);
  }
  // The stone lips retain the surface at dry approaches. Each is one tile tall.
  for (const x of [48,55,90]) {
    const row = room.rows[10]!;
    room.rows[10] = row.slice(0,x) + '#' + row.slice(x+1);
  }
  return eastConnected ? refitLake(room) : room;
}
