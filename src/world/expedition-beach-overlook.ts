import { LAKE_HORN_GATE, LAKE_HORN_LAYOUT as L } from './lake-horn-route';
import { build } from './expedition-build';
import { SPY_LAYOUT as S } from './spy-route';
import { UPPER_PIER_NET, UPPER_PIER_ROOM, upperPierCheckpoint } from './expedition-upper-pier';
import { CELL_H, CELL_W, type EntDef, type RoomDef } from './room';

export const BEACH_OVERLOOK_ROOM='l_beach';
export const BEACH_OVERLOOK_CLIFF='design:cliff';
export const BEACH_OVERLOOK_MASK=['111000','001000','111110','000011','000001','000001'] as const;
export const BEACH_OVERLOOK_LAYOUT={
  crown:[0,40,44], entry:[6,44], windows:[119,128,139], edge:[138,48],
  safety:[160,95], cliffs:[163,166,101], cliffsCatch:[163,166,99],
  futureHorn:[13,16,0],futureSpy:S.beach.beach,futureWheel:[179,57,61],
} as const;

export function isAuthoredBeachOverlook(d:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return d.id===BEACH_OVERLOOK_ROOM&&d.w===6&&d.h===6&&d.footprint?.join('/')===BEACH_OVERLOOK_MASK.join('/');
}

export function beachOverlookCheckpoint(save:Parameters<typeof upperPierCheckpoint>[0]):string {
  const upstream=upperPierCheckpoint(save);
  return upstream===UPPER_PIER_ROOM&&(save.flags[UPPER_PIER_NET]??0)>0 ? BEACH_OVERLOOK_ROOM : upstream;
}

const a=BEACH_OVERLOOK_LAYOUT;
type Box=[number,number,number,number];
const chambers:readonly Box[]=[
  [1,39,18,44],[16,37,40,44],[38,38,59,46],[56,37,79,46],
  [62,45,69,49],[77,38,100,46],[98,39,119,47],[117,38,137,48],[135,39,146,48],
  // Only this actual pocket breaks the overlook down to a service ledge.
  [139,43,148,58],[142,49,160,59],[150,54,170,61],
  [157,57,170,95],[156,91,172,95],
];
function stoneFor(cliffsLink:boolean,wheelLink:boolean,spyLink:boolean,hornLink:boolean):Box[] {
 const cut=[...chambers,
   ...(cliffsLink?[[163,96,166,100] as Box]:[]),
   ...(wheelLink?[[168,55,178,61] as Box]:[]),
   ...(spyLink?[[151,74,152,78],[153,71,156,78]] as Box[]:[]),
   ...(hornLink?[[61,26,64,46],[61,20,76,25],[73,11,76,25],[13,5,76,10],[13,1,16,4]] as Box[]:[]),
 ];
 const stone:Box[]=[];
 for(let y=1;y<6*CELL_H-1;y++){
  const own=(x:number)=>BEACH_OVERLOOK_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1';
  const solid=(x:number)=>own(x)&&!cut.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
  for(let x=1;x<6*CELL_W-1;){
    if(!solid(x)){x++;continue;}
    const l=x++;
    while(x<6*CELL_W-1&&solid(x))x++;
    stone.push([l,y,x-1,y]);
  }
 }
 return stone;
}

