import {VARZOB_LINEN_ENTRY_GATE,VARZOB_LINEN_LAYOUT as L} from './linen-route';
import { BRAKE_DRYING_GATE } from './brake-route';
import { build } from './expedition-build';
import { isAuthoredMillDrive,MILL_DRIVE_DRYING_GATE,MILL_DRIVE_LAYOUT } from './expedition-mill-drive';
import type { EntDef,RoomDef } from './room';

export const MILL_DRYING_ROOM='v_mill_drying';
export const MILL_DRYING_LAYOUT={
  drive:[0,23,27], cargo:[79,9], start:[5,27],
  brake:[89,6,10], linen:[13,16,17],
  floors:[
    [1,8,28],[9,11,31],[12,13,34],[14,15,37],[16,17,40],[18,20,43],
    [21,22,40],[23,24,37],[25,26,34],[27,29,31],[30,36,30],[37,42,28],
    [43,48,26],[49,54,24],[55,59,21],[60,63,20],[64,66,17],[67,69,14],
    [70,74,11],[75,84,10],
  ],
} as const;
const footprint=['001','111','100'];

export function isAuthoredMillDrying(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===MILL_DRYING_ROOM&&r.x===4&&r.y===-19&&r.w===3&&r.h===3&&r.footprint?.join('/')==='001/111/100';
}

export function millDryingLinked(d:RoomDef|undefined,g:RoomDef|undefined):boolean {
  if(!d||!g||!isAuthoredMillDrive(d)||!isAuthoredMillDrying(g))return false;
  const [dx,dy,db]=MILL_DRIVE_LAYOUT.drying,[gx,gy,gb]=MILL_DRYING_LAYOUT.drive;
  return db-dy===gb-gy&&Array.from({length:db-dy+1},(_,i)=>d.rows[dy+i]?.[dx]==='.'&&g.rows[gy+i]?.[gx]==='.').every(Boolean)
    &&[d,g].every((r,i)=>r.ents?.some(e=>e.type==='gate'&&e.flag===MILL_DRIVE_DRYING_GATE&&e.x===(i?gx:dx)&&e.y===(i?gy:dy)&&e.h===5));
}

export function makeMillDrying(brakeLink=false,linenLink=false):RoomDef {
  type Box=[number,number,number,number];
  const a=MILL_DRYING_LAYOUT,[x,t,b]=a.drive,[bx,bt,bb]=a.brake;
  const shutters:EntDef[]=brakeLink?[{type:'gate',x:bx,y:bt,w:1,h:bb-bt+1,flag:BRAKE_DRYING_GATE,style:'shutter'}]:[];
  const endWall:Box[]=brakeLink?[[85,1,88,5],[85,11,88,33]]:[[85,1,88,33]];
  return build(MILL_DRYING_ROOM,'Сушильная галерея',4,-19,footprint,{
    piers:[],sealBoundaries:true,
    blocks:[
      [1,18,8,22],...(linenLink?[[9,18,12,23],[17,18,25,23]] as Box[]:[[9,18,25,23] as Box]),[26,18,41,21],[42,18,52,19],
      [61,1,73,2],[74,1,85,3],...endWall,
      ...a.floors.map(([l,r,f]):[number,number,number,number]=>[l,f,r,r<30?49:33]),
    ],
    steps:linenLink?L.dryingSteps.map((a):[number,number,number]=>[...a]):[],
    openings:[[x,t,x,b],...(linenLink?[[13,17,16,17] as Box]:[]),...(brakeLink?[[bx,bt,bx,bb] as Box]:[])],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'gate',x,y:t,h:5,flag:MILL_DRIVE_DRYING_GATE,style:'bars'},
    ...shutters,
    ...(linenLink?[{type:'gate',x:13,y:17,w:4,h:1,flag:VARZOB_LINEN_ENTRY_GATE,style:'stone'}]:[]),
    {type:'millCargo',x:a.cargo[0],y:a.cargo[1],authoredDrying:true},
    {type:'sign',x:6,y:27,dir:'left',wall:true,
      text:'Назад — Привод. Снизу сухой приёмник; по светлым скобам идут к сушильным рамам.',
      textTg:'Ба қафо — Гардонанда. Дар поён ҷойи хушки қабул аст; қапакҳои равшан ба чорчӯбаи хушккунӣ мебаранд.',
      textEn:'The Drive is to the left. Below is the dry intake; the bright brackets lead up to the drying racks.'},
    {type:'sign',x:19,y:42,wall:true,
      text:'Здесь перебирали зерно перед сушкой. На носилках два места для рук.',
      textTg:'Ғалларо пеш аз хушккунӣ ин ҷо тоза мекарданд. Носилка ду ҷойи даст дорад.',
      textEn:'Grain was sorted here before drying. The carrier has two handholds.'},
    {type:'sign',x:76,y:9,wall:true,
      text:'Халим и Юсуф · дежурные по помолу.',
      textTg:'Ҳалим ва Юсуф · навбатдорони осиёб.',
      textEn:'Halim and Yusuf · milling shift.'},
  ],{
    zone:'varzob',indoor:true,dark:.22,sceneryDensity:0,platformRating:4,
    decorations:[{kind:'lantern',x:7,y:28},{kind:'lantern',x:19,y:43},{kind:'lantern',x:32,y:30},
      {kind:'lantern',x:47,y:26},{kind:'lantern',x:61,y:20},{kind:'lantern',x:76,y:10}],
    note:'Сухой приёмник и рамы наверху. Готовый мешок Халима на последней полке, возврат через западную решётку.',
  });
}
