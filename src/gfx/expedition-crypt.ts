import { TILE } from '../config';
import { CRYPT_LAYOUT,CRYPT_MOUTH } from '../world/expedition-crypt';
import type { RoomDef } from '../world/room';
import type { SceneGlow } from './scenery';

export function cryptArchitecture(room:RoomDef) {
  if(room.id!=='r_crypt'||room.footprint?.[1]!=='01'||room.h!==3)return undefined;
  return (ctx:CanvasRenderingContext2D,lights:SceneGlow[]):void=>{
    const t=TILE, cold='#4c5863', trim='#826b55', mortar='#3a3032', pale='#947b60';
    const box=(x:number,y:number,w:number,h:number,c:string):void=>{
      if(w<=0||h<=0)return;
      ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h);
    };
    function post(x:number,y:number,f:number,c:string):void {
      box(x-5,y,10,f-y,mortar);
      box(x-3,y+3,6,f-y-6,c);
      box(x+1,y+3,2,f-y-6,trim);
      for(let j=y+10;j<f-4;j+=9)box(x-2,j,5,1,mortar);
      box(x-7,f-5,14,5,c);
    }
    function arch(l:number,r:number,top:number,floor:number):void{
      const a=l*t,b=r*t;
      post(a,top+25,floor,cold);post(b,top+25,floor,cold);
      ctx.beginPath();ctx.moveTo(a,top+33);
      ctx.quadraticCurveTo((a+b)/2,top-30,b,top+33);
      ctx.lineWidth=8;ctx.strokeStyle=mortar;ctx.stroke();
      for(let i=0;i<9;i++){
        const f=i/8,x=a+(b-a)*f,y=top+Math.round(Math.abs(2*f-1)**2*31);
        box(x-8,y,17,7,mortar);
        box(x-6,y+1,13,4,i%2?cold:trim);
        box(x-4,y+2,5,1,pale);
      }
    }
    function jar(x:number,y:number,size:number,c:string):void {
      box(x-2,y-3,4,3,mortar);box(x-size,y-8,size*2,5,mortar);
      box(x-size+1,y-9,size*2-2,7,c);box(x-size+2,y-11,size*2-4,3,c);
      box(x-3,y-15,6,4,trim);box(x-5,y-15,10,2,mortar);
      box(x-size+2,y-5,size*2-4,2,trim);box(x-size+2,y-7,1,3,pale);
    }
    // Measured Market air above, cold background below. Each timber end
    // is carried by one visible rail rather than floating under the roof.
    for(const x of [CRYPT_MOUTH-1,17])post(x*t+4,0,11*t,'#68574c');
    for(const f of [2,5,8]){
      box(12*t+1,f*t+1,10,4,trim);
      box(17*t-2,f*t+1,10,4,trim);
    }
    arch(21,27,3*t+6,11*t);
    arch(28,35,4*t+3,11*t);
    jar(28.4*t,11*t,6,cold);jar(29.4*t,11*t,6,'#73584d');
    // A continuous timber frame ties both edges of the change in levels.
    for(const x of [37.4,43.5])post(x*t,10*t,32*t,'#635452');
    for(const f of [11,14,17,20,23,26,29]) {
      box(37.4*t-4,f*t+1,8,4,trim);
      box(43.5*t-4,f*t+1,8,4,trim);
    }
    arch(45,50,25*t+1,32*t);
    post(52*t+4,26*t,32*t,cold);
    box(51*t,26*t,3*t,5,'#746252');
    for(let x=51*t+5;x<54*t;x+=8)box(x,26*t+1,4,2,trim);
    // Buried offerings are only inside this arch. This engraving is
    // integral to the masonry, not an interactive opening behind it.
    arch(55.3,57.7,23*t+4,29*t);
    box(55.1*t,29*t-7,2.1*t,7,mortar);
    jar(55.6*t,29*t-7,6,'#746658');jar(56.65*t,29*t-7,5,cold);
    lights.push({x:56.4*t,y:28*t,r:35,a:.16,color:'#cfaa7f',flicker:.013});
    for(const x of [38.3,41.4])post(x*t,32*t,44*t,'#5f524d');
    for(const f of [35,38,41])box((f===38?41.4:38.3)*t-4,f*t+1,8,4,trim);
    arch(45,50,40*t+10,47*t);
    jar(47.4*t,47*t,6,'#665354');jar(48.45*t,47*t,6,cold);
    for(const [x,y] of CRYPT_LAYOUT.lamps){
      const px=(x+.5)*t, fy=(y+1)*t;
      // Backing tile coloured differently from the neutral ceramic:
      // only the real Lamp entity supplies its flame and warm glow.
      box(px-12,fy-36,24,3,mortar);
      box(px-9,fy-34,18,2,cold);
      for(let j=0;j<3;j++)box(px-8+j*6,fy-31,2,5,trim);
    }
  };
}
