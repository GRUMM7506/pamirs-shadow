import {line} from './bossfx';
type C=CanvasRenderingContext2D;
const ink=(c:C,col:string,x:number,y:number,w:number,h=1)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h);};
function stroke(c:C,col:string,x:number,y:number,u:number,v:number,w=1){c.fillStyle=col;line(c,x,y,u,v,w);}
/** Physical silver-edged lake stone pendant; never advertise an
 * unearned or already taken charm. No emission or particle reliance. */
export function mirrorLensAmuletFrame(c:C,cx:number,floorY:number,available:boolean,claimed:boolean):void{
 if(!available||claimed||![cx,floorY].every(Number.isFinite))return;
 const x=Math.round(cx),y=Math.round(floorY)-23;
 stroke(c,'#493f39',x-11,y+7,x-5,y-6,2);stroke(c,'#c4aa83',x-10,y+7,x-5,y-5);
 stroke(c,'#493f39',x+10,y+7,x+4,y-6,2);stroke(c,'#e1c6a1',x+9,y+7,x+4,y-5);
 ink(c,'#584e43',x-2,y-7,5,5);ink(c,'#c0a572',x-1,y-6,3,3);
 for(let j=0;j<15;j++){const w=j<6?2+j:j<10?7:Math.max(2,7-(j-9));ink(c,'#263a40',x-w,y+j,2*w+1);ink(c,'#b4c9c9',x-w+1,y+j,2*w-1);if(w>=3)ink(c,'#749faa',x-w+2,y+j,2*w-3);}
 for(let j=0;j<2;j++){const v=y+6+j*4;stroke(c,'#dde5dc',x-4,v,x-1,v-1);stroke(c,'#dde5dc',x-1,v-1,x+2,v);ink(c,'#dde5dc',x+2,v,2);}
}
