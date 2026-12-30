import { TILE } from '../config';
import { isAuthoredPamirScree,PAMIR_SCREE_LAYOUT as a } from '../world/expedition-pamir-scree';
import type { RoomDef } from '../world/room';
import type { RoomGlow } from './tiles';

export function expeditionPamirScreeArchitecture(room:RoomDef):((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined {
  if(!isAuthoredPamirScree(room))return undefined;
  return (ctx,glows)=>{
    const px=(t:number)=>Math.round(t*TILE);
    const line=(x:number,y:number,xx:number,yy:number,col:string,w=1)=>{
      ctx.strokeStyle=col;ctx.lineWidth=w;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
    };
    const iron=(x:number,y:number)=>{
      ctx.fillStyle='#202a38';ctx.fillRect(x-3,y-3,7,7);
      ctx.fillStyle='#a4a3a0';ctx.fillRect(x-2,y-2,3,1);
      ctx.fillStyle='#6c777d';ctx.fillRect(x,y,2,2);
    };
    const [l,r,f]=a.net,left=px(l),right=px(r+1),net=px(f);
    // The taut catch spans precisely the playable landing, knotted into both faces.
    ctx.save();ctx.beginPath();ctx.rect(left,net-12,right-left,15);ctx.clip();
    for(let x=left-24;x<right+26;x+=12){
      line(x,net-11,x+22,net+3,'#293646',2);
      line(x+22,net-11,x,net+3,'#374651',2);
      line(x+1,net-11,x+23,net+3,'#a79c77');
    }
    ctx.restore();
    line(left-6,net-10,right+5,net-10,'#2e3843',4);
    line(left-6,net-11,right+5,net-11,'#ac9373');
    line(left-6,net-1,right+5,net-1,'#58606b',2);
    iron(left-6,net-10);iron(right+5,net-10);iron(left,net-1);iron(right,net-1);

    // Mechanical lift guides stop at the actual endpoints; the ochre lamp marks release.
    const [sx,sy,sw]=a.shield,top=px(sy+a.shield[4]),bottom=px(sy);
    for(const x of [px(sx)+4,px(sx+sw)-4]){
      line(x,top-7,x,bottom+7,'#25303d',5);line(x-1,top-7,x-1,bottom+7,'#737980');
      iron(x,top-8);iron(x,bottom+7);
    }
    const [rx,ry]=a.ring,ringX=px(rx+.5),ringY=px(ry+.5),wall=px(21)-2;
    line(wall,ringY-12,ringX,ringY,'#282636',5);
    line(wall,ringY-12,ringX,ringY,'#947b62');
    iron(wall,ringY-12);
    const mark=px(sx+sw)-8;
    ctx.fillStyle='#635149';ctx.fillRect(mark-4,top-13,8,5);
    ctx.fillStyle='#e6ba7e';ctx.fillRect(mark-3,top-14,6,2);
    glows.push({x:mark,y:top-13,r:23,color:'#e6ba7e',a:.15,flicker:.03});
  };
}
