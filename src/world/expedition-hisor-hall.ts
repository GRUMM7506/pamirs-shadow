import { build } from './expedition-build';
import { HISOR_LEDGER } from './hisor-ledger';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_HALL_ROOM='h_hall';
export const HISOR_HALL_MASK=['1111','0001','0011'] as const;
export const HISOR_HALL_COUNT='hall';
export const HISOR_HALL_OPEN='hall:open';
export const HISOR_HALL_DUNGEON_GATE=`all:${HISOR_HALL_OPEN},${HISOR_LEDGER.done}`;
export function hisorHallDungeonReady(flags:Readonly<Record<string,number>>):boolean {
  return (flags[HISOR_HALL_OPEN]??0)>0&&(flags[HISOR_LEDGER.done]??0)>0;
}
export const HISOR_HALL_LAMPS=[
  [25,11,'lamp:h_hall:3,13'],[72,11,'lamp:h_hall:4,5'],[112,44,'lamp:h_hall:26,5'],
] as const;
export const HISOR_HALL_LAYOUT={
  archive:[13,16,16],tower:[13,16,0],dungeon:[119,40,44],
  start:[20,11],crystal:[21,11],stairs:[106,109],golem:[94,46],
} as const;
export const HISOR_HALL_HOLD=40;

export function isAuthoredHisorHall(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===HISOR_HALL_ROOM&&r.x===-12&&r.y===7&&r.w===4&&r.h===3&&r.footprint?.join('/')===HISOR_HALL_MASK.join('/');
}
export function hisorHallLampCount(flags:Readonly<Record<string,number>>):number {
  return HISOR_HALL_LAMPS.filter(([, ,key])=>(flags[key]??0)>0).length;
}

type Box=[number,number,number,number];
type Tread=[number,number,number];
const chambers:readonly Box[]=[
  [4,6,114,11],
  [22,4,29,5],[59,5,77,5], // arched ceiling over the first two braziers
  [103,9,114,44],[101,16,102,44],[100,35,117,44], // the dry vertical stair opens onto the lower basin
  [88,40,103,46],[87,43,95,46], // the original Golem's gallery, behind the basin's stone baffle
];
const baffle:Box[]=[[102,41,104,46],[116,41,117,42]];
const treads:Tread[]=[
  [103,112,15],[103,109,18],[105,113,21],[104,110,24],
  [105,113,27],[103,109,30],[105,113,33],[104,110,36],
  [105,113,39],[104,110,42],[97,101,41],[96,101,44],
];

function stone(archiveLink:boolean,towerLink:boolean,dungeonLink:boolean):Box[] {
  const cut=[...chambers,...(archiveLink?[[11,12,18,15] as Box]:[]),...(towerLink?[[11,1,18,5] as Box]:[]),...(dungeonLink?[[118,40,118,44] as Box]:[])];
  const out:Box[]=[];
  for(let y=1;y<3*CELL_H-1;y++){
    const row=HISOR_HALL_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!cut.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const from=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

/** Only built peers can expose the Archive floor or the independent Tower roof. The Dungeon face is installed only with its paired west threshold. */
export function makeHisorHall(archiveLink=false,towerLink=false,dungeonLink=false):RoomDef {
  const a=HISOR_HALL_LAYOUT;
  const openings:Box[]=[];
  if(archiveLink)openings.push([a.archive[0],a.archive[2],a.archive[1],a.archive[2]]);
  if(towerLink)openings.push([a.tower[0],a.tower[2],a.tower[1],a.tower[2]]);
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'crystal',x:a.crystal[0],y:a.crystal[1]},
    ...HISOR_HALL_LAMPS.map(([x,y,legacyKey])=>({
      type:'lamp',x,y,flag:HISOR_HALL_COUNT,need:HISOR_HALL_LAMPS.length,legacyKey,requiresLight:true,persist:true,
    })),
    {type:'enemy',kind:'golem',x:a.golem[0],y:a.golem[1]},
    {type:'sign',x:23,y:11,wall:true,
      text:'Встань у чаши и удерживай {light}. Если чароғ пуст, ударь по кристаллу у входа.',
      textTg:'Назди коса истода, {light}-ро нигоҳ дор. Агар чароғ холӣ бошад, ба булӯри назди даромад бизан.',
      textEn:'Stand next to a bowl and hold {light}. If the charog is empty, strike the crystal by the entrance.'},
    {type:'sign',x:100,y:11,dir:'down',wall:true,
      text:'Последняя чаша под каменным ребром. Спустись по скобам; они же ведут назад.',
      textTg:'Косаи охирин зери теғаи санг аст. Аз зинаҳои оҳанин фуро; бо онҳо баргард.',
      textEn:'The last bowl is beneath the stone rib. Take the iron treads down and back up.'},
    {type:'sign',x:106,y:41,wall:true,
      text:'Слева слышны шаги голема. У чаши стой за каменным ребром; вернуться можно по скобам.',
      textTg:'Аз чап қадами голем шунида мешавад. Назди коса пушти теғаи санг биист; аз зинаҳо баргард.',
      textEn:'The golem’s steps sound to the left. Stay behind the stone rib at the bowl and return by the treads.'},
  ];
  if(archiveLink)ents.push({type:'sign',x:10,y:11,dir:'down',wall:true,
    text:'В Архив — через решётку: удерживай {down} либо нажми {down} + {jump}.',
    textTg:'Ба Бойгонӣ аз панҷара фуро: {down}-ро нигоҳ дор ё {down} + {jump}-ро зер кун.',
    textEn:'Down through the grate to the Archive: hold {down} or press {down} + {jump}.'});
  if(towerLink)ents.push({type:'sign',x:19,y:11,dir:'up',wall:true,
    text:'Наверху Башня. Крытый люк не ведёт к книгам Архива.',
    textTg:'Боло бурҷ аст. Даричаи боло ба китобҳои Бойгонӣ намебарад.',
    textEn:'The Tower is above. The roof hatch does not lead to the Archive books.'});
  if(dungeonLink){
    const [x,t,b]=a.dungeon;
    openings.push([x,t,x,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:HISOR_HALL_DUNGEON_GATE,style:'light'});
    ents.push({type:'sign',x:116,y:44,wall:true,dir:'right',
      text:'В Подземелье пропускают три горящие чаши и свидетельство у стола в Архиве.',
      textTg:'Барои даромадан ба Зиндон се косаи фурӯзон ва шоҳидӣ назди мизи Бойгонӣ лозим аст.',
      textEn:'The Dungeon requires three burning bowls and the testimony recorded at the Archive desk.'});
  }
  const braces:Tread[]=towerLink?[[11,18,3],[11,18,6],[11,18,9]]:[];
  const grate:Tread[]=archiveLink?[[11,18,12],[11,12,14],[17,18,14]]:[];
  return build(HISOR_HALL_ROOM,'Тёмный зал',-12,7,[...HISOR_HALL_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...stone(archiveLink,towerLink,dungeonLink),...baffle],steps:[...treads,...braces,...grate],
  },ents,{
    zone:'hisor',indoor:true,dark:.69,sceneryDensity:.01,platformRating:3,puzzleRating:2,
    decorations:[
      {kind:'lantern',x:10,y:12},{kind:'lantern',x:51,y:12},{kind:'lantern',x:99,y:12},
      {kind:'lantern',x:109,y:30},{kind:'lantern',x:109,y:45},
    ],
    note:'Две чаши на верхнем настиле, третья — под каменным ребром. Все три хранят отдельный свет.',
  });
}
