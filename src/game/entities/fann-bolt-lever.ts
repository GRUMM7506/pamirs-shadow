import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {actionLabel} from '../../engine/input';
import {FANN_BOLT_COPY} from '../../story/expedition-fann-bolt';
import {promptLabel} from '../../ui/labels';
import {FANN_BOLT_LEVER,isAuthoredFannBolt} from '../../world/fann-bolt';
import {FANN_DRAIN_LATCH} from '../../world/fann-drain';
import {FANN_ECHO_FLAG} from '../../world/fann-echo';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {routeGuidanceMode} from '../route-guidance';

const IRON='#95a19f';
const AMBER='#f2c391';
const SEA='#b7e0d0';

export class FannBoltLever extends Entity {
  constructor() {
    super();
    this.x=FANN_BOLT_LEVER.x*TILE+2;
    this.y=FANN_BOLT_LEVER.y*TILE+1;
    this.w=12;
    this.h=15;
    this.hittable=true;
  }

  private get foot():number { return this.y+this.h; }

  private visible(p:Play,limit:number):boolean {
    const hero=p.player,dx=this.cx-hero.cx,dy=this.cy-hero.cy;
    const d=Math.hypot(dx,dy);
    if(d>limit)return false;
    const steps=Math.max(1,Math.ceil(d));
    for(let i=1;i<=steps;i++)if(p.map.solidRect(hero.cx+dx*i/steps,hero.cy+dy*i/steps,1,1))return false;
    return true;
  }

  private beside(p:Play):boolean {
    const hero=p.player,b=hero.body;
    return !p.modal&&!p.rush&&isAuthoredFannBolt(p.def)&&hero.state==='normal'&&hero.onGround&&!hero.inWater&&
      Math.abs(hero.bottom-this.foot)<=2&&p.map.solidRect(b.x+b.w/2,hero.bottom+1,1,1)&&this.visible(p,27);
  }

  private released(p:Play):boolean { return (p.save.flags[FANN_DRAIN_LATCH]??0)>0; }

  override onHit(p:Play,_dmg:number,dir:number,kind:HitKind):boolean {
    if(this.released(p)||kind!=='melee'||Math.sign(this.cx-p.player.cx)!==dir||!dir||!this.beside(p))return false;
    const copy=FANN_BOLT_COPY[p.game.settings.lang];
    // hasFannPassage is deliberately not used: historic Dark wins allow
    // earlier exits but do not constitute an answer from the Echo.
    if((p.save.flags[FANN_ECHO_FLAG]??0)<=0){
      sound.sfx('clink');
      p.toastMsg(copy.locked,AMBER);
      return false;
    }
    p.save.flags[FANN_DRAIN_LATCH]=1;
    sound.sfx('lever',.83);
    p.ring(this.cx,this.cy,24,SEA,13);
    p.toastMsg(copy.released,SEA);
    p.autosave();
    // This is a mechanical strike, not a combat hit that would recharge light.
    return false;
  }

  override lights(p:Play):void {
    if(this.visible(p,76))p.lightLayer.add(this.cx,this.cy,15,this.released(p)?SEA:AMBER,.19,0,true);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void {
    const set=this.released(p);
    const px=(color:string,dx:number,dy:number,w:number,h:number)=>{
      c.fillStyle=color;c.fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
    };
    // Clamped iron keeper and battered brass face; the retired bar
    // stays mechanically supported, never floating over the chassis.
    px('#33343e',-4,12,20,3);px('#896b56',-3,12,18,1);
    px('#43454d',-2,5,16,7);px(IRON,-2,5,16,1);
    px('#24252e',2,7,8,4);
    px('#584947',-1,2,4,10);px('#867771',-1,2,1,9);
    px('#584947',9,2,4,10);px('#867771',12,2,1,9);
    if(set){
      px('#827875',2,6,9,3);px(SEA,3,6,7,1);
      px('#73655d',5,9,3,3);
    }else{
      px('#917063',1,3,10,6);px(AMBER,1,3,10,1);
      px('#443b3c',4,5,1,2);px('#443b3c',7,5,1,2);
      px('#bd8b64',4,9,4,2);
    }
    if(set||!this.beside(p))return;
    const guide=routeGuidanceMode(p.save.routeGuidance);
    if(guide==='explore')return;
    const copy=FANN_BOLT_COPY[p.game.settings.lang];
    if(guide==='help'&&(p.save.flags[FANN_ECHO_FLAG]??0)>0)
      promptLabel(p,x+6,y-14,copy.strike,p.input.device==='touch'?null:actionLabel(p.input,'attack'));
    else promptLabel(p,x+6,y-14,copy.dent,null);
  }
}
