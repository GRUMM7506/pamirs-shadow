import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {pipeTrialFrame} from '../../gfx/fann-pipe-trial';
import {PIPE_TRIAL_TICKS,PIPE_WORDS} from '../../story/expedition-fann-pipe';
import {FANN_PIPE_LAYOUT as L,isAuthoredFannPipe} from '../../world/fann-pipe';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';

export type PipeTrialPhase='idle'|'armed'|'landed'|'miss';
const cream='#e7d3b4';
export class FannPipeTrial extends Entity{
  private mode:PipeTrialPhase='idle';
  private primedAt=0;
  private missedAt=0;
  private lift=false;
  get phase():PipeTrialPhase{return this.mode;}
  remaining(now:number):number{return this.mode==='armed'?Math.max(0,PIPE_TRIAL_TICKS-(now-this.primedAt)):0;}
  progress(now:number):number{return this.mode==='armed'?Math.max(0,Math.min(1,(now-this.primedAt)/PIPE_TRIAL_TICKS)):0;}
  constructor(){super();const [x,y,w]=L.strike;this.x=x*TILE;this.y=y*TILE;this.w=w*TILE;this.h=5;this.hittable=true;}
  private mounted(p:Play):boolean{
    if(!isAuthoredFannPipe(p.def))return false;
    const [x,y,w]=L.strike,[l,r,f]=L.high;
    for(let tx=x;tx<x+w;tx++)if(p.map.get(tx,y)!==T.EMPTY||p.map.get(tx,y+1)!==T.EMPTY||p.map.get(tx,L.water[1])!==T.WATER)return false;
    for(let tx=l;tx<=r;tx++)if(p.map.get(tx,f)!==T.ONEWAY||p.map.get(tx,f-1)!==T.EMPTY)return false;
    return true;
  }
  override onHit(p:Play,_dmg:number,_dir:number,kind:HitKind):boolean{
    const q=p.player,swing=p.attack;
    if(!this.mounted(p)||kind!=='pogo'||!p.has('pogo')||!swing||swing.dir!=='down'||!swing.hit.has(this)||
      swing.pogoDone||q.onGround||q.inWater||q.state!=='normal'||q.body.vy<=0||
      q.bottom<this.y-20||q.bottom>this.y+2)return false;
    // Identical native pogo impulse, but not a combat hit or a charge mint.
    swing.pogoDone=true;q.pogo();p.attackCd=Math.min(p.attackCd,10);q.pogoSafe=12;
    if(this.mode!=='landed'){
      this.mode='armed';this.primedAt=p.roomTime;this.lift=false;
      p.toastMsg(PIPE_WORDS[p.game.settings.lang].armed,cream);
    }
    return false;
  }
  private fail(p:Play):void{
    this.mode='miss';this.missedAt=p.roomTime;this.lift=false;
    p.toastMsg(PIPE_WORDS[p.game.settings.lang].miss,cream);
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.mounted(p)){this.mode='idle';this.lift=false;return;}
    if(this.mode==='miss'&&p.roomTime-this.missedAt>=48){this.mode='idle';return;}
    if(this.mode!=='armed')return;
    const q=p.player,[l,r,f]=L.high;
    if(!this.remaining(p.roomTime)||q.inWater||q.state!=='normal'||!q.doubleAvail||!q.starAvail||!q.dashAvail){
      this.fail(p);return;
    }
    // A genuinely airborne rising body after low contact, then actual
    // native downward landing on the high one-way ledge, not a switch or
    // mere overlap while swimming underneath.
    if(!q.onGround&&q.body.vy<0&&q.bottom<=this.y-16)this.lift=true;
    if(!q.onGround)return;
    if(this.lift&&q.bottom===f*TILE&&q.cx>=l*TILE&&q.cx<(r+1)*TILE&&p.map.get(Math.floor(q.cx/TILE),f)===T.ONEWAY){
      this.mode='landed';p.toastMsg(PIPE_WORDS[p.game.settings.lang].landed,cream);return;
    }
    this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.mounted(p))return;
    const [l,,f]=L.high,camX=this.x-x,camY=this.y-y;
    pipeTrialFrame(c,x+this.w/2,y,(l+.5)*TILE-camX,f*TILE-camY,this.phase,this.progress(p.roomTime));
  }
}
