import { HISOR_GUARDIANS } from '../game/save';
import { build } from './expedition-build';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_GATE_ROOM='h_gate';
export const HISOR_GATE_ALLEY='c_alley';
export const HISOR_GATE_ALLEY_SAFE=[2.5,13] as const;
export const HISOR_GATE_MASK=['111','100'] as const;
export const HISOR_GATE_ALLEY_RULE='all:'+HISOR_GUARDIANS.map(id=>'boss:'+id).join(',');
export const HISOR_GATE_LAYOUT={
  alley:[89,8,12],wall:[0,6,10],trial:[43,46,0],throne:[13,16,33],
  start:[85,12],samovar:[32,14],rafik:[27,14],bobo:[9,14],
  guard:[24,26],window:[68,12],table:[11,26],frame:[45,8],
  grating:[16,21,15],
} as const;

export function isAuthoredHisorGate(r:Pick<RoomDef,'id'|'w'|'h'|'footprint'>):boolean {
  return r.id===HISOR_GATE_ROOM&&r.w===3&&r.h===2&&r.footprint?.join('/')===HISOR_GATE_MASK.join('/');
}

export function hisorSixWon(flags:Record<string,number>,bosses:readonly string[]=[]):boolean {
  return HISOR_GUARDIANS.every(id=>(flags['boss:'+id]??0)>0||bosses.includes(id));
}

export function isLinkedHisorFace(r:RoomDef|undefined):boolean {
  if(!r)return false;
  const [x,t,b]=HISOR_GATE_LAYOUT.alley;
  const edge=r.id===HISOR_GATE_ALLEY&&r.x===0&&r.y===5&&r.w===1&&r.h===1?0:isAuthoredHisorGate(r)?x:-1;
  if(edge<0)return false;
  for(let y=t;y<=b;y++)if(r.rows[y]?.[edge]!=='.')return false;
  return r.rows[b+1]?.[edge]==='#'&&!!r.ents?.some(e=>
    e.type==='gate'&&e.x===edge&&e.y===t&&e.h===b-t+1&&e.flag===HISOR_GATE_ALLEY_RULE);
}

export function hisorGateCheckpoint(save:{flags:Record<string,number>;bosses:readonly string[]},gate:RoomDef|undefined,alley:RoomDef|undefined):string {
  return isLinkedHisorFace(gate)&&isLinkedHisorFace(alley)&&hisorSixWon(save.flags,save.bosses)?HISOR_GATE_ROOM:HISOR_GATE_ALLEY;
}

type Box=[number,number,number,number];
const chambers:readonly Box[]=[
  [4,8,59,14], // warm court and the near end of the watch gallery
  [38,4,55,11], // upper beam and coda frame, under the sealed trial roof
  [56,7,63,13],[61,5,86,12], // a lower lintel frames the view back from the gate
  [13,15,22,24],[9,23,27,26], // open grating into the small occupied guardroom
];
const stones:readonly Box[]=[
  [30,8,36,9],[37,8,38,8], // stepped underside of the roof over the warm court
  [56,14,59,14], // stepped stone apron descending from the city
  [13,15,15,15],[22,15,22,15], // sweep the court freely; descend only through the deliberate grate
  [11,23,14,23],[22,23,25,23], // spring of the watch room arch
];

function gateMasonry(extra:readonly Box[]):Box[] {
  const cuts=[...chambers,...extra],out:Box[]=[];
  for(let y=1;y<2*CELL_H-1;y++){
    const row=HISOR_GATE_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<3*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const l=x++;
      while(x<3*CELL_W-1&&solid(x))x++;
      out.push([l,y,x-1,y]);
    }
  }
  return out;
}

