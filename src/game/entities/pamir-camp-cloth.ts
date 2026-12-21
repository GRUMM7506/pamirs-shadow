import {TILE} from '../../config';
import {CAMP_REST} from '../../world/pamir-camp-rest';
import {Entity} from '../entity';
import type {Play} from '../play';

const WEAVE=['#926367','#9a8270','#757783'];

export class PamirCampCloth extends Entity {
  constructor() {
    super();
    const a=CAMP_REST.cloth;
    this.x=a.x*TILE;this.y=a.y*TILE;this.w=a.w*TILE;this.h=4*TILE;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const a=CAMP_REST.cloth,f=a.y+4,last=this.w-1;
    // Its cords do not float when an authored post footing changes in the editor.
    if(p.def.rows[f]?.[a.x]!=='#'||p.def.rows[f]?.[a.x+a.w-1]!=='#')return;
    const px=(color:string,dx:number,dy:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
    };
    for(const dx of [0,last]){
      px('#55454c',dx-2,-1,5,this.h+1);
      px('#826b64',dx-1,0,1,this.h-4);
      px('#696572',dx-4,this.h-4,9,4);
    }
    for(let i=0;i<=last;i++){
      const sag=Math.round(5*Math.sin(i*Math.PI/last));
      px('#8a7673',i,sag,1,1);
      if(i<9||i>last-9||(i-9)%18!==0)continue;
      const tone=WEAVE[((i-9)/18)%WEAVE.length]!;
      for(let k=0;k<11;k++){
        const sway=Math.round(k*(.16+.18*Math.sin(p.time*.095+i*.31+k*.19)));
        px(k===2||k===8?'#b69a83':tone,i-3+sway,sag+1+k,k>8?5:7,1);
      }
    }
  }
}