export function makeBeachOverlook(crownLink=false,cliffsLink=false,wheelLink=false,spyLink=false,hornLink=false):RoomDef {
  const [cx,ct,cb]=a.crown,[cl,cr,cf]=a.cliffs;
  const openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:a.entry[0],y:a.entry[1]},
    {type:'sign',x:16,y:44,wall:true,
      text:'Назад к Верхней пристани — налево. Окна старого берега видны дальше по настилу.',
      textTg:'Ба Бандари боло аз чап баргард. Тирезаҳои соҳили кӯҳна аз тахтаҳои пеш намоёнанд.',
      textEn:'Left returns to the Upper Pier. The old shore windows are visible farther along the deck.'},
    ...a.windows.map((x,i)=>({type:'beachShoreWindow',x,y:44,mark:i})),
    {type:'sign',x:136,y:48,wall:true,
      text:'Три окна под козырьком. У крайнего, с белой меткой, спустись к правой скобе.',
      textTg:'Зери соябон се тиреза аст. Назди тирезаи охирин, бо нишони сафед, ба чангаки рост фуро.',
      textEn:'Three windows under the eaves. Drop by the last one, with the white mark, to the right brace.'},
    {type:'sign',x:152,y:61,wall:true,
      text:'У скоб можно развернуться. На длинном уступе при подъёме сбереги второй прыжок.',
      textTg:'Назди чангаҳо баргаштан мумкин. Барои зинаи баланд ҷаҳиши дуюмро нигоҳ дор.',
      textEn:'You can turn around at the braces. Save your second jump for the taller steps on the way up.'},
    {type:'beachSafety',x:a.safety[0],y:a.safety[1],flag:BEACH_OVERLOOK_CLIFF,need:UPPER_PIER_NET},
  ];
  if(hornLink){
    const [l,r,y]=L.beach;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:LAKE_HORN_GATE,style:'shutter'});
  }
  if(crownLink){
    openings.push([cx,ct,cx,cb]);
    ents.push({type:'gate',x:cx,y:ct,w:1,h:cb-ct+1,flag:UPPER_PIER_NET,style:'shutter'});
  }
  if(wheelLink){
    const [x,t,b]=a.futureWheel;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:UPPER_PIER_NET,style:'shutter'},
      {type:'sign',x:169,y:61,wall:true,
        text:'К Колесу по верхней скобе направо. Нижний страховочный канат — отдельно, через уступ слева.',
        textTg:'Ба Чарх аз чангаки боло ба рост гузар. Таноби муҳофиз аз рафи чап поёнтар аст.',
        textEn:'Take the upper brace right to the Wheel. The separate safety line is below the left ledge.'});
  }
  if(spyLink){
    const [x,t,b]=S.beach.beach;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:UPPER_PIER_NET,style:'shutter'});
  }
  if(cliffsLink){
    openings.push([cl,cf,cr,cf]);
    ents.push({type:'gate',x:cl,y:cf,w:cr-cl+1,h:1,flag:BEACH_OVERLOOK_CLIFF,style:'shutter'});
  }else {
    ents.push({type:'sign',x:170,y:95,wall:true,
      text:'Под ногами сплошной камень. К настилу — обратно по скобам.',
      textTg:'Зери пой санги яклухт аст. Ба тахтаҳо аз чангаҳо баргард.',
      textEn:'Solid rock underfoot. Use the braces to climb back to the deck.'});
  }
  return build(BEACH_OVERLOOK_ROOM,'Козырёк берега',-12,-18,[...BEACH_OVERLOOK_MASK],{
    piers:[],sealBoundaries:true,blocks:[...stoneFor(cliffsLink,wheelLink,spyLink,hornLink),[70,45,78,46]],openings,
    steps:[
      ...(hornLink?[L.beachLower,L.beachUpper,L.beachRoof].flatMap(v=>v.treads.map((f):[number,number,number]=>[v.shaft[0],v.shaft[1],f])):[]),
      [139,144,51],[143,148,54],[146,150,57],[151,158,59],
      [157,164,65],[164,170,70],[158,164,75],[164,170,80],
      [158,164,85],[164,170,90],[158,164,93],
      ...(spyLink?[[...S.beach.step]] as [number,number,number][]:[]),
      // East route catches a walk from the upper brace without covering the
      // separate marked descent at x161 to the old safety line.
      ...(wheelLink?[[162,170,62]] as [number,number,number][]:[]),
      // Only when the reciprocal roof is carved: an ordinary jump through
      // the tread catches the uphill arrival; Down drops it back to Cliffs.
      ...(cliffsLink ? [[...a.cliffsCatch]] as [number,number,number][] : []),
    ],
  },ents,{
    zone:'lake',indoor:false,sceneryDensity:.012,platformRating:4,puzzleRating:1,
    note:'Три окна над старым берегом, возвратная гряда и нижний страховочный канат.',
  });
}
