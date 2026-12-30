import {TILE} from '../../config';
import {T} from '../../engine/tilemap';
import {trackShadowProjectionFrame,trackShadowTentFrame,trackShadowVeilFrame} from '../../gfx/pamir-track-shadow';
import {TRACK_SHADOW_WORDS} from '../../story/expedition-pamir-track-eight';
import {PAMIR_TRACK08_LAYOUT as L,isAuthoredPamirTrack08} from '../../world/pamir-track08-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {MovingPlatform} from './mech';
import {prompt} from './items';

type Pos=readonly[number,number];
type Phase='idle'|'armed'|'boarded'|'ride'|'flight'|'earned'|'miss';
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE,cream='#e8d5b0';
const P=L.platform,nearX=P.x*TILE,farX=(P.x+P.dx)*TILE;
function mount(p:Play,[x,y]:Pos):boolean{return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;}
export function trackShadowMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack08(p.def)||!mount(p,L.control)||!mount(p,L.read))return false;
  const authored=p.def.ents?.filter(e=>e.type==='platform')??[];
  if(authored.length!==1||authored[0]?.x!==P.x||authored[0]?.y!==P.y||authored[0]?.w!==P.w||
    authored[0]?.dx!==P.dx||(authored[0]?.dy??0)!==P.dy||authored[0]?.period!==P.period)return false;
  const [ll,lr,lf]=L.ledge;for(let x=ll;x<=lr;x++)if(p.map.raw(x,lf)!==T.SOLID)return false;
  const [sl,sr,sy]=L.shadowPlane;for(let x=sl;x<=sr;x++)if(p.map.raw(x,sy)!==T.EMPTY||p.map.raw(x,sy+1)!==T.SOLID)return false;
  for(let x=P.x+P.dx;x<P.x+P.w;x++)if(p.map.raw(x,P.y)!==T.EMPTY||p.map.raw(x,P.y-1)!==T.EMPTY)return false;
  return true;
}
export class PamirTrackShadow extends Entity{
  private mode:Phase='idle';
  private bridge:MovingPlatform|null=null;
  private boarded=false;
  private carried=0;
  private departed=false;
  private clock=0;
  get phase():Phase{return this.mode;}
  get boardWitness():boolean{return this.boarded;}
  get rideDistance():number{return this.carried;}
  get departureWitness():boolean{return this.departed;}
  get deckX():number{return this.bridge?.solid.x??nearX;}
  get deckY():number{return this.bridge?.solid.y??P.y*TILE;}
  get deckWidth():number{return this.bridge?.solid.w??P.w*TILE;}
  get shadowX():number{return this.deckX;}
  get shadowY():number{return feet(L.shadowPlane[2]);}
  get boardWindow():boolean{return !!this.bridge&&this.bridge.solid.active&&this.deckX>=nearX-2*TILE;}
  get earned():boolean{return this.mode==='earned';}
  constructor(){super();this.x=center(L.control[0]);this.y=feet(L.control[1]);}
  private clear(mode:Phase='idle'):void{this.mode=mode;this.boarded=this.departed=false;this.carried=this.clock=0;}
  private moving(p:Play):MovingPlatform|null{
    if(!trackShadowMounted(p))return null;
    const all=p.ents.filter((e):e is MovingPlatform=>e instanceof MovingPlatform&&!e.dead);
    const b=all[0];
    return all.length===1&&b&&b.ox===nearX&&b.oy===P.y*TILE&&b.w===P.w*TILE&&b.dxT===P.dx&&b.dyT===P.dy&&b.period===P.period&&
      b.solid.active&&b.solid.oneWay&&p.map.solids.includes(b.solid)&&b.solid.x===b.x&&b.solid.y===b.y&&b.solid.w===b.w&&
      p.ents.indexOf(b)<p.ents.indexOf(this)?b:null;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    if(!mount(p,[x,y])||!q.onGround||q.state!=='normal'||q.inWater||q.bottom!==feet(y)||
      Math.abs(q.cx-center(x))>20||Math.abs(q.body.vx)>.72||p.map.raw(Math.floor(q.cx/TILE),y+1)!==T.SOLID)return false;
    const dx=center(x)-q.cx,dy=feet(y)-16-q.cy,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(q.cx+dx*i/n,q.cy+dy*i/n,1,1))return false;
    return true;
  }
  private contact(p:Play,b:MovingPlatform):boolean{
    const q=p.player,s=b.solid;
    return q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===s.y&&q.x+q.body.w>s.x&&q.x<s.x+s.w;
  }
  private fail(p:Play):void{this.mode='miss';p.toastMsg(TRACK_SHADOW_WORDS[p.game.settings.lang].miss,cream);}
  recordInterruption(p:Play):void{
    if(this.mode==='boarded'||this.mode==='ride'||this.mode==='flight')this.fail(p);
  }
  recordTakeoff(p:Play,x:number,y:number):void{
    if(this.mode!=='ride'&&this.mode!=='boarded')return;
    const q=p.player,b=this.moving(p);
    if(!b||!this.contact(p,b)||!p.input.pressed('jump')||x!==q.cx||y!==q.bottom||q.body.vy>=0)return;
    if(this.boarded&&this.carried>=6*TILE&&b.solid.dx<0&&q.platformDx===b.solid.dx&&
      b.solid.x<=farX+2*TILE&&p.input.axisX()===-1){
      this.departed=true;this.mode='flight';this.clock=0;
    }else this.fail(p);
  }
  override update(p:Play):void{
    this.bridge=this.moving(p);
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.bridge){this.clear();return;}
    if(p.modal)return;
    const q=p.player,b=this.bridge,w=TRACK_SHADOW_WORDS[p.game.settings.lang];
    if(this.mode==='earned'){
      if(p.input.pressed('up')&&this.near(p,L.read)){p.input.consume();p.toastMsg(w.done,cream);}
      return;
    }
    if(this.mode==='idle'||this.mode==='miss'){
      if(p.input.pressed('up')&&this.near(p,L.control)){p.input.consume();this.clear('armed');p.toastMsg(w.armed,cream);}
      return;
    }
    if(this.mode==='armed'){
      if(this.contact(p,b)&&q.body.vy>=0){
        if(!this.boardWindow){this.fail(p);return;}
        this.boarded=true;this.mode='boarded';this.clock=0;p.toastMsg(w.boarded,cream);
      }else if(q.onGround&&q.body.vy>=0&&q.bottom!==feet(L.control[1]))this.fail(p);
      return;
    }
    if(this.mode==='boarded'||this.mode==='ride'){
      if(!this.contact(p,b)||q.body.vy<0){this.fail(p);return;}
      // This is the exact native platform delta after MovingPlatform's
      // own update carried the body. No copied motion timer or teleport.
      if(b.solid.dx<0&&q.platformDx===b.solid.dx){
        this.carried+=-b.solid.dx;
        if(this.carried>=6*TILE&&this.mode!=='ride'){this.mode='ride';p.toastMsg(w.riding,cream);}
      }
      if(++this.clock>P.period*2)this.fail(p);
      return;
    }
    if(q.state!=='normal'||!q.doubleAvail||!q.dashAvail||!q.starAvail){this.fail(p);return;}
    if(q.onGround&&q.body.vy>=0){
      const [l,r,f]=L.ledge;
      if(this.boarded&&this.departed&&this.carried>=6*TILE&&q.bottom===f*TILE&&q.x+q.body.w>l*TILE&&q.x<(r+1)*TILE&&p.map.solidRect(q.x,q.bottom,q.body.w,1)){
        this.mode='earned';p.toastMsg(w.earned,cream);
      }else this.fail(p);
      return;
    }
    if(++this.clock>120)this.fail(p);
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    const b=this.moving(p);if(!b)return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_SHADOW_WORDS[p.game.settings.lang];
    // Cast from the live collider, never an independently phased picture.
    trackShadowProjectionFrame(c,b.solid.x-camX,this.shadowY-camY,b.solid.w,this.mode);
    const [vl,vr,,vb]=L.overhang;
    const q=p.player,reveal=Math.max(0,Math.min(1,(center(L.control[0])-q.cx)/(3*TILE)));
    trackShadowVeilFrame(c,vl*TILE-camX,feet(vb)-camY,(vr-vl+1)*TILE,b.solid.y+b.solid.h-camY,reveal);
    trackShadowTentFrame(c,center(L.read[0])-camX,feet(L.read[1])-camY,this.earned);
    if((this.mode==='idle'||this.mode==='miss')&&this.near(p,L.control))prompt(p,x,y-43,w.start);
    if(this.earned&&this.near(p,L.read))prompt(p,center(L.read[0])-camX,feet(L.read[1])-camY-54,w.read);
  }
}
