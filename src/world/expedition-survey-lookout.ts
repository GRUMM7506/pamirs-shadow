import {reworkTugai} from './tugai-rework';
import { TILE } from '../config';
import { build } from './expedition-build';
import { POST_BASKET_FLAG,POST_BASKET_ROOM,postBasketCheckpoint } from './expedition-post-basket';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';
import { SURVEY as Q } from './tugai-survey';
import { SURVEY_FORK_NORTH_GATE } from './tugai-survey-fork-route';

export const SURVEY_LOOKOUT_ROOM='t_survey_lookout';
export const SURVEY_LOOKOUT_LEGACY_MASK=['1100','1111','1001','1111'] as const;
// The old roof and surveyed banks remain solid; three wholly rocky cells
// are not part of the walkable atlas contour.
export const SURVEY_LOOKOUT_MASK=['0100','1111','1001','1100'] as const;
export const SURVEY_LOOKOUT_FORK_GATE=SURVEY_FORK_NORTH_GATE;
// Explicit future, directed Camp rule. Do not teach global gates to accept arbitrary OR strings.
export const SURVEY_LOOKOUT_CAMP_GATE='tugai:lookout-camp-out';
export const SURVEY_LOOKOUT_LAYOUT={
  east:[119,40,44],west:[0,40,44],fork:[43,46,67],
  start:[114,44],bridge:[106,44],reeds:[56,24], eastRise:[94,99],westRise:[19,25],
  nearWater:[101,115,46,48],oldChannel:[6,23,46,49],
} as const;

export function isAuthoredSurveyLookout(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const shape=r.footprint?.join('/');
  return r.id===SURVEY_LOOKOUT_ROOM&&r.x===17&&r.y===5&&r.w===4&&r.h===4&&
    (shape===SURVEY_LOOKOUT_MASK.join('/')||shape===SURVEY_LOOKOUT_LEGACY_MASK.join('/'));
}

export function surveyLookoutCampExitUnlocked(s:{flags:Record<string,number>}):boolean {
  return (s.flags[Q.quest]??0)>0||(s.flags[POST_BASKET_FLAG]??0)>0;
}

export function surveyLookoutCheckpoint(s:Parameters<typeof postBasketCheckpoint>[0],campLink=false):string {
  const prior=postBasketCheckpoint(s);
  const postAllowed=prior===POST_BASKET_ROOM&&(s.flags[POST_BASKET_FLAG]??0)>0;
  return postAllowed||(campLink&&(s.flags[Q.quest]??0)>0)?SURVEY_LOOKOUT_ROOM:prior;
}

/** A fresh first-pass route must not pretend a planned camp is a quest source. */
export function surveyLookoutHasQuestSource(rooms:readonly Pick<RoomDef,'id'|'w'|'h'|'footprint'|'ents'>[]):boolean {
  return rooms.some(r=>r.id==='t_camp'&&r.w===3&&r.h===3&&r.footprint?.join('/')==='111/001/011'&&
    r.ents?.some(e=>e.type==='tugaiSurvey'&&e.part==='arzu'));
}

/** Two genuine elevations, not a range check reachable from below in the air. */
export function surveyLookoutStanding(part:'bridge'|'reeds',player:{cx:number;bottom:number;onGround:boolean}):boolean {
  const [x,y]=SURVEY_LOOKOUT_LAYOUT[part];
  return player.onGround&&Math.abs(player.bottom-(y+1)*TILE)<=1&&Math.abs(player.cx-(x+.5)*TILE)<28;
}

type Box=[number,number,number,number];
type Span=[number,number,number];
const a=SURVEY_LOOKOUT_LAYOUT;
const air:readonly Box[]=[
  [90,31,118,44],[9,31,28,44],
  [14,29,99,33],[40,19,68,33],[52,15,58,19],
  [101,45,115,46],[102,47,113,47],[105,48,110,48],
  [6,45,23,46],[7,47,22,48],[10,49,20,49],
];
export const SURVEY_LOOKOUT_TREADS:readonly Span[]=[
  [90,100,33],[93,99,36],[94,99,39],[93,100,42],
  [20,29,33],[19,25,36],[20,26,39],[18,25,42],
  [48,62,31],[49,61,28],[49,63,25],
];
const rockFloors:readonly Box[]=[
  [92,45,118,45],[2,45,28,45],
];
const forkAir:readonly Box[]=[
  [24,38,31,60],[27,51,47,62],[38,55,48,66],
];
export const SURVEY_LOOKOUT_FORK_TREADS:readonly Span[]=[
  [24,29,45],[24,29,48],[24,30,51],[24,31,54],[24,38,57],
  [34,47,60],[40,47,63],[43,46,66],
];

