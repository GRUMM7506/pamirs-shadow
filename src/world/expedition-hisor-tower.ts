import { HISOR_WATCH_CHANGE_KEPT } from './expedition-hisor-watch-change';
import { build } from './expedition-build';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_TOWER_ROOM='h_tower';
// Empty ownership is not a hollow corridor: the four former solid modules
// stay sentinel masonry. The real signal pocket is in the surviving crown.
export const HISOR_TOWER_MASK=['0001100','1111111','1010000','1000000'] as const;
export const HISOR_TOWER_SECRET='secret:h_tower:24,9';
export const HISOR_TOWER_COIN='coins:h_tower:24,6';
export const HISOR_TOWER_LETTER='let_astronom';
export const TOWER_SIGNAL={
  platform:{x:96,y:25,w:4,dx:0,dy:-10,period:240,suspended:true,towerSignal:true},
  shaft:[93,8,103,18],pocket:[104,9,112,12],floor:13,
  coin:[110,12],key:'coins:h_tower:signal_pocket',amount:30,note:[108,12],
} as const;
/** All three descriptors are authored once, together. Keep their identities
 * separate from the old Tower stash and reject missing or duplicate actors. */
export const TOWER_SIGNAL_ENTS={
  basket:{type:'platform',...TOWER_SIGNAL.platform},
  purse:{type:'coins',x:TOWER_SIGNAL.coin[0],y:TOWER_SIGNAL.coin[1],key:TOWER_SIGNAL.key,amount:TOWER_SIGNAL.amount,purse:true,concealed:true},
  note:{type:'sign',x:TOWER_SIGNAL.note[0],y:TOWER_SIGNAL.note[1],wall:true,towerSignalInside:true,
    text:'«Если на стене поднимут белое полотнище, дай ответ отсюда. Жалованье оставил тебе под чашей».',
    textTg:'«Агар дар девор парчами сафедро боло баранд, аз ин ҷо ҷавоб деҳ. Муздатро зери коса гузоштам».',
    textEn:'"If they raise the white cloth on the wall, answer from here. I left your pay beneath the bowl."'},
} as const;
export type TowerSignalRole=keyof typeof TOWER_SIGNAL_ENTS;
/** Recognize malformed descriptors too, so stripping a marker or changing a
 * key at a reserved position cannot fall through to ordinary entity spawning. */
export function towerSignalRole(r:RoomDef|undefined,e:EntDef):TowerSignalRole|null{
  const authored=!!r&&r.id===HISOR_TOWER_ROOM&&isAuthoredHisorTower(r),at=(d:{type:string;x:number;y:number})=>authored&&e.type===d.type&&e.x===d.x&&e.y===d.y;
  if(e.towerSignal===true||at(TOWER_SIGNAL_ENTS.basket))return 'basket';
  if(e.key===TOWER_SIGNAL.key||at(TOWER_SIGNAL_ENTS.purse))return 'purse';
  if(e.towerSignalInside===true||at(TOWER_SIGNAL_ENTS.note))return 'note';
  return null;
}
export function towerSignalDescriptor(e:EntDef,role:TowerSignalRole):boolean{
  const expected=TOWER_SIGNAL_ENTS[role];
  return Object.keys(e).length===Object.keys(expected).length&&Object.entries(expected).every(([k,v])=>e[k]===v);
}
/** New optional entities must never appear on a Classic/editor-custom Tower skin. */
export function towerSignalMounted(r:RoomDef):boolean {
  if(!isAuthoredHisorTower(r))return false;
  const [l,t,rr,b]=TOWER_SIGNAL.shaft,[pl,pt,pr,pb]=TOWER_SIGNAL.pocket;
  for(const [a,u,z,v] of [[l,t,rr,b],[pl,pt,pr,pb]])
    for(let y=u;y<=v;y++)for(let x=a;x<=z;x++)if(r.rows[y]?.[x]!=='.')return false;
  for(let x=pl;x<=pr;x++)if(r.rows[TOWER_SIGNAL.floor]?.[x]!=='#')return false;
  for(let x=TOWER_SIGNAL.platform.x;x<TOWER_SIGNAL.platform.x+TOWER_SIGNAL.platform.w;x++)
    for(let y=TOWER_SIGNAL.platform.y+TOWER_SIGNAL.platform.dy-2;y<=27;y++)if(r.rows[y]?.[x]!=='.')return false;
  const roles=['basket','purse','note'] as const;
  return roles.every(role=>{
    const matches=r.ents?.filter(e=>towerSignalRole(r,e)===role)??[];
    return matches.length===1&&towerSignalDescriptor(matches[0]!,role);
  });
}

