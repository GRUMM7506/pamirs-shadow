import { TILE } from '../../config';
import { WATCH_ROUTE } from '../../world/pamir-watch-route';
import { Entity } from '../entity';
import type { Play } from '../play';

/** Shows which way the return flap refuses. The exact seam rule, not this
 * drawing, blocks eastbound travel until the pin is released. */
export class WatchGullyFlap extends Entity {
  constructor(tx:number,ty:number){
    super();this.x=tx*TILE;this.y=ty*TILE;this.h=5*TILE;this.z=1;
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const clear=(p.save.flags[WATCH_ROUTE.clear]??0)>0;
    const hinge=x+TILE-4;
    c.fillStyle='#3f363c';c.fillRect(hinge-2,y-2,6,6);
    c.fillStyle='#c3a28a';c.fillRect(hinge-2,y-2,6,1);
    c.fillStyle=clear?'#91c6ab':'#bb6c52';c.fillRect(hinge-5,y+5,4,5);
    for(let i=0;i<(clear?2:9);i++){
      const top=y+7+i*8;
      c.fillStyle='#393e46';c.fillRect(hinge-2,top,5,7);
      c.fillStyle='#8c7780';c.fillRect(hinge-2,top,1,6);
    }
  }
}
