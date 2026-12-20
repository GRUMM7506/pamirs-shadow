import { build } from './expedition-build';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_SEAL_TRIAL_ROOM='h_seal_test';
export const HISOR_SEAL_TRIAL_MASK=['11','10'] as const;
export const HISOR_SEAL_TRIAL_READ='hisor_trace_read';
export const HISOR_SEAL_TRIAL_LAYOUT={
  gate:[13,16,33],watch:[0,6,10],start:[17,32],trial:[23,14],crystal:[30,14],
  treads:[[12,19,30],[13,19,27],[13,19,24],[14,20,21],[14,20,18],[15,20,15]],
} as const;

export function isAuthoredHisorSealTrial(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===HISOR_SEAL_TRIAL_ROOM&&r.x===-2&&r.y===3&&r.w===2&&r.h===2&&
    r.footprint?.join('/')===HISOR_SEAL_TRIAL_MASK.join('/');
}

type Box=[number,number,number,number];
const chambers:readonly Box[]=[
  [11,27,21,32],[12,22,21,28],[13,16,21,25],[13,11,27,19],
  [18,7,37,14],[27,8,41,13],[37,11,41,14],
];
const braces:readonly Box[]=[
  [9,27,11,28],[13,23,13,24],[20,22,21,23], // interruptions in the shaft silhouette, never in its center
  [18,7,19,8],[37,8,41,9],[39,10,41,10], // stepped springing of the trial bay
];
function stone(extra:readonly Box[]):Box[] {
  const out:Box[]=[],voids=[...chambers,...extra];
  for(let y=1;y<2*CELL_H-1;y++){
    const row=HISOR_SEAL_TRIAL_MASK[Math.floor(y/CELL_H)]!;
    const hard=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<2*CELL_W-1;){
      if(!hard(x)){x++;continue;}
      const from=x++;
      while(x<2*CELL_W-1&&hard(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

/** The gate-side hatch is the only paired mouth in card 083. */
export function makeHisorSealTrial(gateLink=false,watchLink=false):RoomDef {
  const a=HISOR_SEAL_TRIAL_LAYOUT;
  const openings:Box[]=gateLink?[[a.gate[0],a.gate[2],a.gate[1],a.gate[2]]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'sealTrial',x:a.trial[0],y:a.trial[1]},
    {type:'crystal',x:a.crystal[0],y:a.crystal[1]},
    {type:'sign',x:32,y:14,wall:true,
      text:'Если чароғ пуст, ударь по кристаллу. Для пробного затвора хватит одного удара.',
      textTg:'Агар чароғ холӣ бошад, ба булӯр зарба зан. Барои оббанди озмоишӣ як зарба бас аст.',
      textEn:'If the lamp is empty, strike the crystal. One strike supplies enough light for the trial.'},
    {type:'sign',x:17,y:14,wall:true,
      text:gateLink?'Через настилы вниз — к Воротам. Задержи {down} или нажми {down} + {jump}. Свет для возврата не нужен.':'Шахта внизу пока закрыта камнем.',
      textTg:gateLink?'Аз тахтаҳо ба поён, сӯи Дарвоза. {down}-ро нигоҳ дор ё {down} + {jump} зер кун. Барои бозгашт нур лозим нест.':'Чоҳи поён ҳоло бо санг баста аст.',
      textEn:gateLink?'Drop through the treads to return to the Gate. Hold {down} or press {down} + {jump}. The return needs no Light.':'The shaft is sealed with stone below.'},
  ];
  const westCuts:Box[]=[],westSteps:[number,number,number][]=[];
  if(watchLink){
    const [x,t,b]=a.watch;
    openings.push([x,t,x,b]);
    westCuts.push([1,6,10,10],[9,7,14,12],[12,9,17,14]);
    westSteps.push([11,14,13]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:HISOR_SEAL_TRIAL_READ,style:'light'});
    ents.push({type:'sign',x:5,y:10,wall:true,dir:'left',
      text:'К Посту налево, когда прочтёшь след на ободе.',
      textTg:'Пас аз хондани пай дар ҳалқа ба чап, сӯи посгоҳ рав.',
      textEn:'The Watch Post is to the left after you read the trace at the rim.'});
  }
  return build(HISOR_SEAL_TRIAL_ROOM,'Пробный затвор',-2,3,[...HISOR_SEAL_TRIAL_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...stone(westCuts),...braces,[21,15,27,16],...(watchLink?[[1,11,10,11]] as Box[]:[])],
    steps:[...a.treads.map(t=>[...t] as [number,number,number]),...westSteps],
  },ents,{
    zone:'hisor',indoor:true,dark:.46,sceneryDensity:.012,platformRating:2,puzzleRating:2,
    note:'Учебный обод на сухом ярусе. Удержи свет у отметки, затем отпусти его. Назад через настилы.',
  });
}
