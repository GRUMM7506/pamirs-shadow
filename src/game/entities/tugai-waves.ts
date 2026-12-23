import {sound} from '../../audio/sound';
import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {drawWavesTrialPattern} from '../../gfx/expedition-waves';
import {WAVES_PATTERN,WAVES_WORDS,wavesPatternKnown} from '../../story/expedition-waves';
import {promptLabel} from '../../ui/labels';
import {WAVES_LAYOUT as L} from '../../world/waves-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Wolf} from './enemies';
import {prompt} from './items';

const TELL=55;
const EAST_RESET=82*TILE;
const [LEFT,RIGHT,FLOOR]=L.arena;
const floor=FLOOR*TILE;
const wood='#4d4630', brass='#b89453', pale='#e7dec3';
type Phase='idle'|'warning'|'live';

function paint(c:CanvasRenderingContext2D,color:string,x:number,y:number,w:number,h:number):void{
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}

export class TugaiWavesRunner extends Wolf {
  private remainingRun=0;
  private launched=false;

  constructor(p:Play,x:number,readonly direction:1|-1){
    super(p,x,FLOOR-1);
    this.challengeOnly=true;
    this.hp=this.maxHp=Math.round(3*this.ngMul);
    this.touchDamage=0;
    this.facing=direction;
  }

  override move(p:Play,vx:number,vy:number):[boolean,boolean]{
    // Applies to hit knockback too, not just the directed rush.
    const remaining=vx<0?Math.min(0,LEFT*TILE-this.x):Math.max(0,(RIGHT+1)*TILE-this.x-this.w);
    return super.move(p,vx<0?Math.max(vx,remaining):Math.min(vx,remaining),vy);
  }

  override update(p:Play):void{
    this.touchDamage=0;
    if(!this.base(p)||this.dead)return;
    const player=p.player;
    const target=player.cx>=LEFT*TILE&&player.cx<=(RIGHT+1)*TILE&&player.bottom>=floor-4*TILE&&player.bottom<=floor+1;
    const dx=player.cx-this.cx;
    if(!this.launched){
      // The bank as a whole signalled the first run; survivors wind up individually thereafter.
      this.launched=true;
      this.remainingRun=145;
      this.setState(2);
    }
    if(this.state===2){
      if(target)this.touchDamage=1;
      const edge=this.facing<0?this.x<=LEFT*TILE:this.x+this.w>=(RIGHT+1)*TILE;
      if(--this.remainingRun<=0||edge||this.move(p,this.facing*3.15,0)[0]){
        this.setState(3);
        this.touchDamage=0;
      }
    }else if(this.state===1){
      if(this.windup<=0){this.remainingRun=22;this.setState(2);}
    }else if(this.state===3){
      if(this.stateT>=24)this.setState(0);
    }else if(target){
      this.facing=dx<0?-1:1;
      if(Math.abs(dx)<92){
        this.setState(1);
        this.windup=28;
        sound.sfx('growl',.8,.55);
      }else this.move(p,this.facing*1.24,0);
    }
    this.gravity(p);
  }
}

function dryReach(p:Play,[tx,ty]:readonly [number,number],radius=21):boolean{
  const q=p.player;
  return q.state==='normal'&&q.onGround&&!q.inWater&&q.bottom===(ty+1)*TILE&&
    p.map.get(tx,ty)===T.EMPTY&&p.map.get(tx,ty+1)===T.SOLID&&Math.abs(q.cx-(tx+.5)*TILE)<radius;
}

export class TugaiWavesTrial extends Entity {
  phase:Phase='idle';
  round:0|1=0;
  warning=0;
  wave:TugaiWavesRunner[]=[];

  constructor(){
    super();
    this.x=(L.gong[0]+.5)*TILE;
    this.y=(L.gong[1]+1)*TILE;
    // Cover the entire small stage in the entity render cull, not just the gong.
    this.w=160;
    this.h=16;
  }

  private cancel(p:Play,announce=true):void{
    for(const runner of this.wave){runner.touchDamage=0;runner.dead=true;}
    this.wave=[];
    this.warning=0;
    this.phase='idle';
    this.round=0;
    if(announce&&p.hp>0)p.toastMsg(WAVES_WORDS[p.game.settings.lang].abort,'#e0d8bd');
  }

