import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {trackLeeCarriageFrame,trackLeeWindFrame,trackLeePologFrame} from '../../gfx/pamir-track-lee';
import {trackAllows} from '../../story/expedition-pamir-track-route';
import {TRACK_LEE_WORDS} from '../../story/expedition-pamir-track-nine';
import {PAMIR_TRACK09_LAYOUT as L,isAuthoredPamirTrack09,pamirTrack09Wind,pamirTrack09Lee,PAMIR_TRACK09_WIND as base,PAMIR_TRACK09_LEE_WIND as shelter} from '../../world/pamir-track09-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {MovingPlatform} from './mech';
import {prompt} from './items';
import {windGust,WIND_GROUND} from '../player';

type Pos=readonly[number,number];
type Phase='idle'|'armed'|'lee'|'braking'|'earned'|'miss';
type WindSample={time:number,x:number,y:number,carriageX:number,carriageY:number,exposed:number,leeFactor:number,effective:number,grounded:boolean,axis:number,vx:number,boots:number};
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
const P=L.platform,ground=L.ice[2]*TILE,required=12*TILE;
function mount(p:Play,[x,y]:Pos,support:number):boolean{return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===support;}
export function trackLeeMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack09(p.def)||!mount(p,L.control,T.ICE)||!mount(p,L.read,T.ICE))return false;
  const authored=p.def.ents?.filter(e=>e.type==='platform')??[];
  if(authored.length!==1||authored[0]?.x!==P.x||authored[0]?.y!==P.y||authored[0]?.w!==P.w||
    authored[0]?.dx!==P.dx||(authored[0]?.dy??0)!==P.dy||authored[0]?.period!==P.period)return false;
  for(let x=L.ice[0];x<=L.ice[1];x++)if(p.map.raw(x,L.ice[2])!==T.ICE)return false;
  for(let x=L.spikes[0];x<=L.spikes[1];x++)if(p.map.raw(x,L.spikes[2])!==T.SPIKE)return false;
  for(let x=P.x+P.dx;x<P.x+P.w;x++)if(p.map.raw(x,P.y)!==T.EMPTY||p.map.raw(x,P.y-1)!==T.EMPTY)return false;
  return true;
}
export class PamirTrackLee extends Entity{
  private mode:Phase='idle';
  private sample:WindSample|null=null;
  private protectedPx=0;
  private protectedFrames=0;
  private frontier=Infinity;
  private brake=false;
  private settled=0;
  private settleMotion=0;
  private settleExpected=0;
  private hp=0;
  private clock=0;
  private lastVx=0;
  get phase():Phase{return this.mode;}
  get windSample():Readonly<WindSample>|null{return this.sample?{...this.sample}:null;}
  get protectedDistance():number{return this.protectedPx;}
  get protectedTicks():number{return this.protectedFrames;}
  get brakeWitness():boolean{return this.brake;}
  get earned():boolean{return this.mode==='earned';}
  constructor(){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);}
  private moving(p:Play):MovingPlatform|null{
    if(!trackLeeMounted(p))return null;
    const all=p.ents.filter((e):e is MovingPlatform=>e instanceof MovingPlatform&&!e.dead),b=all[0];
    return all.length===1&&b&&b.ox===P.x*TILE&&b.oy===P.y*TILE&&b.w===P.w*TILE&&b.dxT===P.dx&&b.dyT===P.dy&&b.period===P.period&&
      b.solid.active&&b.solid.oneWay&&p.map.solids.includes(b.solid)&&b.solid.x===b.x&&b.solid.y===b.y&&b.solid.w===b.w&&
      p.ents.indexOf(b)<p.ents.indexOf(this)?b:null;
  }
  /** Called once by Play before Player movement and
   * before entity updates. The actual current collider, not a parallel
   * timer, determines both physics and the exposed/lee visual sample. */
  sampleWind(p:Play,boots:number):number{
    const b=this.moving(p),q=p.player;
    if(!b){this.sample=null;return 0;}
    const exposed=base*windGust(p.time),wind=pamirTrack09Wind(q.cx,q.cy,p.time,b.solid.x);
    const leeFactor=exposed>0?wind/exposed:0,effective=wind*boots;
    this.sample={time:p.time,x:q.cx,y:q.cy,carriageX:b.solid.x,carriageY:b.solid.y,exposed,leeFactor,effective,
      grounded:q.onGround&&q.bottom===ground,axis:p.input.axisX(),vx:q.body.vx,boots};
    return effective;
  }
  private clear(mode:Phase='idle'):void{this.mode=mode;this.protectedPx=this.protectedFrames=this.settled=this.settleMotion=this.settleExpected=this.clock=this.lastVx=0;this.frontier=Infinity;this.brake=false;}
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    if(!mount(p,[x,y],T.ICE)||!q.onGround||q.state!=='normal'||q.inWater||q.bottom!==feet(y)||
      Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72||p.map.raw(Math.floor(q.cx/TILE),y+1)!==T.ICE)return false;
    const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private fail(p:Play):void{this.mode='miss';p.toastMsg(TRACK_LEE_WORDS[p.game.settings.lang].miss,cream);}
  recordInterruption(p:Play):void{
    if(this.mode==='armed'||this.mode==='lee'||this.mode==='braking')this.fail(p);
  }
  override update(p:Play):void{
    const b=this.moving(p);
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!b){this.clear();this.sample=null;return;}
    if(p.modal)return;
    if(!trackAllows(p.save)){this.clear();return;}
    const q=p.player,w=TRACK_LEE_WORDS[p.game.settings.lang],s=this.sample;
    if(this.mode==='earned'){
      if(p.input.pressed('up')&&this.near(p,L.read)){p.input.consume();p.toastMsg(w.done,cream);}
      return;
    }
    if(this.mode==='idle'||this.mode==='miss'){
      if(p.input.pressed('up')&&this.near(p,L.control)){
        p.input.consume();this.clear('armed');this.hp=p.hp;this.frontier=q.cx;this.lastVx=q.body.vx;p.toastMsg(w.armed,cream);
      }
      return;
    }
    if(p.hp!==this.hp||q.state!=='normal'||q.inWater||!q.onGround||q.bottom!==ground||q.platformDx!==0||
      !s||s.time!==p.time||!s.grounded){this.fail(p);return;}
    if(q.cx<(L.ice[0]+.25)*TILE||q.cx>(L.ice[1]+.75)*TILE){this.fail(p);return;}
    const advance=Math.max(0,Math.min(this.frontier,s.x)-q.cx);
    this.frontier=Math.min(this.frontier,q.cx);
    if(s.axis===-1&&advance>0&&s.effective>0&&pamirTrack09Lee(s.x,s.y,s.carriageX)&&
      s.leeFactor<=shelter/base+.00001){
      this.protectedPx+=advance;this.protectedFrames++;
      if(this.mode==='armed'){this.mode='lee';p.toastMsg(w.sheltered,cream);}
    }
    const [bl,br]=L.brake,atBrake=q.cx>=bl*TILE&&q.cx<(br+1)*TILE;
    if(this.protectedPx>=required&&q.cx<=(br+3)*TILE&&this.mode==='lee'){
      this.mode='braking';p.toastMsg(w.brake,cream);
    }
    if(this.mode==='braking'){
      if(s.axis>=0&&this.lastVx<-.6&&q.body.vx>this.lastVx+.02)this.brake=true;
      const step=q.cx-s.x,drift=Math.abs(s.effective)*WIND_GROUND+Math.max(0,q.body.vx);
      // Body quantizes real displacement to whole pixels. Six quiet
      // grounded ticks may include one accumulated eastward pixel even
      // with zero own speed. Bound the actual total by native drift plus
      // one pixel of subpixel rounding, never allow leftward travel.
      if(this.brake&&atBrake&&s.axis===0&&Math.abs(q.body.vx)<=.15&&step>=0&&step<=Math.ceil(drift+.001)){
        this.settled++;this.settleMotion+=step;this.settleExpected+=drift;
        if(this.settleMotion>this.settleExpected+1)this.settled=this.settleMotion=this.settleExpected=0;
      }else this.settled=this.settleMotion=this.settleExpected=0;
      if(this.settled>=6&&this.protectedPx>=required){
        this.mode='earned';p.toastMsg(w.earned,cream);return;
      }
      if(q.cx<bl*TILE){this.fail(p);return;}
    }
    this.lastVx=q.body.vx;
    if(++this.clock>P.period*2)this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const b=this.moving(p);if(!b)return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_LEE_WORDS[p.game.settings.lang],s=this.sample;
    const exposure=s?.exposed??0,carriageX=s?.carriageX??b.solid.x;
    trackLeeCarriageFrame(c,b.solid.x-camX,b.solid.y-camY,b.solid.w,exposure,this.mode,base);
    const [l,r]=L.windZone,lo=l*TILE,hi=r*TILE,leeLeft=Math.max(lo,carriageX+(P.w+L.lee[0])*TILE),leeRight=Math.min(hi,carriageX+(P.w+L.lee[1])*TILE);
    if(leeLeft>lo)trackLeeWindFrame(c,lo-camX,ground-camY,leeLeft-lo,exposure,1,base);
    if(leeRight>leeLeft)trackLeeWindFrame(c,leeLeft-camX,ground-camY,leeRight-leeLeft,exposure,shelter/base,base);
    if(hi>leeRight)trackLeeWindFrame(c,Math.max(lo,leeRight)-camX,ground-camY,hi-Math.max(lo,leeRight),exposure,1,base);
    trackLeePologFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,this.earned);
    if(trackAllows(p.save)&&(this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control))prompt(p,x,y-43,w.start);
    if(trackAllows(p.save)&&this.earned&&this.near(p,L.read))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-54,w.read);
  }
}
