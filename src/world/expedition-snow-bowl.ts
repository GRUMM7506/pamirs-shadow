import { build } from './expedition-build';
import { WIND_WHISTLE_GATE, WIND_WHISTLE_ROOM, windWhistleCheckpoint } from './expedition-wind-whistle';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const SNOW_BOWL_ROOM='p_bowl';
export const SNOW_BOWL_GATE=WIND_WHISTLE_GATE;
// Keep the original 6×7 envelope: local coordinates, old checkpoints and
// the two physical southern faces must not shift. All 14 retired cells were
// entirely solid; the high planned Sail/Hook pair was never authored.
export const SNOW_BOWL_MASK=['000000','000000','000000','000000','000000','000000','000011'] as const;
export const SNOW_BOWL_LAYOUT={
  whistle:[120,108,112],back:[179,108,112],
  start:[124,112],launch:[142,113],returnLip:[152,113],
  leftTie:[142,144,116],drift:[142,152,118],rightTie:[150,152,116],
  lookout:[168,113],
} as const;

export function isAuthoredSnowBowl(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===SNOW_BOWL_ROOM&&r.x===18&&r.y===-22&&r.w===6&&r.h===7&&r.footprint?.join('/')===SNOW_BOWL_MASK.join('/');
}

export function snowBowlCheckpoint(save:Parameters<typeof windWhistleCheckpoint>[0]):string {
  const upstream=windWhistleCheckpoint(save);
  return upstream===WIND_WHISTLE_ROOM ? SNOW_BOWL_ROOM : upstream;
}

type Box=[number,number,number,number];
const a=SNOW_BOWL_LAYOUT;
const cut:readonly Box[]=[
  [121,105,139,112],[134,104,145,112],
  [142,102,153,117],[149,103,164,112],[160,105,174,112],
];
function stoneFor(backLink:boolean):Box[] {
  // Only the existing walkable snow throat owns cells. The rest remains
  // collision-solid sentinel stone in the original coordinate envelope.
  const air:readonly Box[]=backLink?[...cut,[170,105,178,112]]:cut;
  const stone:Box[]=[];
  for(let y=1;y<7*CELL_H-1;y++){
    const solid=(x:number)=>SNOW_BOWL_MASK[Math.floor(y/CELL_H)]![Math.floor(x/CELL_W)]==='1'
      && !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<6*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const xl=x++;
      while(x<6*CELL_W-1&&solid(x))x++;
      stone.push([xl,y,x-1,y]);
    }
  }
  return stone;
}

export function makeSnowBowl(whistleLink=false,backLink=false):RoomDef {
  const openings:Box[]=[],ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sign',x:137,y:112,wall:true,
      text:'С края прыгни над снежным языком, затем дай короткий рывок. Ниже страховочные скобы: по ним можно вернуться на любую кромку.',
      textTg:'Аз лаба аз болои забонаи барф ҷаҳ ва сипас як ҷасти кӯтоҳ кун. Аз чангаҳои поён ба ҳар ду лаба баромадан мумкин.',
      textEn:'Jump from the edge over the tongue of snow, then tap Dash. The lower braces let you climb back to either lip.'},
    {type:'sign',x:170,y:112,wall:true,
      text:backLink?'За правой кромкой — тыл дозора. К свистку возвращайся над снежным языком.':'Из-под свеса видна крыша дозора; дальше порода. К свистку возвращайся над снежным языком.',
      textTg:backLink?'Паси лабаи рост пушти дидбонгоҳ аст. Ба ҳуштак аз болои забонаи барф баргард.':'Аз зери соябон боми дидбонгоҳ намоён аст; пеш санг аст. Ба ҳуштак аз болои забонаи барф баргард.',
      textEn:backLink?'The rear watch is beyond the right lip. Cross the tongue of snow to return to the whistle.':'The watch roof is visible below the overhang; rock blocks the way ahead. Cross the tongue of snow to return to the whistle.'},
  ];
  for(const [linked,[x,t,b]] of [[whistleLink,a.whistle],[backLink,a.back]] as const){
    if(!linked)continue;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:SNOW_BOWL_GATE,style:'shutter'});
  }
  return build(SNOW_BOWL_ROOM,'Снежная чаша',18,-22,[...SNOW_BOWL_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[
      ...stoneFor(backLink),
      [138,113,142,118],[152,113,160,118],
      [143,118,151,118],[143,102,145,103],[150,102,153,104],
    ],
    steps:[[...a.leftTie],[...a.rightTie]],
  },ents,{
    zone:'pamir',indoor:false,platformRating:6,puzzleRating:2,wind:.045,sceneryDensity:.018,
    note:'Снежный язык под скальным карнизом. Две скобы удерживают нижнюю страховку.',
  });
}
