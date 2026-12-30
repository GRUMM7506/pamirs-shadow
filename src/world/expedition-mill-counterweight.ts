import { build } from './expedition-build';
import type { RoomDef } from './room';

export const MILL_COUNTERWEIGHT_ROOM='v_mill_counterweight';
export const MILL_COUNTERWEIGHT_CLUTCH='mill_clutch';
export const MILL_COUNTERWEIGHT_PURSE='coins:v_mill_counterweight:25,3';
export const MILL_COUNTERWEIGHT_LAYOUT={
  sluice:[43,46,67], drive:[59,6,10], mouthDeck:[38,44,64], start:[44,63],
  car:{x:38,y:64,w:7,top:11}, upperCall:[46,56,11], lowerCall:[35,50,64],
  lever:[51,10], purse:[17,43],
} as const;

export function isAuthoredMillCounterweight(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  return r.id===MILL_COUNTERWEIGHT_ROOM&&r.x===-2&&r.y===-18&&r.w===2&&r.h===4
    &&r.footprint?.join('/')==='01/01/11/01';
}

type Box=[number,number,number,number];
const voids:Box[]=[
  [34,6,58,10],[38,11,44,63], [45,14,48,56],
  [34,53,50,63],
  [20,38,39,43],[15,40,21,43],
  [38,64,44,64],[42,64,46,66],
];
const mask=['01','01','11','01'];
function shaftStone():Box[] {
  const boxes:Box[]=[];
  for(let y=1;y<67;y++){
    const fill=(x:number)=>mask[Math.floor(y/17)]![Math.floor(x/30)]==='1'&&
      !voids.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<59;){
      if(!fill(x)){x++;continue;}
      const left=x++;
      while(x<59&&fill(x))x++;
      boxes.push([left,y,x-1,y]);
    }
  }
  return boxes;
}

export function makeMillCounterweight(drive=false):RoomDef {
  const a=MILL_COUNTERWEIGHT_LAYOUT,[l,r,y]=a.sluice,[x,t,b]=a.drive;
  return build(MILL_COUNTERWEIGHT_ROOM,'Шахта противовеса',-2,-18,mask,{
    piers:[],sealBoundaries:true,
    blocks:[...shaftStone(),...(drive?[]:[[58,6,58,10] as Box])],
    openings:[[l,y,r,y],...(drive?[[x,t,x,b] as Box]:[])],steps:[[...a.mouthDeck]],pockets:[[15,40,19,43]],
  },[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'platform',...a.car,millBalance:true,dy:a.car.top-a.car.y},
    {type:'lever',x:a.lever[0],y:a.lever[1],flag:MILL_COUNTERWEIGHT_CLUTCH,millPogo:true},
    {type:'coins',x:a.purse[0],y:a.purse[1],key:MILL_COUNTERWEIGHT_PURSE,amount:45,purse:true},
    {type:'sign',x:43,y:63,dir:'down',wall:true,
      text:'Под досками — Лоток. Встань у клетки и нажми (↑), чтобы позвать её или поехать.',
      textTg:'Зери тахтаҳо нова аст. Назди қафас истода (↑)-ро пахш кун: қафас меояд ё ҳаракат мекунад.',
      textEn:'The tray is below the boards. At the cage station, press (↑) to call it or ride.'},
    {type:'sign',x:23,y:43,wall:true,
      text:'На камне отметки старых гирь. Вниз можно спрыгнуть с открытого края.',
      textTg:'Дар санг нишонаҳои сангҳои тарозу мондаанд. Аз лаби кушода ба поён ҷаҳидан мумкин.',
      textEn:'Old scale weights left marks on the stone. The open ledge overlooks the way down.'},
    {type:'sign',x:46,y:10,wall:true,
      text:'Клеть слушается этой площадки. Действие (↑) зовёт её к тебе.',
      textTg:'Қафас аз ин раф идора мешавад. Бо амал (↑) онро ҷеғ зан.',
      textEn:'This station calls the cage. Use the action button (↑).'},
    {type:'sign',x:49,y:10,wall:true,unlessFlag:MILL_COUNTERWEIGHT_CLUTCH,
      text:'Рукоять ходит только вниз. Метка на полу показывает её ход.',
      textTg:'Даста танҳо ба поён ҳаракат мекунад. Нишони фарш самташро нишон медиҳад.',
      textEn:'The handle only moves downward. Its travel is marked on the floor.'},
    {type:'sign',x:49,y:10,wall:true,afterFlag:MILL_COUNTERWEIGHT_CLUTCH,
      text:drive?'Муфта держит натяжение. Справа Привод; к Лотку вернёт клеть.':'Муфта держит натяжение. Дальше скала. К Лотку вернёт клеть.',
      textTg:drive?'Муфта кашишро нигоҳ медорад. Гардонанда аз рост аст; қафас ба нова бармегардонад.':'Муфта кашишро нигоҳ медорад. Пеш санг аст. Қафас ба нова бармегардонад.',
      textEn:drive?'The coupling holds tension. The Drive is to the right; the cage leads back to the tray.':'The coupling holds tension. Rock ahead. The cage will take you back to the tray.'},
  ],{
    zone:'varzob',indoor:true,dark:.29,sceneryDensity:0,platformRating:3,puzzleRating:2,
    decorations:[{kind:'lantern',x:36,y:64},{kind:'lantern',x:23,y:44},{kind:'lantern',x:55,y:11}],
    note:'Ручная клеть и противовес. Верхняя муфта отвечает только на удар сверху; нижние доски ведут к Лотку.',
  });
}