  private warn(p:Play,n:0|1):void{
    this.round=n;this.phase='warning';this.warning=TELL;
    sound.sfx('lever',.85,n===0?.75:1.03);
    p.toastMsg(WAVES_WORDS[p.game.settings.lang][n===0?'first':'second'],'#eed299');
  }

  private launch(p:Play):void{
    const direction=this.round===0?1:-1;
    const starts=this.round===0?[39,44]:[66,61];
    this.wave=starts.map(x=>new TugaiWavesRunner(p,x,direction));
    for(const runner of this.wave){
      runner.px=runner.x;runner.py=runner.y;
      p.ents.push(runner);
    }
    this.phase='live';
  }

  override update(p:Play):void{
    if(this.phase!=='idle'&&(p.hp<=0||p.deathT>0)){this.cancel(p,false);return;}
    if(p.modal||p.deathT>0||p.respawnT>0)return;
    if(this.phase==='idle'){
      if(!p.input.pressed('up')||!dryReach(p,L.gong))return;
      p.input.consume();
      this.warn(p,0);
      return;
    }
    // Cancel before checking health, including when the last hit and rope
    // press happened on the same real Play tick.
    const rope=p.input.pressed('up')&&dryReach(p,L.rope);
    if(rope||p.player.cx>=EAST_RESET||p.player.cx<(LEFT-2)*TILE){
      if(rope){p.input.consume();sound.sfx('lever',.72,.55);}
      this.cancel(p);
      return;
    }
    if(this.phase==='warning'){
      if(--this.warning<=0)this.launch(p);
      return;
    }
    if(this.wave.some(e=>e.dead&&!(e.hp<=0))){this.cancel(p);return;}
    if(!this.wave.length||!this.wave.every(e=>e.dead&&Number.isFinite(e.hp)&&e.hp<=0))return;
    this.wave=[];
    if(this.round===0){this.warn(p,1);return;}
    this.phase='idle';this.round=0;this.warning=0;
    if(!wavesPatternKnown(p.save)){
      p.save.flags[WAVES_PATTERN]=1;
      p.autosave();
    }
    p.toastMsg(WAVES_WORDS[p.game.settings.lang].done,'#c2d6a1');
    sound.sfx('upgrade',.7,.95);
  }

  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const left=this.x-x,top=this.y-y;
    const local=(tx:number)=>((tx+.5)*TILE-left);
    const gx=local(L.gong[0]),rr=local(L.rope[0]),px=local(L.pattern[0]);
    paint(c,wood,gx-12,y-24,4,25);paint(c,wood,gx+8,y-24,4,25);
    paint(c,wood,gx-12,y-25,24,3);
    paint(c,brass,gx-7,y-20,14,13);
    paint(c,'#d2ad69',gx-4,y-19,8,8);
    paint(c,'#6e5131',gx-2,y-16,4,4);
    // White rope has an actual post and low visible loop.
    paint(c,wood,rr+6,y-27,5,28);paint(c,wood,rr-6,y-25,16,3);
    paint(c,pale,rr-3,y-23,2,16);
    paint(c,pale,rr-4,y-8,4,3);paint(c,'#a89a7c',rr-3,y-7,2,1);
    drawWavesTrialPattern(c,p.def,p.save,left,top);
    const words=WAVES_WORDS[p.game.settings.lang];
    if(this.phase==='idle'&&dryReach(p,L.gong))prompt(p,gx,y-28,words.gong);
    if(this.phase!=='idle'&&dryReach(p,L.rope))prompt(p,rr,y-30,words.rope);
    if(wavesPatternKnown(p.save)&&dryReach(p,L.pattern,12))promptLabel(p,px,y-26,words.pattern,null);
    if(this.phase==='warning'){
      const bank=L.banks[this.round],n=this.round===0?1:-1;
      const amber=p.game.settings.flashes===false?'#d0a559':this.warning%16<8?'#f0ca7c':'#b48e4e';
      // The real bank of origin is visible even with effects/audio disabled.
      for(const edge of [bank[0]+3,bank[1]-4]){
        const pos=local(edge);
        paint(c,wood,pos,y-14,2,15);
        paint(c,amber,pos+(n<0?-5:1),y-13,6,3);
      }
    }
  }
}
