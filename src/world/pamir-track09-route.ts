import {TILE} from '../config';
import {windGust} from '../game/player';
import type {RoomDef} from './room';

export const PAMIR_TRACK09_ROOM='p_track_09';
export const PAMIR_TRACK09_MASK=['1111','1001','1000'] as const;
export const PAMIR_TRACK09_GATE='all:ab:hook,boss:leopard';
export const PAMIR_TRACK09_WIND=.78;
export const PAMIR_TRACK09_LEE_WIND=.08;
export const PAMIR_TRACK09_LAYOUT={
  prior:[0,6,10],east:[29,40,44],start:[26,44],
  shaft:{span:[12,19],treads:[11,14,17,20,23,26,29,32,35,38,41,44]},
  platform:{x:71,y:8,w:3,dx:-21,dy:0,period:560},
  control:[76,10],ice:[50,84,11],brake:[52,55,11],read:[53,10],spikes:[43,45,11],
  catch:[45,49,15],recovery:[48,49,13],windZone:[50,85,6,11.5],lee:[.25,4.25],
  lowerAccess:[[26,29,11],[26,29,13]],upperAccess:[[85,89,11],[85,89,13]],
  future:[13,16,0],vista:[111,10],
} as const;
export function isAuthoredPamirTrack09(r:Pick<RoomDef,'id'|'x'|'y'|'w'|'h'|'footprint'>):boolean{
  return r.id===PAMIR_TRACK09_ROOM&&r.x===29&&r.y===-6&&r.w===4&&r.h===3&&r.footprint?.join('/')===PAMIR_TRACK09_MASK.join('/');
}
function inWind(px:number,py:number):boolean{
  const [l,r,t,b]=PAMIR_TRACK09_LAYOUT.windZone;
  return px>=l*TILE&&px<r*TILE&&py>=t*TILE&&py<b*TILE;
}
export function pamirTrack09Lee(px:number,py:number,carriageX:number):boolean{
  const p=PAMIR_TRACK09_LAYOUT.platform,[l,r]=PAMIR_TRACK09_LAYOUT.lee;
  if(!Number.isFinite(carriageX)||carriageX<(p.x+p.dx)*TILE||carriageX>p.x*TILE||!inWind(px,py))return false;
  return px>=carriageX+(p.w+l)*TILE&&px<carriageX+(p.w+r)*TILE;
}
/** Positive current towards the east; measured lee follows the actual
 * pre-Player-update native carriage x, never a second animated clock. */
export function pamirTrack09Wind(px:number,py:number,time:number,carriageX:number):number{
  if(!inWind(px,py))return 0;
  return (pamirTrack09Lee(px,py,carriageX)?PAMIR_TRACK09_LEE_WIND:PAMIR_TRACK09_WIND)*windGust(time);
}
