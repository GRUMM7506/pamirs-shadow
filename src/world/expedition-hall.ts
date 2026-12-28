import { FRESCO_HALL_HATCH } from './expedition-frescoes';
import { build, cache } from './expedition-build';
import type { RoomDef } from './room';
import { THRESHOLD } from './panjakent-threshold';

export const HALL_MOUTHS = [13,43,133] as const;
export const HALL_SHRINE_MOUTH = 133;
export const HALL_FRESCO_TREADS=[[12,17,46],[12,17,49]] as const;
export const HALL_FIRE_TREADS = [17,20,23,26,29,32,35,38,41,44,47] as const;
export const HALL_CACHE = 'r_hall1:behind-pilaster';

// A real side chamber inside the east pilaster, not a new map room or gate.
// The old western archive remains the only cartographer-marked secret in the Hall.
export const HALL_MASONS_PURSE = 'coins:r_hall1:masons-rest';
// Only these eight genuine one-way tiles sit behind the rest's rock cover.
export const MASONS_TREADS = [[151,153,25],[149,153,28]] as const;
export const MASONS_LID = {left:151,right:153,y:23} as const;
export function hasMasonsRest(def:RoomDef):boolean {
  return def.id==='r_hall1' && def.x===-21 && def.y===0 &&
    def.footprint?.join('/')==='111111/100011/110010' &&
    def.rows[MASONS_LID.y]?.slice(MASONS_LID.left,MASONS_LID.right+1)==='%%%';
}
// Adjacent-cell previews use local cropped coordinates, the same disguise
// as the current room. No modification to the parsed collision tiles.
export function masonsTreadVeils(def:RoomDef,ox=0,oy=0):readonly (readonly [number,number,number])[]|undefined {
  if (!hasMasonsRest(def)) return undefined;
  return MASONS_TREADS.map(([l,r,y])=>[l-ox,r-ox,y-oy] as const);
}
export function masonsWallRestoreAllowed(def:RoomDef,key:string,bx:number,by:number):boolean {
  if (!hasMasonsRest(def) || by!==MASONS_LID.y || bx<MASONS_LID.left || bx>MASONS_LID.right) return true;
  return key===`wall:r_hall1:${bx},${by}`;
}
export function strikesMasonsLid(dir:string|undefined,grounded:boolean,feet:number,top:number):boolean {
  return dir==='down' && !grounded && feet<=top+1;
}

function masonsRest(base: RoomDef): RoomDef {
  const rows = base.rows.map(row => [...row]);
  const cut = (left:number, top:number, right:number, bottom:number, tile:string) => {
    for (let y=top;y<=bottom;y++) rows[y].fill(tile,left,right+1);
  };
  // An old 1-tile slit under the public walkway looked like a route but was
  // 16 px high; the hero is 20 px. Its walking surface (y11) is unchanged.
  cut(150,16,178,16,'#');
  // Reached only by branching from the old right-hand stair at y23.
  cut(142,20,154,22,'.');
  cut(MASONS_LID.left,MASONS_LID.y,MASONS_LID.right,MASONS_LID.y,'%');
  // Fake stone is a foreground veil, NOT collision. The purse stays unlit
  // from outside; the horizontal fracture reads as the cap of the old shaft.
  cut(151,24,153,25,'?');
  cut(146,26,168,30,'?');
  cut(158,24,168,25,'?');
  cut(155,29,157,30,'#'); // footing of the original column: hop over, both ways
  for (const [l,r,y] of MASONS_TREADS) cut(l,y,r,y,'=');
  return {...base, rows:rows.map(row => row.join(''))};
}

function hatch(x:number) {
  return { type:'gate', x,y:1,w:4,h:1,flag:THRESHOLD.witnessed,style:'shutter' };
}

