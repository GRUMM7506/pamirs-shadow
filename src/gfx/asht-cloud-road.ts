/** Wool work, warm stone, and readable wind. The ribbon follows the same sample as physics. */
type C=CanvasRenderingContext2D;
function pixel(c:C,col:string,x:number,y:number,w:number,h=1){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);}
export function cloudRoadRibbon(c:C,x:number,y:number,phase:number,taut:boolean){
 const xx=Math.round(x),yy=Math.round(y),lift=taut?1:.18+.12*Math.sin(phase*.10);
 pixel(c,'#35291f',xx-2,yy-2,5,34);pixel(c,'#775339',xx-1,yy-2,3,32);pixel(c,'#aa8056',xx-1,yy-2,1,30);
 pixel(c,'#b89b62',xx-3,yy+1,7,2);pixel(c,'#6a4930',xx-3,yy+3,7,1);
 const colors=['#765144','#aa6b45','#d3a16c'];
 for(let i=0;i<13;i++){
  const dy=Math.round(i*1.8*lift-Math.sin(i*.45+phase*.16)*(taut?.8:2.3));
  pixel(c,colors[i%3]!,xx+3+i,yy-dy,2,3);
  if(i%4===0)pixel(c,'#ead1a0',xx+3+i,yy-dy,1,1);
 }
 pixel(c,'#3c3023',xx+15,yy-Math.round(12*1.8*lift),2,2);
}
export function cloudRoadDraft(c:C,x:number,y:number,phase:number,taut:boolean){
 if(!taut)return;
 for(let i=0;i<9;i++){
  const px=x+12+(i*29)%69,py=y+((224+(i*31-phase*3)%224)%224);
  pixel(c,'#aa9679',px,py,1,4);pixel(c,'#d5ba8c',px+1,py-1,1,2);
 }
}
export function cloudRoadTrace(c:C,x:number,f:number,earned:boolean){
 pixel(c,'#4c3829',x-13,f-8,26,6);pixel(c,'#896949',x-12,f-10,24,3);pixel(c,'#c0925b',x-11,f-10,22,1);pixel(c,'#44342a',x-10,f-6,2,6);pixel(c,'#44342a',x+8,f-6,2,6);
 pixel(c,earned?'#8ba478':'#baa17a',x-5,f-14,10,4);pixel(c,'#d2b58b',x-3,f-14,6,1);
}
