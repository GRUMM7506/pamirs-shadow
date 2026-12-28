import { LINE_LAYOUT as L,LINE_RAIL_GATE } from './line-route';
import type { EntDef,RoomDef } from './room';
import { build } from './expedition-build';
import { SOGD_RAIL,SOGD_RAIL_MASK } from './sogd-shutters';

export const RAIL = {
  bowl:[43,44],
  floor:45,
  seam:40,
  gateColumn:58,
  counterweight:25,
  daylightMouth:13,
} as const;

export function makeRail(lineLink=false):RoomDef{
  const [left,right,y]=L.rail.rail,S=L.railShaft;
  const gates:EntDef[]=lineLink?[{type:'gate',x:left,y,w:right-left+1,h:1,flag:LINE_RAIL_GATE,style:'shutter'}]:[];
  const upper:[number,number,number,number][]=lineLink?[
    [left,1,right,8],[left,5,S.span[1],8],[S.span[0],9,S.span[1],S.floor-1],
  ]:[];
  const def=build('r_sogd_rail','Галерея медной жилки',-28,-2,[...SOGD_RAIL_MASK], {
  sealBoundaries:true,
  piers:[[1,10,45],[11,12,48],[17,20,48],[21,58,45]],
  // Carve just the occupied upper traverse. Retain all old lower counterweight masonry.
  blocks: [
    ...Array.from({length:38},(_,j)=>j+1).flatMap(t=>{
      const spans:[number,number,number,number][]=[];
      for(let x=1;x<=58;){
        const empty=(k:number)=>upper.some(([a,b,c,d])=>k>=a&&k<=c&&t>=b&&t<=d);
        if(empty(x)){x++;continue;}
        const start=x;while(x<=58&&!empty(x))x++;
        spans.push([start,t,x-1,t]);
      }
      return spans;
    }),
    [1,39,3,44],[25,39,25,40],[58,39,58,39],
  ],
  steps:[[11,13,46],[18,20,46],[RAIL.daylightMouth,RAIL.daylightMouth+3,48],
    ...(lineLink?[
      ...S.roof.map((f):[number,number,number]=>[left,right,f]),
      ...S.treads.filter(f=>f>38).map((f):[number,number,number]=>[S.span[0],S.span[1],f]),
    ]:[])],
  openings:[[59,RAIL.seam,59,RAIL.floor-1],[RAIL.daylightMouth,50,RAIL.daylightMouth+3,50],
    ...(lineLink?[[left,y,right,y] as [number,number,number,number]]:[])],
}, [
  ...gates,
  {type:'start',x:55,y:44},
  {type:'gate',x:RAIL.gateColumn,y:RAIL.seam,h:5,flag:'temple:open',style:'light'},
  {type:'crystal',x:53,y:44},
  {type:'sogdRail',x:RAIL.bowl[0],y:RAIL.bowl[1]},
  {type:'gate',x:RAIL.counterweight,y:41,h:4,flag:SOGD_RAIL,style:'shutter'},
  {type:'gate',x:RAIL.daylightMouth,y:50,w:4,h:1,flag:SOGD_RAIL,style:'shutter'},
  {type:'sign',x:48,y:44,wall:true,unlessFlag:SOGD_RAIL,
    text:'Ударь по кристаллу, если мало света. Разожги правую чашу и иди влево, не отпуская свет.',
    textTg:'Агар рӯшноӣ кам бошад, ба булӯр бизан. Косаи ростро фурӯзон куну рӯшноиро сар надода ба чап рав.',
    textEn:'Strike the crystal if you’re low on Light. Kindle the right bowl, then walk left without releasing Light.' },
  {type:'sign',x:20,y:47,wall:true,afterFlag:SOGD_RAIL,
    text:'Противовес держит люк открытым. С коротких досок слева спустись в шахту дневного окна.',
    textTg:'Санги мувозинат даричаро боз нигоҳ медорад. Аз тахтаҳои кӯтоҳи чап ба чоҳи равзана фуро.',
    textEn:'The counterweight keeps the hatch open. Drop through the short boards to the left for the Daylight Shaft.' },
], {
  zone:'ruins',indoor:true,dark:.57,sceneryDensity:.03,platformRating:4,
  note:lineLink?'Тринадцать секций медной жилки питают противовес и нижний люк. Верхний сухой ход держат ставни.':'Путь к Храму открыт после его лампы. Тринадцать секций медной жилки питают противовес и нижний люк. Верхний ход пока за кладкой.',
});
  if(lineLink)for(const f of S.treads){
    if(f>38)continue;
    const row=def.rows[f]!,[a,z]=S.span;
    def.rows[f]=row.slice(0,a)+'='.repeat(z-a+1)+row.slice(z+1);
  }
  return def;
}

export const rail=makeRail();
