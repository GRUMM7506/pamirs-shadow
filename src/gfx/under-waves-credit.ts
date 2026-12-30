import {drawText} from './font';
import type {Lang} from '../game/settings';

export const UNDER_WAVES_CREDIT_WORDS={
  ru:'Единственный зритель',
  tg:'Ягона тамошобин',
  en:'The lone spectator',
} as const satisfies Readonly<Record<Lang,string>>;

/** A single occupied theatre seat among empty ones. The small pixel motif
 * echoes the stage props; its caller decides whether the room was completed. */
export function drawUnderWavesCredit(ctx:CanvasRenderingContext2D,cx:number,y:number,lang:Lang):void{
  const x=Math.round(cx),top=Math.round(y);
  const rect=(color:string,dx:number,dy:number,w:number,h:number)=>{
    ctx.fillStyle=color;ctx.fillRect(x+dx,top+dy,w,h);
  };
  ctx.save();
  // A low, broken row of actual seat shapes, not a second credit panel.
  for(const z of [-24,0,24]){
    rect('#302334',z-8,9,16,13);
    rect('#795a68',z-7,9,14,2);
    rect('#4e374a',z-8,11,2,10);
    rect('#4e374a',z+6,11,2,10);
    rect('#1c1625',z-9,21,18,3);
    rect('#926e75',z-9,21,18,1);
    rect('#302334',z-7,24,3,5);
    rect('#302334',z+4,24,3,5);
  }
  // The one silhouette is seated, with a shoulder line and a small
  // profile. No named character or new lore is implied.
  rect('#160e1d',-3,2,6,7);
  rect('#d0a993',-2,2,4,1);
  rect('#6f4d59',3,4,1,4);
  rect('#160e1d',-2,9,4,3);
  rect('#201423',-5,12,10,8);
  rect('#6f4d59',-5,12,2,3);
  rect('#201423',-3,20,6,3);
  rect('#160e1d',-3,23,3,4);
  rect('#160e1d',1,23,3,4);
  rect('#6a4856',-3,26,3,1);
  rect('#6a4856',1,26,3,1);
  drawText(ctx,UNDER_WAVES_CREDIT_WORDS[lang],x,top+34,{align:'center',color:'#f4d7b7',outline:'#1c1625'});
  ctx.restore();
}
