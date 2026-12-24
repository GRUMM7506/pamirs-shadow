import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {wheelBridgeFrame,wheelHubFrame,wheelPoleFrame,wheelCargoFrame,wheelWorkerFrame,type AshtWheelPhase} from '../../gfx/asht-wheel-trial';
import {AXIS_BRIDGE_SPEED,AXIS_STOP_TICKS,AXIS_LOCK_TICKS,AXIS_DOCK_TICKS,AXIS_WORDS} from '../../story/expedition-asht-wheel';
import {ASHT_WHEEL_LAYOUT as L,isAuthoredAshtWheel} from '../../world/asht-wheel-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Pos=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const cream='#e6d3af',nearX=L.bridge.start[0]*TILE,farX=L.bridge.end[0]*TILE;
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function ashtWheelTrialMounted(p:Play):boolean{
  if(!isAuthoredAshtWheel(p.def)||![L.control,L.pickup,L.returnPole].every(b=>mount(p,b)))return false;
  for(let x=L.bridge.start[0];x<=L.bridge.end[1];x++)
    if(p.map.raw(x,L.bridge.start[2])!==T.EMPTY||p.map.raw(x,L.bridge.start[2]-1)!==T.EMPTY)return false;
  for(let x=L.catch[0];x<=L.catch[1];x++)if(p.map.raw(x,L.catch[2])!==T.SOLID)return false;
  return true;
}
export class AshtWheelTrial extends Entity{
  private mode:AshtWheelPhase='cycling';
  private heading:1|-1=-1;
  private pause=0;
  private lockTicks=0;
  private dockTicks=0;
  private carried=0;
  private farLanded=false;
  private axle=0;
  readonly bridge:Solid;
  get phase():AshtWheelPhase{return this.mode;}
  get bridgeX():number{return this.bridge.x;}
  get angle():number{return this.axle;}
  get direction():1|-1{return this.heading;}
  get rideDistance():number{return this.carried;}
  get dockRemaining():number{return this.mode==='ready'?Math.max(0,AXIS_DOCK_TICKS-this.dockTicks):0;}
  get windowOpen():boolean{
    return this.mode==='cycling'&&this.heading===-1&&this.pause===0&&
      this.bridge.x>nearX+4&&this.bridge.x<=nearX+28;
  }
  get cargoPose():'deck'|'held'|'rack'{return this.mode==='settled'?'rack':this.mode==='carrying'?'held':'deck';}
  get pressureProgress():number{
    return this.mode==='locked'||this.mode==='riding'?1:Math.max(0,Math.min(1,1-(this.bridge.x-nearX)/(farX-nearX)));
  }
  constructor(p:Play){
    super();this.x=center(L.control[0]);this.y=feet(L.control[1]);
    const [l,r,f]=L.bridge.start;
    this.bridge={x:farX,y:f*TILE,w:(r-l+1)*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.bridge);
  }
  private valid(p:Play):boolean{return ashtWheelTrialMounted(p)&&p.map.solids.includes(this.bridge);}
  private ray(p:Play,x:number,y:number,u:number,v:number):boolean{
    const dx=u-x,dy=v-y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(x+dx*i/n,y+dy*i/n,1,1))return false;
    return true;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return mount(p,[x,y])&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===feet(y)&&
      Math.abs(q.cx-center(x))<=20&&Math.abs(q.body.vx)<=.72&&
      p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,q.cx,q.cy,center(x),feet(y)-16);
  }
  private riding(p:Play):boolean{
    const q=p.player,b=this.bridge;
    return b.active&&q.bottom===b.y&&q.x+q.body.w>b.x&&q.x<b.x+b.w&&q.body.vy>=0;
  }
  private actualBoard(p:Play):boolean{
    const q=p.player,b=this.bridge;
    return this.riding(p)&&q.onGround&&q.state==='normal'&&!q.inWater&&q.cx>=b.x+6&&q.cx<=b.x+b.w-6;
  }
  private move(p:Play,target:number,credit=false):void{
    const b=this.bridge,q=p.player,old=b.x,riding=this.riding(p);
    const nx=Math.round(old+Math.sign(target-old)*Math.min(Math.abs(target-old),AXIS_BRIDGE_SPEED)),dx=nx-old;
    b.x=nx;b.dx=dx;this.axle+=dx/13;
    if(riding){
      const before=q.body.x;q.body.moveX(p.map,dx);q.platformDx=dx;
      if(credit&&dx>0)this.carried+=Math.max(0,q.body.x-before);
    }else q.platformDx=0;
  }
  private cycle(p:Play):void{
    if(this.pause>0){this.pause--;this.move(p,this.bridge.x);return;}
    const target=this.heading<0?nearX:farX;
    this.move(p,target);
    if(this.bridge.x===target){this.heading=this.heading===1?-1:1;this.pause=AXIS_STOP_TICKS;}
  }
  private miss(p:Play):void{
    this.mode='cycling';this.carried=0;this.farLanded=false;this.lockTicks=this.dockTicks=0;
    this.heading=this.bridge.x===farX?-1:1;this.pause=0;
    p.toastMsg(AXIS_WORDS[p.game.settings.lang].miss,cream);
  }
  private reset():void{
    this.mode='cycling';this.heading=-1;this.pause=this.lockTicks=this.dockTicks=this.carried=this.axle=0;
    this.farLanded=false;this.bridge.x=farX;this.bridge.dx=0;
  }
  canPress(p:Play):boolean{return this.windowOpen&&this.near(p,L.control);}
  canTake(p:Play):boolean{
    const q=p.player,b=this.bridge,px=b.x+b.w/2,py=b.y-10;
    return this.mode==='ready'&&this.farLanded&&this.carried>=6*TILE&&b.x===farX&&
      this.near(p,L.pickup)&&Math.abs(q.cx-px)<=64&&Math.abs(q.cy-py)<=24&&this.ray(p,q.cx,q.cy,px,py);
  }
  nameVisible(p:Play):boolean{return this.mode==='settled'&&this.valid(p)&&this.near(p,L.returnPole);}
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.reset();return;}
    if(p.modal)return;
    const q=p.player,words=AXIS_WORDS[p.game.settings.lang];
    if(this.mode==='cycling'){
      if(p.input.pressed('up')&&this.near(p,L.control)){
        p.input.consume();
        if(this.canPress(p)){
          this.mode='locked';this.lockTicks=0;this.carried=0;this.farLanded=false;p.toastMsg(words.locked,cream);return;
        }
        p.toastMsg(this.heading===-1&&this.bridge.x>nearX+28?words.early:words.late,cream);
      }
      this.cycle(p);return;
    }
    if(this.mode==='locked'){
      this.move(p,nearX);
      if(this.bridge.x===nearX){
        if(this.actualBoard(p)){this.mode='riding';this.heading=1;p.toastMsg(words.ride,cream);}
        else if(++this.lockTicks>=AXIS_LOCK_TICKS)this.miss(p);
      }
      return;
    }
    if(this.mode==='riding'){
      this.move(p,farX,true);
      if(q.cx>=L.catch[0]*TILE&&q.cx<(L.catch[1]+1)*TILE&&q.bottom>this.bridge.y){this.miss(p);return;}
      if(this.bridge.x===farX){
        if(this.carried>=6*TILE){this.mode='ready';this.dockTicks=0;}
        else this.miss(p);
      }
      return;
    }
    if(this.mode==='ready'){
      this.move(p,farX);
      if(q.onGround&&!q.inWater&&q.bottom===feet(L.pickup[1])&&q.cx>=L.far[0]*TILE&&q.cx<(L.far[1]+1)*TILE)
        this.farLanded=true;
      if(p.input.pressed('up')&&this.near(p,L.pickup)){
        p.input.consume();
        if(this.canTake(p)){this.mode='carrying';this.heading=-1;this.pause=AXIS_STOP_TICKS;p.toastMsg(words.carrying,cream);return;}
        p.toastMsg(words.needRide,cream);
      }
      if(++this.dockTicks>=AXIS_DOCK_TICKS)this.miss(p);
      return;
    }
    if(this.mode==='carrying'){
      this.cycle(p);
      if(p.input.pressed('up')&&this.near(p,L.returnPole)){
        p.input.consume();this.mode='settled';p.toastMsg(words.done,cream);
      }
      return;
    }
    this.cycle(p);
    if(p.input.pressed('up')&&this.nameVisible(p)){p.input.consume();p.toastMsg(words.done,cream);}
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.valid(p))return;
    const camX=this.x-x,camY=this.y-y,b=this.bridge,q=p.player,words=AXIS_WORDS[p.game.settings.lang];
    wheelBridgeFrame(c,b.x-camX,b.y-camY,b.w,this.phase,this.angle,5.5*TILE-camY);
    wheelHubFrame(c,center(L.bridge.anchor[0])-camX,center(L.bridge.anchor[1])-camY,this.angle,this.phase);
    wheelPoleFrame(c,x,y,this.phase,this.pressureProgress);
    wheelWorkerFrame(c,center(L.returnPole[0])-camX,feet(L.returnPole[1])-camY,this.t,this.mode==='settled',-1);
    const direction=q.facing<0?-1:1;
    if(this.cargoPose==='held')wheelCargoFrame(c,q.cx+direction*5-camX,q.cy+3-camY,'held',direction);
    else if(this.cargoPose==='rack')wheelCargoFrame(c,center(84)-camX,feet(L.returnPole[1])-18-camY,'rack');
    else wheelCargoFrame(c,b.x+b.w/2-camX,b.y-10-camY,'deck');
    const show=(pos:Pos,word:string)=>prompt(p,center(pos[0])-camX,feet(pos[1])-camY-48,word);
    if(this.mode==='cycling'&&this.near(p,L.control))show(L.control,this.canPress(p)?words.press:words.watch);
    else if(this.canTake(p))show(L.pickup,words.take);
    else if(this.mode==='carrying'&&this.near(p,L.returnPole))show(L.returnPole,words.give);
    else if(this.nameVisible(p))show(L.returnPole,words.read);
  }
}