export const HISOR_TOWER_LAYOUT={
  wall:[209,23,27],well:[0,23,27],hall:[73,76,50],basin:[43,46,0],ledger:[13,16,67],
  start:[205,27],guard:[24,27],seal:[3,26,27],sealTrace:[1,27],letter:[67,45],purse:[70,45],
  lookout:[132,15],
  upperBraces:[[145,149,25],[141,147,22],[136,145,19],[128,138,16]],
  lowerBraces:[[79,84,28],[79,84,31],[79,84,34],[79,84,37],[79,84,40],[79,84,43]],
  ledgerBraces:[[13,17,28],[13,17,31],[13,17,34],[13,17,37],[13,17,40],[13,17,43],[13,17,46],
    [13,17,49],[13,17,52],[13,17,55],[13,17,58],[13,17,61],[13,17,64]],
} as const;

export function isAuthoredHisorTower(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===HISOR_TOWER_ROOM&&r.x===-14&&r.y===4&&r.w===7&&r.h===4&&r.footprint?.join('/')===HISOR_TOWER_MASK.join('/');
}

/** Exact story recess only: never treat another room or a different skin as this seal. */
export function hisorTowerStorySeal(r:RoomDef):boolean {
  const [x,top,bottom]=HISOR_TOWER_LAYOUT.seal;
  return isAuthoredHisorTower(r)&&r.rows[top]?.[x]==='%'&&r.rows[bottom]?.[x]==='%';
}

