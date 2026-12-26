import { build } from './expedition-build';
import {RIM_COURT_ROAD_GATE,RIM_COURT_ROAD_LAYOUT as C} from './court-rim-road-route';
import { HISOR_SEAL_TRIAL_READ } from './expedition-hisor-seal-test';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_WATCH_CHANGE_ROOM='h_watch_change';
export const HISOR_WATCH_CHANGE_MASK=['11111','10000'] as const;
export const HISOR_WATCH_CHANGE_TRIAL_GATE=HISOR_SEAL_TRIAL_READ;
export const HISOR_WATCH_CHANGE_KEPT='hisor_watch_kept';
export const HISOR_WATCH_CHANGE_LAYOUT={
  trial:[149,6,10],wall:[13,16,33],courtRoad:[13,16,0],
  start:[146,10],rim:[20,12],westApron:[12,46,13],
  catches:[[106,108,14],[113,115,14]],
  wallTreads:[[13,17,13],[13,17,16],[13,17,19],[13,17,22],[13,17,25],[13,17,28],[13,17,31]],
} as const;

export function isAuthoredHisorWatchChange(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===HISOR_WATCH_CHANGE_ROOM&&r.x===-7&&r.y===3&&r.w===5&&r.h===2&&
    r.footprint?.join('/')===HISOR_WATCH_CHANGE_MASK.join('/');
}

type Box=[number,number,number,number];
const masonryVoids:readonly Box[]=[
  [12,7,46,12],[18,4,36,11], // Safar's sheltered post, no inaccessible waiting space behind it
  [47,8,56,15],[57,7,69,13],[70,5,105,10],
  [106,6,108,15],[109,6,112,10],[113,6,115,15],
  [116,6,148,10],[125,4,144,10], // the apron's high arch leads the eye back east
];
const dropBraces:readonly Box[]=[
  [10,8,12,9],[18,4,19,5],[35,4,36,5],[35,6,36,6],
  [71,5,76,6],[77,5,78,5],[94,5,103,6],[118,6,121,6],
  [125,4,127,5],[128,4,129,4],[143,4,144,5],
];
function stone(wallLink:boolean,courtLink:boolean):Box[] {
  const out:Box[]=[],voids=[...masonryVoids,...(wallLink?[[13,13,17,32] as Box]:[]),...(courtLink?[[13,1,16,6] as Box]:[])];
  for(let y=1;y<2*CELL_H-1;y++){
    const row=HISOR_WATCH_CHANGE_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<5*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const from=x++;
      while(x<5*CELL_W-1&&solid(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

export function makeHisorWatchChange(trialLink=false,wallLink=false,courtLink=false):RoomDef {
  const a=HISOR_WATCH_CHANGE_LAYOUT,[x,t,b]=a.trial;
  const openings:Box[]=trialLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'watchRelief',x:a.rim[0],y:a.rim[1]},
    {type:'sign',x:27,y:12,wall:true,
      text:'Сафар принимает пост у западного обода. Останься на камне рядом, пока он не возьмётся за обод обеими руками.',
      textTg:'Сафар назди ҳалқаи ғарбӣ навбатро қабул мекунад. Назди ӯ бар рӯи санг ист, то ҳалқаро бо ҳар ду даст бигирад.',
      textEn:'Safar takes the watch at the west rim. Stay on the stone beside him until he has both hands on the rim.'},
    {type:'sign',x:120,y:10,wall:true,
      text:'Под двумя проломами есть сухие подпорки. Если не допрыгнешь, с подпорки запрыгнешь на камень.',
      textTg:'Зери ду рахна такягоҳҳои хушк ҳастанд. Агар ҷаҳида нарасӣ, аз такягоҳ ба санг баро.',
      textEn:'There are dry braces under both gaps. If you miss, jump from a brace back to the stone.'},
  ];
  if(trialLink){
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:HISOR_WATCH_CHANGE_TRIAL_GATE,style:'light'});
    ents.push({type:'sign',x:140,y:10,wall:true,dir:'right',
      text:'Пробный затвор справа. Вернуться можно и до прихода смены.',
      textTg:'Оббанди озмоишӣ аз рост аст. Пеш аз қабул кардани навбат ҳам баргаштан мумкин.',
      textEn:'Trial Seal to the right. You can return before the handoff is done.'});
  }
  if(wallLink){
    const [left,right,feet]=a.wall;
    openings.push([left,feet,right,feet]);
    ents.push({type:'gate',x:left,y:feet,w:right-left+1,h:1,flag:HISOR_WATCH_CHANGE_KEPT,style:'shutter'});
    ents.push({type:'sign',x:18,y:12,wall:true,dir:'down',
      text:'К Стене через настилы вниз, когда Сафар примет пост. Задержи {down} или нажми {down} + {jump}.',
      textTg:'Пас аз қабули навбат аз тахтаҳо ба поён, сӯи Девор. {down}-ро нигоҳ дор ё {down} + {jump} зер кун.',
      textEn:'After Safar takes the watch, drop through these treads to the Wall. Hold {down} or press {down} + {jump}.'});
  }
  if(courtLink){openings.push([13,0,16,0]);ents.push({type:'gate',x:13,y:0,w:4,h:1,flag:RIM_COURT_ROAD_GATE,style:'bars'});}
  return build(HISOR_WATCH_CHANGE_ROOM,'Пост сменщика',-7,3,[...HISOR_WATCH_CHANGE_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...stone(wallLink,courtLink),...dropBraces],
    steps:[...a.catches,...(wallLink?a.wallTreads:[]),...(courtLink?C.watchTreads.map(f=>[13,16,f] as const):[])].map(span=>[...span]),
  },ents,{
    zone:'hisor',indoor:true,dark:.32,sceneryDensity:.016,platformRating:3,puzzleRating:2,
    decorations:[{kind:'lantern',x:37,y:13},{kind:'lantern',x:75,y:11},{kind:'lantern',x:117,y:11},{kind:'lantern',x:145,y:11}],
    note:'Сухие подпорки под проломами ведут к ободу. Здесь Сафар сам принимает караул.',
  });
}
