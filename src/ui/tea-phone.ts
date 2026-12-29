/** Shared mobile tea-house rows. Geometry and input order are deliberately
 * independent, so the amulet grid can be navigated with the existing flat
 * up/down queue just like a vertical list. */
import { drawText, textWidth } from '../gfx/font';
import { drawIcon, type IconName } from './icons';
import { K } from './kit';
import { addTap } from './taps';

export interface TeaRow { x:number;y:number;w:number;h:number }
export function teaMenuBox(count:number):TeaRow {
  return {x:214,y:Math.floor((270-(48+count*36))/2),w:244,h:48+count*36};
}
export function teaMenuRow(count:number,index:number):TeaRow {
  const b=teaMenuBox(count);
  return {x:b.x+12,y:b.y+37+index*36,w:b.w-24,h:36};
}
export function teaGearRow(count:number,index:number):TeaRow {
  const rows=Math.ceil(count/2),step=Math.min(32,Math.floor(180/Math.max(1,rows)));
  return {x:count>1?20+Math.floor(index/rows)*226:124,y:35+(index%rows)*step,w:214,h:step};
}
export const TEA_TRAVEL_ROWS=8;
export function teaTravelRow(index:number):TeaRow {
  return {x:239,y:37+index*23,w:215,h:23};
}
export function teaTextScale(text:string,width:number,desired=1.6):number {
  return Math.min(desired,width/Math.max(1,textWidth(text)));
}
export function drawTeaPhoneRow(ctx:CanvasRenderingContext2D,b:TeaRow,index:number,label:string,selected:boolean,o:{
  icon?:IconName; accent?:string; color?:string; suffix?:string; suffixColor?:string;
  disabled?:boolean; twoStep?:boolean; desiredScale?:number;
}={}):void {
  const {x,y,w,h}=b;
  ctx.fillStyle=selected?'rgba(155,104,54,.26)':'rgba(8,5,16,.45)';
  ctx.fillRect(x,y+1,w,h-2);
  ctx.fillStyle=selected?K.goldD:'rgba(154,130,174,.24)';
  ctx.fillRect(x+4,y+h-1,w-8,1);
  if(selected){ctx.fillStyle=K.goldL;ctx.fillRect(x,y+4,2,h-8);}
  const inset=o.icon?25:10;
  if(o.icon)drawIcon(ctx,o.icon,x+13,y+h/2,o.accent?{t:o.accent,T:o.accent}:undefined);
  const suffixW=o.suffix?textWidth(o.suffix,1.2)+16:0;
  const scale=teaTextScale(label,w-inset-suffixW-8,o.desiredScale??1.6);
  drawText(ctx,label,x+inset,y+(h-11*scale)/2,{color:o.disabled?K.dim:selected?K.sel:o.color??K.text,scale});
  if(o.suffix)drawText(ctx,o.suffix,x+w-7,y+(h-13.2)/2,{color:o.suffixColor??K.dim,scale:1.2,align:'right'});
  addTap({x0:x,x1:x+w,y0:y,y1:y+h,ax:0,ay:index,sel:selected,preciseY:true,twoStep:o.twoStep});
}
