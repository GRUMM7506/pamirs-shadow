import { LAKE_HORN_GATE, LAKE_HORN_LAYOUT as H } from './lake-horn-route';
import { build } from './expedition-build';
import { FLUME_LAYOUT as F,FLUME_WHEEL_GATE } from './flume-route';
import { UPPER_PIER_NET, UPPER_PIER_ROOM, upperPierCheckpoint } from './expedition-upper-pier';
import type { EntDef, RoomDef } from './room';

export const CLOUD_WHEEL_ROOM = 'l_wheel';
// Four closed tail cells under the drive are sentinel rock, not allocated space.
export const CLOUD_WHEEL_MASK = ['11111','10000','10000','10000','11100','10000','10000','10000'] as const;
export const CLOUD_WHEEL_ROOF_GATE = 'all:ab:wall,ab:swim';
export const CLOUD_WHEEL_LAYOUT = {
  beach:[0,125,129],
  roof:[149,6,10],
  futureHorn:[0,23,27],
  futureFlume:F.wheel.wheel,
  start:[5,129],
  lift:{x:11,width:7,low:130,high:11,period:792},
  basinFloor:133,
} as const;

export function isAuthoredCloudWheel(def: Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>): boolean {
  return def.id === CLOUD_WHEEL_ROOM && def.x === -6 && def.y === -22 && def.w === 5 && def.h === 8 &&
    def.footprint?.join('/') === CLOUD_WHEEL_MASK.join('/');
}

export function cloudWheelCheckpoint(save: Parameters<typeof upperPierCheckpoint>[0]): string {
  const upstream=upperPierCheckpoint(save);
  return upstream === UPPER_PIER_ROOM && (save.flags[UPPER_PIER_NET] ?? 0)>0
    ? CLOUD_WHEEL_ROOM : upstream;
}

type Box=[number,number,number,number];
const l=CLOUD_WHEEL_LAYOUT;

export function makeCloudWheel(beachLinked:boolean,roofLinked:boolean,flumeLink=false,hornLink=false): RoomDef {
  const [bx,bt,bb]=l.beach, [rx,rt,rb]=l.roof;
  const m=l.lift;
  const openings:Box[]=[
    [1,123,23,129],[8,6,21,132],
    [8,5,42,10],[40,5,53,15],[50,5,83,10],
    [83,5,96,15],[93,5,roofLinked?148:108,10],
  ];
  const ents:EntDef[]=[
    {type:'start',x:l.start[0],y:l.start[1]},
    {type:'platform',x:m.x,y:m.low,w:m.width,dy:m.high-m.low,period:m.period,suspended:true},
    {type:'sign',x:7,y:129,wall:true,
      text:'Дождись клети у нижней риски. Колесо поднимет её к сухому приводу. Промах ловит каменное дно.',
      textTg:'Назди нишони поён қафасро интизор шав. Чарх онро ба гардонандаи хушк мебарад. Агар нарасӣ, қаъри сангин медорад.',
      textEn:'Wait for the cage at the lower mark. The wheel carries it up to the dry drive. The stone below catches a miss.'},
    {type:'sign',x:22,y:10,wall:true,
      text:'С верхней риски прыгни вправо на сухой настил. Назад — с этой полки на клеть, пока она не ушла вниз.',
      textTg:'Аз нишони боло ба тахтаҳои хушки рост ҷаҳ. Дар бозгашт пеш аз поён рафтани қафас аз ҳамин раф ба он гузар.',
      textEn:'Jump right from the top mark onto the dry dock. To return, board the cage from this ledge before it lowers.'},
    {type:'sign',x:102,y:10,wall:true,
      text:roofLinked?'Ход над жерновами справа. Для перехода нужны Плавание и Цепкие руки. К клети — налево.':'Привод балки гудит под камнем. К клети возвращайся налево.',
      textTg:roofLinked?'Роҳи болои сангҳои осиёб аз рост аст. Барои гузаштан Шиноварӣ ва Дастҳои часпанда лозиманд. Ба қафас аз чап баргард.':'Гардонанда зери санг садо медиҳад. Ба қафас аз чап баргард.',
      textEn:roofLinked?'The Mill Roof is right. Crossing requires Swimming and Wall Grip. Left returns to the cage.':'The drive hums behind the rock. Head left to return to the cage.'},
  ];
  if(hornLink){
    const [x,t,b]=H.wheel;
    openings.push([x,t,7,b]);
    ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:LAKE_HORN_GATE,style:'shutter'});
  }
  if (beachLinked) {
    openings.push([bx,bt,bx,bb]);
    ents.push({type:'gate',x:bx,y:bt,w:1,h:bb-bt+1,style:'shutter',flag:UPPER_PIER_NET});
  }
  if (roofLinked) {
    openings.push([rx,rt,rx,rb]);
    ents.push({type:'gate',x:rx,y:rt,w:1,h:rb-rt+1,style:'shutter',flag:CLOUD_WHEEL_ROOF_GATE});
  }
  if(flumeLink){
    const [l,r,y]=F.wheel.wheel;
    for(const [a,b,f] of F.wheelBanks)openings.push([a,73,b,f-1]);
    openings.push([l,77,r,83],[l,y,r,y]);
    ents.push({type:'flumeDrive',x:F.drive[0],y:F.drive[1]},
      {type:'gate',x:l,y,w:r-l+1,h:1,flag:FLUME_WHEEL_GATE,style:'shutter'});
  }
  const room=build(CLOUD_WHEEL_ROOM,'Колесо облаков',-6,-22,[...CLOUD_WHEEL_MASK],{
    // Keep every inactive branch filled. The entire west shaft has a
    // permanent dry catch, independently of the native suspended cage.
    sealBoundaries:true,piers:[[1,148,1]],openings,
  },ents,{zone:'lake',indoor:true,dark:.35,sceneryDensity:.013,platformRating:4,
    note:'Колесо поднимает сухую клеть. Каменное дно под клетями и перемычками позволяет повторить прыжок.'});
  const treads:readonly [number,number,number][]=[
    ...(hornLink?[[...H.wheelShoulder]] as [number,number,number][]:[]),
    [8,10,130],[18,21,130],[8,10,131],[18,21,131], // dry catch returns to bottom dock
    [8,10,11],[18,21,11], // flush upper dock shoulders: the cage occupies x11..17
    [42,47,13],[84,89,13], // rough lower ties for misses under the drive
    [49,53,11],[89,95,11], // visible upper bars, not decoration-only footing
    // This shoulder is outside the original cage (x11..17). An ordinary
    // step never drops from its top dock; the deliberate fall is caught.
    ...(flumeLink?[[...F.wheelCatch],[...F.wheelTread]] as [number,number,number][]:[]),
  ];
  for (const [x,yEnd,row] of treads) {
    const line=room.rows[row]!;
    room.rows[row]=line.slice(0,x)+'='.repeat(yEnd-x+1)+line.slice(yEnd+1);
  }
  return room;
}