export function makeHisorGate(alleyLink=false,trialLink=false,throneLink=false):RoomDef {
  const a=HISOR_GATE_LAYOUT,cuts:Box[]=[],openings:Box[]=[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'save',x:a.samovar[0],y:a.samovar[1]},
    {type:'npc',id:'guard',x:a.guard[0],y:a.guard[1]},
    // Read-only receipt appearance follows the actual Pamir report, never entry.
    {type:'returnWindow',x:a.window[0],y:a.window[1],hisor:true},
    {type:'hisorAfterwatch',x:a.table[0],y:a.table[1]},
    {type:'hisorAfterwatch',x:a.frame[0],y:a.frame[1],frame:true},
    {type:'sign',x:74,y:12,wall:true,
      text:'На раме «Памир: принято»? Значит, дошла поправка к журналу. Если рама темна, подтверждения нет. Дальше слева, под навесом, самовар.',
      textTg:'Дар чорчӯба «Помир: қабул шуд» ҳаст? Пас ислоҳи дафтар расид. Агар чорчӯба торик бошад, тасдиқ нест. Пештар, аз чап зери айвон, самовор аст.',
      textEn:'Does the window say “Pamir: received”? The correction reached the log. A dark window means no reply. The samovar is ahead, under the shelter on the left.'},
    {type:'sign',x:41,y:8,wall:true,
      text:'Верхняя рама — для смены. Ответ с Памира смотрят в другом окне, на восточной галерее.',
      textTg:'Чорчӯбаи боло барои ивази навбат аст. Ҷавоби Помирро аз равзанаи дигари долони шарқӣ мебинанд.',
      textEn:'The upper frame is for the changing watch. Check the Pamir reply in the other window, in the east gallery.'},
    {type:'sign',x:18,y:14,wall:true,
      text:'Караул внизу. Задержи {down} или нажми {down} + {jump}, чтобы спуститься через решётку. На уступах можно подняться обратно.',
      textTg:'Посбон дар поён аст. Барои аз панҷара фуромадан {down}-ро нигоҳ дор ё {down} + {jump} зер кун. Аз зинаҳо боз баромадан мумкин.',
      textEn:'The guard is below. Hold {down} or press {down} + {jump} to drop through the grate. The same ledges lead back up.'},
  ];
  if(alleyLink){
    const [x,t,b]=a.alley;
    cuts.push([86,7,88,12]);
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:HISOR_GATE_ALLEY_RULE,style:'light'});
  }else{
    // The test body still includes a safe dry starting stance.
    cuts.push([86,7,87,12]);
  }
  if(trialLink){
    const [l,r,y]=a.trial;
    cuts.push([l-1,1,r+1,4]);
    openings.push([l,y,r,y]);
    ents.push({type:'sign',x:47,y:8,wall:true,
      text:'Пробный затвор — через люк вверх. По этим же скобам можно спуститься.',
      textTg:'Оббанди озмоишӣ аз даричаи боло аст. Бо ҳамин зинаҳо боз поён фуромадан мумкин.',
      textEn:'The trial seal is above, through the hatch. Use the same treads to return.'});
  }
  if(throneLink){
    const [l,r,y]=a.throne;
    cuts.push([l,y-6,r+1,y-1]);
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:'h_hatch',style:'bars'});
    ents.push({type:'sign',x:17,y:26,dir:'down',wall:true,
      text:'В нижнем настиле люк к тронному лестничному ходу. Его засов поднимают с другой стороны.',
      textTg:'Дар фарши поён даричаи зинаҳои Толори тахт аст. Засов аз тарафи дигар боло мешавад.',
      textEn:'The floor hatch leads to the Throne stair. Its bolt is raised from the other side.'});
  }
  return build(HISOR_GATE_ROOM,'Ворота Хисора',-3,5,[...HISOR_GATE_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...gateMasonry(cuts),...stones],
    steps:[[...a.grating],...(throneLink?[[13,17,27],[13,17,30]] as [number,number,number][]:[]),[14,20,18],[16,22,21],[15,21,24],[51,55,12],[40,49,9],...(trialLink?[[43,47,6],[43,46,3]] as [number,number,number][]:[])],
  },ents,{
    zone:'hisor',indoor:false,dark:.24,sceneryDensity:.025,platformRating:2,puzzleRating:1,
    decorations:[{kind:'lantern',x:67,y:13},{kind:'lantern',x:29,y:15},{kind:'lantern',x:26,y:27}],
    note:'Сигнальное окно, сухой двор с самоваром и караул под решётчатым настилом.',
  });
}
