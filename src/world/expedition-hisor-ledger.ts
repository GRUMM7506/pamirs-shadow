import {FANN_PAPER_EXIT_GATE,FANN_PAPER_LAYOUT as P} from './paper-route';
import { build } from './expedition-build';
import { HISOR_WATCH_CHANGE_KEPT } from './expedition-hisor-watch-change';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_OPEN_LEDGER_ROOM='h_open_ledger';
export const HISOR_OPEN_LEDGER_LEGACY_MASK=['11111','11100'] as const;
export const HISOR_OPEN_LEDGER_MASK=['11110','11100'] as const;
export const HISOR_OPEN_LEDGER_TOWER_GATE=HISOR_WATCH_CHANGE_KEPT;
export const HISOR_OPEN_LEDGER_LAYOUT={
  tower:[43,46,0],hall:[103,106,0],well:[13,16,0],paper:[0,6,10],crystal:[43,46,33],
  start:[44,2],duty:[29,10],receipt:[64,25],desk:[28,25],
  anchors:[[37,8],[26,6]],towerBraces:[[42,47,3],[42,47,6],[42,47,9],[42,47,12]],
  libraryBraces:[[50,55,15],[50,55,18],[50,55,21],[50,55,24]],
  westShelfReturn:[17,21,13],
} as const;

export function isAuthoredHisorOpenLedger(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=r.footprint?.join('/');
  return r.id==='h_open_ledger'&&r.zone==='hisor'&&r.x===-15&&r.y===8&&r.w===5&&r.h===2&&
    (mask===HISOR_OPEN_LEDGER_MASK.join('/')||mask===HISOR_OPEN_LEDGER_LEGACY_MASK.join('/'));
}

type Box=[number,number,number,number];
type Tread=[number,number,number];
const chambers:readonly Box[]=[
  [14,6,56,14],[25,4,28,6],[42,1,48,8],[52,7,73,14],
  [48,15,57,24],[20,20,69,25],[24,18,39,23],[59,18,68,23],
];
const supports:readonly Box[]=[
  [14,6,18,8],[19,6,21,7],[22,11,37,14], // the upper order book sits on a fixed stone shelf
  [52,7,53,8],[57,7,62,9],[63,7,65,7],[71,7,73,8],
  [48,15,49,15],[56,15,57,15], // the solid aprons force a deliberate drop through the stair opening
  [20,20,22,21],[37,18,39,19],[59,18,61,19],[67,18,68,19],
];
const hallLanding:readonly Box[]=[[70,9,109,14],[101,1,108,14]];
function stone(hallLink:boolean,paperLink:boolean):Box[] {
  const out:Box[]=[],cut=[...chambers,...(hallLink?hallLanding:[]),...(paperLink?[[1,6,13,10] as Box]:[])];
  for(let y=1;y<2*CELL_H-1;y++){
    const row=HISOR_OPEN_LEDGER_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!cut.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<5*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const from=x++;
      while(x<5*CELL_W-1&&solid(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

/** The dry reading deck keeps the independent roof routes separate. */
export function makeHisorOpenLedger(towerLink=false,hallLink=false,paperLink=false):RoomDef {
  const a=HISOR_OPEN_LEDGER_LAYOUT,[l,r,y]=a.tower;
  const openings:Box[]=towerLink?[[l,y,r,y]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    ...a.anchors.map(([x,y])=>({type:'anchor',x,y})),
    {type:'hisorLedger',part:'duty',x:a.duty[0],y:a.duty[1]},
    {type:'hisorLedger',part:'receipt',x:a.receipt[0],y:a.receipt[1]},
    {type:'hisorLedger',part:'desk',x:a.desk[0],y:a.desk[1]},
    {type:'sign',x:42,y:14,dir:'left',wall:true,
      text:'Распоряжения слева на каменной полке. На неё можно подняться по ступени или зацепиться за кольцо.',
      textTg:'Фармонҳо дар рафи сангини чапанд. Аз зина баро ё ба ҳалқа часп.',
      textEn:'The orders are on the stone shelf to the left. Use the step or the hook ring to get up.'},
    {type:'sign',x:55,y:14,dir:'down',wall:true,
      text:'Под настилом читальный зал. Задержи {down} или нажми {down} + {jump} над решёткой; по тем же ступеням можно вернуться.',
      textTg:'Толори хониш зери тахтаҳост. Дар болои панҷара {down}-ро нигоҳ дор ё {down} + {jump} зер кун. Аз ҳамон зинаҳо баргард.',
      textEn:'The reading room is below. Hold {down} or press {down} + {jump} over the grate. The same steps lead back up.'},
    {type:'sign',x:42,y:25,wall:true,
      text:'Книга приёма справа, стол сверки слева. Незанятая строка не означает, что кто-то принял смену.',
      textTg:'Китоби қабул дар рост, мизи муқоиса дар чап аст. Сатри холӣ маънои онро надорад, ки касе навбатро қабул кард.',
      textEn:'The arrival ledger is right and the witness desk left. A blank line is not proof that anyone took the watch.'},
  ];
  if(paperLink){openings.push([0,6,0,10]);ents.push({type:'gate',x:0,y:6,w:1,h:5,flag:FANN_PAPER_EXIT_GATE,style:'stone'});}
  if(towerLink){
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:HISOR_OPEN_LEDGER_TOWER_GATE,style:'shutter'});
    ents.push({type:'sign',x:47,y:14,dir:'up',wall:true,
      text:'К Башне поднимись по сухим ступеням, потом прыгни в верхний люк.',
      textTg:'Ба Башня аз зинаҳои хушк боло баро, баъд ба даричаи боло ҷаҳ.',
      textEn:'Take the dry steps up, then jump through the roof hatch to the Tower.'});
  }
  if(hallLink){
    const [l,r,y]=a.hall;
    openings.push([l,y,r,y]);
    ents.push({type:'sign',x:99,y:14,dir:'up',wall:true,
      text:'В Тёмный зал — по восточным скобам вверх. Сверить книги можно только у стола внизу.',
      textTg:'Ба Толори торик аз зинаҳои шарқӣ боло баро. Китобҳоро фақат назди мизи поён муқоиса кун.',
      textEn:'Take the east treads up to the Dark Hall. The books can only be compared at the desk downstairs.'});
  }
  return build(HISOR_OPEN_LEDGER_ROOM,'Архив открытой смены',-15,8,[...HISOR_OPEN_LEDGER_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...stone(hallLink,paperLink),...supports,...(paperLink?[[P.ledgerShelf[0],P.ledgerShelf[2],P.ledgerShelf[1],P.ledgerShelf[2]] as Box]:[])],
    steps:[...a.towerBraces,...a.libraryBraces,...(hallLink?[[101,108,3],[101,108,6],[101,108,9],[101,108,12]] as const:[]),a.westShelfReturn,[37,41,13] as const].map(t=>[...t] as Tread),
  },ents,{
    zone:'hisor',indoor:true,dark:.49,sceneryDensity:.012,platformRating:2,puzzleRating:2,
    decorations:[{kind:'lantern',x:18,y:15},{kind:'lantern',x:68,y:15},{kind:'lantern',x:34,y:26},{kind:'lantern',x:60,y:26}],
    note:'Наверху книга распоряжений, в тихом нижнем зале книга приёма и стол сверки.',
  });
}
