import { build } from './expedition-build';
import { isAuthoredMillDrive,MILL_DRIVE_LAYOUT,MILL_DRIVE_RETURN } from './expedition-mill-drive';
import { isAuthoredMillSluice,MILL_SLUICE_LAYOUT } from './expedition-mill-sluice';
import type { RoomDef } from './room';

export const MILL_BAG_CHUTE_ROOM='v_mill_bag_chute';
export const MILL_BAG_CHUTE_LAYOUT={
  drive:[43,46,0], sluice:[0,40,44], start:[44,2],
  loading:[42,49,3], lower:[1,2,45],
  spans:[
    [1,2,45],[3,5,42],[6,8,39],[9,11,36],[12,14,33],[15,17,30],
    [18,20,27],[21,23,24],[24,26,21],[27,29,18],[30,32,15],
    [33,35,12],[36,38,9],[39,41,6],[42,49,3],
  ],
} as const;
const footprint=['11','10','10'];

export function isAuthoredMillBagChute(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===MILL_BAG_CHUTE_ROOM&&r.x===1&&r.y===-16&&r.w===2&&r.h===3&&r.footprint?.join('/')==='11/10/10';
}

export function millBagChuteLinked(d:RoomDef|undefined,b:RoomDef|undefined,s:RoomDef|undefined):boolean {
  if(!d||!b||!s||!isAuthoredMillDrive(d)||!isAuthoredMillBagChute(b)||!isAuthoredMillSluice(s))return false;
  const [dl,dr,dy]=MILL_DRIVE_LAYOUT.chute,[bl,br,by]=MILL_BAG_CHUTE_LAYOUT.drive;
  const [sx,st,sb]=MILL_SLUICE_LAYOUT.bagChute,[bx,bt,bb]=MILL_BAG_CHUTE_LAYOUT.sluice;
  return d.rows[dy]?.slice(dl,dr+1)==='....'&&b.rows[by]?.slice(bl,br+1)==='....'&&
    Array.from({length:sb-st+1},(_,i)=>s.rows[st+i]?.[sx]==='.'&&b.rows[bt+i]?.[bx]==='.').every(Boolean)&&
    bb-bt===sb-st&&[s,b].every((r,i)=>r.ents?.some(e=>e.type==='gate'&&e.flag===MILL_DRIVE_RETURN&&
      e.x===(i?bx:sx)&&e.y===(i?bt:st)&&e.h===5));
}

type Box=[number,number,number,number];
export function makeMillBagChute():RoomDef {
  const a=MILL_BAG_CHUTE_LAYOUT,[x,t,b]=a.sluice,[l,r,y]=a.drive;
  return build(MILL_BAG_CHUTE_ROOM,'Мешочный спуск',1,-16,footprint,{
    piers:[],sealBoundaries:true,
    blocks:[
      [50,1,58,16],
      ...a.spans.map(([l,r,f]):Box=>[l,f,r,r<30?49:16]),
      ...a.spans.filter(([, ,f])=>f>=9).map(([l,r,f]):Box=>[l,1,r,f-7]),
    ],
    openings:[[x,t,x,b],[l,y,r,y]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'gate',x,y:t,h:5,flag:MILL_DRIVE_RETURN,style:'bars'},
    {type:'sign',x:47,y:2,dir:'up',wall:true,
      text:'Верхний люк ведёт назад в Привод. Мешки скатывали по сухому жёлобу слева.',
      textTg:'Даричаи боло ба Гардонанда мебарад. Халтаҳоро аз новаи хушки чап мефароварданд.',
      textEn:'The hatch above leads back to the Drive. Sacks went down the dry chute to the left.'},
    {type:'sign',x:25,y:20,wall:true,
      text:'Стёртые кромки от тяжёлых мешков. Задние ступени оставлены для обратного подъёма.',
      textTg:'Лабаҳо аз халтаҳои вазнин фарсудаанд. Зинаҳо барои бозгашт мондаанд.',
      textEn:'Heavy sacks wore down these edges. The rear treads were left for the climb back.'},
    {type:'sign',x:2,y:44,dir:'left',wall:true,unlessFlag:MILL_DRIVE_RETURN,
      text:'Засов опущен. Тяга осталась у погрузочной площадки в Приводе.',
      textTg:'Қулф поён аст. Фишанг дар рафи боркунии Гардонанда монд.',
      textEn:'The bolt is down. Its linkage is at the loading dock in the Drive.'},
    {type:'sign',x:2,y:44,dir:'left',wall:true,afterFlag:MILL_DRIVE_RETURN,
      text:'Решётка поднята. Левый ход выведет на полку над Зубчатым лотком.',
      textTg:'Панҷара боло аст. Роҳи чап ба рафи болои новаи дандонадор мебарад.',
      textEn:'The grille is up. The left passage leads to the ledge above the Toothed Sluice.'},
  ],{
    zone:'varzob',indoor:true,dark:.24,sceneryDensity:0,platformRating:3,
    decorations:[{kind:'lantern',x:41,y:6},{kind:'lantern',x:25,y:21},{kind:'lantern',x:10,y:36}],
    note:'Сухой мешочный жёлоб между Приводом и Лотком. Верхний люк двусторонний; западная решётка зависит от тяги.',
  });
}
