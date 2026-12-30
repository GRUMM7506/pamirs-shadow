import { build } from './expedition-build';
import { HISOR_HALL_DUNGEON_GATE } from './expedition-hisor-hall';
import { HISOR_WATCH_CHANGE_KEPT } from './expedition-hisor-watch-change';
import { CELL_H,CELL_W,type EntDef,type RoomDef } from './room';

export const HISOR_DUNGEON_ROOM='h_dungeon';
export const HISOR_DUNGEON_LEGACY_MASK=['1111','1001'] as const;
export const HISOR_DUNGEON_MASK=['1111','1000'] as const;
export const HISOR_DUNGEON_VESSEL='vessel:h_dungeon:15,9';
export const HISOR_DUNGEON_FRESCO='hisor_dungeon';
export const HISOR_DUNGEON_THRONE_GATE=HISOR_WATCH_CHANGE_KEPT;
export const HISOR_DUNGEON_LAYOUT={
  hall:[0,6,10],throne:[119,6,10],start:[4,10],intakeLamp:[19,22],
  intake:[11,23,4],vessel:[25,24],fresco:[99,10],fish:[12,28],jelly:[22,28],
} as const;

export function isAuthoredHisorDungeon(r:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=r.footprint?.join('/');
  return r.id==='h_dungeon'&&r.zone==='hisor'&&r.x===-8&&r.y===9&&r.w===4&&r.h===2&&
    (mask===HISOR_DUNGEON_MASK.join('/')||mask===HISOR_DUNGEON_LEGACY_MASK.join('/'));
}

type Box=[number,number,number,number];
type Tread=[number,number,number];
const galleries:readonly Box[]=[
  [1,6,106,10],
  [5,4,14,5],[27,5,45,5],[56,4,69,5],[87,4,101,5],[96,3,102,4],
  [61,11,64,13], // dry vault catch below the broken flooring
  [8,9,14,23],[8,24,26,32],[19,21,26,27], // the intake and opposite collecting bank
];
const masonry:Box[]=[
  [8,23,10,32], // dry intake landing runs into the foundation
  [15,23,18,27], // the fixed stone lip separates the two wet bays above the swim throat
  [24,25,26,32],
  [89,6,90,7],[104,6,106,7],
];
const treads:Tread[]=[[8,14,11],[8,14,14],[8,14,17],[8,14,20]];

function stone(throneLink:boolean):Box[] {
  const out:Box[]=[],cuts=throneLink?[...galleries,[106,6,118,10] as Box]:galleries;
  for(let y=1;y<2*CELL_H-1;y++){
    const row=HISOR_DUNGEON_MASK[Math.floor(y/CELL_H)]!;
    const solid=(x:number)=>row[Math.floor(x/CELL_W)]==='1'&&!cuts.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b);
    for(let x=1;x<4*CELL_W-1;){
      if(!solid(x)){x++;continue;}
      const from=x++;
      while(x<4*CELL_W-1&&solid(x))x++;
      out.push([from,y,x-1,y]);
    }
  }
  return out;
}

/** A dry relief gallery above the old intake. The inhabited pool is optional. No Throne until its own card. */
export function makeHisorDungeon(hallLink=false,throneLink=false):RoomDef {
  const a=HISOR_DUNGEON_LAYOUT,[x,t,b]=a.hall,[ix,iy,iw]=a.intake;
  const openings:Box[]=hallLink?[[x,t,x,b]]:[];
  const ents:EntDef[]=[
    {type:'start',x:a.start[0],y:a.start[1]},
    {type:'gate',x:ix,y:iy,w:iw,h:1,flag:'ab:swim',style:'bars'},
    {type:'enemy',kind:'fish',x:a.fish[0],y:a.fish[1]},
    {type:'enemy',kind:'jelly',x:a.jelly[0],y:a.jelly[1]},
    {type:'vessel',x:a.vessel[0],y:a.vessel[1],key:HISOR_DUNGEON_VESSEL},
    {type:'fresco',x:a.fresco[0],y:a.fresco[1],id:HISOR_DUNGEON_FRESCO},
    {type:'sign',x:7,y:10,dir:'down',wall:true,
      text:'Под решёткой старый водозабор, туда спускаются только пловцы. Сухая галерея идёт вправо.',
      textTg:'Зери панҷара обгири кӯҳна аст, ба он ҷо танҳо шиноварон мефароянд. Толори хушк ба рост меравад.',
      textEn:'The old intake below the grate is for swimmers. Follow the dry gallery to the right.'},
    {type:'sign',x:12,y:19,dir:'down',wall:true,
      text:'Нырни вправо под камень. За ним сразу вверх к фонарю; у поверхности греби к сухой полке.',
      textTg:'Ба рост, зери санг ғӯта зан. Аз паси он зуд сӯи чароғ боло баро; аз рӯйи об ба рафи хушк рав.',
      textEn:'Dive right under the stone lip. Rise by the lantern just past it, then cross at the surface to the dry ledge.'},
    {type:'sign',x:57,y:10,wall:true,
      text:'Перемахни через пролом. Если сорвёшься, снизу сухой уступ; прыгни к любой кромке.',
      textTg:'Аз болои шикоф ҷаҳ. Агар афтӣ, поён рафи хушк ҳаст; ба яке аз канорҳо ҷаҳ.',
      textEn:'Jump the break in the floor. If you fall, the dry ledge below lets you jump to either lip.'},
    {type:'sign',x:94,y:10,dir:'right',wall:true,
      text:'На фреске у обода ждут смену. Лампа ещё горит, а шагов с другой стороны нет.',
      textTg:'Дар нақш назди ҳалқа мунтазири ивази навбатанд. Чароғ ҳанӯз месӯзад, аммо аз он тараф садои қадам нест.',
      textEn:'The fresco shows someone waiting for relief at the rim. His lamp is still lit; no footsteps come from the other side.'},
  ];
  if(hallLink)ents.push({type:'gate',x,y:t,w:1,h:b-t+1,flag:HISOR_HALL_DUNGEON_GATE,style:'light'});

  if(throneLink){
    const [rx,rt,rb]=a.throne;
    openings.push([rx,rt,rx,rb]);
    ents.push({type:'gate',x:rx,y:rt,w:1,h:rb-rt+1,flag:HISOR_WATCH_CHANGE_KEPT,style:'stone'});
    ents.push({type:'sign',x:113,y:10,dir:'right',wall:true,
      text:'К Тронному залу пропускают после того, как Сафар подменит караул. Фреска не ключ.',
      textTg:'Пас аз қабул кардани навбат аз тарафи Сафар ба Толори тахт роҳ ҳаст. Нақш калид нест.',
      textEn:'Safar must take the relief watch before the Throne Hall opens. The fresco is not a key.'});
  }
  return build(HISOR_DUNGEON_ROOM,'Подземелье',-8,9,[...HISOR_DUNGEON_MASK],{
    piers:[],sealBoundaries:true,openings,blocks:[...stone(throneLink),...masonry],steps:treads,
    water:[[11,24,23,32]],
  },ents,{
    zone:'hisor',indoor:true,dark:.51,sceneryDensity:.008,platformRating:3,puzzleRating:1,
    decorations:[
      {kind:'lantern',x:5,y:11},{kind:'lantern',x:39,y:11},{kind:'lantern',x:59,y:11},
      {kind:'lantern',x:66,y:11},{kind:'lantern',x:102,y:11},{kind:'lantern',x:26,y:25},
    ],
    note:'Галерея со старой фреской идёт над водозабором. В чашах внизу вода; к фреске нырять не нужно.',
  });
}
