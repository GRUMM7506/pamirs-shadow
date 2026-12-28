import { MEASURE_WORKSHOP_SEAM } from './expedition-measure-workshop';
import { MEASURE } from './market-measure';
import { build } from './expedition-build';
import type { RoomDef } from './room';
import { SOGD_RAIL,SOGD_SHUTTERS } from './sogd-shutters';

export const DAYLIGHT = {
  mouth:13,
  control:[51,44],
  workFloor:45,
  shaft:[
    [40,47,14],[39,45,17],[36,43,20],[36,44,23],
    [41,48,26],[43,51,29],[44,52,32],[42,47,35],
    [37,46,38],[37,44,41],[40,47,44],
  ],
  service:[[34,41,48],[34,42,51],[35,43,54],[43,48,60],[48,53,62]],
} as const;

// A former shift rest beneath the service stair. No healing station,
// quest, loot or door: a short detour rewards observation of real space.
export const DAYLIGHT_REST={
  cuts:[[27,54,29,56],[17,52,26,56]],
  floor:57,note:[21,55],
} as const;
export function hasDaylightRest(def:RoomDef):boolean {
  return def.id==='r_sogd_daylight' && def.x===-28 && def.y===1 &&
    def.footprint?.join('/')==='11/01/01/11' &&
    DAYLIGHT_REST.cuts.every(([l,t,r,b])=>def.rows.slice(t,b+1).length===b-t+1&&
      def.rows.slice(t,b+1).every(row=>row.slice(l,r+1)==='.'.repeat(r-l+1))&&
      def.rows[DAYLIGHT_REST.floor]?.slice(l,r+1)==='#'.repeat(r-l+1));
}
function oldDaylight(){return build('r_sogd_daylight','Шахта дневного окна',-28,1,['11','01','01','11'], {
  sealBoundaries:true,
  piers:[[30,44,57],[45,58,64]],
  blocks:[
    [12,1,12,1],[17,1,17,1],[58,39,58,39],
    [1,11,33,16],[48,11,58,16],
    [48,35,58,37], [40,45,48,50], [49,45,58,53], [47,51,47,57],
    [31,45,33,50], [31,57,33,66], [1,51,29,66],
  ],
  steps:[
    [11,18,2],[11,19,5],[10,18,8],[34,47,11],
    ...DAYLIGHT.shaft.map(([l,r,y]):[number,number,number]=>[l,r,y]),
    [34,39,45], ...DAYLIGHT.service.map(([l,r,y]):[number,number,number]=>[l,r,y]),
  ],
  openings:[[DAYLIGHT.mouth,0,DAYLIGHT.mouth+3,0],[59,40,59,44],[0,MEASURE_WORKSHOP_SEAM.top,0,MEASURE_WORKSHOP_SEAM.floor-1]],
}, [
  {type:'start',x:7,y:10},
  {type:'gate',x:0,y:MEASURE_WORKSHOP_SEAM.top,h:5,flag:MEASURE.quest,style:'shutter'},
  {type:'gate',x:DAYLIGHT.mouth,y:1,w:4,h:1,flag:SOGD_RAIL,style:'shutter'},
  {type:'gate',x:58,y:40,h:5,flag:SOGD_SHUTTERS,style:'shutter'},
  {type:'sogdDaylight',x:DAYLIGHT.control[0],y:DAYLIGHT.control[1]},
  {type:'crystal',x:37,y:56},
  {type:'enemy',kind:'wisp',x:55,y:61},
  {type:'sign',x:24,y:10,wall:true,
    text:'К дневным ставням — вправо, потом вниз с досок. Возврат в Галерею — через верхний люк.',
    textTg:'Пардаи рӯшноӣ аз рост аст; аз тахтаҳо фуро. Ба Равоқ аз даричаи боло баргард.',
    textEn:'The daylight shutters are right and down through the boards. Use the upper hatch to return to the Gallery.' },
  {type:'sign',x:47,y:44,wall:true,unlessFlag:SOGD_SHUTTERS,
    text:'У колеса нажми действие: противовес опустится. Держи открытым, пока последний не выйдет.',
    textTg:'Назди чарх амалро пахш кун: санги мувозинат мефурояд. То баромадани нафари охир боз нигоҳ дор.',
    textEn:'Press Interact by the wheel to lower the weight. Keep it open until the last person is out.' },
  {type:'sign',x:47,y:44,wall:true,afterFlag:SOGD_SHUTTERS,
    text:'Дневная щель открыта. В Рынок — через правую решётку, в Галерею — наверх.',
    textTg:'Равзанаи рӯшноӣ боз аст. Роҳи Бозор аз панҷараи рост, роҳи Равоқ ба боло аст.',
    textEn:'The slit is open. Go right to the Market, or up to the Gallery.' },
  {type:'sign',x:39,y:56,wall:true,
    text:'Подсобный ход. Огонёк отступает от чароға; за кристаллом можно вернуться наверх.',
    textTg:'Роҳи ёрирасон. Шӯъла аз чароғ ақиб меравад; аз паси булӯр ба боло баргаштан мумкин.',
    textEn:'Service passage. The wisp backs away from the charog; climb back out behind the crystal.' },
], {
  zone:'ruins',indoor:true,dark:.61,sceneryDensity:.035,platformRating:6,
  note:'От двустороннего люка с зажжённой жилкой вниз к действующему противовесу. Подсобная ниша с огоньком необязательна, Рынок доступен после ставней, Западную решётку Мастерской открывает поручение Заррины.',
});}
export function makeDaylight(rest=true):RoomDef {
  const old=oldDaylight();
  if(!rest)return old;
  // build() installs the old shell first. Carve only this verified
  // internal rectangle, nowhere on an external seam or old stair.
  const rows=old.rows.map((row,y)=>{
    for(const [l,t,r,b] of DAYLIGHT_REST.cuts)if(y>=t&&y<=b)
      row=row.slice(0,l)+'.'.repeat(r-l+1)+row.slice(r+1);
    return row;
  });
  return {...old,rows,ents:[...old.ents!,{
    type:'sign',x:DAYLIGHT_REST.note[0],y:DAYLIGHT_REST.note[1],wall:true,
    text:'«Оставил тебе половину лепёшки. Будить не стал».',
    textTg:'«Нисфи нонро бароят гузоштам. Бедорат накардам».',
    textEn:`"I left you half the bread. I didn't wake you."`,
  }]};
}
export const daylight=makeDaylight();