export const hall = masonsRest(build('r_hall1','Колонный зал',-21,0,['111111','100011','110010'], {
  sealBoundaries:true,
  piers:[],
  blocks:[
    [12,1,12,1], [17,1,17,1], [42,1,42,1], [47,1,47,1], [132,1,132,1], [137,1,137,1],
    [1,11,18,16], [28,11,29,16], [30,9,49,16], [50,11,76,16], [77,9,101,16], [102,12,122,16],
    [123,10,128,16], [142,10,149,16], [150,11,178,15],
    [24,14,28,15], [1,46,11,49], [18,46,59,49], [1,45,9,45], [121,17,128,49], [142,17,178,49], [151,12,177,15],
  ],
  steps:[
    [11,17,2], [11,18,5], [11,18,8],
    [41,47,2], [40,48,5], [40,48,7],
    [131,137,2], [131,137,5], [130,137,8],
    [19,27,11], [19,24,17], [21,27,20], [17,24,23], [17,23,26],
    [12,19,29], [8,15,32], [4,12,35], [1,9,38], [8,15,41], [11,14,43],
    ...HALL_FRESCO_TREADS.map(([l,r,y]):[number,number,number]=>[l,r,y]),
    [129,141,10], [129,141,13], [129,141,16],
    ...HALL_FIRE_TREADS.map((y):[number,number,number]=>[137,141,y]), [129,132,48],
  ],
  pockets:[[6,43,9,44]],
  openings:[...HALL_MOUTHS.map((x):[number,number,number,number]=>[x,0,x+3,0]),
    [HALL_SHRINE_MOUTH,50,HALL_SHRINE_MOUTH+3,50], [FRESCO_HALL_HATCH,50,FRESCO_HALL_HATCH+3,50], [0,6,0,10]],
}, [
  ...HALL_MOUTHS.map(hatch),
  {type:'start',x:7,y:10},
  {type:'enemy',kind:'crawler',x:36,y:8,patrol:2},
  {type:'enemy',kind:'guardian',x:83,y:8},
  {type:'sign',x:9,y:10,wall:true,
    text:'Слева двор, над второй лестницей башня. Чтобы вернуться, прыгни в проём с верхних досок.',
    textTg:'Ҳавлӣ аз чап, бурҷ болои зинаи дуюм. Барои бозгашт аз тахтаи боло ба дарича ҷаҳ.',
    textEn:'The court is on the left; the tower is over the second stairs. Jump from the top boards to return.' },
  {type:'sign',x:145,y:9,wall:true,
    text:'Знак огня: вниз с досок, к чаше. К Ступеням — вверх через решётку.',
    textTg:'Нишони оташ: аз тахтаҳо ба сӯи коса фуро. Роҳи Зинаҳо аз даричаи боло аст.',
    textEn:'At the fire mark, drop through the boards to the bowl. The upper hatch returns to the Steps.' },
  {type:'sign',x:140,y:49,wall:true,text:'К залу — по ступеням справа. К чаше — вниз через проём.',
    textTg:'Ба толор аз зинаҳои рост баро. Ба сӯи коса аз дарича фуро.',
    textEn:'Take the steps on the right up to the Hall. The opening below leads to the bowl.' },
  {type:'coins',key:HALL_MASONS_PURSE,purse:true,x:167,y:30,amount:24},
  {type:'sign',x:165,y:30,wall:true,
    text:'На тыльной стороне колонны три отпечатка ладоней. Под ними четвёртый, детский. В зале их не видно.',
    textTg:'Пушти сутун нақши се кафи даст мондааст. Поёнтар нақши дасти кӯдак. Аз толор онҳо дида намешаванд.',
    textEn:"Three palm prints mark the back of the pillar. A child's print sits below them. None can be seen from the hall." },
  ...cache(HALL_CACHE,6,44,4,30),
], {zone:'ruins',dark:0.32,indoor:true,sceneryDensity:0.06,platformRating:6,
  note:'Свидетельство открывает три обратных люка. Восточная шахта ведёт к чаше, западный ход во Двор. Западная шахта ведёт к росписям и верхнему ряду рынка.'}));
