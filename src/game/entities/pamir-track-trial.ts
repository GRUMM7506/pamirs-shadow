import {TILE} from '../../config';
import {T,type Solid} from '../../engine/tilemap';
import {trackSledFrame,trackDeckFrame,trackWinchFrame,type TrackSledPhase as PamirTrackPhase} from '../../gfx/pamir-track-sled';
import {TRACK_SLED_SPEED,TRACK_WINDOW_PX,TRACK_BOARD_TICKS,TRACK_FLIGHT_TICKS,TRACK_WORDS} from '../../story/expedition-pamir-track';
import {PAMIR_TRACK_LAYOUT as L,isAuthoredPamirTrack} from '../../world/pamir-track-route';
import {Entity} from '../entity';
import type {Play} from '../play';
import {prompt} from './items';
type Pos=readonly[number,number];
const center=(x:number)=>(x+.5)*TILE,feet=(y:number)=>(y+1)*TILE;
const nearX=L.sled.start[0]*TILE,farX=L.sled.end[0]*TILE,cream='#e8d3b0';
function mount(p:Play,[x,y]:Pos):boolean{
  return p.map.raw(x,y)===T.EMPTY&&p.map.raw(x,y-1)===T.EMPTY&&p.map.raw(x,y+1)===T.SOLID;
}
export function trackTrialMounted(p:Play):boolean{
  if(!isAuthoredPamirTrack(p.def)||!mount(p,L.control)||!mount(p,L.marker))return false;
  for(let x=L.sled.start[0];x<=L.sled.end[1];x++)
    if(p.map.raw(x,L.sled.start[2])!==T.EMPTY||p.map.raw(x,L.sled.start[2]-1)!==T.EMPTY)return false;
  for(let x=L.landing[0];x<=L.landing[1];x++)if(p.map.raw(x,L.landing[2])!==T.SOLID)return false;
  for(let x=L.deck[0];x<=L.deck[1];x++)
    if(p.map.raw(x,L.deck[2])!==T.EMPTY||p.map.raw(x,L.deck[2]-1)!==T.EMPTY)return false;
  for(let x=L.net[0];x<=L.net[1];x++)if(p.map.raw(x,L.net[2])!==T.ONEWAY)return false;
  return true;
}
export class PamirTrackTrial extends Entity{
  private mode:PamirTrackPhase='idle';
  private heading:1|-1=1;
  private carried=0;
  private launchTicks=0;
  private flight=0;
  private takeoff=false;
  private boarded=false;
  readonly sled:Solid;
  readonly deck:Solid;
  get phase():PamirTrackPhase{return this.mode;}
  get sledX():number{return this.sled.x;}
  get direction():1|-1{return this.heading;}
  get rideDistance():number{return this.carried;}
  get released():boolean{return this.takeoff;}
  get deckOpen():boolean{return this.deck.active;}
  get progress():number{return Math.max(0,Math.min(1,(this.sled.x-nearX)/(farX-nearX)));}
  get windowOpen():boolean{
    return (this.mode==='outbound'||this.mode==='window')&&this.heading===1&&
      this.sled.x<farX&&farX-this.sled.x<=TRACK_WINDOW_PX&&this.sled.dx===TRACK_SLED_SPEED&&this.carried>=6*TILE;
  }
  constructor(p:Play){
    super();this.x=center(L.control[0]);this.y=feet(L.control[1]);
    const [l,r,f]=L.sled.start,[dl,dr,df]=L.deck;
    this.sled={x:nearX,y:f*TILE,w:(r-l+1)*TILE,h:8,active:true,oneWay:true,dx:0,dy:0};
    this.deck={x:dl*TILE,y:df*TILE,w:(dr-dl+1)*TILE,h:8,active:false,oneWay:true,dx:0,dy:0};
    p.map.solids.push(this.sled,this.deck);
  }
  private valid(p:Play):boolean{return trackTrialMounted(p)&&p.map.solids.includes(this.sled)&&p.map.solids.includes(this.deck);}
  private ray(p:Play,a:Pos,b:Pos):boolean{
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
    for(let i=1;i<=n;i++)if(p.map.solidRect(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,1,1))return false;
    return true;
  }
  private near(p:Play,[x,y]:Pos):boolean{
    const q=p.player;
    return mount(p,[x,y])&&q.onGround&&q.state==='normal'&&!q.inWater&&q.bottom===feet(y)&&Math.abs(q.cx-center(x))<=20&&
      Math.abs(q.body.vx)<=.72&&p.map.get(Math.floor(q.cx/TILE),y+1)===T.SOLID&&this.ray(p,[q.cx,q.cy],[center(x),feet(y)-16]);
  }
  private contact(p:Play):boolean{
    const q=p.player,b=this.sled;
    return b.active&&q.bottom===b.y&&q.body.vy>=0&&q.x+q.body.w>b.x&&q.x<b.x+b.w;
  }
  private standing(p:Play):boolean{
    const q=p.player,b=this.sled;
    return this.contact(p)&&q.onGround&&q.state==='normal'&&q.cx>=b.x+5&&q.cx<=b.x+b.w-5;
  }
  private move(p:Play,to:number,credit=false):void{
    const b=this.sled,q=p.player,old=b.x,riding=this.contact(p);
    const nx=old+Math.sign(to-old)*Math.min(Math.abs(to-old),TRACK_SLED_SPEED),dx=nx-old;
    b.x=nx;b.dx=dx;
    if(riding){
      const before=q.body.x;q.body.moveX(p.map,dx);q.platformDx=dx;
      if(credit&&dx>0)this.carried+=Math.max(0,q.body.x-before);
    }else q.platformDx=0;
    this.boarded=this.standing(p);
  }
  private retry(p:Play,reason:'early'|'late'|'miss'):void{
    this.mode='miss';this.takeoff=false;this.flight=0;this.boarded=false;
    p.toastMsg(TRACK_WORDS[p.game.settings.lang][reason],cream);
  }
  /** Only native ground-jump event, while actually supported by this moving
   * sled. Event arrives before the player's body is moved by that jump. */
  recordTakeoff(p:Play,x:number,y:number):void{
    const q=p.player;
    if(!this.valid(p)||this.deck.active||!this.boarded||!p.input.pressed('jump')||!q.onGround||q.body.vy>=0||
      q.state!=='normal'||x!==q.cx||y!==q.bottom||y!==this.sled.y||
      x<this.sled.x+4||x>this.sled.x+this.sled.w-4)return;
    if(this.windowOpen&&p.player.platformDx>0){
      this.takeoff=true;this.flight=0;p.toastMsg(TRACK_WORDS[p.game.settings.lang].released,cream);
    }else if(this.mode==='outbound'||this.mode==='window'||this.mode==='returning'){
      this.retry(p,this.heading<0?'late':'early');
    }
  }
  private landed(p:Play):boolean{
    const q=p.player,[l,r,f]=L.landing,x=Math.floor(q.cx/TILE);
    return q.state==='normal'&&q.onGround&&q.body.vy>=0&&q.bottom===f*TILE&&x>=l&&x<=r&&p.map.raw(x,f)===T.SOLID;
  }
  private reset():void{
    this.mode='idle';this.heading=1;this.carried=this.launchTicks=this.flight=0;this.takeoff=this.boarded=false;
    this.sled.x=nearX;this.sled.dx=0;this.deck.active=false;
  }
  override update(p:Play):void{
    if(p.hp<=0||p.deathT>0||p.respawnT>0||!this.valid(p)){this.reset();return;}
    if(p.modal)return;
    const q=p.player,w=TRACK_WORDS[p.game.settings.lang];
    if(this.deck.active){
      this.mode='open';this.heading=-1;this.move(p,nearX);
      if(p.input.pressed('up')&&this.near(p,L.marker)){p.input.consume();p.toastMsg(w.done,cream);}
      return;
    }
    if(this.mode==='idle'){
      this.move(p,nearX);
      if(p.input.pressed('up')&&this.near(p,L.control)){
        p.input.consume();this.mode='ready';this.heading=1;this.launchTicks=this.carried=0;this.takeoff=false;this.boarded=false;
        p.toastMsg(w.board,cream);
      }
      return;
    }
    if(this.mode==='ready'){
      this.move(p,nearX);
      if(this.standing(p)){this.mode='outbound';this.heading=1;p.toastMsg(w.riding,cream);return;}
      if(++this.launchTicks>=TRACK_BOARD_TICKS)this.mode='idle';
      return;
    }
    if(this.takeoff){
      if(this.landed(p)){
        this.deck.active=true;this.mode='open';p.toastMsg(w.opened,cream);return;
      }
      if(++this.flight>=TRACK_FLIGHT_TICKS||q.onGround&&q.body.vy>=0||q.bottom>this.sled.y+TILE)this.retry(p,'miss');
    }
    if(this.heading===1){
      this.move(p,farX,!this.takeoff&&this.mode!=='miss');
      if(this.sled.x===farX){this.heading=-1;if(this.mode!=='miss')this.mode='returning';}
      else if(this.mode!=='miss')this.mode=this.windowOpen?'window':'outbound';
    }else{
      this.move(p,nearX);
      if(this.sled.x===nearX&&!this.takeoff){this.mode='idle';this.heading=1;this.carried=0;this.boarded=false;}
    }
    if(!this.takeoff&&this.mode!=='miss'&&this.mode!=='idle'&&!this.boarded&&q.bottom>this.sled.y+TILE)this.retry(p,'miss');
  }
  override render(c:CanvasRenderingContext2D,p:Play,x:number,y:number):void{
    if(!this.valid(p))return;
    const camX=this.x-x,camY=this.y-y,w=TRACK_WORDS[p.game.settings.lang];
    trackSledFrame(c,this.sled.x-camX,this.sled.y-camY,this.sled.w,this.mode,this.heading,this.progress);
    trackDeckFrame(c,this.deck.x-camX,this.deck.y-camY,this.deck.w,this.deck.active);
    trackWinchFrame(c,x,y,this.mode,this.progress);
    if(this.mode==='idle'&&this.near(p,L.control))prompt(p,x,y-56,w.start);
    if(this.deck.active&&this.near(p,L.marker))prompt(p,center(L.marker[0])-camX,feet(L.marker[1])-camY-45,w.read);
  }
}
