import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {trackRingsChainFrame} from '../../gfx/pamir-track-rings';
import {TRACK_RINGS_WORDS} from '../../story/expedition-pamir-track-six';
import {PAMIR_TRACK06_LAYOUT as L,isAuthoredPamirTrack06} from '../../world/pamir-track06-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';

type Pos=readonly[number,number];
type Phase='idle'|'armed'|'first'|'released'|'second'|'flight'|'earned'|'miss';
type HookSample={distance:number,t:number,dx:number,dy:number,buttonUp:boolean};
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const ringsLayout=[L.first,L.second] as const;
const cream='#e8d5b0';
function owned(p:Play):boolean{return p.save.abilities.includes('hook')&&p.has('hook');}
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function trackRingsMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack06(p.def)||!mount(p,L.control)||!mount(p,L.read))return false;
  const authored=p.def.ents?.filter(e=>e.type==='anchor')??[];
  if(authored.length!==2)return false;
  for(const [x,y] of ringsLayout)if(authored.filter(e=>e.x===x&&e.y===y).length!==1||p.map.raw(x,y)!==T.EMPTY)return false;
  for(let x=L.ledge[0];x<=L.ledge[1];x++)if(p.map.raw(x,L.ledge[2])!==T.SOLID)return false;
  return true;
}
export class PamirTrackRings extends Entity{
  private mode:Phase='idle';
  private first=false;
  private pop1=false;
  private second=false;
  private pop2=false;
  private falling=0;
  private ticks=0;
  private sample:HookSample|null=null;
  private angled=false;
  private buttonReleased=false;
  private buffered=false;
  get phase():Phase{return this.mode;}
  get firstWitness():boolean{return this.first;}
  get firstReleased():boolean{return this.pop1;}
  get secondWitness():boolean{return this.second;}
  get secondReleased():boolean{return this.pop2;}
  get fallingCatch():number{return this.falling;}
  get earned():boolean{return this.mode==='earned';}
  constructor(){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);}
  private liveRing(p:Play,i:0|1):boolean{
    const [x,y]=ringsLayout[i];
    const rings=p.ents.filter(e=>e instanceof Anchor&&!e.dead);
    return rings.length===2&&rings.filter(e=>e.cx===center(x)&&e.cy===center(y)).length===1;
  }
  private valid(p:Play):boolean{return trackRingsMounted(p)&&this.liveRing(p,0)&&this.liveRing(p,1);}
  private clear(mode:Phase='idle'):void{
    this.mode=mode;this.first=this.pop1=this.second=this.pop2=this.angled=this.buttonReleased=this.buffered=false;
    this.falling=this.ticks=0;this.sample=null;
  }
  private active(p:Play):boolean{return this.valid(p)&&owned(p)&&this.mode!=='idle'&&this.mode!=='miss'&&this.mode!=='earned';}
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    if(!mount(p,[x,y])||!q.onGround||q.state!=='normal'||q.inWater||q.bottom!==feet(y)||
      Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72||p.map.raw(Math.floor(q.cx/TILE),y+1)!==T.SOLID)return false;
    const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private fail(p:Play):void{this.mode='miss';this.sample=null;p.toastMsg(TRACK_RINGS_WORDS[p.game.settings.lang].miss,cream);}
  recordInterruption(p:Play):void{if(this.active(p)&&this.mode!=='armed')this.fail(p);}
  recordHook(p:Play,x:number,y:number):void{
    const q=p.player;
    if(!this.active(p)||q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y)return;
    const [ax,ay]=ringsLayout[0],[bx,by]=ringsLayout[1];
    if(this.mode==='armed'&&p.input.pressed('dash')&&x===center(ax)&&y===center(ay)&&q.cx<x&&
      q.bottom>=feet(L.control[1])-5*TILE){
      this.first=true;this.mode='first';this.ticks=0;this.sample=null;this.buttonReleased=this.angled=this.buffered=false;
      return;
    }
    if(this.mode==='released'&&p.input.pressed('dash')&&this.pop1&&!q.onGround&&q.body.vy>0&&
      x===center(bx)&&y===center(by)&&q.cx<x&&q.cy<y){
      this.second=true;this.falling=q.body.vy;this.mode='second';this.sample=null;this.ticks=0;
      p.toastMsg(TRACK_RINGS_WORDS[p.game.settings.lang].second,cream);
      return;
    }
    this.fail(p);
  }
  private follow(p:Play,i:0|1):void{
    const q=p.player,[x,y]=ringsLayout[i],ax=center(x),ay=center(y);
    if(q.state==='hook'){
      if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay){this.fail(p);return;}
      const dx=ax-q.cx,dy=ay-q.cy,distance=Math.hypot(dx,dy);
      const buttonUp=!p.input.down('dash');
      if(i===0){
        if(q.hookT>1&&p.input.pressed('dash'))this.buffered=true;
        if(buttonUp)this.buttonReleased=true;
        if(q.hookT>=5&&dx>=2&&Math.abs(dx)>=Math.abs(dy)*.35&&q.body.vx>0)this.angled=true;
      }
      this.sample={distance,t:q.hookT,dx,dy,buttonUp};
      if(q.hookT>50)this.fail(p);
      return;
    }
    const last=this.sample;
    // Existing Player's native completed pull has an exact pop impulse and
    // a last real distance below 10px. Timeouts and wall collisions are not
    // accepted, and no motion or target state is modified here.
    if(q.state!=='normal'||!last||last.distance>=10||last.t>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||
      Math.hypot(q.cx-ax,q.cy-ay)>10){this.fail(p);return;}
    if(i===0){
      if(!this.buttonReleased||!last.buttonUp||p.input.down('dash')||this.buffered||!this.angled){this.fail(p);return;}
      this.pop1=true;this.mode='released';this.ticks=0;p.toastMsg(TRACK_RINGS_WORDS[p.game.settings.lang].released,cream);
    }else{
      this.pop2=true;this.mode='flight';this.ticks=0;
    }
    this.sample=null;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.clear();return;}
    if(p.modal)return;
    const q=p.player,w=TRACK_RINGS_WORDS[p.game.settings.lang];
    if(this.mode==='earned'){
      if(p.input.pressed('up')&&this.near(p,L.read)){p.input.consume();p.toastMsg(w.done,cream);}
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
    if(this.mode==='armed')return;
    if(this.mode==='first'||this.mode==='second'){this.follow(p,this.mode==='first'?0:1);return;}
    if(q.state!=='normal'||!q.doubleAvail||!q.dashAvail||!q.starAvail){this.fail(p);return;}
    if(q.onGround&&q.body.vy>=0){
      const [l,r,f]=L.ledge;
      if(this.pop1&&this.second&&this.pop2&&this.falling>0&&q.bottom===f*TILE&&
        q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1)){
        this.mode='earned';p.toastMsg(w.earned,cream);
      }else this.fail(p);
      return;
    }
    if(++this.ticks>100)this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.valid(p))return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_RINGS_WORDS[p.game.settings.lang];
    trackRingsChainFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,this.earned);
    if((this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control))prompt(p,x,y-43,w.start);
    if(this.earned&&this.near(p,L.read))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-54,w.read);
  }
}