function stone(extra:readonly Box[]):Box[] {
  const cut=[...air,...extra],rocks:Box[]=[];
  for(let y=1;y<CELL_H*4-1;y++){
    const row=SURVEY_LOOKOUT_MASK[Math.floor(y/CELL_H)]!;
    const wall=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!cut.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<CELL_W*4-1;){
      if(!wall(x)){x++;continue;}
      const l=x++;
      while(x<CELL_W*4-1&&wall(x))x++;
      rocks.push([l,y,x-1,y]);
    }
  }
  return rocks;
}

export function makeSurveyLookout(basketLink=false,campLink=false,forkLink=false):RoomDef {
  const openings:Box[]=[],extra:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'tugaiSurvey',x:a.bridge[0],y:a.bridge[1],part:'bridge'},
    {type:'tugaiSurvey',x:a.reeds[0],y:a.reeds[1],part:'reeds'},
    {type:'sign',x:111,y:44,wall:true,
      text:'Ближний створ у воды. К дальнему поднимись по скобам слева. Отдельные записи делает тот, у кого есть полевая карта Арзу.',
      textTg:'Дидгоҳи наздик назди об аст. Ба дидгоҳи дур аз чангаҳои чап баро. Барои сабтҳо харитаи саҳроии Арзу лозим аст.',
      textEn:'The near sightline is by the water. Take the left braces up to the far one. Observations go on Arzu’s field map.'},
    {type:'sign',x:61,y:24,wall:true,
      text:'Внизу ищи корень у обломанной опоры. С высоты видно, куда птица ныряет с ветки.',
      textTg:'Поён решаро назди сутуни шикаста бин. Аз боло дида мешавад, ки паранда аз навда ба куҷо мепарад.',
      textEn:'Below, look for the root beside the broken support. From up here, watch where the bird dives from its branch.'},
    {type:'sign',x:91,y:32,wall:true,
      text:'С правых скоб вниз можно вернуться к почте. На западной кромке — старое русло.',
      textTg:'Бо чангаҳои рост ба поён, ба почта баргард. Дар канори ғарб маҷрои пешина аст.',
      textEn:'The right braces go down to the post. The old channel is on the west bank.'},
    {type:'sign',x:10,y:44,wall:true,
      text:campLink?'Западная калитка ведёт на кордон.':'Западная калитка пока в породе. К почте возвращайся по верхней кромке.',
      textTg:campLink?'Даричаи ғарб ба посгоҳ мебарад.':'Даричаи ғарбро ҳоло санг бастааст. Ба почта аз канори боло баргард.',
      textEn:campLink?'The west gate leads to the ranger camp.':'Rock still seals the west gate. Follow the high bank back to the post.'},
  ];
  const edge=([x,t,b]:readonly [number,number,number],flag:string)=>{
    openings.push([x,t,x,b]);ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag,style:'shutter'});
  };
  if(basketLink)edge(a.east,POST_BASKET_FLAG);
  if(campLink){const [x,t,b]=a.west;openings.push([x,t,x,b]);extra.push([1,38,12,44]);}
  if(forkLink){
    const [l,r,y]=a.fork;
    openings.push([l,y,r,y]);extra.push(...forkAir);
    ents.push({type:'sign',x:26,y:44,
      text:'Скобы ведут к трём тропам. Для спуска нужны обе записи со створов.',
      textTg:'Чангаҳо ба се пайраҳа мебаранд. Барои фуромадан ҳар ду сабти дидгоҳ лозиманд.',
      textEn:'These rungs lead to three trails. You need both sightline notes to go down.'});
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:SURVEY_LOOKOUT_FORK_GATE,style:'shutter'});
  }
  const solids=forkLink?rockFloors.map(([l,t,r,b]):Box=>l===2?[2,t,23,b]:[l,t,r,b]):rockFloors;
  return reworkTugai(build(SURVEY_LOOKOUT_ROOM,'Два створа',17,5,[...SURVEY_LOOKOUT_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...stone(extra),...solids],
    steps:[...SURVEY_LOOKOUT_TREADS,...(forkLink?SURVEY_LOOKOUT_FORK_TREADS:[])].map(s=>[...s]),
    water:[[a.nearWater[0],a.nearWater[2],a.nearWater[1],a.nearWater[3]],
      [a.oldChannel[0],a.oldChannel[2],a.oldChannel[1],a.oldChannel[3]]],
  },ents,{zone:'tugai',indoor:false,platformRating:3,puzzleRating:2,sceneryDensity:.012,
    note:'Два сухих створа: сломанная опора и корень у воды, птичий лаз в камыше виден с верхней вышки.'}));
}
