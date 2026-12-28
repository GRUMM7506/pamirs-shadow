import { TILE } from '../../config';
import { WATCH_ROUTE } from '../../world/pamir-watch-route';
import { GULLY_VENTS,gullyReliefDraft } from '../../world/expedition-ice-gully';
import { Entity } from '../entity';
import type { Play } from '../play';

/** Old shutter mouth. The open iron louvres and cloth reflect the exact current. */
export class GullyReliefVent extends Entity {
  constructor(tx:number,ty:number){super();this.x=tx*TILE;this.y=ty*TILE;}
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const clear=(p.save.flags[WATCH_ROUTE.clear]??0)>0;
    const draft=-gullyReliefDraft(this.x,this.y+TILE,p.time,clear);
    // From the actual ceiling, into an open-sided upper service deck.
    const next=this.x/TILE===GULLY_VENTS[0][0]?104:GULLY_VENTS[0][0];
    const span=next*TILE-this.x;
    // The same cable runs back towards the pin; dropping its counterweight
    // tightens it and opens both louvres, not a second mechanism to activate.
    c.save();c.strokeStyle='#857a79';c.lineWidth=1;c.beginPath();
    c.moveTo(x,y+3);c.lineTo(x+span/2,y+(clear?3:8));c.lineTo(x+span,y+3);c.stroke();c.restore();
    c.fillStyle='#353849';c.fillRect(x-2,y,10,27);
    c.fillStyle='#758699';c.fillRect(x,y,2,27);c.fillRect(x+5,y,2,24);
    c.fillStyle='#352c37';c.fillRect(x-6,y+19,17,11);
    c.fillStyle='#8499a6';c.fillRect(x-6,y+19,17,2);
    c.fillStyle='#bdb4a3';c.fillRect(x-6,y+29,4,1);c.fillRect(x+7,y+29,4,1);
    // Louvres turn with the released counterweight, no fictitious new switch.
    for(let i=0;i<3;i++){
      c.fillStyle=clear?'#99aeb9':'#656674';
      c.fillRect(x-4,y+22+2*i,clear?4:13,1);
      if(clear){c.fillStyle='#171f31';c.fillRect(x,y+22+2*i,8,1);}
    }
    // A cloth strip stays in the same upper lane, readable in Low and silent play.
    const end=x-Math.round(10+draft*17),dy=clear?Math.round(2+Math.sin(p.time*.15)*draft*3):15;
    c.save();c.strokeStyle='#c89468';c.lineWidth=2;
    c.beginPath();c.moveTo(x-3,y+30);c.lineTo(clear?end:x-6,y+30+dy);c.stroke();c.restore();
    if(draft===0)return;
    // Integrate the wind pulse rather than multiplying global time by an
    // instantaneous speed, which would make old sessions jump backwards.
    const travel=1.68*p.time+.18*124/Math.PI*(1-Math.cos(p.time*Math.PI/124));
    for(let i=0;i<5;i++){
      const distance=(Math.floor(travel) + i*17)%80;
      const px=x-7-distance,py=y+31+(i*11)%19;
      c.fillStyle=i%2?'#9fb7c8':'#d0e0da';c.fillRect(px,py,Math.ceil(draft*4),1);
    }
  }
}
