import { build } from './expedition-build';
import { MILL_COUNTERWEIGHT_CLUTCH } from './expedition-mill-counterweight';
import type { RoomDef } from './room';

export const MILL_DRIVE_ROOM='v_mill_drive';
export const MILL_DRIVE_BRAKE='mill_brake';
export const MILL_DRIVE_RETURN='mill_return';
export const MILL_DRIVE_DRYING_GATE='all:'+MILL_COUNTERWEIGHT_CLUTCH+','+MILL_DRIVE_BRAKE;
export function millDriveDryingReady(flags:Readonly<Record<string,number>>):boolean {
  return (flags[MILL_COUNTERWEIGHT_CLUTCH]??0)>0&&(flags[MILL_DRIVE_BRAKE]??0)>0;
}
export const MILL_DRIVE_LAYOUT={
  shaft:[0,6,10], start:[5,10], mechanism:[32,4], brake:[31,10], release:[75,28],
  drying:[119,6,10], chute:[73,76,33],
  floors:[
    [1,14,11],[15,24,13],[25,38,11],[39,59,10],
    [60,61,13],[62,63,16],[64,65,19],[66,67,22],[68,69,25],[70,71,27],
    [72,77,29],[78,79,27],[80,81,24],[82,83,21],[84,85,18],[86,87,15],[88,89,12],
    [90,101,10],[102,114,11],
  ],
} as const;
const footprint=['1111','0010'];

export function isAuthoredMillDrive(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===MILL_DRIVE_ROOM&&r.x===0&&r.y===-18&&r.w===4&&r.h===2&&r.footprint?.join('/')==='1111/0010';
}

export function makeMillDrive(gallery=false,bagChute=false):RoomDef {
  const a=MILL_DRIVE_LAYOUT,[sx,st,sb]=a.shaft,[gx,gt,gb]=a.drying,[bl,br,by]=a.chute;
  const floors=a.floors.flatMap(([l,r,f]):[number,number,number,number][]=>{
    const bottom=l>=60&&r<90?32:16;
    return bagChute&&l<=bl&&r>=br&&f===29?[[l,f,bl-1,bottom],[br+1,f,r,bottom]]:[[l,f,r,bottom]];
  });
  return build(MILL_DRIVE_ROOM,'Привод колеса',0,-18,footprint,{
    piers:[],sealBoundaries:true,
    blocks:[
      [1,1,13,5],[14,1,23,4],[24,1,38,2],[39,1,58,3],[59,1,91,4],
      [92,1,118,5], ...(gallery?[[115,11,118,16] as [number,number,number,number]]:[[115,1,118,16] as [number,number,number,number]]),
      ...floors,
    ],
    steps:bagChute?[[bl,br,29]]:[],
    openings:[[sx,st,sx,sb],...(gallery?[[gx,gt,gx,gb] as [number,number,number,number]]:[]),
      ...(bagChute?[[bl,by,br,by] as [number,number,number,number]]:[])],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'millDrive',x:a.mechanism[0],y:a.mechanism[1],authoredDrive:true},
    {type:'millBrake',x:a.brake[0],y:a.brake[1],needsClutch:true},
    ...(gallery?[{type:'gate',x:gx,y:gt,h:5,flag:MILL_DRIVE_DRYING_GATE,style:'bars'}]:[]),
    {type:'lever',x:a.release[0],y:a.release[1],flag:MILL_DRIVE_RETURN,millPrep:true},
    {type:'sign',x:5,y:10,dir:'left',wall:true,
      text:'Назад — Шахта противовеса. Здесь рабочий ход под большим колесом.',
      textTg:'Ба қафо — нақби борсанг. Ин роҳ аз зери чархи калон мегузарад.',
      textEn:'The Counterweight Shaft is back this way. The work passage runs beneath the big wheel.'},
    {type:'sign',x:28,y:10,wall:true,unlessFlag:MILL_DRIVE_BRAKE,
      text:'У стопора вмятина сверху. Без натянутого ремня колесо не провернуть.',
      textTg:'Болои боздор фурӯрафтааст. Бе тасмаи кашида чарх намегардад.',
      textEn:'The chock is dented on top. The wheel will not turn with a slack belt.'},
    {type:'sign',x:72,y:28,wall:true,unlessFlag:MILL_DRIVE_RETURN,
      text:bagChute?'Под досками мешочный спуск. Западная решётка внизу связана с этой тягой.':
        'Станция мешков. Тяга ещё не заведена, нижний спуск заложен камнем.',
      textTg:bagChute?'Зери тахтаҳо новаи халтаҳост. Панҷараи ғарбӣ дар поён ба ин фишанг пайваст аст.':
        'Ҷойи халтаҳо. Фишанг ҳанӯз омода нест; роҳи поён сангбанд аст.',
      textEn:bagChute?'The sack chute is below the boards. This linkage works the western grille below.':
        'Sack station. The linkage is not set, and the lower chute is blocked by stone.'},
    {type:'sign',x:72,y:28,wall:true,afterFlag:MILL_DRIVE_RETURN,
      text:bagChute?'Доски над спуском пропускают вниз. Решётка внизу открыта; можно вернуться к Лотку.':
        'Тяга заведена. Нижний спуск всё ещё закрыт камнем; назад по ступеням.',
      textTg:bagChute?'Аз байни тахтаҳо ба поён фаро. Панҷараи поён боз аст; ба нова баргаштан мумкин.':
        'Фишанг омода аст. Роҳи поён ҳанӯз сангбанд аст; аз зинаҳо баргард.',
      textEn:bagChute?'The boards let you drop into the chute. Its open grille leads back to the Sluice.':
        'Linkage set. The lower chute is still blocked; take the steps back.'},
    {type:'sign',x:110,y:10,wall:true,
      text:gallery?'За решёткой сушат зерно. Тяга решётки идёт от колеса.':'Кромка сушильни за кладкой. Восточного выхода нет.',
      textTg:gallery?'Паси панҷара ғалла хушк мешавад. Панҷара ба чарх пайваст аст.':'Хушкхона паси девори сангист. Ба шарқ роҳ нест.',
      textEn:gallery?'Grain dries beyond the grille. The grille linkage runs from the wheel.':'The drying gallery is beyond the masonry. There is no eastern exit.'},
  ],{
    zone:'varzob',indoor:true,dark:.24,sceneryDensity:0,platformRating:4,puzzleRating:2,
    decorations:[{kind:'lantern',x:8,y:11},{kind:'lantern',x:30,y:11},{kind:'lantern',x:55,y:10},{kind:'lantern',x:73,y:29},{kind:'lantern',x:108,y:11}],
    note:bagChute?'Привод поднимает восточную решётку. Нижние доски ведут к мешочному жёлобу, западный проход — в Шахту.'
      :gallery?'Механика колеса поднимает восточную решётку. Западный выход в Шахту открыт; под погрузкой спуск ещё заложен.'
      :'Стопор большого колеса и тяга погрузки. Западный выход в Шахту открыт; кладка с востока и под погрузкой остаётся закрытой.',
  });
}
