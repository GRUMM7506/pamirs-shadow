import { LOW_EAGLE_GATE,LOW_LAYOUT } from './low-route';
import { build } from './expedition-build';
import type { RoomDef } from './room';

export const EAGLE_NEST_ROOM='v_eagle';
export const EAGLE_NEST_WALL='ab:wall';
export const EAGLE_NEST_COINS='coins:v_eagle:24,9';
export const EAGLE_NEST_PURSE='coins:v_eagle:24,14';
export const EAGLE_NEST_SECRET='secret:v_eagle:21,13';
export const EAGLE_NEST_LAYOUT={
  ledge:[12,17,50], crags:[0,23,27], hatchDeck:[12,17,46], raisedShutter:49,
  lowerTreads:[[12,18,43],[11,17,40],[13,19,37],[11,17,34],[12,18,31],[10,21,28]],
  upperTreads:[[13,20,25],[14,21,22],[13,20,19],[14,21,16],[13,20,13],[14,23,10]],
  eagle:[55,5], wait:[38,10], hunt:[45,69,8], flag:[75,9],
  coins:[78,9], purse:[86,9],
} as const;

const footprint=['111','100','100'];
type Box=[number,number,number,number];
const air:Box[]=[
  [1,23,8,27],[9,20,23,27],[10,28,19,49],[11,7,22,27],
  [20,7,39,9],[40,7,51,11],[52,4,59,12],[60,4,67,11],[68,5,81,9],
];
export const EAGLE_LOW_TREADS = [[13,16,3],[13,16,6],[13,16,8]] as const;
function cliffStone(lowLink:boolean):Box[] {
  const boxes:Box[]=[];
  for(let y=1;y<50;y++){
    const fill=(x:number)=>footprint[Math.floor(y/17)]?.[Math.floor(x/30)]==='1'&&
      !air.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)&&
      !(lowLink&&x>=13&&x<=16&&y<=6);
    for(let x=1;x<89;){
      if(!fill(x)){x++;continue;}
      const l=x++;
      while(x<89&&fill(x))x++;
      boxes.push([l,y,x-1,y]);
    }
  }
  return boxes;
}

export function isAuthoredEagleNest(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===EAGLE_NEST_ROOM&&r.x===7&&r.y===-8&&r.w===3&&r.h===3&&r.footprint?.join('/')==='111/100/100';
}

export function makeEagleNest(lowLink=false):RoomDef {
  const a=EAGLE_NEST_LAYOUT,[l,r,y]=a.ledge,[x,t,b]=a.crags,[ll,lr,ly]=LOW_LAYOUT.eagle.eagle;
  return build(EAGLE_NEST_ROOM,'Гнездо',7,-8,footprint,{
    piers:[],sealBoundaries:true,
    // Recess the shut grille by a tile: the no-Wall landing then sits
    // three, not four, tiles below the return board. No player is trapped.
    blocks:[...cliffStone(lowLink),[10,a.raisedShutter,11,a.raisedShutter],[18,a.raisedShutter,19,a.raisedShutter]],
    steps:[...a.lowerTreads.map(([l,r,f]):[number,number,number]=>[l,r,f]),
      ...a.upperTreads.map(([l,r,f]):[number,number,number]=>[l,r,f]),[...a.hatchDeck],
      ...(lowLink?EAGLE_LOW_TREADS.map(([l,r,f]):[number,number,number]=>[l,r,f]):[])],
    openings:[[l,y,r,y],[x,t,x,b],...(lowLink?[[ll,ly,lr,ly] as Box]:[])],
    pockets:[[82,8,87,9]],
  },[
    {type:'start',x:6,y:27},
    ...(lowLink?[{type:'gate',x:ll,y:ly,w:lr-ll+1,h:1,flag:LOW_EAGLE_GATE,style:'shutter'}]:[]),
    {type:'gate',x:l,y:a.raisedShutter,w:r-l+1,h:1,flag:EAGLE_NEST_WALL,style:'shutter'},
    {type:'enemy',kind:'eagle',x:a.eagle[0],y:a.eagle[1]},
    {type:'flagspot',x:a.flag[0],y:a.flag[1],id:'eagle',silentWithoutQuest:true},
    {type:'coins',x:a.coins[0],y:a.coins[1],amount:5,purse:true,key:EAGLE_NEST_COINS},
    {type:'secret',x:85,y:8,w:3,h:2,key:EAGLE_NEST_SECRET,concealSense:true},
    {type:'coins',x:a.purse[0],y:a.purse[1],amount:30,purse:true,key:EAGLE_NEST_PURSE},
    {type:'sign',x:5,y:27,dir:'left',wall:true,
      text:'Орлиные скалы на западе. Вверх по скобам поднимаются к обзорному выступу.',
      textTg:'Сангҳои Уқоб аз ғарб. Аз чангакҳо ба рафи дидгоҳ мебароянд.',
      textEn:'The Eagle Crags are west. The braces lead up to the lookout.'},
    {type:'sign',x:16,y:45,dir:'down',wall:true,
      text:'Нижний люк ведёт на Карниз. Без Цепких рук его не удержать; к Скалам можно уйти поверху.',
      textTg:'Даричаи поён ба раф мебарад. Бе Дастони часпанда он намекушояд; ба Сангҳо аз боло баргард.',
      textEn:'The lower hatch leads to the Ledge. It needs Wall Grip; the Crags are still reachable above.'},
    {type:'sign',x:38,y:9,wall:true,
      text:'Под ребром тихо. Перед броском беркут кричит и складывает крылья.',
      textTg:'Зери раф ором аст. Пеш аз ҳамла уқоб фарёд мезанад ва болҳояшро қат мекунад.',
      textEn:'It is quiet under the rib. The eagle cries and folds its wings before diving.'},
    {type:'sign',x:73,y:9,wall:true,
      text:'С этого выступа виден обратный путь к скобам.',
      textTg:'Аз ин раф роҳи бозгашт ба чангакҳо намоён аст.',
      textEn:'The route back to the braces is visible from this ledge.'},
  ],{
    zone:'varzob',indoor:false,dark:.16,sceneryDensity:0,platformRating:6,
    decorations:[{kind:'rock',x:5,y:28},{kind:'cairn',x:35,y:10},{kind:'rock',x:72,y:10}],
    note:'Два сухих входа, открытый выступ беркута и обратные скобы. Верхняя скала закрыта.',
  });
}
