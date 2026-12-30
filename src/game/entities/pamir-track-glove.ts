import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {trackMittenFrame,type TrackMittenPhase} from '../../gfx/pamir-track-mitten';
import {TRACK_GLOVE_WORDS} from '../../story/expedition-pamir-track-three';
import {PAMIR_TRACK03_LAYOUT as L,isAuthoredPamirTrack03} from '../../world/pamir-track03-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Pos=readonly[number,number];
type Side=1|-1;
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const floor=L.ice[2]*TILE,gapLeft=L.gap[0]*TILE,gapRight=(L.gap[1]+1)*TILE,cream='#e8d5b0';
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
function owned(p:Play):boolean{return p.save.abilities.includes('wall')&&p.save.abilities.includes('dash')&&p.has('wall')&&p.has('dash');}
export function trackGloveMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack03(p.def)||!mount(p,L.control)||!mount(p,L.glove))return false;
  for(const [x,t,b] of [L.leftWall,L.rightWall])for(let y=t;y<=b;y++)if(p.map.raw(x,y)!==T.SOLID)return false;
  const [cl,cr,cy]=L.ceiling;
  for(let x=cl;x<=cr;x++)if(p.map.raw(x,cy)!==T.SOLID)return false;
  for(let x=L.ice[0];x<=L.ice[1];x++)if(p.map.raw(x,L.ice[2])!==T.ICE)return false;
  for(let x=L.gap[0];x<=L.gap[1];x++)if(p.map.raw(x,L.gap[2])!==T.EMPTY)return false;
  for(let x=L.finish[0];x<=L.finish[1];x++)if(p.map.raw(x,L.finish[2])!==T.SOLID)return false;
  return true;
}
export class PamirTrackGlove extends Entity{
  private mode:TrackMittenPhase='idle';
  private sides:Side[]=[];
  private jumps=0;
  private iceGround=false;
  private tookOff=false;
  private startedDash=false;
  private credit=0;
  private lastX=0;
  private wasDashing=false;
  private passed=false;
  private clock=0;
  get phase():TrackMittenPhase{return this.mode;}
  get contactSides():readonly Side[]{return [...this.sides];}
  get wallJumps():number{return this.jumps;}
  get iceWitness():boolean{return this.iceGround;}
  get iceLaunch():boolean{return this.tookOff;}
  get dashWitness():boolean{return this.startedDash;}
  get dashDistance():number{return this.credit;}
  get earned():boolean{return this.mode==='earned';}
  constructor(){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);}
  private ray(p:Play,a:Pos,b:Pos):boolean{
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,1,1))return false;
    return true;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return mount(p,[x,y])&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&p.map.raw(Math.floor(q.cx/TILE),y+1)===T.SOLID&&
      this.ray(p,[q.cx,q.cy],[center(x),feet(y)-16]);
  }
  private contact(p:Play,side:Side):boolean{
    const q=p.player,[x,t,b]=side===1?L.rightWall:L.leftWall;
    const face=(side===1?x:x+1)*TILE,edge=side===1?q.x+q.body.w:q.x;
    if(q.wallDir!==side||q.onGround||q.state!=='normal'||Math.abs(edge-face)>2||
      q.y+4>=(b+1)*TILE||q.bottom-4<=t*TILE)return false;
    return p.map.solidRect(side===1?edge:edge-2,q.y+4,2,q.body.h-8);
  }
  private clear(mode:TrackMittenPhase='idle'):void{
    this.mode=mode;this.sides=[];this.jumps=0;this.iceGround=this.tookOff=this.startedDash=this.wasDashing=this.passed=false;
    this.credit=this.lastX=this.clock=0;
  }
  private fail(p:Play):void{
    this.mode='miss';this.tookOff=this.startedDash=this.wasDashing=false;
    p.toastMsg(TRACK_GLOVE_WORDS[p.game.settings.lang].miss,cream);
  }
  private active(p:Play):boolean{
    return this.mode!=='idle'&&this.mode!=='miss'&&this.mode!=='earned'&&owned(p)&&trackGloveMounted(p);
  }
  /** Native wall jump supplies the real source edge and away direction;
   * neither a grace-only jump nor sticking to the same wall qualifies. */
  recordWallJump(p:Play,x:number,y:number,dir:number):void{
    const q=p.player;
    if(!this.active(p)||this.jumps>=2||!p.input.pressed('jump')||q.body.vy>=0||
      (dir!==-1&&dir!==1)||p.input.axisX()!==dir||y!==q.cy)return;
    const side:Side=dir===-1?1:-1,expected:Side=this.jumps===0?1:-1,edge=side===1?q.x+q.body.w:q.x;
    if(side!==expected||x!==edge||!this.contact(p,side)){this.fail(p);return;}
    if(!this.sides.includes(side))this.sides.push(side);
    this.jumps++;this.clock=0;this.mode='swap';
    if(this.jumps===1)p.toastMsg(TRACK_GLOVE_WORDS[p.game.settings.lang].swapped,cream);
  }
  recordTakeoff(p:Play,x:number,y:number):void{
    const q=p.player;
    if(!this.active(p)||this.jumps!==2||!this.iceGround||this.tookOff||!p.input.pressed('jump')||
      !q.onGround||!q.onIce||q.state!=='normal'||q.body.vy>=0||x!==q.cx||y!==q.bottom||y!==floor||
      x<(L.ice[1]-1)*TILE||x>=gapLeft||p.input.axisX()!==1||p.map.raw(Math.floor(x/TILE),L.ice[2])!==T.ICE)return;
    this.tookOff=true;this.mode='dash';this.clock=0;this.lastX=x;this.passed=false;
  }
  recordDash(p:Play,x:number,y:number,dir:number):void{
    const q=p.player;
    if(!this.active(p)||!p.input.pressed('dash')||q.state!=='dash'||x!==q.cx||y!==q.cy||dir!==1)return;
    if(this.jumps!==2||!this.tookOff||q.bottom>floor||x<(L.ice[1]-1)*TILE||x>=gapRight){this.fail(p);return;}
    if(this.startedDash)return;
    this.startedDash=true;this.wasDashing=true;this.lastX=x;this.credit=0;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!trackGloveMounted(p)){this.clear();return;}
    if(p.modal)return;
    const q=p.player,w=TRACK_GLOVE_WORDS[p.game.settings.lang];
    if(this.mode==='earned'){
      if(p.input.pressed('up')&&this.near(p,L.glove)){p.input.consume();p.toastMsg(w.done,cream);}
      return;
    }
    if(this.mode==='idle'||this.mode==='miss'){
      if(p.input.pressed('up')&&this.near(p,L.control)){
        p.input.consume();if(!owned(p)){p.toastMsg(w.need,cream);return;}
        this.clear('armed');p.toastMsg(w.armed,cream);
      }
      return;
    }
    if(!owned(p)){this.clear();return;}
    if(this.jumps<2){
      const side:Side=this.jumps===0?1:-1;
      if(this.contact(p,side)&&!this.sides.includes(side)){this.sides.push(side);if(side===1)this.mode='wall';}
      if(this.sides.length&&q.onGround&&q.body.vy>=0&&q.bottom>=feet(L.control[1])){this.fail(p);return;}
      if(this.jumps>0&&++this.clock>120){this.fail(p);return;}
      return;
    }
    if(!this.tookOff){
      if(q.onGround&&q.body.vy>=0&&q.bottom===floor&&q.onIce&&p.map.raw(Math.floor(q.cx/TILE),L.ice[2])===T.ICE&&!this.iceGround){
        this.iceGround=true;p.toastMsg(w.ice,cream);
      }
      if(q.onGround&&q.body.vy>=0&&q.bottom>floor+TILE){this.fail(p);}
      return;
    }
    if(this.startedDash){
      const x=q.cx;
      if((q.state==='dash'||this.wasDashing)&&q.bottom<=floor&&x>this.lastX)
        this.credit+=Math.max(0,Math.min(x,gapRight)-Math.max(this.lastX,gapLeft));
      this.lastX=x;this.wasDashing=q.state==='dash';
    }
    if(q.cx>=gapRight)this.passed=true;
    if(q.onGround&&q.body.vy>=0){
      const tx=Math.floor(q.cx/TILE);
      if(this.startedDash&&this.credit>=2*TILE&&this.passed&&q.bottom===floor&&tx>=L.finish[0]&&tx<=L.finish[1]&&
        p.map.raw(tx,L.finish[2])===T.SOLID){
        this.mode='earned';p.toastMsg(w.earned,cream);
      }else this.fail(p);
      return;
    }
    if(++this.clock>110||q.bottom>floor+TILE)this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!trackGloveMounted(p))return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_GLOVE_WORDS[p.game.settings.lang];
    trackMittenFrame(c,center(L.glove[0])-camX,feet(L.glove[1])-camY,this.mode,this.earned?1:0);
    if((this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control))prompt(p,x,y-43,w.start);
    if(this.earned&&this.near(p,L.glove))prompt(p,center(L.glove[0])-camX,feet(L.glove[1])-camY-59,w.read);
  }
}