type Box=[number,number,number,number];
type Tread=[number,number,number];
const chambers:readonly Box[]=[
  [1,25,2,27],[3,23,20,27],[17,19,48,27],[43,23,78,27],
  [75,19,116,27],[111,23,158,27],[156,21,183,27],
  [179,24,182,30],[184,21,208,27],
  [126,12,143,15],[132,12,148,21],[138,17,151,25],
  [77,28,86,44],[75,42,86,45],
];
const lintels:readonly Box[]=[
  [3,23,6,24],[3,25,3,25],[17,19,18,21],[24,19,27,20],[42,19,48,21],
  [77,19,83,21],[84,19,89,20],[112,19,116,22],[156,21,160,22],
  [184,21,187,21],[202,21,206,22],
  [126,12,127,13],[146,12,148,15],[147,16,148,17],[77,28,78,28],[85,28,86,28],
];
function masonry(ledgerLink:boolean,hallLink:boolean,signalPocket:boolean):Box[] {
  const out:Box[]=[],voids=[...chambers,...(signalPocket?[[...TOWER_SIGNAL.shaft],[...TOWER_SIGNAL.pocket]] as Box[]:[]),...(ledgerLink?[[13,28,17,66] as Box]:[]),...(hallLink?[[79,44,85,49] as Box,[73,46,78,49] as Box]:[])];
  for(let y=1;y<4*CELL_H-1;y++){
    const row=HISOR_TOWER_MASK[Math.floor(y/CELL_H)]!;
    const hard=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<7*CELL_W-1;){
      if(!hard(x)){x++;continue;}
      const from=x++;
      while(x<7*CELL_W-1&&hard(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

export function makeHisorTower(wallLink=false,ledgerLink=false,hallLink=false,signalPocket=true):RoomDef {
  const a=HISOR_TOWER_LAYOUT,[x,t,b]=a.wall;
  const openings:Box[]=wallLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'enemy',kind:'knight',x:a.guard[0],y:a.guard[1],patrol:4},
    // Native breakable facing east, a shallow inscription recess, backed by an intact boundary.
    // No route/extra flag is granted before the Well is also authored.
    {type:'seal',x:a.seal[0],y:a.seal[1],w:1,h:2,side:'right'},
    {type:'secret',x:64,y:44,w:13,h:2,key:HISOR_TOWER_SECRET},
    {type:'qitem',x:a.letter[0],y:a.letter[1],id:HISOR_TOWER_LETTER,concealed:true},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:HISOR_TOWER_COIN,amount:5,purse:true},
    {type:'sign',x:8,y:27,wall:true,
      text:'Западную плиту подогнали отдельно от кладки.',
      textTg:'Лавҳаи ғарбиро ҷудо аз сангчинӣ ҷо кардаанд.',
      textEn:'The west slab was fitted separately from the masonry.'},
    {type:'sign',x:a.sealTrace[0],y:a.sealTrace[1],wall:true,towerInside:true,
      text:'«Воды больше не слышно. Проход засыпан». У зарубки оставили место для отметки сменщика.',
      textTg:'«Овози об дигар намеояд. Роҳ зери санг монд». Канори хат барои нишони посбони навбатӣ ҷой мондааст.',
      textEn:'"You can no longer hear the water. The passage is filled." Beside the notch is room for the next watchkeeper to leave a mark.'},
    {type:'sign',x:34,y:27,wall:true,
      text:'Рыцарь задерживает клинок над плечом перед выпадом. Дай ему взмахнуть и пройди мимо; драться необязательно.',
      textTg:'Савора пеш аз ҳамла теғро болои китф нигоҳ медорад. Бигузор зарба занад ва аз паҳлӯ гузар; ҷанг шарт нест.',
      textEn:'The knight pauses with his blade above his shoulder before lunging. Let him swing, then go past. You do not have to fight.'},
    {type:'sign',x:a.lookout[0],y:a.lookout[1],wall:true,
      text:hallLink?'У бойницы сменщик выцарапал две черты. На стену возвращайся по галерее вправо.':'У бойницы сменщик выцарапал две черты. Нижние решётки стоят в камне. К стене возвращайся по галерее вправо.',
      textTg:hallLink?'Назди тиркаш ивазкунандаи навбат ду хат кандааст. Аз долон ба рост, сӯи Девор баргард.':'Назди тиркаш ивазкунандаи навбат ду хат кандааст. Панҷараҳои поён дар санг бастаанд. Аз долон ба рост, сӯи девор баргард.',
      textEn:hallLink?'The relief scratched two marks at the arrow slit. Return to the wall via the east gallery.':'The relief scratched two marks at the arrow slit. The lower grilles are packed with stone. Return to the wall via the east gallery.'},
  ];
  if(wallLink)ents.push({type:'sign',x:198,y:27,dir:'right',wall:true,
    text:'Крепостная стена справа. На нижней ступени можно развернуться и подняться обратно.',
    textTg:'Девори қалъа аз рост аст. Дар зинаи поёнӣ гашта, боз боло баромадан мумкин.',
    textEn:'The Fortress Wall is right. Turn around at the lower step and climb back up if needed.'});
  if(ledgerLink){
    const [l,r,y]=a.ledger;
    openings.push([l,y,r,y]);
    ents.push({type:'gate',x:l,y,w:r-l+1,h:1,flag:HISOR_WATCH_CHANGE_KEPT,style:'shutter'});
    ents.push({type:'sign',x:18,y:27,wall:true,dir:'down',
      text:'Архив под настилами. Задержи {down} или нажми {down} + {jump}. По тем же ступеням вернёшься.',
      textTg:'Бойгонӣ зери тахтаҳост. {down}-ро нигоҳ дор ё {down} + {jump} зер кун. Аз ҳамон зинаҳо баргард.',
      textEn:'The Archive is below these treads. Hold {down} or press {down} + {jump}. Return by the same steps.'});
  }
  if(hallLink){
    const [l,r,y]=a.hall;
    openings.push([l,y,r,y]);
    ents.push({type:'sign',x:83,y:42,dir:'down',wall:true,
      text:'Тёмный зал внизу: спустись с нижней скобы, затем через решётку слева. К Архиву отсюда не спуститься.',
      textTg:'Толори торик поён аст: аз зинаи поёнӣ ва баъд аз панҷараи чап фуро. Аз ин ҷо ба Бойгонӣ намефуроянд.',
      textEn:'Dark Hall is below. Drop from the lowest tread, then through the grate on the left. This is not the Archive hatch.'});
  }
  if(signalPocket)ents.push({...TOWER_SIGNAL_ENTS.basket},{...TOWER_SIGNAL_ENTS.purse},{...TOWER_SIGNAL_ENTS.note});
  const def=build(HISOR_TOWER_ROOM,'Башня',-14,4,[...HISOR_TOWER_MASK],{
    piers:[],sealBoundaries:true,openings,
    blocks:[...masonry(ledgerLink,hallLink,signalPocket),...lintels],
    steps:[...a.upperBraces,...a.lowerBraces,...(ledgerLink?a.ledgerBraces:[]),...(hallLink?[[73,84,46],[73,80,49]] as const:[])].map(t=>[...t] as Tread),
    pockets:[[77,43,78,45],[74,44,76,45],[66,43,73,45],[64,44,65,45]],
  },ents,{
    zone:'hisor',indoor:false,dark:.26,sceneryDensity:.014,platformRating:4,puzzleRating:2,
    decorations:[{kind:'lantern',x:116,y:28},{kind:'lantern',x:168,y:28},{kind:'lantern',x:194,y:28}],
    note:'Бойница над сухой галереей и след смены у западной плиты. Крепостная стена с востока.',
  });
  for(let y=a.seal[1];y<=a.seal[2];y++){
    const row=def.rows[y]!;
    def.rows[y]=row.slice(0,a.seal[0])+'%'+row.slice(a.seal[0]+1);
  }
  return def;
}
