import { TILE } from '../config';
import { hash2 } from '../engine/rng';
import { isAuthoredSurveyLookout,SURVEY_LOOKOUT_LAYOUT as a,SURVEY_LOOKOUT_TREADS } from '../world/expedition-survey-lookout';
import type { RoomDef } from '../world/room';
import type { RoomGlow } from './tiles';

export function expeditionSurveyLookoutArchitecture(room:RoomDef):((ctx:CanvasRenderingContext2D,glows:RoomGlow[])=>void)|undefined {
  if(!isAuthoredSurveyLookout(room))return undefined;
  return (ctx)=>{
    const t=(n:number)=>Math.round(n*TILE);
    const line=(x:number,y:number,xx:number,yy:number,c:string,w=1)=>{
      ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();
    };
    const px=(c:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const brace=(x:number,y:number,to:number,floor:number)=>{
      line(x,y,to,floor,'#423638',5);line(x-1,y-1,to-1,floor-1,'#927657');
      px('#c7a981',x-2,y,4,1);px('#6f5949',to-3,floor-3,6,4);
    };
    const plant=(x:number,y:number,n:number,seed:number)=>{
      for(let i=0;i<n;i+=5){
        const v=hash2(i,x,seed),h=11+Math.round(v*21),lean=v<.5?-3:3;
        line(x+i,y,x+i+lean,y-h,v<.52?'#73744c':'#5f694b');
        if(v>.62)px('#9b7955',x+i+lean-1,y-h-4,3,5);
      }
    };

    for(const [l,r,y] of SURVEY_LOOKOUT_TREADS){
      const floor=t(l>=40&&l<70?33:45),x=t(l)+8,xx=t(r+1)-9,py=t(y)+4;
      brace(x,py,x+9,floor);brace(xx,py,xx-11,floor);
      if(y!==33)line(x,py,xx,py,'#8f785b',2);
    }
    const [bx,by]=a.bridge,low=t(by+1),near=t(bx+.5);
    const [rx,ry]=a.reeds,high=t(ry+1),far=t(rx+.5);
    // Irregular exposed roots, concentrated under the exact lower sight.
    for(const [dx,dy,end] of [[-34,9,-77],[-14,17,-64],[23,17,64],[40,10,81]]){
      line(near,low-18,near+dx!,low-5,'#604938',3);
      line(near+dx!,low-5,near+end!,low+dy!,'#826344',2);
      line(near+dx!,low-5,near+end!-12,low+dy!+7,'#50443a');
    }
    plant(near-88,low-2,44,604);plant(near+57,low-1,64,218);
    plant(t(11),t(44.5),95,74);plant(t(22),t(45),49,388);
    plant(far-81,high+5,39,143);plant(far+37,high+2,31,117);
    // Pale survey rim and warm lashings read from both elevations.
    for(const [x,y] of [[near,low],[far,high]]){
      for(const dx of [-31,30]){
        px('#4d433b',x!+dx,y!-32,5,34);px('#c39d6a',x!+dx+1,y!-29,2,3);
        px('#c39d6a',x!+dx+1,y!-24,2,3);
      }
      px('#cdb38b',x!-20,y!-1,41,2);
    }
  };
}
