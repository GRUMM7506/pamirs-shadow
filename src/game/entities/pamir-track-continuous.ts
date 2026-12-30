import {TILE,MOVE} from '../../config';
import {T} from '../../engine/tilemap';
import {trackContinuousFacetFrame,trackContinuousFlagFrame} from '../../gfx/pamir-track-continuous';
import {TRACK_CONTINUOUS_WORDS} from '../../story/expedition-pamir-track-seven';
import {PAMIR_TRACK07_LAYOUT as L,isAuthoredPamirTrack07} from '../../world/pamir-track07-route';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {Anchor,prompt} from './items';

type Pos=readonly[number,number];
type Side=1|-1;
type Phase='idle'|'armed'|'wall'|'swap'|'bounce'|'hook'|'flight'|'earned'|'miss';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
function owned(p:Play):boolean{return (['wall','pogo','hook'] as const).every(a=>p.save.abilities.includes(a)&&p.has(a));}
function mount(p:Play,[x,y]:Pos):boolean{return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function trackContinuousMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack07(p.def)||!mount(p,L.control)||!mount(p,L.read))return false;
  for(const [x,t,b] of [L.leftWall,L.rightWall])for(let y=t;y<=b;y++)
    if(p.map.raw(x,y)!==T.SOLID&&!(x===L.facet[0]&&y===L.facet[2]&&p.map.raw(x,y)===T.ICE))return false;
  for(let x=L.ceiling[0];x<=L.ceiling[1];x++)if(p.map.raw(x,L.ceiling[2])!==T.SOLID)return false;
  for(let x=L.facet[0];x<=L.facet[1];x++)if(p.map.raw(x,L.facet[2])!==T.ICE)return false;
  for(let x=L.ledge[0];x<=L.ledge[1];x++)if(p.map.raw(x,L.ledge[2])!==T.SOLID)return false;
  const [x,y]=L.ring,authored=p.def.ents?.filter(e=>e.type==='anchor')??[];
  return authored.length===1&&authored[0]?.x===x&&authored[0]?.y===y&&p.map.raw(x,y)===T.EMPTY;
}
export class PamirTrackContinuous extends Entity{
  private mode:Phase='idle';
  private sides:Side[]=[];
  private jumps=0;
  private struck=false;
  private hitX=0;
  private hitY=0;
  private rise=0;
  private hooked=false;
  private popped=false;
  private lastDistance=Infinity;
  private lastHookT=0;
  private clock=0;
  get phase():Phase{return this.mode;}
  get contactSides():readonly Side[]{return [...this.sides];}
  get wallJumps():number{return this.jumps;}
  get strikeWitness():boolean{return this.struck;}
  get strikeX():number{return this.hitX;}
  get strikeY():number{return this.hitY;}
  get pogoRise():number{return this.rise;}
  get hookWitness():boolean{return this.hooked;}
  get hookReleased():boolean{return this.popped;}
  get earned():boolean{return this.mode==='earned';}
  constructor(){super();const [l,r,f]=L.facet;this.x=l*TILE;this.y=f*TILE;this.w=(r-l+1)*TILE;this.h=5;this.hittable=true;}
  private valid(p:Play):boolean{
    if(!trackContinuousMounted(p))return false;
    const rings=p.ents.filter(e=>e instanceof Anchor&&!e.dead),[x,y]=L.ring;
    return rings.length===1&&rings[0]?.cx===center(x)&&rings[0]?.cy===center(y);
  }
  private clear(mode:Phase='idle'):void{
    this.mode=mode;this.sides=[];this.jumps=this.hitX=this.hitY=this.rise=this.lastHookT=this.clock=0;
    this.struck=this.hooked=this.popped=false;this.lastDistance=Infinity;
  }
  private active(p:Play):boolean{return this.valid(p)&&owned(p)&&this.mode!=='idle'&&this.mode!=='miss'&&this.mode!=='earned';}
  private fail(p:Play):void{this.mode='miss';p.toastMsg(TRACK_CONTINUOUS_WORDS[p.game.settings.lang].miss,cream);}
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    if(!mount(p,[x,y])||!q.onGround||q.state!=='normal'||q.inWater||q.bottom!==feet(y)||
      Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72||p.map.raw(Math.floor(q.cx/TILE),y+1)!==T.SOLID)return false;
    const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private contact(p:Play,side:Side):boolean{
    const q=p.player,[x,t,b]=side===1?L.rightWall:L.leftWall,face=(side===1?x:x+1)*TILE,edge=side===1?q.x+q.body.w:q.x;
    if(q.wallDir!==side||q.onGround||q.state!=='normal'||Math.abs(edge-face)>2||
      q.y+4>=(b+1)*TILE||q.bottom-4<=t*TILE)return false;
    return p.map.solidRect(side===1?edge:edge-2,q.y+4,2,q.body.h-8);
  }
  recordInterruption(p:Play):void{if(this.active(p)&&this.jumps>0)this.fail(p);}
  recordWallJump(p:Play,x:number,y:number,dir:number):void{
    const q=p.player;
    if(!this.active(p)||!p.input.pressed('jump')||q.body.vy>=0||(dir!==-1&&dir!==1)||
      p.input.axisX()!==dir||y!==q.cy)return;
    const side:Side=dir===-1?1:-1,expected:Side=this.jumps===0?1:-1,edge=side===1?q.x+q.body.w:q.x;
    if(this.jumps>=2||side!==expected||x!==edge||!this.contact(p,side)){this.fail(p);return;}
    if(!this.sides.includes(side))this.sides.push(side);
    this.jumps++;this.clock=0;this.mode='swap';
    if(this.jumps===2)p.toastMsg(TRACK_CONTINUOUS_WORDS[p.game.settings.lang].swapped,cream);
  }
  override onHit(p:Play,_dmg:number,_dir:number,kind:HitKind):boolean{
    const q=p.player,swing=p.attack;
    if(!this.valid(p)||kind!=='pogo'||!p.save.abilities.includes('pogo')||!p.has('pogo')||!swing||swing.dir!=='down'||
      !swing.hit.has(this)||swing.pogoDone||q.onGround||q.inWater||q.state!=='normal'||q.body.vy<=0||q.bottom<this.y-20||q.bottom>this.y+1)return false;
    const box=p.attackBox(swing);
    if(box.x+box.w<=this.x||box.x>=this.x+this.w||box.y+box.h<=this.y||box.y>=this.y+this.h)return false;
    // Existing native Pogo on an actual face, without a combat-hit light
    // payout. It remains usable for movement even outside the optional proof.
    swing.pogoDone=true;q.pogo();p.attackCd=Math.min(p.attackCd,10);q.pogoSafe=12;
    if(this.active(p)){
      if(this.jumps!==2||this.struck||this.hooked){this.fail(p);return false;}
      this.struck=true;this.hitX=q.cx;this.hitY=q.bottom;this.rise=0;this.mode='bounce';this.clock=0;
      p.toastMsg(TRACK_CONTINUOUS_WORDS[p.game.settings.lang].bounced,cream);
    }
    return false;
  }
  recordHook(p:Play,x:number,y:number):void{
    const q=p.player,[ax,ay]=L.ring;
    if(!this.active(p)||q.state!=='hook'||q.hookT!==0||q.hookTarget?.x!==x||q.hookTarget.y!==y)return;
    if(this.jumps!==2||!this.struck||this.hooked||this.rise<4||q.onGround||!p.input.pressed('dash')||
      x!==center(ax)||y!==center(ay)){this.fail(p);return;}
    this.hooked=true;this.mode='hook';this.clock=0;this.lastDistance=Infinity;this.lastHookT=0;
    p.toastMsg(TRACK_CONTINUOUS_WORDS[p.game.settings.lang].hooked,cream);
  }
  private follow(p:Play):void{
    const q=p.player,[x,y]=L.ring,ax=center(x),ay=center(y);
    if(q.state==='hook'){
      if(q.hookTarget?.x!==ax||q.hookTarget.y!==ay||q.onGround){this.fail(p);return;}
      this.lastDistance=Math.hypot(q.cx-ax,q.cy-ay);this.lastHookT=q.hookT;
      if(q.hookT>50)this.fail(p);
      return;
    }
    if(q.state!=='normal'||this.lastDistance>=10||this.lastHookT>=50||q.body.vy!==-MOVE.hookPop||q.stateT!==0||
      Math.hypot(q.cx-ax,q.cy-ay)>10){this.fail(p);return;}
    this.popped=true;this.mode='flight';this.clock=0;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.clear();return;}
    if(p.modal)return;
    const q=p.player,w=TRACK_CONTINUOUS_WORDS[p.game.settings.lang];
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
    if(this.mode==='hook'){this.follow(p);return;}
    if(this.jumps<2){
      const side:Side=this.jumps===0?1:-1;
      if(this.contact(p,side)&&!this.sides.includes(side)){this.sides.push(side);this.mode=this.jumps===0?'wall':'swap';}
      if(this.sides.length&&q.onGround&&q.body.vy>=0){this.fail(p);return;}
      if(this.jumps>0&&++this.clock>120)this.fail(p);
      return;
    }
    if(q.state!=='normal'||!q.doubleAvail||!q.dashAvail||!q.starAvail){this.fail(p);return;}
    if(this.struck&&!this.hooked&&!q.onGround)this.rise=Math.max(this.rise,this.hitY-q.bottom);
    if(q.onGround&&q.body.vy>=0){
      const [l,r,f]=L.ledge;
      if(this.struck&&this.hooked&&this.popped&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1)){
        this.mode='earned';p.toastMsg(w.earned,cream);
      }else this.fail(p);
      return;
    }
    if(++this.clock>120)this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.valid(p))return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_CONTINUOUS_WORDS[p.game.settings.lang];
    trackContinuousFacetFrame(c,x,y,this.w,this.mode);
    trackContinuousFlagFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,this.earned);
    if((this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control))prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-43,w.start);
    if(this.earned&&this.near(p,L.read))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-54,w.read);
  }
}
