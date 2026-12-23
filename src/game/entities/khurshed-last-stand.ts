import {TILE} from '../../config';
import {ASHT_FOLD_LAYOUT} from '../../world/asht-fold-route';
import type {Difficulty} from '../difficulty';
import {Entity} from '../entity';
import type {Play} from '../play';

export type StandBeat='low'|'high'|'ram';
export type StandPhase='tell'|'active'|'gap'|'open';
export type StandTell={
  readonly beat:StandBeat|'open';readonly phase:StandPhase;readonly elapsed:number;readonly duration:number;
  readonly direction:1|-1;readonly x:number;readonly floor:number;readonly mouth?:number;
  readonly round:number;readonly step:number;readonly count:number;
  readonly flight?:Readonly<{from:number;to:number;y:number}>;
};
type StandTier={
  hp:number;threshold:number;sequence:readonly StandBeat[];tell:number;ramTell:number;
  gap:number;open:number;speed:number;reach:number;
};
const easy={hp:1.14,threshold:.13,sequence:['low','high'],tell:52,ramTell:64,gap:25,open:128,speed:4.7,reach:292} as const;
const normal={hp:1.27,threshold:.16,sequence:['low','high','ram'],tell:42,ramTell:56,gap:22,open:104,speed:5.5,reach:352} as const;
const hard={hp:1.25,threshold:.19,sequence:['high','low','ram','low'],tell:35,ramTell:47,gap:19,open:89,speed:6.15,reach:370} as const;
export const KHURSHED_STAND_TIERS:Readonly<Record<Difficulty,StandTier>>={easy,normal,hard,hardcore:hard};

const [laneL,laneR,floorRow]=ASHT_FOLD_LAYOUT.lane;
const LEFT=laneL*TILE,RIGHT=(laneR+1)*TILE;
export const KHURSHED_STAND_FLOOR=floorRow*TILE;

export function standFlight(center:number,beat:'low'|'high',direction:1|-1,reach:number){
  const inside=(x:number)=>Math.max(LEFT+12,Math.min(RIGHT-12,x));
  const from=inside(center+direction*42);
  return {from,to:inside(from+direction*reach),y:KHURSHED_STAND_FLOOR-(beat==='low'?10:46)};
}

type Caller=Entity&{awake:boolean;dyingT:number};

/** The final staff deliberately passes only once. It cannot return behind
 * the courier during the next warning, as the standard Crook would. */
export class KhurshedStandSweep extends Entity {
  distance=0;

  constructor(readonly owner:Caller,readonly lane:'low'|'high',readonly direction:1|-1,
    private readonly speed:number,private readonly reach:number){
    super();
    this.w=24;this.h=8;this.z=2;this.touchDamage=1;
    const line=standFlight(owner.cx,lane,direction,reach);
    this.x=line.from-this.w/2;
    this.y=line.y-this.h/2;
    this.px=this.x;this.py=this.y;
  }

  retire():void{this.dead=true;this.touchDamage=0;}

  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.bossActive!==this.owner||!this.owner.awake||this.owner.dead||
        this.owner.dyingT>0||this.distance>=this.reach){this.retire();return;}
    const d=Math.min(this.speed,this.reach-this.distance),next=this.x+this.direction*d;
    if(next<LEFT||next+this.w>RIGHT||p.map.solidRect(next,this.y,this.w,this.h)){
      this.retire();return;
    }
    this.x=next;
    this.distance+=d;
  }

  override render(c:CanvasRenderingContext2D,_p:Play,x:number,y:number):void{
    // Project the spinning hook inside its true eight-pixel contact band.
    // A vertical sprite would suggest that the overhead sweep can hit feet.
    c.save();
    c.translate(x+this.w/2,y+this.h/2);
    const turn=Math.cos(this.distance*.15);
    c.scale(this.direction*(.86+.14*Math.abs(turn)),turn>=0?1:-1);
    c.fillStyle='#48332d';c.fillRect(-11,-2,22,4);
    c.fillStyle='#d8aa75';c.fillRect(-10,-1,19,2);
    c.fillStyle='#a56b48';c.fillRect(8,-3,3,3);
    c.fillStyle='#e7c18e';c.fillRect(9,-4,3,2);
    c.restore();
  }
}
