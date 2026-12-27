import {textWidth} from '../gfx/font';
/** A bounded travel list. Keep the selected stop visible without changing its
 * absolute index or the physical map route. Touch selects before confirming
 * only when more destinations exist than fit on the panel. */
export const TRAVEL_VISIBLE_ROWS=14;
export function travelWindow(count:number,selected:number){
 const total=Math.max(0,Math.trunc(count)),sel=Math.min(Math.max(0,Math.trunc(selected)),Math.max(0,total-1));
 const start=Math.min(Math.max(0,sel-Math.floor(TRAVEL_VISIBLE_ROWS/2)),Math.max(0,total-TRAVEL_VISIBLE_ROWS));
 return {start,end:Math.min(total,start+TRAVEL_VISIBLE_ROWS),step:total>13?13:15,scroll:total>TRAVEL_VISIBLE_ROWS};
}

/** The full chosen name remains below the map; only the narrow list is fitted. */
export function fitTravelName(name:string,maxWidth=108){
 if(textWidth(name)<=maxWidth)return name;
 const suffix='...',chars=Array.from(name);
 while(chars.length&&textWidth(chars.join('').trimEnd()+suffix)>maxWidth)chars.pop();
 return chars.join('').trimEnd()+suffix;
}
