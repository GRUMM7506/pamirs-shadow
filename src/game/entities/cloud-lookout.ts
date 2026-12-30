import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {CLOUD_PASTURE_WORDS} from '../../story/expedition-cloud-pasture';
import {CLOUD_PASTURE_LAYOUT as C,isAuthoredCloudPasture} from '../../world/cloud-pasture-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {windGust} from '../player';
import {prompt} from './items';

const cream='#ead8b0';
const center=(tx:number)=>(tx+.5)*TILE;
export const CLOUD_RIBBON_POSTS=[31,41] as const;

/** The cloth is deflected by the very same ambient gust as movement.
 * Boots affect the visitor, not the wind acting on the ribbons. */
export function cloudRibbonBend(wind:number,time:number):number{
  return Math.round(wind*windGust(time)*52);
}

export class CloudLookout extends Entity{
  constructor(){
    super();
    this.x=center(C.lookout[0]);this.y=(C.lookout[1]+1)*TILE;
    this.w=12;this.h=12;
  }
  private mounted(p:Play):boolean{
    const [x,y]=C.lookout;
    return isAuthoredCloudPasture(p.def)&&p.map.get(x,y)===T.EMPTY&&
      p.map.get(x,y-1)===T.EMPTY&&p.map.get(x,y+1)===T.SOLID;
  }
  private canLook(p:Play):boolean{
    const q=p.player,f=C.lookout[1]+1;
    if(q.state!=='normal'||!q.onGround||q.inWater||q.bottom!==f*TILE||
      Math.abs(q.cx-this.x)>20||Math.abs(q.body.vx)>.72||p.map.get(Math.floor(q.cx/TILE),f)!==T.SOLID)return false;
    const dx=this.x-q.cx,dy=this.y-12-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||p.modal||!this.mounted(p)||!this.canLook(p)||!p.input.pressed('up'))return;
    p.input.consume();
    p.toastMsg(CLOUD_PASTURE_WORDS[p.game.settings.lang].view,cream);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const camX=this.x-x,camY=this.y-y,wind=p.def.wind??0;
    for(const tx of CLOUD_RIBBON_POSTS){
      const f=C.gustLaunch[2];
      if(p.map.get(tx,f)!==T.SOLID||p.map.get(tx,f-1)!==T.EMPTY||p.map.get(tx,f-2)!==T.EMPTY)continue;
      const ax=Math.round(center(tx)-camX),ay=Math.round(f*TILE-27-camY);
      const bend=cloudRibbonBend(wind,p.time),length=Math.abs(bend);
      // Pixel cloth remains attached to the stake even during the lull;
      // only the wind's actual sign and amplitude determine its length.
      c.fillStyle='#59474b';c.fillRect(ax-2,ay-1,4,3);
      const sign=Math.sign(bend);
      for(let i=0;i<=Math.max(3,length);i+=2){
        const dx=sign*i,drop=Math.round((1-length/19)*i*.28+Math.sin(i*.35+p.time*.15)*.9);
        c.fillStyle=i<3?'#bc9976':'#a96959';
        c.fillRect(ax+dx,ay+drop,2,3);
        c.fillStyle='#d0a17b';c.fillRect(ax+dx,ay+drop,2,1);
      }
    }
    // A distant roof and chimney in the real open sky of the lookout.
    // Never paint this on an adjacent preview or if geometry blocks the sight.
    if(p.player.cx>=108*TILE&&p.player.cy<11*TILE){
      const vx=center(124),floor=(C.lookout[1]+1)*TILE,vy=floor-17;
      const bottom=floor-4; // keep the foreground grass and actual floor untouched
      if(!p.map.solidRect(vx-28,vy-11,56,bottom-(vy-11))){
        const ax=Math.round(vx-camX),ay=Math.round(vy-camY);
        // The silhouette occupies the low horizon, joining the existing
        // mountain slopes at both ends. It must never float in open blue sky.
        const ridge=[13,13,12,11,9,8,6,5,4,3,3,2,2,3,4,5,6,7,8,10,11,12,13];
        for(let i=0;i<ridge.length;i++){
          const dx=2*i-ridge.length,h=ridge[i]!;
          if(h>=13)continue;
          c.fillStyle='#af9798';c.fillRect(ax+dx,ay+h,2,Math.min(3,13-h));
          if(h+3<13){
            c.fillStyle='#a18483';c.fillRect(ax+dx,ay+h+3,2,10-h);
          }
        }
        // A roof just seven pixels across in atmospheric perspective, seated
        // on the crest rather than a nearby interactive structure.
        c.fillStyle='#9a8584';c.fillRect(ax-3,ay-1,7,4);
        c.fillStyle='#776f75';c.fillRect(ax-4,ay-2,9,1);c.fillRect(ax-2,ay-3,5,1);c.fillRect(ax,ay-4,1,1);
        c.fillStyle='#929193';c.fillRect(ax+3,ay-5,1,3);
        c.fillStyle='#c0c1c0';
        for(let i=0;i<3;i++)c.fillRect(ax+3+i+Math.round(Math.sin(p.time*.025+i)),ay-7-2*i,2+i,1);
      }
    }
    if(this.canLook(p))prompt(p,Math.round(x),Math.round(y-23),CLOUD_PASTURE_WORDS[p.game.settings.lang].look);
  }
}
