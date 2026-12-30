import {TILE} from '../../config';
import {T,type TileType} from '../../engine/tilemap';
import {trackIceFacetFrame,trackIceCrackFrame} from '../../gfx/pamir-track-ice-rebound';
import {TRACK_ICE_WORDS} from '../../story/expedition-pamir-track-five';
import {PAMIR_TRACK05_LAYOUT as L,isAuthoredPamirTrack05} from '../../world/pamir-track05-route';
import {Entity,type HitKind} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';

type Pos=readonly[number,number];
type Phase='idle'|'armed'|'flight'|'bounce'|'returned'|'earned'|'miss';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e8d5b0';
function owned(p:Play):boolean{return p.save.abilities.includes('pogo')&&p.has('pogo');}
function mount(p:Play,[x,y]:Pos,support:TileType):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===support;
}
export function trackIceReboundMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack05(p.def)||!mount(p,L.control,T.ICE)||!mount(p,L.read,T.ONEWAY))return false;
  for(let x=L.ice[0];x<=L.ice[1];x++)if(p.map.raw(x,L.ice[2])!==T.ICE)return false;
  for(let x=L.facet[0];x<=L.facet[1];x++)if(p.map.raw(x,L.facet[2])!==T.ICE)return false;
  for(let x=L.ledge[0];x<=L.ledge[1];x++)if(p.map.raw(x,L.ledge[2])!==T.ONEWAY)return false;
  return true;
}
export class PamirTrackIceRebound extends Entity{
  private mode:Phase='idle';
  private iceSpeed=0;
  private struck=false;
  private reversed=false;
  private rose=false;
  private hitX=0;
  private hitY=0;
  private lastX=0;
  private reversePx=0;
  private ticks=0;
  get phase():Phase{return this.mode;}
  get momentum():number{return this.iceSpeed;}
  get strikeWitness():boolean{return this.struck;}
  get reversalWitness():boolean{return this.reversed;}
  get reverseDistance():number{return this.reversePx;}
  get strikeX():number{return this.hitX;}
  get strikeY():number{return this.hitY;}
  get earned():boolean{return this.mode==='earned';}
  constructor(){super();const [l,r,f]=L.facet;this.x=l*TILE;this.y=f*TILE;this.w=(r-l+1)*TILE;this.h=5;this.hittable=true;}
  private clear(mode:Phase='idle'):void{
    this.mode=mode;this.iceSpeed=this.hitX=this.hitY=this.lastX=this.reversePx=this.ticks=0;
    this.struck=this.reversed=this.rose=false;
  }
  private active(p:Play):boolean{return trackIceReboundMounted(p)&&owned(p)&&this.mode!=='idle'&&this.mode!=='miss'&&this.mode!=='earned';}
  private near(p:Play,[x,y]:Pos,support:TileType):boolean{
    const q=p.player;
    if(!mount(p,[x,y],support)||!q.onGround||q.state!=='normal'||q.inWater||q.bottom!==feet(y)||
      Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72||p.map.raw(Math.floor(q.cx/TILE),y+1)!==support)return false;
    const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private fail(p:Play):void{
    this.mode='miss';p.toastMsg(TRACK_ICE_WORDS[p.game.settings.lang].miss,cream);
  }
  recordTakeoff(p:Play,x:number,y:number):void{
    const q=p.player,[l,r,f]=L.ice,tx=Math.floor(x/TILE);
    if(this.mode!=='armed'||!this.active(p)||!p.input.pressed('jump')||!q.onGround||!q.onIce||
      q.state!=='normal'||q.body.vy>=0||q.body.vx<1.6||x!==q.cx||y!==q.bottom||y!==f*TILE||
      p.input.axisX()!==1||tx<Math.max(l,r-2)||tx>r||p.map.raw(tx,f)!==T.ICE)return;
    this.mode='flight';this.iceSpeed=q.body.vx;this.ticks=0;
  }
  recordInterruption(p:Play):void{
    if(this.active(p)&&this.mode!=='armed')this.fail(p);
  }
  override onHit(p:Play,_dmg:number,_dir:number,kind:HitKind):boolean{
    const q=p.player,swing=p.attack;
    if(!trackIceReboundMounted(p)||kind!=='pogo'||!owned(p)||!swing||swing.dir!=='down'||!swing.hit.has(this)||
      swing.pogoDone||q.onGround||q.inWater||q.state!=='normal'||q.body.vy<=0||
      q.bottom<this.y-20||q.bottom>this.y+1)return false;
    const box=p.attackBox(swing);
    if(box.x+box.w<=this.x||box.x>=this.x+this.w||box.y+box.h<=this.y||box.y>=this.y+this.h)return false;
    // Real native rebound, without treating stone as a combat hit or minting
    // light. Only the recorded icy takeoff can initiate the optional proof.
    swing.pogoDone=true;q.pogo();p.attackCd=Math.min(p.attackCd,10);q.pogoSafe=12;
    if(this.mode==='flight'&&q.body.vx>0){
      this.mode='bounce';this.struck=true;this.hitX=this.lastX=q.cx;this.hitY=q.bottom;this.ticks=0;
      p.toastMsg(TRACK_ICE_WORDS[p.game.settings.lang].bounced,cream);
    }
    return false;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!trackIceReboundMounted(p)){this.clear();return;}
    if(p.modal)return;
    const q=p.player,w=TRACK_ICE_WORDS[p.game.settings.lang];
    if(this.mode==='earned'){
      if(p.input.pressed('up')&&this.near(p,L.read,T.ONEWAY)){p.input.consume();p.toastMsg(w.done,cream);}
      return;
    }
    if(this.mode==='idle'||this.mode==='miss'){
      if(p.input.pressed('up')&&this.near(p,L.control,T.ICE)){
        p.input.consume();if(!owned(p)){p.toastMsg(w.need,cream);return;}
        this.clear('armed');p.toastMsg(w.armed,cream);
      }
      return;
    }
    if(!owned(p)){this.clear();return;}
    if(this.mode==='armed')return;
    if(q.state!=='normal'||!q.doubleAvail||!q.dashAvail||!q.starAvail){this.fail(p);return;}
    if(this.struck&&!q.onGround){
      if(q.body.vy<0&&q.bottom<=this.hitY-6)this.rose=true;
      if(p.input.axisX()===-1&&q.body.vx<-.4){
        this.reversePx+=Math.max(0,this.lastX-q.cx);
        if(this.reversePx>=4){this.reversed=true;this.mode='returned';}
      }
      this.lastX=q.cx;
    }
    if(q.onGround&&q.body.vy>=0){
      const [l,r,f]=L.ledge;
      if(this.struck&&this.rose&&this.reversed&&this.reversePx>=TILE&&q.bottom===f*TILE&&
        q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.oneWayBelow(q.x,q.bottom,q.body.w)){
        this.mode='earned';p.toastMsg(w.earned,cream);
      }else this.fail(p);
      return;
    }
    if(++this.ticks>120)this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!trackIceReboundMounted(p))return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_ICE_WORDS[p.game.settings.lang];
    trackIceFacetFrame(c,x,y,this.w,this.mode);
    trackIceCrackFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,this.earned);
    if((this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control,T.ICE))prompt(p,center(L.control[0])-camX,feet(L.control[1])-camY-43,w.start);
    if(this.earned&&this.near(p,L.read,T.ONEWAY))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-54,w.read);
  }
}
