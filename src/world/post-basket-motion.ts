import { TILE } from '../config';
import { T,type Solid,type Tilemap } from '../engine/tilemap';
import type { Player } from '../game/player';
import { POST_BASKET_LAYOUT as a } from './expedition-post-basket';

/** One physically carried room-local postal run. Shared by Play and validator replay. */
export class PostBasketMotion {
  readonly deck:Solid;
  private phase:'parked'|'armed'|'west'|'dock'|'east'='parked';
  private timeout=0;
  public anchor=true;
  public delivered=false;
  public ringX:number;
  public readonly ringY:number;

  constructor(map:Tilemap,tx:number,ty:number){
    this.ringX=(tx+.5)*TILE;this.ringY=(ty+.5)*TILE;
    this.deck={x:a.basket[0]*TILE,y:a.basket[2]*TILE,w:a.basket[3]*TILE,h:7,
      dx:0,dy:0,active:true,oneWay:true};
    map.solids.push(this.deck);
  }

  private riding(q:Player):boolean{
    const d=this.deck;
    return q.bottom===d.y&&q.body.vy>=0&&q.x+q.body.w>d.x&&q.x<d.x+d.w;
  }

  private move(q:Player,map:Tilemap,delta:number,riding:boolean):void{
    this.deck.x+=delta;this.deck.dx=delta;this.ringX+=delta;
    if(riding){
      q.body.moveX(map,delta);
      q.platformDx=delta;
    }
  }

  update(q:Player,map:Tilemap,unlocked:boolean):boolean{
    this.deck.dx=0;
    q.platformDx=0; // Carry only for the frame actually supported by this basket.
    if(this.phase==='parked'){
      this.anchor=true;
      if(unlocked&&q.state==='hook'&&q.hookTarget?.x===this.ringX&&
          q.hookTarget.y===this.ringY&&Math.hypot(q.cx-this.ringX,q.cy-this.ringY)<24){
        for(let k=1;k<6;k++){
          if(map.at(q.cx+(this.ringX-q.cx)*k/6,q.cy+(this.ringY-q.cy)*k/6)===T.SOLID)return false;
        }
        this.phase='armed';this.timeout=110;return true;
      }
    }else if(this.phase==='armed'){
      if(this.riding(q)){this.phase='west';this.anchor=false;}
      else if(--this.timeout===0)this.phase='parked';
    }else if(this.phase==='west'){
      const here=a.basket[1]*TILE;
      this.move(q,map,-Math.min(3,this.deck.x-here),this.riding(q));
      if(this.deck.x===here){this.delivered ||= this.riding(q);this.phase='dock';this.timeout=105;}
    }else if(this.phase==='dock'){
      if(--this.timeout===0)this.phase='east';
    }else if(this.phase==='east'){
      const here=a.basket[0]*TILE;
      this.move(q,map,Math.min(3,here-this.deck.x),this.riding(q));
      if(this.deck.x===here){this.phase='parked';this.anchor=true;}
    }
    return false;
  }
}
