import { build } from './expedition-build';
import type { RoomDef } from './room';

export const MILL_DRIVE_ROOM='v_mill_drive';
export const MILL_DRIVE_BRAKE='mill_brake';
export const MILL_DRIVE_RETURN='mill_return';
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

export function makeMillDrive():RoomDef {
  const a=MILL_DRIVE_LAYOUT,[sx,st,sb]=a.shaft;
  return build(MILL_DRIVE_ROOM,'Привод колеса',0,-18,footprint,{
    piers:[],sealBoundaries:true,
    blocks:[
      [1,1,13,5],[14,1,23,4],[24,1,38,2],[39,1,58,3],[59,1,91,4],
      [92,1,115,5],[115,1,118,16],
      ...a.floors.map(([l,r,f]):[number,number,number,number]=>[l,f,r,l>=60&&r<90?32:16]),
    ],
    openings:[[sx,st,sx,sb]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'millDrive',x:a.mechanism[0],y:a.mechanism[1],authoredDrive:true},
    {type:'millBrake',x:a.brake[0],y:a.brake[1],needsClutch:true},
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
      text:'Станция мешков. Тяга ещё не заведена, нижний спуск заложен камнем.',
      textTg:'Ҷойи халтаҳо. Фишанг ҳанӯз омода нест; роҳи поён сангбанд аст.',
      textEn:'Sack station. The linkage is not set, and the lower chute is blocked by stone.'},
    {type:'sign',x:72,y:28,wall:true,afterFlag:MILL_DRIVE_RETURN,
      text:'Тяга заведена. Нижний спуск всё ещё закрыт камнем; назад по ступеням.',
      textTg:'Фишанг омода аст. Роҳи поён ҳанӯз сангбанд аст; аз зинаҳо баргард.',
      textEn:'Linkage set. The lower chute is still blocked; take the steps back.'},
    {type:'sign',x:110,y:10,wall:true,
      text:'Кромка сушильни за кладкой. Восточного выхода нет.',
      textTg:'Хушкхона паси девори сангист. Ба шарқ роҳ нест.',
      textEn:'The drying gallery is beyond the masonry. There is no eastern exit.'},
  ],{
    zone:'varzob',indoor:true,dark:.24,sceneryDensity:0,platformRating:4,puzzleRating:2,
    decorations:[{kind:'lantern',x:8,y:11},{kind:'lantern',x:30,y:11},{kind:'lantern',x:55,y:10},{kind:'lantern',x:73,y:29},{kind:'lantern',x:108,y:11}],
    note:'Стопор большого колеса и тяга погрузки. Западный выход в Шахту открыт; кладка с востока и под погрузкой остаётся закрытой.',
  });
}
