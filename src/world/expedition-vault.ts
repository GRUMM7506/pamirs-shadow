import { VAULT_QUENCH_NOTE } from '../story/expedition-vault';
import { REST_GATE,REST_LAYOUT as R } from './rest-route';
import { build } from './expedition-build';
import type { EntDef,RoomDef } from './room';
import { VAULT_GATE,VAULT_LAYOUT as V,VAULT_MASK,VAULT_ROOM,VAULT_WORKSHOP_OPEN } from './vault-route';

type Box=[number,number,number,number];
type Span=[number,number,number];

export function makeVault(lineLink=false,restLink=false):RoomDef{
  const [x,top,bottom]=V.line.vault,C=V.challenge;
  const [gx,gy,gw,gh]=C.gate,Q=V.quench;
  const openings:Box[]=lineLink?[[x,top,x,bottom]]:[];
  const ents:EntDef[]=[
    {type:'start',x:V.start[0],y:V.start[1]},
    {type:'vaultWorkshop',x:C.aim[0],y:C.aim[1]},
    {type:'sign',x:Q.bench[0],y:Q.bench[1],wall:true,...VAULT_QUENCH_NOTE},
    {type:'gate',x:gx,y:gy,w:gw,h:gh,flag:VAULT_WORKSHOP_OPEN,style:'shutter'},
  ];
  if(lineLink)ents.push({type:'gate',x,y:top,w:1,h:bottom-top+1,flag:VAULT_GATE,style:'stone'});
  const [a,z,f]=V.deck,[left,right,bed]=C.catch,S=R.service;
  const [rl,rr,ry]=R.vault.vault,[sx,sy,sw,sh]=S.grille;
  if(restLink){
    openings.push([rl,ry,rr,ry]);
    ents.push(
      {type:'gate',x:rl,y:ry,w:rr-rl+1,h:1,flag:REST_GATE,style:'stone'},
      // Same local workshop receipt closes the second approach from the quench floor.
      {type:'gate',x:sx,y:sy,w:sw,h:sh,flag:VAULT_WORKSHOP_OPEN,style:'shutter'},
    );
  }
  return build(VAULT_ROOM,'Свод мастерских',-32,-4,[...VAULT_MASK],{
    piers:[[1,118,1]],sealBoundaries:true,openings,
    shafts:[
      [a,top,z,f-1],[left,f,right,bed-1],
      ...V.workBanks.map(([l,r,ground]):Box=>[l,top,r,ground-1]),
      [Q.span[0],Q.treads[0],Q.span[1],Q.bed[2]-1],
      [Q.bed[0],23,Q.bed[1],Q.bed[2]-1],
      ...(restLink?[
        [S.entry.span[0],S.entry.treads[0],S.entry.span[1],S.entry.floor-1],
        [S.turn.span[0],23,S.entry.span[0]-1,S.turn.floor-1],
        [S.turn.span[0],S.gallery[2],S.turn.span[1],S.turn.floor-1],
        [S.gallery[0],S.gallery[2]-2,S.gallery[1],S.gallery[2]-1],
        [S.west.span[0],S.gallery[2],S.west.span[1],S.west.floor-1],
        [Q.bed[1]+1,23,S.west.span[0]-1,S.west.floor-1],
        [rl,S.vaultLip[2],rr,ry-1],
      ] as Box[]:[]),
    ],
    // The right recess is only faced masonry. The two dry rows below it
    // carry the ordinary approach without masking the left beam target.
    blocks:[[C.falseNiche[0],6,C.falseNiche[0]+2,C.falseNiche[1]]],
    // The original deck itself is safe to cross. Intentionally dropping through it
    // leaves a dry catch and an ordinary central staircase, with air by both walls.
    steps:[
      [left,right,f],
      ...C.treads.slice(1).map((y):Span=>[C.inner[0],C.inner[1],y]),
      ...Q.treads.map((y):Span=>[Q.span[0],Q.span[1],y]),
      ...(restLink?[
        ...[S.entry,S.turn,S.west].flatMap(({span,treads})=>treads.map((y):Span=>[span[0],span[1],y])),
        [...S.vaultLip] as Span,
      ]:[]),
    ],
  },ents,{zone:'ruins',indoor:true,dark:.26,sceneryDensity:0,platformRating:4,puzzleRating:3});
}
