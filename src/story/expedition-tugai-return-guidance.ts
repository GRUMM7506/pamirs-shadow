import type {SaveData} from '../game/save';
import type {RoomDef} from '../world/room';
import {isAuthoredTugaiCamp,TUGAI_CAMP_LAYOUT as C} from '../world/expedition-tugai-camp';
import {isAuthoredReedSea,REED_SEA_LAYOUT as R} from '../world/expedition-reed-sea';
import {isAuthoredTugaiEdge,TUGAI_EDGE_GATE,TUGAI_EDGE_LAYOUT as E} from '../world/expedition-tugai-edge';
import {tugaiCityLinked,tugaiCityReturnAllowed} from '../world/tugai-city-return';
import {previewOpenings} from '../world/preview-passages';

type Lookup=(id:string)=>RoomDef|undefined;
type Face=readonly [number,number,number];
type Words=readonly [string,string,string];
export type TugaiReturnLeg={from:'t_camp'|'t_reeds'|'t_edge';next:RoomDef};

function dryFace(d:RoomDef,[x,t,b]:Face,inward:-1|1):boolean{
  for(let y=t;y<=b;y++)if(d.rows[y]?.[x]!=='.'||d.rows[y]?.[x+inward]!=='.')return false;
  return d.rows[b+1]?.[x]==='#'&&d.rows[b+1]?.[x+inward]==='#';
}
function doubleMount(d:RoomDef,[x,t,b]:Face):boolean{
  const gates=d.ents?.filter(e=>e.type==='gate'&&e.x===x&&e.y===t);
  return gates?.length===1&&gates[0].flag===TUGAI_EDGE_GATE&&
    (gates[0].w??1)===1&&gates[0].h===b-t+1&&gates[0].style==='shutter';
}
function faceWindows(from:RoomDef,to:RoomDef,i:number,j:number,flag?:string):boolean{
  const paths=previewOpenings(from,to,i,j);
  return paths.length===4&&paths.every(p=>!p.verticalTravel&&
    (flag?p.gates.length===1&&p.gates[0]===flag:p.gates.length===0));
}
function reedEdgeLinked(reeds:RoomDef,edge:RoomDef):boolean{
  return isAuthoredReedSea(reeds)&&isAuthoredTugaiEdge(edge)&&reeds.x===9&&reeds.y===5&&
    dryFace(reeds,R.edge,1)&&dryFace(edge,E.reeds,-1)&&
    doubleMount(reeds,R.edge)&&doubleMount(edge,E.reeds)&&
    faceWindows(reeds,edge,-1,1,TUGAI_EDGE_GATE)&&faceWindows(edge,reeds,3,0,TUGAI_EDGE_GATE);
}
function campReedLinked(camp:RoomDef,reeds:RoomDef):boolean{
  return isAuthoredTugaiCamp(camp)&&camp.x===14&&camp.y===6&&
    dryFace(camp,C.reeds,1)&&dryFace(reeds,R.camp,-1)&&
    faceWindows(camp,reeds,-1,0)&&faceWindows(reeds,camp,5,1);
}

/** Only advertise the already earned *public* service route. Each preceding
 * door must actually exist on both faces, and the Wings shutter requires
 * an owned ability, not a forged ability flag or the optional field map.
 * Edge itself remains ability-free once the full city proof exists. */
export function tugaiReturnLeg(s:SaveData,current:string,lookup:Lookup):TugaiReturnLeg|null{
  if(current!=='t_camp'&&current!=='t_reeds'&&current!=='t_edge')return null;
  if(!tugaiCityReturnAllowed(s))return null;
  const edge=lookup('t_edge'),city=lookup('c_underpass');
  if(!edge||!city||edge.secret||city.secret||!tugaiCityLinked(edge,city))return null;
  if(current==='t_edge')return {from:current,next:city};
  const reeds=lookup('t_reeds');
  if(!Array.isArray(s.abilities)||!s.abilities.includes('double')||!reeds||!reedEdgeLinked(reeds,edge))return null;
  if(current==='t_reeds')return {from:current,next:edge};
  const camp=lookup('t_camp');
  return camp&&campReedLinked(camp,reeds)?{from:current,next:reeds}:null;
}

