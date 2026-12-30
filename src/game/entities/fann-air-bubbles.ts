import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {Entity} from '../entity';
import type {Play} from '../play';

type Bubble={x:number;y:number;phase:number;speed:number;age:number};

/** Closed visual-only column: this never modifies Player.air or water velocity. */
export class FannAirBubbles extends Entity {
  private bubbles:Bubble[]=[];
  constructor(tx:number,ty:number){
    super();
    this.x=tx*TILE;
    this.y=ty*TILE;
  }

  private wet(p:Play,x:number,y:number):boolean {
    return p.map.raw(Math.floor(x/TILE),Math.floor(y/TILE))===T.WATER&&!p.map.solidRect(x,y,1,1);
  }

  override update(p:Play):void {
    for(let i=this.bubbles.length-1;i>=0;i--){
      const b=this.bubbles[i]!;
      const x=b.x+Math.sin(b.age*.17+b.phase)*.12,y=b.y-b.speed;
      if(!this.wet(p,b.x,b.y)||!this.wet(p,x,y)||!this.wet(p,x,y-1)){
        this.bubbles.splice(i,1);
      }else{
        b.x=x;b.y=y;b.age++;
      }
    }
    const offset=Math.floor(this.x/TILE)*7+Math.floor(this.y/TILE)*3;
    if((this.t+offset)%15!==0||this.bubbles.length>=12)return;
    const seq=Math.floor((this.t+offset)/15);
    const x=this.x+5+(seq*7)%6,y=this.y+TILE-4;
    if(this.wet(p,x,y)&&this.wet(p,x,y-1))this.bubbles.push({x,y,phase:seq*.7,speed:.74+(seq%3)*.17,age:0});
  }

  private visible(p:Play,x:number,y:number):boolean {
    if(!this.wet(p,x,y)||!this.wet(p,x,y-1))return false;
    const pl=p.player,dx=x-pl.cx,dy=y-pl.cy,d=Math.hypot(dx,dy);
    if(d>160)return false;
    const steps=Math.max(1,Math.ceil(d/2));
    for(let i=1;i<steps;i++)if(p.map.solidRect(pl.cx+dx*i/steps,pl.cy+dy*i/steps,1,1))return false;
    return true;
  }

  // Draw after the liquid pass but never through a dry cell, the hull,
  // or a shutter. No global particles remain when the water level changes.
  renderEmit(ctx:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    for(const b of this.bubbles){
      const wx=Math.round(b.x),wy=Math.round(b.y);
      if(!this.visible(p,wx,wy))continue;
      const px=Math.round(x+wx-this.x),py=Math.round(y+wy-this.y);
      ctx.fillStyle='#a9d5d3';ctx.fillRect(px,py,1,1);
      if(b.age%3===0){ctx.fillStyle='#658f96';ctx.fillRect(px,py-1,1,1);}
    }
  }
}
