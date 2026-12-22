import {TILE} from '../config';
import {ASHT_CAMP_LAYOUT,isAuthoredAshtCamp} from '../world/asht-camp-route';
import {ASHT_PASTURE_LAYOUT,isAuthoredAshtPasture} from '../world/asht-pasture-route';
import type {RoomDef} from '../world/room';
import {line} from './bossfx';

export const CAMP_COPPER='#b8804f';
const at=(room:RoomDef,x:number,y:number)=>room.rows[y]?.[x];

/** Room-local backdrop only: the tea leaves the doorway, checkpoint and pen readable. */
export function expeditionAshtCampArchitecture(room:RoomDef):((c:CanvasRenderingContext2D)=>void)|undefined{
  if(!isAuthoredAshtCamp(room))return;
  const [npc,feet]=ASHT_CAMP_LAYOUT.umed,x=npc+2,f=feet+1;
  if(![x-1,x,x+1].every(tx=>at(room,tx,f)==='#'&&at(room,tx,f-1)==='.'&&at(room,tx,f-2)==='.'))return;
  return c=>{
    c.save();
    const ox=Math.round((x+.5)*TILE),oy=f*TILE;
    const rect=(color:string,dx:number,dy:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(ox+dx,oy+dy,w,h);
    };
    // Flat hearth stones, cold ash, and a copper kettle on a low iron stand.
    rect('#4c3c2d',-12,-3,24,3);rect('#7e6a50',-10,-4,8,2);rect('#917451',3,-4,9,2);
    rect('#332a23',-4,-8,2,5);rect('#332a23',4,-8,2,5);
    rect('#513b2b',-6,-15,13,8);rect('#8b6042',-5,-16,11,8);
    rect(CAMP_COPPER,-4,-14,7,2);rect('#d3a373',-4,-14,2,3);
    rect('#554029',-5,-17,10,1);rect('#a16e47',-1,-19,3,2);
    c.fillStyle='#986640';line(c,5+ox,oy-11,10+ox,oy-15,2);
    c.strokeStyle='#62503e';c.beginPath();c.moveTo(ox-5,oy-16);
    c.lineTo(ox-4,oy-20);c.lineTo(ox+4,oy-20);c.lineTo(ox+5,oy-16);c.stroke();
    rect('#b7a178',13,-5,5,3);rect('#715842',14,-4,3,2);
    c.restore();
  };
}


// Only this exact reciprocal, physically clear first-row seam may preview.
// The renderer separately requires both room IDs to be in the visited list.
function linked(camp:RoomDef,pasture:RoomDef):boolean{
  if(!isAuthoredAshtCamp(camp)||!isAuthoredAshtPasture(pasture)||!camp.secret||!pasture.secret||
    camp.y!==pasture.y||camp.x+camp.w!==pasture.x)return false;
  const [cx,top,end]=ASHT_CAMP_LAYOUT.pasture,[px,pt,pe]=ASHT_PASTURE_LAYOUT.camp;
  return pt===top&&pe===end&&Array.from({length:end-top+1},(_,i)=>top+i)
    .every(y=>at(camp,cx,y)==='.'&&at(pasture,px,y)==='.');
}
export function isAshtCampPreviewPair(from:RoomDef,to:RoomDef,i:number,j:number):boolean{
  return j===0&&(i===2?linked(from,to):i===-1?linked(to,from):false);
}
export function expeditionAshtCampApron(room:RoomDef,from:RoomDef|undefined,dx:number):((c:CanvasRenderingContext2D)=>void)|undefined{
  if(!from||!(dx===-1?linked(room,from):dx===1&&linked(from,room)))return;
  const x=dx===-1?ASHT_CAMP_LAYOUT.pasture[0]-2:ASHT_PASTURE_LAYOUT.camp[0]+2;
  const f=ASHT_CAMP_LAYOUT.pasture[2]+1;
  if(at(room,x,f)!=='#'||at(room,x,f-1)!=='.')return;
  // A tiny wear mark on the receiving stone only. No props, actors or glow.
  return c=>{
    c.save();c.fillStyle='#9b815d';
    c.fillRect(x*TILE+2,f*TILE-2,5,1);c.fillRect(x*TILE+9,f*TILE-3,3,1);
    c.restore();
  };
}