/** Requested hints give a truthful local observation; Help gives only the
 * nearest physical action. Returning toward the city does not demand Arzu. */
export function tugaiReturnWords(leg:TugaiReturnLeg,mode:'hints'|'help',floor?:number):Words{
  if(leg.from==='t_camp'){
    if(floor!==undefined&&floor>11.5)return mode==='hints'?[
      'Сухие ступени ведут к самовару. Карта Арзу нужна для створов, не для западной тропы.',
      'Зинаҳои хушк ба самовор мебаранд. Харитаи Арзу барои дидгоҳҳост, на пайраҳаи ғарб.',
      'Dry steps lead to the samovar. The field map is for the sightlines, not the west path.',
    ]:[
      'По левым ступеням поднимись к самовару. Для пути в город карта Арзу не нужна.',
      'Аз зинаҳои чап назди самовор баро. Барои роҳ ба шаҳр харитаи Арзу лозим нест.',
      'Climb the left steps to the samovar. No field map from Arzu is needed for the city.',
    ];
    return mode==='hints'?[
      'На сухой кромке слева открыта тропа в камыши. Карта Арзу для неё не нужна.',
      'Дар канори хушки чап пайраҳа ба қамиш кушода аст. Харитаи Арзу лозим нест.',
      'The dry left bank opens into the reeds. The path needs no field map from Arzu.',
    ]:[
      'По сухому настилу налево в Камышовое море. Карта Арзу не нужна.',
      'Аз тахтафарши хушк ба чап, ба Баҳри қамиш рав. Харитаи Арзу лозим нест.',
      'Take the dry landing left to the Reed Sea. No Arzu field map needed.',
    ];
  }
  if(leg.from==='t_reeds'){
    if(floor!==undefined&&floor>28.5)return mode==='hints'?[
      'Нижние доски соединены с верхним сухим берегом. Калитка Края — там наверху.',
      'Тахтаҳои поён бо соҳили хушки боло пайвастанд. Даричаи Канор дар болост.',
      'The lower boards join the upper dry bank. The Edge gate is above.',
    ]:[
      'По нижним доскам поднимись на сухой верхний берег. Дальше дорога налево.',
      'Аз тахтаҳои поён ба соҳили хушки боло баро. Роҳ минбаъд ба чап аст.',
      'Climb the lower boards to the upper dry bank. The onward path is left.',
    ];
    return mode==='hints'?[
      'Сухие берега тянутся влево, к калитке Края тугаёв.',
      'Соҳилҳои хушк ба чап, назди даричаи Канори туғайҳо мераванд.',
      'The dry banks run left toward the Tugai Edge gate.',
    ]:[
      'Иди налево по сухим берегам к Краю тугаёв. Для калитки нужны Крылья.',
      'Аз соҳилҳои хушк ба чап, ба Канори туғайҳо рав. Барои дарича Болҳо лозиманд.',
      'Head left along the dry banks to Tugai Edge. The gate needs Wings.',
    ];
  }
  return mode==='hints'?[
    'На левом сухом берегу открыта служебная калитка с отметками смены и горной почты.',
    'Дар соҳили хушки чап даричаи хидматӣ бо нишони навбат ва почтаи кӯҳӣ кушода аст.',
    'The service shutter on the dry left bank is open, marked by the shift and mountain post.',
  ]:[
    'Иди влево под жердями по сухому берегу. Служебная калитка ведёт в Подземный переход Душанбе.',
    'Аз зери чӯбҳо дар соҳили хушк ба чап рав. Дарича ба гузаргоҳи зеризаминии Душанбе мебарад.',
    'Head left under the poles along the dry bank. The service shutter leads to the Dushanbe Underpass.',
  ];
}
