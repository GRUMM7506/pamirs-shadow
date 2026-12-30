import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { isAuthoredReedSea,REED_SEA_LAYOUT as a,REED_SEA_TREADS,REED_SERVICE_LAYOUT,reedServiceMounted } from '../world/expedition-reed-sea';
import type { RoomDef } from '../world/room';
import type { RoomGlow } from './tiles';

export function expeditionReedSeaArchitecture(room:RoomDef):((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined {
  if(!isAuthoredReedSea(room))return undefined;
  return (ctx)=>{
    const t=(n:number)=>Math.round(n*TILE);
    const line=(x:number,y:number,xx:number,yy:number,c:string,w=1)=>{
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
    };
    const box=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const thicket=(l:number,r:number,f:number,seed:number)=>{
      for(let x=t(l);x<t(r);x+=6){
        const v=hash2(x,f,seed),h=15+Math.round(v*30),y=t(f)+3,lean=(v-.55)*15;
        ctx.strokeStyle=v>.62?'#86784d':v>.36?'#696a49':'#57634b';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+lean*.4,y-h*.5,x+lean,y-h);ctx.stroke();
        if(v>.66)box('#82644b',x+Math.round(lean)-1,y-h-6,3,7);
        if(v<.49)line(x,y-6,x-5,y-15,'#6e794a');
      }
    };
    for(const [l,r,f] of REED_SEA_TREADS){
      // Leave the concealed bank art uninterrupted even when the player is near.
      if(l===132)continue;
      const y=t(f),base=t(f+(l>=137?3:l>=110?4:3));
      for(const x of [t(l)+6,t(r+1)-7]){
        line(x,y+5,x+Math.sign(t((l+r)/2)-x)*10,base,'#4a3c36',4);
        line(x-1,y+5,x+Math.sign(t((l+r)/2)-x)*10-1,base-2,'#816751');
        box('#bb9264',x-2,y+6,4,1);
      }
    }
    for(const [l,r,f,seed] of [[10,19,28,29],[34,44,28,113],[52,60,28,17],[65,79,28,23],[88,97,28,13],
      [107,119,28,171],[125,131,28,91],[144,148,28,75],[139,145,43,31]] as const)
      thicket(l,r,f,seed);
    if(reedServiceMounted(room)){
      // Short patched workers' treads: actual wooden supports match the real
      // one-ways. The lower bed remains visibly dry if a jump misses.
      for(const [l,r,f] of REED_SERVICE_LAYOUT.stairs){
        const y=t(f);
        for(const [x,wall] of [[t(l)+4,t(54)],[t(r+1)-4,t(f===49?59:54)]]){
          line(x,y+5,wall,y+13,'#4a3c36',3);
          line(x,y+3,wall,y+11,'#816751');
          box('#bb9264',x-1,y+5,3,2);
        }
      }
      for(const [l,r,f] of REED_SERVICE_LAYOUT.boards){
        const y=t(f),bottom=t(REED_SERVICE_LAYOUT.bed);
        for(const x of [t(l)+5,t(r+1)-6]){
          line(x,y+7,x,bottom,'#4a3c36',4);
          line(x-1,y+7,x-1,bottom,'#816751');
          for(let j=0;j<3;j++)box('#a59a65',x-3,y+9+j*3,6,1);
        }
        line(t(l)+5,bottom-6,t(r+1)-6,y+8,'#66503e',2);
      }
    }
    // Root ends are behind the fake layer; they only become scenery once
    // someone actually enters the recess.
    thicket(124.5,126,52,23);thicket(129,131,52,199);
    for(const [x,y,xx,yy] of [[125,50,127,49.5],[126,49,130,49.6],[129,50,131,50.6]]){
      line(t(x!),t(y!),t(xx!),t(yy!),'#594f3e',2);
    }
    const [lx,ly]=a.listen;
    // Two subtle muddied impressions lead toward the reeds, not toward loot.
    for(let i=0;i<5;i++){
      const x=t(lx)-i*17,y=t(ly)-2;
      box('#6e5b42',x-2,y-1,5,1);box('#9e8360',x-1,y-2,2,1);
    }
  };
}
