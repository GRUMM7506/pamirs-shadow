import { build } from './expedition-build';
import { UPPER_PIER_NET, UPPER_PIER_ROOM, upperPierCheckpoint } from './expedition-upper-pier';
import type { RoomDef } from './room';

export const ORDINARY_LADDER_ROOM='l_ladder';
export const ORDINARY_LADDER_LEGACY_MASK=['10','10','11'] as const;
export const ORDINARY_LADDER_MASK=['10','10','10'] as const;
export const ORDINARY_LADDER_LAYOUT={
  upper:[13,16,0],
  chute:[22,24,0],
  pier:[13,16,50],
  lowerCatch:[11,18,48],
  chuteCatch:[21,26,14],
  returnRun:[3,6,9,12,15,18,21,24,27,30,33,36,39,42,45,48],
} as const;

export function isAuthoredOrdinaryLadder(d:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>):boolean {
  const mask=d.footprint?.join('/');
  return d.id===ORDINARY_LADDER_ROOM&&d.zone==='lake'&&d.x===-13&&d.y===-13&&d.w===2&&d.h===3&&
    (mask===ORDINARY_LADDER_MASK.join('/')||mask===ORDINARY_LADDER_LEGACY_MASK.join('/'));
}

export function ladderDropOnly(d:Pick<RoomDef,'id'|'zone'|'x'|'y'|'w'|'h'|'footprint'>,x:number):boolean {
  const [l,r]=ORDINARY_LADDER_LAYOUT.chute;
  return isAuthoredOrdinaryLadder(d)&&x>=l&&x<=r;
}

export function ordinaryLadderCheckpoint(save:Parameters<typeof upperPierCheckpoint>[0]):string {
  const upstream=upperPierCheckpoint(save);
  return upstream===UPPER_PIER_ROOM&&(save.flags[UPPER_PIER_NET]??0)>0 ? ORDINARY_LADDER_ROOM : upstream;
}

const L=ORDINARY_LADDER_LAYOUT;
export const ordinaryLadder=build(ORDINARY_LADDER_ROOM,'Обычная лестница',-13,-13,[...ORDINARY_LADDER_MASK],{
  piers:[[1,58,1]],sealBoundaries:true,
  openings:[
    [11,1,18,49],[21,1,26,16],[17,13,26,16],
    [13,0,16,0],[22,0,24,0],[13,50,16,50],
  ],
},[
  {type:'start',x:15,y:2},
  {type:'gate',x:13,y:0,w:4,h:1,flag:UPPER_PIER_NET,style:'shutter'},
  {type:'gate',x:22,y:0,w:3,h:1,flag:UPPER_PIER_NET,style:'shutter'},
  {type:'gate',x:13,y:50,w:4,h:1,flag:UPPER_PIER_NET,style:'shutter'},
  {type:'sign',x:14,y:5,wall:true,
    text:'По этим доскам можно вернуться к лебёдке. Справа над ковшом навесная заслонка: через неё только спускаются.',
    textTg:'Аз ин тахтаҳо ба лебёдка баргард. Аз даричаи болои косаи рост танҳо поён мефароянд.',
    textEn:'These boards lead back to the winch. The flap above the right-hand catch is for descent only.'},
  {type:'sign',x:14,y:47,wall:true,
    text:'Старый Пирс прямо под люком. Оттуда возвращайся прыжком к этим доскам.',
    textTg:'Пирси кӯҳна рост зери дарича аст. Барои бозгашт ба ин тахтаҳо ҷаҳ.',
    textEn:'The old Pier is just below. Jump back through the hatch to these boards.'},
],{zone:'lake',indoor:true,dark:.28,sceneryDensity:.012,platformRating:3,puzzleRating:1,
  note:'Две отдельные шахты сверху, сухие доски для возврата и нижний люк на старый Пирс.'});

for(const y of L.returnRun){
  const row=ordinaryLadder.rows[y]!;
  ordinaryLadder.rows[y]=row.slice(0,11)+'========'+row.slice(19);
}
{
  const [l,r,y]=L.chuteCatch;
  const row=ordinaryLadder.rows[y]!;
  ordinaryLadder.rows[y]=row.slice(0,l)+'='.repeat(r-l+1)+row.slice(r+1);
}
