import { sound } from '../../audio/sound';
import { TILE } from '../../config';
import { T } from '../../engine/tilemap';
import {
  OPTICS_LENS_FLAG, OPTICS_SHAFT_WORDS, opticsPostPeak, opticsShaftAuthorized,
} from '../../story/expedition-optics-shaft';
import { promptLabel } from '../../ui/labels';
import { Entity } from '../entity';
import type { Play } from '../play';
import { prompt } from './items';

const COPPER = '#e1aa76';
const SIGNAL_TICKS = [1, 29] as const;
const PULSE_DURATION = 14;
const paint = (c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void => {
  c.fillStyle = color;
  c.fillRect(Math.round(x),Math.round(y),w,h);
};

/** Lower-frame lever in p_star, not the Farhod quest's other shutter or signal lens. */
export class OpticsShaftControl extends Entity {
  private elapsed = 0;
  private active = false;
  readonly socket:readonly [number,number];
  readonly indicator:readonly [number,number];

  constructor(control:readonly [number,number]) {
    super();
    this.socket=[(control[0]+.5)*TILE,(control[1]+1)*TILE];
    this.indicator=[this.socket[0]+16,this.socket[1]-14];
    this.x=Math.min(this.socket[0],this.indicator[0])-18;
    this.y=Math.min(this.socket[1]-34,this.indicator[1]-10);
    this.w=Math.max(this.socket[0],this.indicator[0])+18-this.x;
    this.h=Math.max(this.socket[1],this.indicator[1]+10)-this.y;
  }

  /** Zero for an already-open frame loaded from a save, counting only actual local sweeps. */
  get signaled():number {
    return SIGNAL_TICKS.filter(tick=>this.elapsed>=tick).length;
  }

  get signaling():boolean {
    return this.active && SIGNAL_TICKS.some(tick=>this.elapsed>=tick&&this.elapsed<tick+PULSE_DURATION);
  }

  nearControl(p:Play):boolean {
    const pl=p.player,[x,floor]=this.socket;
    return pl.state==='normal'&&!pl.inWater&&!pl.wading&&pl.onGround&&pl.body.onGround(p.map)&&
      pl.bottom===floor&&Math.abs(pl.cx-x)<=17&&p.map.get(Math.floor(x/TILE),floor/TILE)===T.SOLID&&
      !p.map.solidRect(Math.floor(Math.min(pl.cx,x)),floor-12,Math.ceil(Math.abs(pl.cx-x))+1,1);
  }

  override update(p:Play):void {
    if(p.modal)return;
    if(this.active && ++this.elapsed>=SIGNAL_TICKS[1]+PULSE_DURATION)this.active=false;
    if(!p.input.pressed('up')||p.input.pressed('attack')||!this.nearControl(p)||
        !opticsPostPeak(p.save)||opticsShaftAuthorized(p.save))return;
    p.input.consume();
    p.save.flags[OPTICS_LENS_FLAG]=1;
    p.autosave();
    p.toastMsg(OPTICS_SHAFT_WORDS[p.game.settings.lang].opened,COPPER);
    sound.sfx('clink',.83,.54);
    this.elapsed=1;
    this.active=true;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const [cx,fy]=[x+this.socket[0]-this.x,y+this.socket[1]-this.y];
    const [ix,iy]=[x+this.indicator[0]-this.x,y+this.indicator[1]-this.y];
    const open=opticsShaftAuthorized(p.save);
    const bright=this.signalVisible(p);
    // Pedestal stands on physical stone. The pivot throws the lever in two visibly distinct poses.
    paint(c,'#353449',cx-10,fy-4,20,4);
    paint(c,'#544e55',cx-4,fy-19,8,15);
    paint(c,'#898181',cx-3,fy-18,2,14);
    paint(c,'#373444',cx-9,fy-26,18,9);
    paint(c,'#7e6053',cx-8,fy-26,16,2);
    paint(c,'#bd9978',cx-4,fy-23,8,4);
    for(let j=0;j<9;j++){
      paint(c,j>5?COPPER:'#68524d',cx+(open?j:-j),fy-21-Math.floor(j/2),2,3);
    }
    // Small windows on a bracket bolted into the same operator pedestal, not a floating light.
    paint(c,'#544e55',cx+3,iy+1,14,3);
    paint(c,'#898181',cx+4,iy+1,10,1);
    paint(c,'#292b3a',ix-9,iy-6,18,12);
    paint(c,'#78675f',ix-8,iy-6,16,2);
    paint(c,'#aa9078',ix-8,iy+3,1,1);
    paint(c,'#aa9078',ix+7,iy+3,1,1);
    for(let i=0;i<2;i++){
      const px=ix-6+7*i;
      paint(c,'#191d2a',px,iy-2,5,6);
      paint(c,open?'#91b2a5':'#886e60',px+1,iy-1,3,4);
      if(bright&&this.signaled===i+1)paint(c,COPPER,px,iy-2,5,5);
    }
    if(!this.nearControl(p))return;
    const words=OPTICS_SHAFT_WORDS[p.game.settings.lang];
    if(open)promptLabel(p,cx,fy-32,words.already,null);
    else if(opticsPostPeak(p.save))prompt(p,cx,fy-32,words.open);
    else promptLabel(p,cx,fy-32,words.closed,null);
  }

  signalVisible(p:Play):boolean {
    return p.game.settings.flashes&&this.signaling;
  }

  override lights(p:Play):void {
    if(!opticsShaftAuthorized(p.save))return;
    const [x,y]=this.indicator;
    p.lightLayer.add(x,y,22,'#b1b59b',.27);
    if(this.signalVisible(p))p.lightLayer.add(x,y,34,COPPER,.27);
  }
}

/** Stationary confirmation on the two stone landings inside the shaft. */
export class OpticsShaftStatus extends Entity {
  constructor(tx:number,ty:number) {
    super();
    this.x=tx*TILE+2;
    this.y=(ty+1)*TILE-27;
    this.w=12;
    this.h=27;
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const open=opticsShaftAuthorized(p.save);
    paint(c,'#3a3745',x-2,y+24,16,3);
    paint(c,'#57515a',x+4,y+8,4,16);
    paint(c,'#8b776d',x+4,y+8,1,15);
    paint(c,'#313039',x,y,12,12);
    paint(c,'#8b776d',x+1,y,10,2);
    paint(c,open?'#9cb6a8':'#85695d',x+3,y+3,6,5);
    if(open)paint(c,'#c7c8a3',x+4,y+4,4,1);
  }

  override lights(p:Play):void {
    if(opticsShaftAuthorized(p.save))p.lightLayer.add(this.cx,this.y+5,24,'#acb798',.24);
  }
}
